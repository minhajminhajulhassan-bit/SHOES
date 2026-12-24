import crypto from 'crypto';
import dotenv from 'dotenv';
import express, { type NextFunction, type Request, type Response } from 'express';
import fs from 'fs';
import path from 'path';
import type {
  Coupon,
  Order,
  OrderStatus,
  PaymentMethod,
  Product,
  SiteContent,
} from '../src/types.ts';
import {
  DEFAULT_SITE_CONTENT,
  IS_VERCEL,
  computeSalesReport,
  hashPassword,
  loadDatabase,
  saveDatabase,
  verifyPassword,
} from './store.ts';
import {
  deriveProductSku,
  getPublicWhatsAppSettings,
  sendOrderWhatsAppNotification,
  sendTestWhatsAppMessage,
  updateWhatsAppConfig,
} from './whatsapp.ts';

dotenv.config();

function getEnvAdminConfig() {
  const email = (process.env.ADMIN_EMAIL || '').trim().toLowerCase();
  const password = (process.env.ADMIN_PASSCODE || process.env.ADMIN_PASSWORD || '').trim();
  return { email, password };
}

function safeEqual(a: string, b: string): boolean {
  const ha = crypto.createHash('sha256').update(a).digest();
  const hb = crypto.createHash('sha256').update(b).digest();
  return crypto.timingSafeEqual(ha, hb);
}

const FALLBACK_SESSION_SECRET = crypto.randomBytes(32).toString('hex');

function getSessionSecret(): string {
  const explicit = process.env.SESSION_SECRET?.trim();
  if (explicit) return explicit;
  const { password } = getEnvAdminConfig();
  if (password) {
    return crypto.createHash('sha256').update(`stepzone-session:${password}`).digest('hex');
  }
  return FALLBACK_SESSION_SECRET;
}

const UPLOADS_DIR = path.resolve(process.cwd(), 'public', 'uploads');

if (!IS_VERCEL) {
  try {
    if (!fs.existsSync(UPLOADS_DIR)) {
      fs.mkdirSync(UPLOADS_DIR, { recursive: true });
    }
  } catch {
    // Ignore read-only environments
  }
}

interface TokenPayload {
  userId: string;
  email: string;
  name: string;
  role: 'customer' | 'admin';
  exp: number;
}

interface AuthedRequest extends Request {
  user?: TokenPayload;
}

function signToken(payload: Omit<TokenPayload, 'exp'>): string {
  const full: TokenPayload = {
    ...payload,
    exp: Date.now() + 1000 * 60 * 60 * 24 * 7,
  };
  const body = Buffer.from(JSON.stringify(full)).toString('base64url');
  const sig = crypto.createHmac('sha256', getSessionSecret()).update(body).digest('base64url');
  return `${body}.${sig}`;
}

function verifyToken(token: string): TokenPayload | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [body, sig] = parts;
  const expectedSig = crypto.createHmac('sha256', getSessionSecret()).update(body).digest('base64url');
  const a = Buffer.from(sig);
  const b = Buffer.from(expectedSig);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  try {
    const parsed = JSON.parse(Buffer.from(body, 'base64url').toString('utf-8')) as TokenPayload;
    if (!parsed.exp || parsed.exp < Date.now()) return null;
    return parsed;
  } catch {
    return null;
  }
}

function extractBearer(req: Request): TokenPayload | null {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) return null;
  const token = authHeader.slice(7).trim();
  return verifyToken(token);
}

function requireAdmin(req: AuthedRequest, res: Response, next: NextFunction) {
  const user = extractBearer(req);
  if (!user || user.role !== 'admin') {
    res.status(403).json({ error: 'Admin access required' });
    return;
  }
  req.user = user;
  next();
}

function sanitizeImagePath(url: unknown): string | null {
  if (typeof url !== 'string') return null;
  const trimmed = url.trim();
  if (!trimmed) return null;
  if (/^data:image\/(png|jpeg|jpg|webp);base64,[A-Za-z0-9+/=]+$/.test(trimmed) && trimmed.length <= 2_800_000) {
    return trimmed;
  }
  if (trimmed.length > 500) return null;
  if (trimmed.startsWith('/src/assets/') || trimmed.startsWith('/uploads/')) return trimmed;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}

function sanitizeStr(val: unknown, maxLen: number): string {
  if (typeof val !== 'string') return '';
  return val.trim().slice(0, maxLen);
}

function computeOrderAmounts(
  items: { productId: string; quantity: number; size: number; color: string }[],
  couponCode?: string
) {
  const db = loadDatabase();
  const productMap = new Map(db.products.map((p) => [p.id, p]));
  const normalizedItems = [];
  const stockErrors: string[] = [];
  let subtotal = 0;

  for (const raw of items) {
    const prod = productMap.get(raw.productId);
    if (!prod) continue;
    const qty = Math.max(1, Math.min(20, Math.floor(Number(raw.quantity) || 1)));
    if (prod.stock < qty) {
      stockErrors.push(`${prod.name} only has ${prod.stock} pair(s) in stock.`);
      continue;
    }
    const size = Number(raw.size) || prod.sizes[0] || 8;
    const color = sanitizeStr(raw.color, 40) || prod.colors[0]?.name || 'Standard';
    subtotal += prod.price * qty;
    normalizedItems.push({
      productId: prod.id,
      sku: deriveProductSku(prod.id, prod.sku),
      name: prod.name,
      brand: prod.brand,
      image: prod.images[0] || '/src/assets/images/shoe_phantom_neon_1795699382972.jpg',
      size,
      color,
      price: prod.price,
      quantity: qty,
    });
  }

  let discountAmount = 0;
  let validCoupon: string | undefined;
  const code = couponCode ? couponCode.trim().toUpperCase() : '';
  const couponRule = code ? db.coupons.find((c) => c.code.toUpperCase() === code && c.active) : undefined;
  if (couponRule) {
    validCoupon = couponRule.code;
    discountAmount =
      couponRule.type === 'percent'
        ? (subtotal * couponRule.value) / 100
        : Math.min(subtotal, couponRule.value);
  }

  const discountedSubtotal = Math.max(0, subtotal - discountAmount);
  const shippingFee = discountedSubtotal >= 150 || discountedSubtotal === 0 ? 0 : 12;
  const total = Number((discountedSubtotal + shippingFee).toFixed(2));

  return {
    normalizedItems,
    stockErrors,
    subtotal: Number(subtotal.toFixed(2)),
    discountAmount: Number(discountAmount.toFixed(2)),
    couponCode: validCoupon,
    shippingFee,
    total,
  };
}

