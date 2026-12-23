import crypto from 'crypto';
import type {
  CartItem,
  Order,
  WhatsAppLogEntry,
  WhatsAppPublicSettings,
} from '../src/types.ts';
import { loadDatabase, saveDatabase, type StoredWhatsAppConfig } from './store.ts';

const META_GRAPH_BASE = 'https://graph.facebook.com/v21.0';
const inFlightOrderIds = new Set<string>();

export interface EffectiveWhatsAppConfig {
  enabled: boolean;
  businessPhoneNumber: string;
  phoneNumberId: string;
  businessAccountId: string;
  accessToken: string;
  messagingMode: 'auto' | 'text' | 'template';
  templateName: string;
  templateLanguage: string;
  envConfigured: boolean;
}

export function normalizePhoneDigits(phone: string): string {
  return phone.replace(/[^\d]/g, '');
}

export function maskSecret(token: string): string {
  if (!token) return '';
  if (token.length <= 8) return '••••••••';
  return `••••••••${token.slice(-4)}`;
}

export function deriveProductSku(productId: string, explicitSku?: string): string {
  if (explicitSku && explicitSku.trim()) return explicitSku.trim().toUpperCase();
  return `SZ-${productId.replace(/^prod-/, '').toUpperCase()}`;
}

export function getEffectiveWhatsAppConfig(): EffectiveWhatsAppConfig {
  const db = loadDatabase();
  const stored = db.whatsappConfig;

  const envEnabled = process.env.WHATSAPP_ENABLED === 'true';
  const envPhone = process.env.WHATSAPP_BUSINESS_PHONE_NUMBER?.trim() || '';
  const envPhoneId = process.env.WHATSAPP_PHONE_NUMBER_ID?.trim() || '';
  const envWabaId = process.env.WHATSAPP_BUSINESS_ACCOUNT_ID?.trim() || '';
  const envToken = process.env.WHATSAPP_ACCESS_TOKEN?.trim() || '';
  const envTemplate = process.env.WHATSAPP_TEMPLATE_NAME?.trim() || '';
  const envLang = process.env.WHATSAPP_TEMPLATE_LANG?.trim() || 'en_US';

  const envConfigured = Boolean(envPhone && envPhoneId && envToken);

  return {
    enabled: stored !== undefined ? stored.enabled : envEnabled,
    businessPhoneNumber: stored?.businessPhoneNumber?.trim() || envPhone,
    phoneNumberId: stored?.phoneNumberId?.trim() || envPhoneId,
    businessAccountId: stored?.businessAccountId?.trim() || envWabaId,
    accessToken: stored?.accessToken?.trim() || envToken,
    messagingMode: stored?.messagingMode || 'auto',
    templateName: stored?.templateName?.trim() || envTemplate,
    templateLanguage: stored?.templateLanguage?.trim() || envLang || 'en_US',
    envConfigured,
  };
}

export function getPublicWhatsAppSettings(): WhatsAppPublicSettings {
  const cfg = getEffectiveWhatsAppConfig();
  return {
    enabled: cfg.enabled,
    businessPhoneNumber: cfg.businessPhoneNumber,
    phoneNumberId: cfg.phoneNumberId,
    businessAccountId: cfg.businessAccountId,
    hasAccessToken: Boolean(cfg.accessToken),
    accessTokenMasked: maskSecret(cfg.accessToken),
    messagingMode: cfg.messagingMode,
    templateName: cfg.templateName,
    templateLanguage: cfg.templateLanguage,
    envConfigured: cfg.envConfigured,
  };
}

