import crypto from 'crypto';
import dotenv from 'dotenv';
import express, { type NextFunction, type Request, type Response } from 'express';
import fs from 'fs';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import type { Order, OrderStatus, PaymentMethod, Product, PublicUser } from './src/types.ts';
import {
  COUPONS,
  computeSalesReport,
  hashPassword,
  loadDatabase,
  saveDatabase,
  verifyPassword,
} from './server/store.ts';

dotenv.config();

const PORT = 3000;
const SESSION_SECRET = process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex');
const UPLOADS_DIR = path.resolve(process.cwd(), 'public', 'uploads');

if (!fs.existsSync(UPLOADS_DIR)) {
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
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
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(body).digest('base64url');
  return `${body}.${sig}`;
}

function verifyToken(token: string): TokenPayload | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [body, sig] = parts;
  const expectedSig = crypto.createHmac('sha256', SESSION_SECRET).update(body).digest('base64url');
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

function requireAuth(req: AuthedRequest, res: Response, next: NextFunction) {
  const user = extractBearer(req);
  if (!user) {
    res.status(401).json({ error: 'Authentication required' });
    return;
  }
  req.user = user;
  next();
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
  if (!trimmed || trimmed.length > 500) return null;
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
  let subtotal = 0;

  for (const raw of items) {
    const prod = productMap.get(raw.productId);
    if (!prod) continue;
    const qty = Math.max(1, Math.min(20, Math.floor(Number(raw.quantity) || 1)));
    const size = Number(raw.size) || prod.sizes[0] || 8;
    const color = sanitizeStr(raw.color, 40) || prod.colors[0]?.name || 'Standard';
    subtotal += prod.price * qty;
    normalizedItems.push({
      productId: prod.id,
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
  if (code && COUPONS[code]) {
    validCoupon = code;
    const rule = COUPONS[code];
    discountAmount =
      rule.type === 'percent' ? (subtotal * rule.value) / 100 : Math.min(subtotal, rule.value);
  }

  const discountedSubtotal = Math.max(0, subtotal - discountAmount);
  const shippingFee = discountedSubtotal >= 150 || discountedSubtotal === 0 ? 0 : 12;
  const total = Number((discountedSubtotal + shippingFee).toFixed(2));

  return {
    normalizedItems,
    subtotal: Number(subtotal.toFixed(2)),
    discountAmount: Number(discountAmount.toFixed(2)),
    couponCode: validCoupon,
    shippingFee,
    total,
  };
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '4mb' }));
  app.use('/uploads', express.static(UPLOADS_DIR));

  // Health & config status
  app.get('/api/health', (_req, res) => {
    const db = loadDatabase();
    const envPasscodeSet = Boolean(process.env.ADMIN_PASSCODE && process.env.ADMIN_PASSCODE.trim().length > 0);
    res.json({
      ok: true,
      adminConfigured: envPasscodeSet || Boolean(db.adminCredential),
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
    const coupon = COUPONS[code];
    if (!coupon) {
      res.status(404).json({ error: 'Invalid promo code. Try STEP10, NEON20, or STYLE15.' });
      return;
    }
    res.json({ code, ...coupon });
  });

  // Customer Auth
  app.post('/api/auth/register', (req, res) => {
    const name = sanitizeStr(req.body?.name, 80);
    const email = sanitizeStr(req.body?.email, 120).toLowerCase();
    const phone = sanitizeStr(req.body?.phone, 30);
    const password = typeof req.body?.password === 'string' ? req.body.password : '';

    if (!name || !email || !email.includes('@') || password.length < 6) {
      res.status(400).json({ error: 'Valid name, email, and password (6+ chars) are required' });
      return;
    }

    const db = loadDatabase();
    if (db.users.some((u) => u.email.toLowerCase() === email)) {
      res.status(409).json({ error: 'An account with this email already exists' });
      return;
    }

    const { hash, salt } = hashPassword(password);
    const newUser = {
      id: `usr-${crypto.randomUUID().slice(0, 8)}`,
      name,
      email,
      phone,
      role: 'customer' as const,
      passwordHash: hash,
      salt,
      createdAt: new Date().toISOString(),
    };
    db.users.push(newUser);
    saveDatabase(db);

    const publicUser: PublicUser = {
      id: newUser.id,
      name: newUser.name,
      email: newUser.email,
      phone: newUser.phone,
      role: newUser.role,
      createdAt: newUser.createdAt,
    };
    const token = signToken({
      userId: newUser.id,
      email: newUser.email,
      name: newUser.name,
      role: 'customer',
    });
    res.status(201).json({ user: publicUser, token });
  });

  app.post('/api/auth/login', (req, res) => {
    const email = sanitizeStr(req.body?.email, 120).toLowerCase();
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    if (!email || !password) {
      res.status(400).json({ error: 'Email and password are required' });
      return;
    }
    const db = loadDatabase();
    const user = db.users.find((u) => u.email.toLowerCase() === email);
    if (!user || !verifyPassword(password, user.passwordHash, user.salt)) {
      res.status(401).json({ error: 'Invalid email or password' });
      return;
    }
    const publicUser: PublicUser = {
      id: user.id,
      name: user.name,
      email: user.email,
      phone: user.phone,
      role: user.role,
      createdAt: user.createdAt,
    };
    const token = signToken({
      userId: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
    });
    res.json({ user: publicUser, token });
  });

  app.get('/api/auth/me', requireAuth, (req: AuthedRequest, res) => {
    const payload = req.user!;
    if (payload.role === 'admin') {
      res.json({
        user: {
          id: payload.userId,
          name: payload.name,
          email: payload.email,
          role: 'admin',
          createdAt: new Date().toISOString(),
        },
      });
      return;
    }
    const db = loadDatabase();
    const found = db.users.find((u) => u.id === payload.userId);
    if (!found) {
      res.status(404).json({ error: 'User not found' });
      return;
    }
    res.json({
      user: {
        id: found.id,
        name: found.name,
        email: found.email,
        phone: found.phone,
        role: found.role,
        createdAt: found.createdAt,
      },
    });
  });

  // Admin First-Run Bootstrap & Admin Login
  app.post('/api/admin/bootstrap', (req, res) => {
    const envPasscode = process.env.ADMIN_PASSCODE?.trim();
    if (envPasscode) {
      res.status(403).json({ error: 'Admin passcode is managed by environment configuration.' });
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
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    if (!password) {
      res.status(400).json({ error: 'Passcode is required' });
      return;
    }
    const envPasscode = process.env.ADMIN_PASSCODE?.trim();
    const db = loadDatabase();

    if (envPasscode) {
      const a = Buffer.from(password);
      const b = Buffer.from(envPasscode);
      if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
        res.status(401).json({ error: 'Invalid admin passcode' });
        return;
      }
      const token = signToken({
        userId: 'admin-owner',
        email: 'owner@stepzone.store',
        name: 'STEPZONE Owner',
        role: 'admin',
      });
      res.json({
        user: {
          id: 'admin-owner',
          name: 'STEPZONE Owner',
          email: 'owner@stepzone.store',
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

    if (!verifyPassword(password, db.adminCredential.passwordHash, db.adminCredential.salt)) {
      res.status(401).json({ error: 'Invalid admin password' });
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
  app.post('/api/orders', (req, res) => {
    const authed = extractBearer(req);
    const customerName = sanitizeStr(req.body?.customerName, 100);
    const customerEmail = sanitizeStr(req.body?.customerEmail, 120).toLowerCase();
    const customerPhone = sanitizeStr(req.body?.customerPhone, 30);
    const shippingAddress = sanitizeStr(req.body?.shippingAddress, 240);
    const city = sanitizeStr(req.body?.city, 80);
    const postalCode = sanitizeStr(req.body?.postalCode, 20);
    const paymentMethod = req.body?.paymentMethod as PaymentMethod;
    const walletNumber = sanitizeStr(req.body?.walletNumber, 30);
    const couponCode = sanitizeStr(req.body?.couponCode, 30);
    const rawItems = Array.isArray(req.body?.items) ? req.body.items : [];

    if (!customerName || !customerEmail || !customerPhone || !shippingAddress || !city || !postalCode) {
      res.status(400).json({ error: 'Please complete all shipping address fields.' });
      return;
    }
    if (!['COD', 'JazzCash', 'Easypaisa'].includes(paymentMethod)) {
      res.status(400).json({ error: 'Unsupported payment method selected.' });
      return;
    }
    if ((paymentMethod === 'JazzCash' || paymentMethod === 'Easypaisa') && walletNumber.length < 7) {
      res.status(400).json({ error: `Please enter a valid ${paymentMethod} mobile account number.` });
      return;
    }

    const calculated = computeOrderAmounts(rawItems, couponCode);
    if (calculated.normalizedItems.length === 0) {
      res.status(400).json({ error: 'Your cart has no valid products.' });
      return;
    }

    const db = loadDatabase();
    const orderNumber = `SZ-2026-${1044 + db.orders.length}`;
    const paymentReference =
      paymentMethod === 'COD'
        ? undefined
        : `${paymentMethod === 'JazzCash' ? 'JC' : 'EP'}-${Math.floor(10000000 + Math.random() * 89999999)}`;

    const newOrder: Order = {
      id: `ord-${crypto.randomUUID().slice(0, 8)}`,
      orderNumber,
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
      paymentReference,
      paymentStatus: paymentMethod === 'COD' ? 'COD Due' : 'Paid',
      status: 'Pending',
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

    res.status(201).json({ order: newOrder });
  });

  app.get('/api/my-orders', requireAuth, (req: AuthedRequest, res) => {
    const db = loadDatabase();
    const email = req.user!.email.toLowerCase();
    const orders = db.orders.filter(
      (o) => o.userId === req.user!.userId || o.customerEmail.toLowerCase() === email
    );
    res.json({ orders });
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
      { id: string; name: string; email: string; phone?: string; createdAt: string; orderCount: number; totalSpent: number }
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
    });
  });

  // Admin Image Upload (base64 data URI -> local public/uploads file with path confinement)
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
    const filename = `shoe_${crypto.randomUUID().slice(0, 12)}.${ext}`;
    const targetPath = path.resolve(UPLOADS_DIR, filename);
    if (!targetPath.startsWith(UPLOADS_DIR + path.sep)) {
      res.status(400).json({ error: 'Invalid upload path.' });
      return;
    }
    fs.writeFileSync(targetPath, buffer);
    res.status(201).json({ url: `/uploads/${filename}` });
  });

  app.post('/api/admin/products', requireAdmin, (req, res) => {
    const name = sanitizeStr(req.body?.name, 100);
    const brand = sanitizeStr(req.body?.brand, 60) || 'STEPZONE';
    const category = sanitizeStr(req.body?.category, 60) || 'Sneakers';
    const audience = (['Men', 'Women', 'Kids', 'Unisex'].includes(req.body?.audience)
      ? req.body.audience
      : 'Unisex') as Product['audience'];
    const originalPrice = Math.max(1, Number(req.body?.originalPrice) || 199);
    const price = Math.max(1, Math.min(originalPrice, Number(req.body?.price) || originalPrice));
    const description = sanitizeStr(req.body?.description, 800) || 'Crafted for modern performance and comfort.';
    const stock = Math.max(0, Math.floor(Number(req.body?.stock) || 20));
    const rawImages = Array.isArray(req.body?.images) ? req.body.images : [];
    const images = rawImages.map(sanitizeImagePath).filter((x: string | null): x is string => Boolean(x));
    const sizes = Array.isArray(req.body?.sizes)
      ? req.body.sizes.map(Number).filter((n: number) => n >= 4 && n <= 14)
      : [6, 7, 8, 9, 10, 11];
    const colors =
      Array.isArray(req.body?.colors) && req.body.colors.length > 0
        ? req.body.colors.slice(0, 5).map((c: { name?: string; hex?: string }) => ({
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
      name,
      brand,
      category,
      audience,
      originalPrice,
      price,
      rating: 4.8,
      reviewCount: 0,
      description,
      specs: Array.isArray(req.body?.specs)
        ? req.body.specs.slice(0, 5).map((s: unknown) => sanitizeStr(s, 100)).filter(Boolean)
        : ['Engineered breathable upper', 'Responsive cushioned midsole'],
      sizes: sizes.length > 0 ? sizes : [6, 7, 8, 9, 10, 11],
      colors,
      images,
      stock,
      popularity: 85,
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
    const description = sanitizeStr(req.body?.description, 800) || existing.description;

    let images = existing.images;
    if (Array.isArray(req.body?.images)) {
      const cleaned = req.body.images.map(sanitizeImagePath).filter((x: string | null): x is string => Boolean(x));
      if (cleaned.length > 0) images = cleaned;
    }

    const updated: Product = {
      ...existing,
      name,
      brand,
      category,
      audience,
      originalPrice,
      price,
      stock,
      description,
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

  app.delete('/api/admin/categories/:id', requireAdmin, (req, res) => {
    const db = loadDatabase();
    db.categories = db.categories.filter((c) => c.id !== req.params.id);
    saveDatabase(db);
    res.json({ deleted: true });
  });

  // Order status update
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

  // Vite middleware or Static Dist
  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.resolve(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`STEPZONE server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