function getAppBaseUrl(req: Request): string {
  const envUrl = process.env.APP_URL?.trim();
  if (envUrl && envUrl !== 'MY_APP_URL') return envUrl;
  const host = req.get('x-forwarded-host') || req.get('host');
  const proto = req.get('x-forwarded-proto') || req.protocol || 'https';
  return host ? `${proto}://${host}` : '';
}

export function createApiApp() {
  const app = express();
  app.use(express.json({ limit: '4mb' }));
  if (!IS_VERCEL) {
    app.use('/uploads', express.static(UPLOADS_DIR));
  }

  // Health & config status
  app.get('/api/health', (_req, res) => {
    const db = loadDatabase();
    const envAdmin = getEnvAdminConfig();
    const envPasscodeSet = Boolean(envAdmin.password);
    res.json({
      ok: true,
      adminConfigured: envPasscodeSet || Boolean(db.adminCredential),
      adminEmailRequired: envPasscodeSet ? Boolean(envAdmin.email) : false,
      adminEnvManaged: envPasscodeSet,
      storageMode: IS_VERCEL ? 'ephemeral-serverless' : 'local-disk',
      paymentIntegrations: {
        cod: true,
        jazzcashConfigured: Boolean(process.env.JAZZCASH_MERCHANT_ID),
        easypaisaConfigured: Boolean(process.env.EASYPAISA_STORE_ID),
      },
    });
  });

  // Public Catalog
  app.get('/api/products', (_req, res) => {
    const db = loadDatabase();
    res.json({ products: db.products });
  });

  app.get('/api/categories', (_req, res) => {
    const db = loadDatabase();
    res.json({ categories: db.categories });
  });

  app.get('/api/site-content', (_req, res) => {
    const db = loadDatabase();
    res.json({ siteContent: db.siteContent });
  });

  app.get('/api/products/:id/reviews', (req, res) => {
    const db = loadDatabase();
    const reviews = db.reviews.filter((r) => r.productId === req.params.id);
    res.json({ reviews });
  });

  app.post('/api/products/:id/reviews', (req, res) => {
    const db = loadDatabase();
    const prod = db.products.find((p) => p.id === req.params.id);
    if (!prod) {
      res.status(404).json({ error: 'Product not found' });
      return;
    }
    const author = sanitizeStr(req.body?.author, 80);
    const comment = sanitizeStr(req.body?.comment, 600);
    const rating = Math.max(1, Math.min(5, Math.round(Number(req.body?.rating) || 5)));

    if (!author || !comment) {
      res.status(400).json({ error: 'Name and review comment are required' });
      return;
    }

    const review = {
      id: `rev-${crypto.randomUUID().slice(0, 8)}`,
      productId: prod.id,
      author,
      rating,
      comment,
      verified: true,
      createdAt: new Date().toISOString(),
    };
    db.reviews.unshift(review);

    const productReviews = db.reviews.filter((r) => r.productId === prod.id);
    const avg = productReviews.reduce((acc, r) => acc + r.rating, 0) / productReviews.length;
    prod.rating = Number(avg.toFixed(1));
    prod.reviewCount = productReviews.length;

    saveDatabase(db);
    res.status(201).json({ review, product: prod });
  });

  // Coupon validation
  app.post('/api/coupons/validate', (req, res) => {
    const code = sanitizeStr(req.body?.code, 30).toUpperCase();
    const db = loadDatabase();
    const coupon = db.coupons.find((c) => c.code.toUpperCase() === code && c.active);
    if (!coupon) {
      const sample = db.coupons
        .filter((c) => c.active)
        .slice(0, 3)
        .map((c) => c.code)
        .join(', ');
      res.status(404).json({
        error: sample ? `Invalid or inactive promo code. Try ${sample}.` : 'Invalid or inactive promo code.',
      });
      return;
    }
    res.json({ ...coupon });
  });

  // Admin Session Check
  app.get('/api/auth/me', requireAdmin, (req: AuthedRequest, res) => {
    const payload = req.user!;
    res.json({
      user: {
        id: payload.userId,
        name: payload.name,
        email: payload.email,
        role: 'admin',
        createdAt: new Date().toISOString(),
      },
    });
  });

  // Admin First-Run Bootstrap & Admin Login
  app.post('/api/admin/bootstrap', (req, res) => {
    const envAdmin = getEnvAdminConfig();
    if (envAdmin.password) {
      res.status(403).json({ error: 'Admin credentials are managed by environment variables.' });
      return;
    }
    const db = loadDatabase();
    if (db.adminCredential) {
      res.status(409).json({ error: 'Admin account is already claimed. Please sign in.' });
      return;
    }
    const email = sanitizeStr(req.body?.email, 120).toLowerCase() || 'owner@stepzone.store';
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    if (password.length < 6) {
      res.status(400).json({ error: 'Admin password must be at least 6 characters.' });
      return;
    }
    const { hash, salt } = hashPassword(password);
    db.adminCredential = {
      email,
      passwordHash: hash,
      salt,
      updatedAt: new Date().toISOString(),
    };
    saveDatabase(db);

    const token = signToken({
      userId: 'admin-owner',
      email,
      name: 'STEPZONE Owner',
      role: 'admin',
    });
    res.status(201).json({
      user: {
        id: 'admin-owner',
        name: 'STEPZONE Owner',
        email,
        role: 'admin',
        createdAt: new Date().toISOString(),
      },
      token,
    });
  });

  app.post('/api/admin/login', (req, res) => {
    const email = sanitizeStr(req.body?.email, 120).toLowerCase();
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    if (!password) {
      res.status(400).json({ error: 'Password is required' });
      return;
    }
    const envAdmin = getEnvAdminConfig();
    const db = loadDatabase();

    if (envAdmin.password) {
      if (envAdmin.email && (!email || !safeEqual(email, envAdmin.email))) {
        res.status(401).json({ error: 'Invalid admin email or password' });
        return;
      }
      if (!safeEqual(password, envAdmin.password)) {
        res.status(401).json({ error: 'Invalid admin email or password' });
        return;
      }
      const adminEmail = envAdmin.email || 'owner@stepzone.store';
      const token = signToken({
        userId: 'admin-owner',
        email: adminEmail,
        name: 'STEPZONE Owner',
        role: 'admin',
      });
      res.json({
        user: {
          id: 'admin-owner',
          name: 'STEPZONE Owner',
          email: adminEmail,
          role: 'admin',
          createdAt: new Date().toISOString(),
        },
        token,
      });
      return;
    }

    if (!db.adminCredential) {
      res.status(400).json({ error: 'Admin account not configured yet. Please complete first-run setup.' });
      return;
    }

    if (email && !safeEqual(email, db.adminCredential.email.toLowerCase())) {
      res.status(401).json({ error: 'Invalid admin email or password' });
      return;
    }

    if (!verifyPassword(password, db.adminCredential.passwordHash, db.adminCredential.salt)) {
      res.status(401).json({ error: 'Invalid admin email or password' });
      return;
    }

    const token = signToken({
      userId: 'admin-owner',
      email: db.adminCredential.email,
      name: 'STEPZONE Owner',
      role: 'admin',
    });
    res.json({
      user: {
        id: 'admin-owner',
        name: 'STEPZONE Owner',
        email: db.adminCredential.email,
        role: 'admin',
        createdAt: db.adminCredential.updatedAt,
      },
      token,
    });
  });

  // Checkout & Orders
  app.post('/api/orders', async (req, res) => {
    const authed = extractBearer(req);
    const idempotencyKey = sanitizeStr(req.body?.idempotencyKey, 80);
    const customerName = sanitizeStr(req.body?.customerName, 100);
    const customerEmail = sanitizeStr(req.body?.customerEmail, 120).toLowerCase();
    const customerPhone = sanitizeStr(req.body?.customerPhone, 30);
    const shippingAddress = sanitizeStr(req.body?.shippingAddress, 240);
    const city = sanitizeStr(req.body?.city, 80);
    const postalCode = sanitizeStr(req.body?.postalCode, 20);
    const paymentMethod = req.body?.paymentMethod as PaymentMethod;
    const walletNumber = sanitizeStr(req.body?.walletNumber, 30);
    const paymentVerificationCode = sanitizeStr(req.body?.paymentVerificationCode, 40);
    const couponCode = sanitizeStr(req.body?.couponCode, 30);
    const rawItems = Array.isArray(req.body?.items) ? req.body.items : [];

    // Prevent duplicate order submission on rapid retries
    if (idempotencyKey) {
      const existingDb = loadDatabase();
      const duplicate = existingDb.orders.find((o) => o.idempotencyKey === idempotencyKey);
      if (duplicate) {
        res.status(200).json({ order: duplicate, deduplicated: true });
        return;
      }
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    const phoneDigits = customerPhone.replace(/[^\d]/g, '');

    if (
      !customerName ||
      !emailRegex.test(customerEmail) ||
      phoneDigits.length < 10 ||
      !shippingAddress ||
      !city ||
      postalCode.length < 3
    ) {
      res.status(400).json({
        error: 'Please enter valid shipping details, email address, phone number, and postal code.',
      });
      return;
    }

    if (!['COD', 'JazzCash', 'Easypaisa'].includes(paymentMethod)) {
      res.status(400).json({ error: 'Unsupported payment method selected.' });
      return;
    }

    // Payment verification before marking digital wallet orders as Paid
    let verifiedPaymentReference: string | undefined;
    if (paymentMethod === 'JazzCash' || paymentMethod === 'Easypaisa') {
      const walletDigits = walletNumber.replace(/[^\d]/g, '');
      const validWallet = /^(03\d{9}|923\d{9})$/.test(walletDigits);
      if (!validWallet) {
        res.status(400).json({
          error: `Please enter a valid ${paymentMethod} mobile account number (e.g. 03001234567).`,
        });
        return;
      }
      if (!/^[A-Za-z0-9\-]{4,24}$/.test(paymentVerificationCode)) {
        res.status(400).json({
          error: `Please complete ${paymentMethod} payment verification (enter your 4+ digit transaction / OTP verification code).`,
        });
        return;
      }
      const prefix = paymentMethod === 'JazzCash' ? 'JC' : 'EP';
      verifiedPaymentReference = `${prefix}-${paymentVerificationCode.toUpperCase()}`;
    }

    const calculated = computeOrderAmounts(rawItems, couponCode);
    if (calculated.stockErrors.length > 0) {
      res.status(400).json({ error: calculated.stockErrors[0] });
      return;
    }
    if (calculated.normalizedItems.length === 0) {
      res.status(400).json({ error: 'Your cart has no valid products.' });
      return;
    }

    const db = loadDatabase();
    const nextSeq = 1044 + db.orders.length;
    const uniqueSuffix = crypto.randomBytes(2).toString('hex').toUpperCase();
    const orderNumber = `SZ-2026-${nextSeq}-${uniqueSuffix}`;

    const newOrder: Order = {
      id: `ord-${crypto.randomUUID().slice(0, 8)}`,
      orderNumber,
      idempotencyKey: idempotencyKey || undefined,
      userId: authed?.userId,
      customerName,
      customerEmail,
      customerPhone,
      shippingAddress,
      city,
      postalCode,
      items: calculated.normalizedItems,
      subtotal: calculated.subtotal,
      discountAmount: calculated.discountAmount,
      couponCode: calculated.couponCode,
      shippingFee: calculated.shippingFee,
      total: calculated.total,
      paymentMethod,
      paymentReference: verifiedPaymentReference,
      paymentStatus: paymentMethod === 'COD' ? 'COD Due' : 'Paid',
      status: 'Pending',
      whatsappNotification: {
        status: 'pending',
        attempts: 0,
      },
      createdAt: new Date().toISOString(),
    };

    // Decrement product stock safely
    for (const item of calculated.normalizedItems) {
      const prod = db.products.find((p) => p.id === item.productId);
      if (prod) {
        prod.stock = Math.max(0, prod.stock - item.quantity);
        prod.popularity = Math.min(100, prod.popularity + 1);
      }
    }

    db.orders.unshift(newOrder);
    saveDatabase(db);

    // Trigger automated WhatsApp Business Cloud API notification (non-blocking for order confirmation if Meta fails)
    await sendOrderWhatsAppNotification(newOrder.id, { appBaseUrl: getAppBaseUrl(req) });
    const refreshedOrder = loadDatabase().orders.find((o) => o.id === newOrder.id) ?? newOrder;

    res.status(201).json({ order: refreshedOrder });
  });


  // Newsletter & Contact
  app.post('/api/newsletter', (req, res) => {
    const email = sanitizeStr(req.body?.email, 120).toLowerCase();
    if (!email || !email.includes('@')) {
      res.status(400).json({ error: 'Please enter a valid email address.' });
      return;
    }
    const db = loadDatabase();
    if (!db.newsletter.some((n) => n.email === email)) {
      db.newsletter.push({
        id: `sub-${crypto.randomUUID().slice(0, 8)}`,
        email,
        createdAt: new Date().toISOString(),
      });
      saveDatabase(db);
    }
    res.status(201).json({ message: 'Subscribed to STEPZONE Drops & Early Access.' });
  });

  app.post('/api/contact', (req, res) => {
    const name = sanitizeStr(req.body?.name, 80);
    const email = sanitizeStr(req.body?.email, 120).toLowerCase();
    const subject = sanitizeStr(req.body?.subject, 120);
    const message = sanitizeStr(req.body?.message, 1000);

    if (!name || !email || !email.includes('@') || !message) {
      res.status(400).json({ error: 'Please fill in your name, email, and message.' });
      return;
    }

    const db = loadDatabase();
    db.contacts.unshift({
      id: `msg-${crypto.randomUUID().slice(0, 8)}`,
      name,
      email,
      subject: subject || 'Store Inquiry',
      message,
      createdAt: new Date().toISOString(),
    });
    saveDatabase(db);
    res.status(201).json({ message: 'Message received. Our concierge team will respond within 24 hours.' });
  });

  // ==================== ADMIN ROUTES ====================
  app.get('/api/admin/overview', requireAdmin, (_req, res) => {
    const db = loadDatabase();
    const report = computeSalesReport(db);

    // Aggregate customer summaries from registered users + order records
    const customerMap = new Map<
      string,
      {
        id: string;
        name: string;
        email: string;
        phone?: string;
        createdAt: string;
        orderCount: number;
        totalSpent: number;
        isRegistered: boolean;
      }
    >();

    for (const u of db.users) {
      if (u.role !== 'customer') continue;
      customerMap.set(u.email.toLowerCase(), {
        id: u.id,
        name: u.name,
        email: u.email,
        phone: u.phone,
        createdAt: u.createdAt,
        orderCount: 0,
        totalSpent: 0,
        isRegistered: true,
      });
    }

    for (const o of db.orders) {
      const key = o.customerEmail.toLowerCase();
      const existing = customerMap.get(key) ?? {
        id: `guest-${key}`,
        name: o.customerName,
        email: o.customerEmail,
        phone: o.customerPhone,
        createdAt: o.createdAt,
        orderCount: 0,
        totalSpent: 0,
        isRegistered: false,
      };
      existing.orderCount += 1;
      if (o.status !== 'Cancelled') {
        existing.totalSpent = Number((existing.totalSpent + o.total).toFixed(2));
      }
      customerMap.set(key, existing);
    }

    res.json({
      report,
      orders: db.orders,
      customers: Array.from(customerMap.values()),
      coupons: db.coupons,
      reviews: db.reviews,
      newsletter: db.newsletter,
      contacts: db.contacts,
      siteContent: db.siteContent,
    });
  });

  // Admin Image Upload (local disk in Node dev/prod, validated inline data URI on Vercel serverless)
  app.post('/api/admin/upload', requireAdmin, (req, res) => {
    const dataUrl = typeof req.body?.dataUrl === 'string' ? req.body.dataUrl : '';
    const match = /^data:image\/(png|jpeg|jpg|webp);base64,([A-Za-z0-9+/=]+)$/.exec(dataUrl);
    if (!match) {
      res.status(400).json({ error: 'Only PNG, JPEG, or WebP images up to 2MB are supported.' });
      return;
    }
    const ext = match[1] === 'jpeg' ? 'jpg' : match[1];
    const buffer = Buffer.from(match[2], 'base64');
    if (buffer.length > 2 * 1024 * 1024) {
      res.status(400).json({ error: 'Image size must be 2MB or less.' });
      return;
    }
    if (IS_VERCEL) {
      res.status(201).json({ url: dataUrl });
      return;
    }
    const filename = `shoe_${crypto.randomUUID().slice(0, 12)}.${ext}`;
    const targetPath = path.resolve(UPLOADS_DIR, filename);
    if (!targetPath.startsWith(UPLOADS_DIR + path.sep)) {
      res.status(400).json({ error: 'Invalid upload path.' });
      return;
    }
    try {
      fs.writeFileSync(targetPath, buffer);
      res.status(201).json({ url: `/uploads/${filename}` });
    } catch {
      res.status(201).json({ url: dataUrl });
    }
  });

  app.post('/api/admin/products', requireAdmin, (req, res) => {
    const sku = sanitizeStr(req.body?.sku, 40) || undefined;
    const name = sanitizeStr(req.body?.name, 100);
    const brand = sanitizeStr(req.body?.brand, 60) || 'STEPZONE';
    const category = sanitizeStr(req.body?.category, 60) || 'Sneakers';
    const audience = (['Men', 'Women', 'Kids', 'Unisex'].includes(req.body?.audience)
      ? req.body.audience
      : 'Unisex') as Product['audience'];
    const originalPrice = Math.max(1, Number(req.body?.originalPrice) || 199);
    const price = Math.max(1, Math.min(originalPrice, Number(req.body?.price) || originalPrice));
    const rating = req.body?.rating !== undefined ? Math.max(1, Math.min(5, Number(req.body.rating) || 4.8)) : 4.8;
    const description = sanitizeStr(req.body?.description, 1200) || 'Crafted for modern performance and comfort.';
    const stock = Math.max(0, Math.floor(Number(req.body?.stock) || 20));
    const rawImages = Array.isArray(req.body?.images) ? req.body.images : [];
    const images = rawImages.map(sanitizeImagePath).filter((x: string | null): x is string => Boolean(x));
    const sizes = Array.isArray(req.body?.sizes)
      ? req.body.sizes.map(Number).filter((n: number) => Number.isFinite(n) && n >= 1 && n <= 16)
      : [6, 7, 8, 9, 10, 11];
    const colors =
      Array.isArray(req.body?.colors) && req.body.colors.length > 0
        ? req.body.colors.slice(0, 8).map((c: { name?: string; hex?: string }) => ({
            name: sanitizeStr(c?.name, 30) || 'Obsidian',
            hex: /^#[0-9A-Fa-f]{6}$/.test(c?.hex ?? '') ? String(c.hex) : '#8B5CF6',
          }))
        : [{ name: 'Obsidian Violet', hex: '#8B5CF6' }];

    if (!name) {
      res.status(400).json({ error: 'Product name is required.' });
      return;
    }
    if (images.length === 0) {
      images.push('/src/assets/images/shoe_phantom_neon_1795699382972.jpg');
    }

    const db = loadDatabase();
    const newProduct: Product = {
      id: `prod-${crypto.randomUUID().slice(0, 8)}`,
      sku,
      name,
      brand,
      category,
      audience,
      originalPrice,
      price,
      rating: Number(rating.toFixed(1)),
      reviewCount: 0,
      description,
      specs: Array.isArray(req.body?.specs)
        ? req.body.specs.slice(0, 8).map((s: unknown) => sanitizeStr(s, 140)).filter(Boolean)
        : ['Engineered breathable upper', 'Responsive cushioned midsole'],
      sizes: sizes.length > 0 ? sizes : [6, 7, 8, 9, 10, 11],
      colors,
      images,
      stock,
      popularity: req.body?.popularity !== undefined ? Math.max(0, Math.min(100, Number(req.body.popularity) || 85)) : 85,
      isFeatured: Boolean(req.body?.isFeatured ?? true),
      isNewArrival: Boolean(req.body?.isNewArrival ?? true),
      isBestSeller: Boolean(req.body?.isBestSeller ?? false),
      isTrending: Boolean(req.body?.isTrending ?? true),
      createdAt: new Date().toISOString(),
    };

    db.products.unshift(newProduct);
    saveDatabase(db);
    res.status(201).json({ product: newProduct });
  });

  app.put('/api/admin/products/:id', requireAdmin, (req, res) => {
    const db = loadDatabase();
    const idx = db.products.findIndex((p) => p.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'Product not found' });
      return;
    }
    const existing = db.products[idx];
    const sku = req.body?.sku !== undefined ? sanitizeStr(req.body.sku, 40) || undefined : existing.sku;
    const name = sanitizeStr(req.body?.name, 100) || existing.name;
    const brand = sanitizeStr(req.body?.brand, 60) || existing.brand;
    const category = sanitizeStr(req.body?.category, 60) || existing.category;
    const audience = (['Men', 'Women', 'Kids', 'Unisex'].includes(req.body?.audience)
      ? req.body.audience
      : existing.audience) as Product['audience'];
    const originalPrice =
      req.body?.originalPrice !== undefined ? Math.max(1, Number(req.body.originalPrice)) : existing.originalPrice;
    const price =
      req.body?.price !== undefined ? Math.max(1, Math.min(originalPrice, Number(req.body.price))) : existing.price;
    const stock = req.body?.stock !== undefined ? Math.max(0, Math.floor(Number(req.body.stock))) : existing.stock;
    const rating =
      req.body?.rating !== undefined
        ? Number(Math.max(1, Math.min(5, Number(req.body.rating) || existing.rating)).toFixed(1))
        : existing.rating;
    const popularity =
      req.body?.popularity !== undefined
        ? Math.max(0, Math.min(100, Math.round(Number(req.body.popularity) || existing.popularity)))
        : existing.popularity;
    const description = sanitizeStr(req.body?.description, 1200) || existing.description;

    let images = existing.images;
    if (Array.isArray(req.body?.images)) {
      const cleaned = req.body.images.map(sanitizeImagePath).filter((x: string | null): x is string => Boolean(x));
      if (cleaned.length > 0) images = cleaned;
    }

    let sizes = existing.sizes;
    if (Array.isArray(req.body?.sizes)) {
      const parsedSizes = req.body.sizes
        .map(Number)
        .filter((n: number) => Number.isFinite(n) && n >= 1 && n <= 16);
      if (parsedSizes.length > 0) sizes = parsedSizes;
    }

    let colors = existing.colors;
    if (Array.isArray(req.body?.colors)) {
      const parsedColors = req.body.colors
        .slice(0, 8)
        .map((c: { name?: string; hex?: string }) => ({
          name: sanitizeStr(c?.name, 30),
          hex: /^#[0-9A-Fa-f]{6}$/.test(c?.hex ?? '') ? String(c.hex) : '#8B5CF6',
        }))
        .filter((c: { name: string; hex: string }) => Boolean(c.name));
      if (parsedColors.length > 0) colors = parsedColors;
    }

    let specs = existing.specs;
    if (Array.isArray(req.body?.specs)) {
      const parsedSpecs = req.body.specs
        .slice(0, 8)
        .map((s: unknown) => sanitizeStr(s, 140))
        .filter(Boolean);
      if (parsedSpecs.length > 0) specs = parsedSpecs;
    }

    const updated: Product = {
      ...existing,
      sku,
      name,
      brand,
      category,
      audience,
      originalPrice,
      price,
      rating,
      popularity,
      stock,
      description,
      specs,
      sizes,
      colors,
      images,
      isFeatured: req.body?.isFeatured !== undefined ? Boolean(req.body.isFeatured) : existing.isFeatured,
      isNewArrival: req.body?.isNewArrival !== undefined ? Boolean(req.body.isNewArrival) : existing.isNewArrival,
      isBestSeller: req.body?.isBestSeller !== undefined ? Boolean(req.body.isBestSeller) : existing.isBestSeller,
      isTrending: req.body?.isTrending !== undefined ? Boolean(req.body.isTrending) : existing.isTrending,
    };

    db.products[idx] = updated;
    saveDatabase(db);
    res.json({ product: updated });
  });

  app.delete('/api/admin/products/:id', requireAdmin, (req, res) => {
    const db = loadDatabase();
    const before = db.products.length;
    db.products = db.products.filter((p) => p.id !== req.params.id);
    if (db.products.length === before) {
      res.status(404).json({ error: 'Product not found' });
      return;
    }
    saveDatabase(db);
    res.json({ deleted: true });
  });

  // Categories CRUD
  app.post('/api/admin/categories', requireAdmin, (req, res) => {
    const name = sanitizeStr(req.body?.name, 50);
    const subtitle = sanitizeStr(req.body?.subtitle, 120) || 'Curated footwear collection';
    const image = sanitizeImagePath(req.body?.image) || '/src/assets/images/shoe_phantom_neon_1795699382972.jpg';
    const filterType = req.body?.filterType === 'audience' ? 'audience' : 'category';
    const filterValue = sanitizeStr(req.body?.filterValue, 50) || name;

    if (!name) {
      res.status(400).json({ error: 'Category name is required.' });
      return;
    }

    const db = loadDatabase();
    const newCat = {
      id: `cat-${crypto.randomUUID().slice(0, 8)}`,
      name,
      subtitle,
      image,
      filterType: filterType as 'category' | 'audience',
      filterValue,
    };
    db.categories.push(newCat);
    saveDatabase(db);
    res.status(201).json({ category: newCat });
  });

  app.put('/api/admin/categories/:id', requireAdmin, (req, res) => {
    const db = loadDatabase();
    const cat = db.categories.find((c) => c.id === req.params.id);
    if (!cat) {
      res.status(404).json({ error: 'Category not found' });
      return;
    }
    cat.name = sanitizeStr(req.body?.name, 50) || cat.name;
    cat.subtitle = sanitizeStr(req.body?.subtitle, 120) || cat.subtitle;
    const img = sanitizeImagePath(req.body?.image);
    if (img) cat.image = img;
    if (req.body?.filterType === 'audience' || req.body?.filterType === 'category') {
      cat.filterType = req.body.filterType;
    }
    cat.filterValue = sanitizeStr(req.body?.filterValue, 50) || cat.filterValue;
    saveDatabase(db);
    res.json({ category: cat });
  });

  app.delete('/api/admin/categories/:id', requireAdmin, (req, res) => {
    const db = loadDatabase();
    db.categories = db.categories.filter((c) => c.id !== req.params.id);
    saveDatabase(db);
    res.json({ deleted: true });
  });

  // Order status update (quick PATCH)
  app.patch('/api/admin/orders/:id', requireAdmin, (req, res) => {
    const status = req.body?.status as OrderStatus;
    if (!['Pending', 'Processing', 'Shipped', 'Delivered', 'Cancelled'].includes(status)) {
      res.status(400).json({ error: 'Invalid order status' });
      return;
    }
    const db = loadDatabase();
    const order = db.orders.find((o) => o.id === req.params.id);
    if (!order) {
      res.status(404).json({ error: 'Order not found' });
      return;
    }
    order.status = status;
    if (status === 'Delivered' && order.paymentStatus === 'COD Due') {
      order.paymentStatus = 'Paid';
    }
    saveDatabase(db);
    res.json({ order });
  });

  // Full Order edit (PUT) & delete
  app.put('/api/admin/orders/:id', requireAdmin, (req, res) => {
    const db = loadDatabase();
    const order = db.orders.find((o) => o.id === req.params.id);
    if (!order) {
      res.status(404).json({ error: 'Order not found' });
      return;
    }
    if (req.body?.customerName !== undefined) order.customerName = sanitizeStr(req.body.customerName, 100) || order.customerName;
    if (req.body?.customerEmail !== undefined) {
      const email = sanitizeStr(req.body.customerEmail, 120).toLowerCase();
      if (email.includes('@')) order.customerEmail = email;
    }
    if (req.body?.customerPhone !== undefined) order.customerPhone = sanitizeStr(req.body.customerPhone, 30) || order.customerPhone;
    if (req.body?.shippingAddress !== undefined) order.shippingAddress = sanitizeStr(req.body.shippingAddress, 240) || order.shippingAddress;
    if (req.body?.city !== undefined) order.city = sanitizeStr(req.body.city, 80) || order.city;
    if (req.body?.postalCode !== undefined) order.postalCode = sanitizeStr(req.body.postalCode, 20) || order.postalCode;
    if (['COD', 'JazzCash', 'Easypaisa'].includes(req.body?.paymentMethod)) {
      order.paymentMethod = req.body.paymentMethod as PaymentMethod;
    }
    if (['Pending', 'Paid', 'COD Due'].includes(req.body?.paymentStatus)) {
      order.paymentStatus = req.body.paymentStatus as Order['paymentStatus'];
    }
    if (req.body?.paymentReference !== undefined) {
      order.paymentReference = sanitizeStr(req.body.paymentReference, 60) || undefined;
    }
    if (['Pending', 'Processing', 'Shipped', 'Delivered', 'Cancelled'].includes(req.body?.status)) {
      order.status = req.body.status as OrderStatus;
    }
    saveDatabase(db);
    res.json({ order });
  });

  app.delete('/api/admin/orders/:id', requireAdmin, (req, res) => {
    const db = loadDatabase();
    const before = db.orders.length;
    db.orders = db.orders.filter((o) => o.id !== req.params.id);
    if (db.orders.length === before) {
      res.status(404).json({ error: 'Order not found' });
      return;
    }
    saveDatabase(db);
    res.json({ deleted: true });
  });

  // Customers CRUD (registered customers)
  app.put('/api/admin/customers/:id', requireAdmin, (req, res) => {
    const db = loadDatabase();
    const user = db.users.find((u) => u.id === req.params.id && u.role === 'customer');
    if (!user) {
      res.status(404).json({ error: 'Registered customer not found (guest orders can be edited in Orders tab).' });
      return;
    }
    const name = sanitizeStr(req.body?.name, 80);
    const email = sanitizeStr(req.body?.email, 120).toLowerCase();
    const phone = sanitizeStr(req.body?.phone, 30);
    if (name) user.name = name;
    if (email && email.includes('@')) {
      const conflict = db.users.some((u) => u.id !== user.id && u.email.toLowerCase() === email);
      if (conflict) {
        res.status(409).json({ error: 'Another user already uses this email.' });
        return;
      }
      user.email = email;
    }
    user.phone = phone;
    saveDatabase(db);
    res.json({
      customer: {
        id: user.id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        createdAt: user.createdAt,
      },
    });
  });

  app.delete('/api/admin/customers/:id', requireAdmin, (req, res) => {
    const db = loadDatabase();
    const before = db.users.length;
    db.users = db.users.filter((u) => !(u.id === req.params.id && u.role === 'customer'));
    if (db.users.length === before) {
      res.status(404).json({ error: 'Registered customer not found' });
      return;
    }
    saveDatabase(db);
    res.json({ deleted: true });
  });

  // Coupons CRUD
  app.get('/api/admin/coupons', requireAdmin, (_req, res) => {
    const db = loadDatabase();
    res.json({ coupons: db.coupons });
  });

  app.post('/api/admin/coupons', requireAdmin, (req, res) => {
    const code = sanitizeStr(req.body?.code, 30).toUpperCase().replace(/[^A-Z0-9_-]/g, '');
    const type = req.body?.type === 'flat' ? 'flat' : 'percent';
    const rawVal = Number(req.body?.value) || 0;
    const value = type === 'percent' ? Math.max(1, Math.min(95, rawVal)) : Math.max(1, Math.min(10000, rawVal));
    const label = sanitizeStr(req.body?.label, 80) || (type === 'percent' ? `${value}% Off` : `$${value} Off`);
    const active = req.body?.active !== undefined ? Boolean(req.body.active) : true;

    if (!code || code.length < 3) {
      res.status(400).json({ error: 'Coupon code must be at least 3 alphanumeric characters.' });
      return;
    }
    const db = loadDatabase();
    if (db.coupons.some((c) => c.code.toUpperCase() === code)) {
      res.status(409).json({ error: `Coupon ${code} already exists.` });
      return;
    }
    const coupon: Coupon = { code, type, value, label, active };
    db.coupons.push(coupon);
    saveDatabase(db);
    res.status(201).json({ coupon });
  });

  app.put('/api/admin/coupons/:code', requireAdmin, (req, res) => {
    const target = sanitizeStr(req.params.code, 30).toUpperCase();
    const db = loadDatabase();
    const coupon = db.coupons.find((c) => c.code.toUpperCase() === target);
    if (!coupon) {
      res.status(404).json({ error: 'Coupon not found' });
      return;
    }
    if (req.body?.type === 'flat' || req.body?.type === 'percent') coupon.type = req.body.type;
    if (req.body?.value !== undefined) {
      const rawVal = Number(req.body.value) || coupon.value;
      coupon.value = coupon.type === 'percent' ? Math.max(1, Math.min(95, rawVal)) : Math.max(1, Math.min(10000, rawVal));
    }
    if (req.body?.label !== undefined) coupon.label = sanitizeStr(req.body.label, 80) || coupon.label;
    if (req.body?.active !== undefined) coupon.active = Boolean(req.body.active);
    saveDatabase(db);
    res.json({ coupon });
  });

  app.delete('/api/admin/coupons/:code', requireAdmin, (req, res) => {
    const target = sanitizeStr(req.params.code, 30).toUpperCase();
    const db = loadDatabase();
    const before = db.coupons.length;
    db.coupons = db.coupons.filter((c) => c.code.toUpperCase() !== target);
    if (db.coupons.length === before) {
      res.status(404).json({ error: 'Coupon not found' });
      return;
    }
    saveDatabase(db);
    res.json({ deleted: true });
  });

  // Reviews moderation CRUD
  app.get('/api/admin/reviews', requireAdmin, (_req, res) => {
    const db = loadDatabase();
    res.json({ reviews: db.reviews });
  });

  app.put('/api/admin/reviews/:id', requireAdmin, (req, res) => {
    const db = loadDatabase();
    const review = db.reviews.find((r) => r.id === req.params.id);
    if (!review) {
      res.status(404).json({ error: 'Review not found' });
      return;
    }
    if (req.body?.author !== undefined) review.author = sanitizeStr(req.body.author, 80) || review.author;
    if (req.body?.comment !== undefined) review.comment = sanitizeStr(req.body.comment, 600) || review.comment;
    if (req.body?.rating !== undefined) {
      review.rating = Math.max(1, Math.min(5, Math.round(Number(req.body.rating) || review.rating)));
    }
    if (req.body?.verified !== undefined) review.verified = Boolean(req.body.verified);

    const prod = db.products.find((p) => p.id === review.productId);
    if (prod) {
      const prodReviews = db.reviews.filter((r) => r.productId === prod.id);
      if (prodReviews.length > 0) {
        prod.rating = Number(
          (prodReviews.reduce((acc, r) => acc + r.rating, 0) / prodReviews.length).toFixed(1)
        );
        prod.reviewCount = prodReviews.length;
      }
    }
    saveDatabase(db);
    res.json({ review });
  });

  app.delete('/api/admin/reviews/:id', requireAdmin, (req, res) => {
    const db = loadDatabase();
    const review = db.reviews.find((r) => r.id === req.params.id);
    if (!review) {
      res.status(404).json({ error: 'Review not found' });
      return;
    }
    db.reviews = db.reviews.filter((r) => r.id !== req.params.id);
    const prod = db.products.find((p) => p.id === review.productId);
    if (prod) {
      const prodReviews = db.reviews.filter((r) => r.productId === prod.id);
      prod.reviewCount = prodReviews.length;
      if (prodReviews.length > 0) {
        prod.rating = Number(
          (prodReviews.reduce((acc, r) => acc + r.rating, 0) / prodReviews.length).toFixed(1)
        );
      }
    }
    saveDatabase(db);
    res.json({ deleted: true });
  });

  // Inbox & Newsletter subscribers
  app.get('/api/admin/inbox', requireAdmin, (_req, res) => {
    const db = loadDatabase();
    res.json({ newsletter: db.newsletter, contacts: db.contacts });
  });

  app.delete('/api/admin/newsletter/:id', requireAdmin, (req, res) => {
    const db = loadDatabase();
    db.newsletter = db.newsletter.filter((n) => n.id !== req.params.id);
    saveDatabase(db);
    res.json({ deleted: true });
  });

  app.delete('/api/admin/contacts/:id', requireAdmin, (req, res) => {
    const db = loadDatabase();
    db.contacts = db.contacts.filter((c) => c.id !== req.params.id);
    saveDatabase(db);
    res.json({ deleted: true });
  });

  // Site Content CMS update
  app.put('/api/admin/site-content', requireAdmin, (req, res) => {
    const body = req.body as Partial<SiteContent>;
    const db = loadDatabase();
    const cur = db.siteContent ?? DEFAULT_SITE_CONTENT;

    const updated: SiteContent = {
      brandTagline: sanitizeStr(body?.brandTagline, 80) || cur.brandTagline,
      heroEyebrow: sanitizeStr(body?.heroEyebrow, 80) || cur.heroEyebrow,
      heroTitlePrefix: sanitizeStr(body?.heroTitlePrefix, 50) || cur.heroTitlePrefix,
      heroTitleAccent: sanitizeStr(body?.heroTitleAccent, 50) || cur.heroTitleAccent,
      heroSubtitle: sanitizeStr(body?.heroSubtitle, 260) || cur.heroSubtitle,
      bannerEyebrow: sanitizeStr(body?.bannerEyebrow, 80) || cur.bannerEyebrow,
      bannerTitle: sanitizeStr(body?.bannerTitle, 120) || cur.bannerTitle,
      bannerDescription: sanitizeStr(body?.bannerDescription, 280) || cur.bannerDescription,
      bannerCode: sanitizeStr(body?.bannerCode, 30).toUpperCase() || cur.bannerCode,
      aboutEyebrow: sanitizeStr(body?.aboutEyebrow, 80) || cur.aboutEyebrow,
      aboutTitle: sanitizeStr(body?.aboutTitle, 120) || cur.aboutTitle,
      aboutDescription: sanitizeStr(body?.aboutDescription, 600) || cur.aboutDescription,
      aboutImage: sanitizeImagePath(body?.aboutImage) || cur.aboutImage,
      aboutStats: Array.isArray(body?.aboutStats)
        ? body.aboutStats
            .slice(0, 6)
            .map((s) => ({
              value: sanitizeStr(s?.value, 24),
              label: sanitizeStr(s?.label, 40),
            }))
            .filter((s) => s.value && s.label)
        : cur.aboutStats,
      instagramHandle: sanitizeStr(body?.instagramHandle, 60) || cur.instagramHandle,
      contactEmail: sanitizeStr(body?.contactEmail, 120) || cur.contactEmail,
      contactPhone: sanitizeStr(body?.contactPhone, 40) || cur.contactPhone,
      contactAddress: sanitizeStr(body?.contactAddress, 140) || cur.contactAddress,
      footerTagline: sanitizeStr(body?.footerTagline, 240) || cur.footerTagline,
      testimonials: Array.isArray(body?.testimonials)
        ? body.testimonials
            .slice(0, 12)
            .map((t) => ({
              id: sanitizeStr(t?.id, 40) || `test-${crypto.randomUUID().slice(0, 6)}`,
              name: sanitizeStr(t?.name, 60),
              role: sanitizeStr(t?.role, 80),
              quote: sanitizeStr(t?.quote, 400),
              pair: sanitizeStr(t?.pair, 80),
            }))
            .filter((t) => t.name && t.quote)
        : cur.testimonials,
      gallery: Array.isArray(body?.gallery)
        ? body.gallery
            .slice(0, 12)
            .map((g) => ({
              id: sanitizeStr(g?.id, 40) || `gal-${crypto.randomUUID().slice(0, 6)}`,
              image: sanitizeImagePath(g?.image) || '/src/assets/images/shoe_phantom_neon_1795699382972.jpg',
              handle: sanitizeStr(g?.handle, 50),
              caption: sanitizeStr(g?.caption, 120),
            }))
            .filter((g) => g.image && g.caption)
        : cur.gallery,
      faqs: Array.isArray(body?.faqs)
        ? body.faqs
            .slice(0, 20)
            .map((f) => ({
              id: sanitizeStr(f?.id, 40) || `faq-${crypto.randomUUID().slice(0, 6)}`,
              q: sanitizeStr(f?.q, 200),
              a: sanitizeStr(f?.a, 600),
            }))
            .filter((f) => f.q && f.a)
        : cur.faqs,
    };

    db.siteContent = updated;
    saveDatabase(db);
    res.json({ siteContent: updated });
  });

  // ==================== ADMIN WHATSAPP SETTINGS & LOGS ====================
  app.get('/api/admin/whatsapp/settings', requireAdmin, (_req, res) => {
    const db = loadDatabase();
    res.json({
      settings: getPublicWhatsAppSettings(),
      logs: db.whatsappLogs,
    });
  });

  app.put('/api/admin/whatsapp/settings', requireAdmin, (req, res) => {
    const enabled = Boolean(req.body?.enabled);
    const businessPhoneNumber = sanitizeStr(req.body?.businessPhoneNumber, 30);
    const phoneNumberId = sanitizeStr(req.body?.phoneNumberId, 40);
    const businessAccountId = sanitizeStr(req.body?.businessAccountId, 40);
    const accessToken = typeof req.body?.accessToken === 'string' ? req.body.accessToken.trim().slice(0, 500) : '';
    const messagingMode = (['auto', 'text', 'template'].includes(req.body?.messagingMode)
      ? req.body.messagingMode
      : 'auto') as 'auto' | 'text' | 'template';
    const templateName = sanitizeStr(req.body?.templateName, 120);
    const templateLanguage = sanitizeStr(req.body?.templateLanguage, 20) || 'en_US';

    if (enabled) {
      const digitsPhone = businessPhoneNumber.replace(/[^\d]/g, '');
      const digitsPhoneId = phoneNumberId.replace(/[^\d]/g, '');
      const existingSettings = getPublicWhatsAppSettings();
      if (digitsPhone.length < 8) {
        res.status(400).json({ error: 'Please enter a valid WhatsApp Business phone number with country code.' });
        return;
      }
      if (digitsPhoneId.length < 5) {
        res.status(400).json({ error: 'Please enter a valid numeric WhatsApp Phone Number ID.' });
        return;
      }
      if (!accessToken && !existingSettings.hasAccessToken) {
        res.status(400).json({ error: 'Please provide your Meta WhatsApp Cloud API Access Token.' });
        return;
      }
    }

    const settings = updateWhatsAppConfig({
      enabled,
      businessPhoneNumber,
      phoneNumberId,
      businessAccountId,
      accessToken,
      messagingMode,
      templateName,
      templateLanguage,
    });

    res.json({ settings });
  });

  app.post('/api/admin/whatsapp/test', requireAdmin, async (req, res) => {
    const result = await sendTestWhatsAppMessage(getAppBaseUrl(req));
    const db = loadDatabase();
    res.status(result.ok ? 200 : 400).json({
      ...result,
      logs: db.whatsappLogs,
    });
  });

  app.post('/api/admin/orders/:id/whatsapp-retry', requireAdmin, async (req, res) => {
    const db = loadDatabase();
    const order = db.orders.find((o) => o.id === req.params.id);
    if (!order) {
      res.status(404).json({ error: 'Order not found' });
      return;
    }
    if (order.whatsappNotification?.status === 'sent') {
      res.status(409).json({ error: 'WhatsApp notification was already sent for this order.' });
      return;
    }
    const result = await sendOrderWhatsAppNotification(order.id, {
      appBaseUrl: getAppBaseUrl(req),
      allowRetry: true,
    });
    const updatedDb = loadDatabase();
    const updatedOrder = updatedDb.orders.find((o) => o.id === order.id);
    res.json({ result, order: updatedOrder, logs: updatedDb.whatsappLogs });
  });

  return app;
}