export function updateWhatsAppConfig(input: {
  enabled: boolean;
  businessPhoneNumber: string;
  phoneNumberId: string;
  businessAccountId: string;
  accessToken?: string;
  messagingMode: 'auto' | 'text' | 'template';
  templateName: string;
  templateLanguage: string;
}): WhatsAppPublicSettings {
  const db = loadDatabase();
  const existingToken = db.whatsappConfig?.accessToken || process.env.WHATSAPP_ACCESS_TOKEN?.trim() || '';
  const nextToken = input.accessToken && input.accessToken.trim() ? input.accessToken.trim() : existingToken;

  const updated: StoredWhatsAppConfig = {
    enabled: Boolean(input.enabled),
    businessPhoneNumber: normalizePhoneDigits(input.businessPhoneNumber),
    phoneNumberId: input.phoneNumberId.replace(/[^\d]/g, ''),
    businessAccountId: input.businessAccountId.replace(/[^\d]/g, ''),
    accessToken: nextToken,
    messagingMode: ['auto', 'text', 'template'].includes(input.messagingMode)
      ? input.messagingMode
      : 'auto',
    templateName: input.templateName.trim().slice(0, 120),
    templateLanguage: input.templateLanguage.trim().slice(0, 20) || 'en_US',
    updatedAt: new Date().toISOString(),
  };

  db.whatsappConfig = updated;
  saveDatabase(db);
  return getPublicWhatsAppSettings();
}

function resolvePublicImageUrl(imagePath: string, appBaseUrl?: string): string {
  if (!imagePath) return '';
  if (/^https?:\/\//i.test(imagePath)) return imagePath;
  const base = (appBaseUrl || process.env.APP_URL || '').trim().replace(/\/+$/, '');
  if (!base || base === 'MY_APP_URL') return '';
  const cleanPath = imagePath.startsWith('/') ? imagePath : `/${imagePath}`;
  return `${base}${cleanPath}`;
}

function formatProductBlock(item: CartItem, appBaseUrl?: string): string {
  const sku = deriveProductSku(item.productId, item.sku);
  const variation = `UK ${item.size}, ${item.color}`;
  const price = `$${item.price.toFixed(2)}`;
  const imageUrl = resolvePublicImageUrl(item.image, appBaseUrl);
  const lines = [
    item.name,
    `SKU: ${sku}`,
    `Quantity: ${item.quantity}`,
    `Price: ${price}`,
    `Variation: ${variation}`,
  ];
  if (imageUrl) {
    lines.push(`Image: ${imageUrl}`);
  }
  return lines.join('\n');
}

export function formatOrderWhatsAppMessage(order: Order, appBaseUrl?: string): string {
  const formattedDate = new Date(order.createdAt).toLocaleString('en-US', {
    year: 'numeric',
    month: 'short',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });

  const productsBlock = order.items
    .map((item) => formatProductBlock(item, appBaseUrl))
    .join('\n\n');

  const shippingDisplay = order.shippingFee === 0 ? 'Free' : `$${order.shippingFee.toFixed(2)}`;
  const discountDisplay =
    order.discountAmount > 0
      ? `-$${order.discountAmount.toFixed(2)}${order.couponCode ? ` (${order.couponCode})` : ''}`
      : '$0.00';

  const paymentDisplay = order.paymentReference
    ? `${order.paymentMethod} (${order.paymentReference})`
    : order.paymentMethod;

  return [
    '🛒 NEW WEBSITE ORDER',
    '',
    '━━━━━━━━━━━━━━━━ 📦 ORDER DETAILS ━━━━━━━━━━━━━━━━',
    '',
    `Order ID: #${order.orderNumber} Date: ${formattedDate}`,
    '',
    '👤 CUSTOMER DETAILS',
    '',
    `Name: ${order.customerName} Phone: ${order.customerPhone} Email: ${order.customerEmail}`,
    '',
    '📍 DELIVERY ADDRESS',
    '',
    `${order.shippingAddress} City: ${order.city} Postal Code: ${order.postalCode}`,
    '',
    '🛍️ PRODUCT DETAILS',
    '',
    productsBlock,
    '',
    '━━━━━━━━━━━━━━━━ 💰 PAYMENT SUMMARY ━━━━━━━━━━━━━━━━',
    '',
    `Subtotal: $${order.subtotal.toFixed(2)} Shipping: ${shippingDisplay} Discount: ${discountDisplay} TOTAL: $${order.total.toFixed(2)}`,
    '',
    `Payment Method: ${paymentDisplay} Order Status: ${order.status}`,
    '',
    '━━━━━━━━━━━━━━━━ Thank you! New order received from your website.',
  ].join('\n');
}

interface MetaGraphResponse {
  messages?: { id?: string }[];
  error?: {
    message?: string;
    type?: string;
    code?: number;
    error_subcode?: number;
    fbtrace_id?: string;
  };
}

async function callMetaMessagesApi(
  phoneNumberId: string,
  accessToken: string,
  payload: Record<string, unknown>
): Promise<{ ok: boolean; messageId?: string; error?: string; errorCode?: number }> {
  if (!/^\d{5,30}$/.test(phoneNumberId)) {
    return { ok: false, error: 'Invalid WhatsApp Phone Number ID format (numeric ID required).' };
  }

  const endpoint = `${META_GRAPH_BASE}/${phoneNumberId}/messages`;

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 12000);

  try {
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
      signal: controller.signal,
    });

    const data = (await response.json().catch(() => ({}))) as MetaGraphResponse;

    if (!response.ok || data.error) {
      const code = data.error?.code;
      const msg = data.error?.message || `Meta Graph API returned HTTP ${response.status}`;
      return { ok: false, error: msg, errorCode: code };
    }

    const messageId = data.messages?.[0]?.id;
    return { ok: true, messageId };
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Network error calling WhatsApp Cloud API';
    return { ok: false, error: msg };
  } finally {
    clearTimeout(timeout);
  }
}

function buildTemplatePayload(
  recipientDigits: string,
  templateName: string,
  templateLanguage: string,
  order?: Order
): Record<string, unknown> {
  if (!order || templateName === 'hello_world') {
    return {
      messaging_product: 'whatsapp',
      to: recipientDigits,
      type: 'template',
      template: {
        name: templateName,
        language: { code: templateLanguage || 'en_US' },
      },
    };
  }

  const productSummary = order.items
    .map(
      (i) =>
        `${i.name} (${deriveProductSku(i.productId, i.sku)}) x${i.quantity} [UK ${i.size}, ${i.color}]`
    )
    .join('; ')
    .slice(0, 900);

  return {
    messaging_product: 'whatsapp',
    to: recipientDigits,
    type: 'template',
    template: {
      name: templateName,
      language: { code: templateLanguage || 'en_US' },
      components: [
        {
          type: 'body',
          parameters: [
            { type: 'text', text: `#${order.orderNumber}` },
            { type: 'text', text: order.customerName },
            { type: 'text', text: order.customerPhone },
            { type: 'text', text: `${order.shippingAddress}, ${order.city} ${order.postalCode}` },
            { type: 'text', text: productSummary },
            { type: 'text', text: `$${order.total.toFixed(2)}` },
            { type: 'text', text: order.paymentMethod },
          ],
        },
      ],
    },
  };
}

function appendWhatsAppLog(entry: Omit<WhatsAppLogEntry, 'id' | 'createdAt'>): WhatsAppLogEntry {
  const db = loadDatabase();
  const full: WhatsAppLogEntry = {
    ...entry,
    id: `wlog-${crypto.randomUUID().slice(0, 8)}`,
    createdAt: new Date().toISOString(),
  };
  db.whatsappLogs.unshift(full);
  if (db.whatsappLogs.length > 100) {
    db.whatsappLogs = db.whatsappLogs.slice(0, 100);
  }
  saveDatabase(db);
  return full;
}

export async function sendOrderWhatsAppNotification(
  orderId: string,
  options: { appBaseUrl?: string; allowRetry?: boolean } = {}
): Promise<{
  status: 'sent' | 'failed' | 'skipped';
  messageId?: string;
  error?: string;
}> {
  if (inFlightOrderIds.has(orderId)) {
    return { status: 'skipped', error: 'Notification already in progress for this order.' };
  }
  inFlightOrderIds.add(orderId);

  try {
    const db = loadDatabase();
    const order = db.orders.find((o) => o.id === orderId);
    if (!order) {
      return { status: 'failed', error: 'Order not found.' };
    }

    // Strict duplicate notification prevention
    if (order.whatsappNotification?.status === 'sent') {
      return {
        status: 'skipped',
        messageId: order.whatsappNotification.messageId,
        error: 'Duplicate prevented: WhatsApp notification was already sent for this order.',
      };
    }

    const cfg = getEffectiveWhatsAppConfig();
    const recipient = normalizePhoneDigits(cfg.businessPhoneNumber);
    const messageBody = formatOrderWhatsAppMessage(order, options.appBaseUrl);

    if (!cfg.enabled) {
      const attempts = (order.whatsappNotification?.attempts ?? 0) + 1;
      order.whatsappNotification = {
        status: 'skipped',
        attempts,
        lastAttemptAt: new Date().toISOString(),
        error: 'WhatsApp order notifications are currently disabled in Admin Settings.',
      };
      saveDatabase(db);
      appendWhatsAppLog({
        orderId: order.id,
        orderNumber: order.orderNumber,
        type: 'order',
        recipient: recipient || 'Not configured',
        mode: 'text',
        status: 'skipped',
        error: order.whatsappNotification.error,
        preview: messageBody,
      });
      return { status: 'skipped', error: order.whatsappNotification.error };
    }

    if (!recipient || !cfg.phoneNumberId || !cfg.accessToken) {
      const attempts = (order.whatsappNotification?.attempts ?? 0) + 1;
      const errMsg =
        'WhatsApp Cloud API credentials are incomplete (Business Phone Number, Phone Number ID, or Access Token missing).';
      order.whatsappNotification = {
        status: 'failed',
        attempts,
        lastAttemptAt: new Date().toISOString(),
        error: errMsg,
      };
      saveDatabase(db);
      appendWhatsAppLog({
        orderId: order.id,
        orderNumber: order.orderNumber,
        type: 'order',
        recipient: recipient || 'Missing',
        mode: 'text',
        status: 'failed',
        error: errMsg,
        preview: messageBody,
      });
      return { status: 'failed', error: errMsg };
    }

    let usedMode: 'text' | 'template' = cfg.messagingMode === 'template' ? 'template' : 'text';
    let result: { ok: boolean; messageId?: string; error?: string; errorCode?: number };

    if (cfg.messagingMode === 'template' && cfg.templateName) {
      const templatePayload = buildTemplatePayload(
        recipient,
        cfg.templateName,
        cfg.templateLanguage,
        order
      );
      result = await callMetaMessagesApi(cfg.phoneNumberId, cfg.accessToken, templatePayload);
    } else {
      const textPayload = {
        messaging_product: 'whatsapp',
        recipient_type: 'individual',
        to: recipient,
        type: 'text',
        text: {
          preview_url: false,
          body: messageBody,
        },
      };
      result = await callMetaMessagesApi(cfg.phoneNumberId, cfg.accessToken, textPayload);

      // Meta error 131047 / 131026 = outside 24h customer service window; auto-fallback to approved template if configured
      if (
        !result.ok &&
        cfg.messagingMode === 'auto' &&
        cfg.templateName &&
        (result.errorCode === 131047 || result.errorCode === 131026)
      ) {
        usedMode = 'template';
        const templatePayload = buildTemplatePayload(
          recipient,
          cfg.templateName,
          cfg.templateLanguage,
          order
        );
        result = await callMetaMessagesApi(cfg.phoneNumberId, cfg.accessToken, templatePayload);
      }
    }

    const latestDb = loadDatabase();
    const latestOrder = latestDb.orders.find((o) => o.id === orderId);
    const attempts = (latestOrder?.whatsappNotification?.attempts ?? 0) + 1;

    if (result.ok) {
      if (latestOrder) {
        latestOrder.whatsappNotification = {
          status: 'sent',
          messageId: result.messageId,
          mode: usedMode,
          attempts,
          lastAttemptAt: new Date().toISOString(),
        };
        saveDatabase(latestDb);
      }
      appendWhatsAppLog({
        orderId: order.id,
        orderNumber: order.orderNumber,
        type: 'order',
        recipient,
        mode: usedMode,
        status: 'sent',
        messageId: result.messageId,
        preview: messageBody,
      });
      return { status: 'sent', messageId: result.messageId };
    }

    if (latestOrder) {
      latestOrder.whatsappNotification = {
        status: 'failed',
        mode: usedMode,
        attempts,
        lastAttemptAt: new Date().toISOString(),
        error: result.error,
      };
      saveDatabase(latestDb);
    }
    appendWhatsAppLog({
      orderId: order.id,
      orderNumber: order.orderNumber,
      type: 'order',
      recipient,
      mode: usedMode,
      status: 'failed',
      error: result.error,
      preview: messageBody,
    });
    return { status: 'failed', error: result.error };
  } finally {
    inFlightOrderIds.delete(orderId);
  }
}

export async function sendTestWhatsAppMessage(appBaseUrl?: string): Promise<{
  ok: boolean;
  messageId?: string;
  mode: 'text' | 'template';
  recipient: string;
  preview: string;
  error?: string;
}> {
  const cfg = getEffectiveWhatsAppConfig();
  const recipient = normalizePhoneDigits(cfg.businessPhoneNumber);

  const sampleOrder: Order = {
    id: 'test-order',
    orderNumber: 'SZ-TEST-0001',
    customerName: 'STEPZONE Test Customer',
    customerEmail: 'test@stepzone.store',
    customerPhone: '+92 300 0000000',
    shippingAddress: '42-B Gulberg III, Main Boulevard',
    city: 'Lahore',
    postalCode: '54660',
    items: [
      {
        productId: 'prod-phantom-x',
        sku: 'SZ-PHANTOM-X',
        name: 'Aether-X Phantom Neon',
        brand: 'STEPZONE LAB',
        image: '/src/assets/images/shoe_phantom_neon_1795699382972.jpg',
        size: 9,
        color: 'Ultraviolet Pink',
        price: 189,
        quantity: 1,
      },
    ],
    subtotal: 189,
    discountAmount: 0,
    shippingFee: 0,
    total: 189,
    paymentMethod: 'COD',
    paymentStatus: 'COD Due',
    status: 'Pending',
    createdAt: new Date().toISOString(),
  };

  const preview = formatOrderWhatsAppMessage(sampleOrder, appBaseUrl);

  if (!recipient || !cfg.phoneNumberId || !cfg.accessToken) {
    const err =
      'Please configure WhatsApp Business Phone Number, Phone Number ID, and Cloud API Access Token first.';
    appendWhatsAppLog({
      type: 'test',
      recipient: recipient || 'Missing',
      mode: 'text',
      status: 'failed',
      error: err,
      preview,
    });
    return { ok: false, mode: 'text', recipient, preview, error: err };
  }

  let usedMode: 'text' | 'template' = cfg.messagingMode === 'template' ? 'template' : 'text';
  let result: { ok: boolean; messageId?: string; error?: string; errorCode?: number };

  if (cfg.messagingMode === 'template' && cfg.templateName) {
    const payload = buildTemplatePayload(
      recipient,
      cfg.templateName,
      cfg.templateLanguage,
      cfg.templateName === 'hello_world' ? undefined : sampleOrder
    );
    result = await callMetaMessagesApi(cfg.phoneNumberId, cfg.accessToken, payload);
  } else {
    result = await callMetaMessagesApi(cfg.phoneNumberId, cfg.accessToken, {
      messaging_product: 'whatsapp',
      recipient_type: 'individual',
      to: recipient,
      type: 'text',
      text: {
        preview_url: false,
        body: preview,
      },
    });

    if (
      !result.ok &&
      cfg.messagingMode === 'auto' &&
      cfg.templateName &&
      (result.errorCode === 131047 || result.errorCode === 131026)
    ) {
      usedMode = 'template';
      const payload = buildTemplatePayload(
        recipient,
        cfg.templateName,
        cfg.templateLanguage,
        cfg.templateName === 'hello_world' ? undefined : sampleOrder
      );
      result = await callMetaMessagesApi(cfg.phoneNumberId, cfg.accessToken, payload);
    }
  }

  appendWhatsAppLog({
    type: 'test',
    orderNumber: 'SZ-TEST-0001',
    recipient,
    mode: usedMode,
    status: result.ok ? 'sent' : 'failed',
    messageId: result.messageId,
    error: result.error,
    preview,
  });

  return {
    ok: result.ok,
    messageId: result.messageId,
    mode: usedMode,
    recipient,
    preview,
    error: result.error,
  };
}
