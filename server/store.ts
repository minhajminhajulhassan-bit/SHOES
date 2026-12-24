import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import type {
  CategoryItem,
  ContactSubmission,
  Coupon,
  NewsletterSubscriber,
  Order,
  OrderStatus,
  Product,
  Review,
  SiteContent,
  WhatsAppLogEntry,
} from '../src/types.ts';

export type { ContactSubmission, NewsletterSubscriber };

export interface StoredUser {
  id: string;
  name: string;
  email: string;
  phone?: string;
  role: 'customer' | 'admin';
  passwordHash: string;
  salt: string;
  createdAt: string;
}

export interface StoredWhatsAppConfig {
  enabled: boolean;
  businessPhoneNumber: string;
  phoneNumberId: string;
  businessAccountId: string;
  accessToken: string;
  messagingMode: 'auto' | 'text' | 'template';
  templateName: string;
  templateLanguage: string;
  updatedAt?: string;
}

export interface DatabaseSchema {
  products: Product[];
  categories: CategoryItem[];
  reviews: Review[];
  orders: Order[];
  users: StoredUser[];
  coupons: Coupon[];
  siteContent: SiteContent;
  adminCredential?: {
    passwordHash: string;
    salt: string;
    email: string;
    updatedAt: string;
  };
  whatsappConfig?: StoredWhatsAppConfig;
  whatsappLogs: WhatsAppLogEntry[];
  newsletter: NewsletterSubscriber[];
  contacts: ContactSubmission[];
}

export const IS_VERCEL = process.env.VERCEL === '1' || Boolean(process.env.VERCEL_ENV);

const DATA_DIR = IS_VERCEL
  ? path.resolve('/tmp', 'stepzone-data')
  : path.resolve(process.cwd(), 'data');
const DB_FILE = path.resolve(DATA_DIR, 'stepzone-db.json');

let memoryDbCache: DatabaseSchema | null = null;

export const COUPONS: Record<string, { type: 'percent' | 'flat'; value: number; label: string }> = {
  STEP10: { type: 'percent', value: 10, label: '10% Off First Order' },
  NEON20: { type: 'percent', value: 20, label: '20% Neon Drop Exclusive' },
  STYLE15: { type: 'percent', value: 15, label: '15% Member Discount' },
};

export const SEED_COUPONS: Coupon[] = [
  { code: 'STEP10', type: 'percent', value: 10, label: '10% Off First Order', active: true },
  { code: 'NEON20', type: 'percent', value: 20, label: '20% Neon Drop Exclusive', active: true },
  { code: 'STYLE15', type: 'percent', value: 15, label: '15% Member Discount', active: true },
];

export const DEFAULT_SITE_CONTENT: SiteContent = {
  brandTagline: 'Step Into Your Style.',
  heroEyebrow: 'STEPZONE Flagship Showcase',
  heroTitlePrefix: 'Step Into',
  heroTitleAccent: 'Your Style.',
  heroSubtitle:
    'Precision-crafted silhouettes, translucent energy soles, and limited-run drops engineered for city motion.',
  bannerEyebrow: 'Limited Season Offer',
  bannerTitle: 'Unlock 20% Off Neon Collection Drops',
  bannerDescription:
    'Apply promo code NEON20 at checkout plus complimentary express delivery on orders over $150.',
  bannerCode: 'NEON20',
  aboutEyebrow: 'About STEPZONE',
  aboutTitle: 'Engineered for Motion. Built for Presence.',
  aboutDescription:
    'STEPZONE bridges biomechanics with bold nocturnal design. Every silhouette is tested for energy return, breathable structure, and street-ready durability—from sub-3 marathon plates to hand-burnished formal calfskin.',
  aboutImage: '/src/assets/images/banner_campaign_drop_1795699387711.jpg',
  aboutStats: [
    { value: '48h', label: 'Express Dispatch' },
    { value: '30-Day', label: 'Free Size Exchange' },
    { value: '4.9★', label: 'Verified Rating' },
  ],
  instagramHandle: '@STEPZONE.OFFICIAL',
  contactEmail: 'care@stepzone.store',
  contactPhone: '+92 300 8451200',
  contactAddress: 'Gulberg Flagship, LHR',
  footerTagline:
    'Step Into Your Style. Premium performance footwear, sculptural sneakers, and tailored leather silhouettes.',
  testimonials: [
    {
      id: 'test-1',
      name: 'Zainab Tariq',
      role: 'Half-Marathon Pacer · Lahore Track Club',
      quote:
        'Before switching to Carb-X 01, long tempo sessions left my calves drained. The carbon propulsion plate feels effortless past kilometer 16.',
      pair: 'Carb-X 01 Cobalt Velocity',
    },
    {
      id: 'test-2',
      name: 'Hamza Raza',
      role: 'Creative Director · Studio Kinetix',
      quote:
        'The Aether-X Phantom Neon turns heads on every evening shoot. Translucent midsole glow paired with genuine marathon-grade comfort.',
      pair: 'Aether-X Phantom Neon',
    },
    {
      id: 'test-3',
      name: 'Maya Lin',
      role: 'Footwear Archivist · Urban Collector',
      quote:
        'Packaging, stitching precision, and true UK sizing accuracy put STEPZONE right alongside international flagship houses.',
      pair: 'NB-01 Midnight Iridescent',
    },
  ],
  gallery: [
    {
      id: 'gal-1',
      image: '/src/assets/images/shoe_phantom_neon_1795699382972.jpg',
      handle: '@stepzone.lab',
      caption: 'Aether-X ultraviolet sole study',
    },
    {
      id: 'gal-2',
      image: '/src/assets/images/shoe_crimson_air_1795699384074.jpg',
      handle: '@nightshift.kicks',
      caption: 'NB-01 Midnight Iridescent on concrete',
    },
    {
      id: 'gal-3',
      image: '/src/assets/images/shoe_womens_lumina_1795699387048.jpg',
      handle: '@velora.studio',
      caption: 'Lumina Wave lilac edition',
    },
    {
      id: 'gal-4',
      image: '/src/assets/images/shoe_cobalt_sprint_1795699383053.jpg',
      handle: '@aether.run',
      caption: 'Carbon-plate morning tempo miles',
    },
  ],
  faqs: [
    {
      id: 'faq-1',
      q: 'How accurate are STEPZONE UK sizes?',
      a: 'All STEPZONE models follow true-to-size standard UK sizing (UK 6 through UK 11). For wide feet on carbon-plate runners, we recommend ordering half or one size up if you prefer extra toe-box room.',
    },
    {
      id: 'faq-2',
      q: 'Which payment methods do you support?',
      a: 'You can pay via Cash on Delivery (COD) nationwide, JazzCash mobile wallet, or Easypaisa mobile account. Express shipping is complimentary on all orders over $150.',
    },
    {
      id: 'faq-3',
      q: 'What is your return & size-exchange policy?',
      a: 'Every unworn pair in original packaging qualifies for a 30-day complimentary size exchange or full refund.',
    },
    {
      id: 'faq-4',
      q: 'How fast is order dispatch and tracking?',
      a: 'Orders placed before 4 PM dispatch the same business day with instant SMS and email tracking updates.',
    },
  ],
};

const SEED_CATEGORIES: CategoryItem[] = [
  {
    id: 'cat-mens',
    name: "Men's Shoes",
    subtitle: 'Engineered silhouettes & tailored street classics',
    image: '/src/assets/images/shoe_phantom_neon_1795699382972.jpg',
    filterType: 'audience',
    filterValue: 'Men',
  },
  {
    id: 'cat-womens',
    name: "Women's Shoes",
    subtitle: 'Sculpted comfort meets runway proportions',
    image: '/src/assets/images/shoe_womens_lumina_1795699387048.jpg',
    filterType: 'audience',
    filterValue: 'Women',
  },
  {
    id: 'cat-sneakers',
    name: 'Sneakers',
    subtitle: 'Limited drops, archival leather & bold soles',
    image: '/src/assets/images/shoe_crimson_air_1795699384074.jpg',
    filterType: 'category',
    filterValue: 'Sneakers',
  },
  {
    id: 'cat-sports',
    name: 'Sports Shoes',
    subtitle: 'Multi-directional grip & explosive court stability',
    image: '/src/assets/images/shoe_apex_trail_1795699386421.jpg',
    filterType: 'category',
    filterValue: 'Sports Shoes',
  },
  {
    id: 'cat-running',
    name: 'Running Shoes',
    subtitle: 'Carbon-plated propulsion & nitrogen foam',
    image: '/src/assets/images/shoe_cobalt_sprint_1795699383053.jpg',
    filterType: 'category',
    filterValue: 'Running Shoes',
  },
  {
    id: 'cat-casual',
    name: 'Casual Shoes',
    subtitle: 'Minimalist full-grain leather for everyday rotation',
    image: '/src/assets/images/shoe_arctic_drift_1795699384413.jpg',
    filterType: 'category',
    filterValue: 'Casual Shoes',
  },
  {
    id: 'cat-formal',
    name: 'Formal Shoes',
    subtitle: 'Hand-burnished calfskin with modern lugged comfort',
    image: '/src/assets/images/shoe_velvet_formal_1795699389787.jpg',
    filterType: 'category',
    filterValue: 'Formal Shoes',
  },
  {
    id: 'cat-kids',
    name: 'Kids Shoes',
    subtitle: 'Featherlight cushioning built for nonstop play',
    image: '/src/assets/images/shoe_kids_spark_1795699386647.jpg',
    filterType: 'audience',
    filterValue: 'Kids',
  },
];

const SEED_PRODUCTS: Product[] = [
  {
    id: 'prod-phantom-x',
    name: 'Aether-X Phantom Neon',
    brand: 'STEPZONE LAB',
    category: 'Running Shoes',
    audience: 'Men',
    originalPrice: 240,
    price: 189,
    rating: 4.9,
    reviewCount: 148,
    description:
      'Flagship dual-chamber translucent midsole infused with nitrogen-charged elastomer. Built with breathable 3D engineered obsidian knit and reflective heel lockdown cage.',
    specs: ['Dual-density translucent energy pods', '245g featherweight knit upper', 'High-abrasion carbon rubber outsole'],
    sizes: [6, 7, 8, 9, 10, 11],
    colors: [
      { name: 'Ultraviolet Pink', hex: '#A855F7' },
      { name: 'Obsidian Core', hex: '#18181B' },
      { name: 'Electric Blue', hex: '#3B82F6' },
    ],
    images: [
      '/src/assets/images/shoe_phantom_neon_1795699382972.jpg',
      '/src/assets/images/shoe_cobalt_sprint_1795699383053.jpg',
      '/src/assets/images/banner_campaign_drop_1795699387711.jpg',
    ],
    stock: 28,
    popularity: 99,
    isFeatured: true,
    isNewArrival: true,
    isBestSeller: true,
    isTrending: true,
    createdAt: '2026-11-18T10:00:00Z',
  },
  {
    id: 'prod-cobalt-sprint',
    name: 'Carb-X 01 Cobalt Velocity',
    brand: 'AETHER SPORT',
    category: 'Running Shoes',
    audience: 'Men',
    originalPrice: 260,
    price: 215,
    rating: 4.8,
    reviewCount: 112,
    description:
      'Engineered with a full-length forked carbon fiber propulsion plate sandwiched between dual EVA Elite foam layers for sub-3 marathon responsiveness.',
    specs: ['Full-length Propel-Plate 01 carbon fiber', 'Micro-perforated engineered mesh', '8mm heel-to-toe drop'],
    sizes: [6, 7, 8, 9, 10, 11],
    colors: [
      { name: 'Cobalt Carbon', hex: '#2563EB' },
      { name: 'Graphite Slate', hex: '#3F3F46' },
    ],
    images: [
      '/src/assets/images/shoe_cobalt_sprint_1795699383053.jpg',
      '/src/assets/images/shoe_phantom_neon_1795699382972.jpg',
    ],
    stock: 19,
    popularity: 95,
    isFeatured: true,
    isNewArrival: true,
    isBestSeller: true,
    isTrending: false,
    createdAt: '2026-11-20T08:30:00Z',
  },
  {
    id: 'prod-crimson-air',
    name: 'NB-01 Midnight Iridescent',
    brand: 'NOCTURNE',
    category: 'Sneakers',
    audience: 'Unisex',
    originalPrice: 220,
    price: 175,
    rating: 4.9,
    reviewCount: 204,
    description:
      'High-cut street icon crafted in full-grain tumbled leather with metallic magenta-violet collar panels and a stitched cupsole built for all-night city movement.',
    specs: ['Full-grain tumbled pebble leather', 'Padded ergonomic ankle collar', 'Translucent iced traction tread'],
    sizes: [6, 7, 8, 9, 10, 11],
    colors: [
      { name: 'Magenta Eclipse', hex: '#EC4899' },
      { name: 'Midnight Noir', hex: '#09090B' },
    ],
    images: [
      '/src/assets/images/shoe_crimson_air_1795699384074.jpg',
      '/src/assets/images/shoe_phantom_neon_1795699382972.jpg',
    ],
    stock: 14,
    popularity: 98,
    isFeatured: true,
    isNewArrival: false,
    isBestSeller: true,
    isTrending: true,
    createdAt: '2026-11-12T12:00:00Z',
  },
  {
    id: 'prod-womens-lumina',
    name: 'Aethel Lumina Wave',
    brand: 'VELORA STUDIO',
    category: 'Sneakers',
    audience: 'Women',
    originalPrice: 195,
    price: 159,
    rating: 4.8,
    reviewCount: 96,
    description:
      'Sculpted architectural runner blending lilac mist mesh, rose-pearl leather overlays, and a contoured wave midsole that elevates daily styling with zero bulk.',
    specs: ['Contoured wave-cushion platform', 'Breathable lilac technical mesh', 'Memory-foam anatomical footbed'],
    sizes: [6, 7, 8, 9, 10],
    colors: [
      { name: 'Lilac Rose', hex: '#C084FC' },
      { name: 'Pearl Cream', hex: '#E4E4E7' },
    ],
    images: [
      '/src/assets/images/shoe_womens_lumina_1795699387048.jpg',
      '/src/assets/images/shoe_arctic_drift_1795699384413.jpg',
    ],
    stock: 32,
    popularity: 92,
    isFeatured: true,
    isNewArrival: true,
    isBestSeller: false,
    isTrending: true,
    createdAt: '2026-11-22T09:15:00Z',
  },
  {
    id: 'prod-arctic-drift',
    name: 'Aura Low Arctic Drift',
    brand: 'ATELIER ZERO',
    category: 'Casual Shoes',
    audience: 'Unisex',
    originalPrice: 185,
    price: 145,
    rating: 4.7,
    reviewCount: 164,
    description:
      'Clean architectural court profile combining buttery alabaster calf leather, brushed silver suede accents, and a crystal ice-blue cushioned sole.',
    specs: ['Italian Nappa leather & brushed suede', 'Calfskin moisture-wicking lining', 'Translucent ice-blue cup sole'],
    sizes: [6, 7, 8, 9, 10, 11],
    colors: [
      { name: 'Alabaster Ice', hex: '#E2E8F0' },
      { name: 'Silver Mist', hex: '#94A3B8' },
    ],
    images: [
      '/src/assets/images/shoe_arctic_drift_1795699384413.jpg',
      '/src/assets/images/shoe_womens_lumina_1795699387048.jpg',
    ],
    stock: 41,
    popularity: 90,
    isFeatured: true,
    isNewArrival: false,
    isBestSeller: true,
    isTrending: false,
    createdAt: '2026-10-29T14:00:00Z',
  },
  {
    id: 'prod-apex-trail',
    name: 'TerraFlux Apex GTX',
    brand: 'STRIDE APEX',
    category: 'Sports Shoes',
    audience: 'Men',
    originalPrice: 230,
    price: 184,
    rating: 4.9,
    reviewCount: 87,
    description:
      'All-terrain technical sports runner armored with ripstop ballistic weave, ultraviolet seam taping, and deep multi-directional traction lugs.',
    specs: ['Water-repellent ballistic ripstop', 'High-traction 5mm lugged outsole', 'Reinforced rock-guard toe bumper'],
    sizes: [7, 8, 9, 10, 11],
    colors: [
      { name: 'Titanium Violet', hex: '#6366F1' },
      { name: 'Charcoal Black', hex: '#27272A' },
    ],
    images: [
      '/src/assets/images/shoe_apex_trail_1795699386421.jpg',
      '/src/assets/images/shoe_cobalt_sprint_1795699383053.jpg',
    ],
    stock: 22,
    popularity: 88,
    isFeatured: true,
    isNewArrival: true,
    isBestSeller: false,
    isTrending: true,
    createdAt: '2026-11-19T11:20:00Z',
  },
  {
    id: 'prod-velvet-formal',
    name: 'Monolith Lug Derby',
    brand: 'MONOLITH MILANO',
    category: 'Formal Shoes',
    audience: 'Men',
    originalPrice: 290,
    price: 235,
    rating: 4.8,
    reviewCount: 63,
    description:
      'Contemporary sartorial elegance. Hand-finished full-grain black box calfskin mounted on an ultra-lightweight sculpted commando sole for boardroom-to-evening comfort.',
    specs: ['Hand-burnished French box calfskin', 'Storm-welt construction', 'Cushioned Ortho-leather insole'],
    sizes: [6, 7, 8, 9, 10, 11],
    colors: [
      { name: 'Onyx Black', hex: '#09090B' },
    ],
    images: [
      '/src/assets/images/shoe_velvet_formal_1795699389787.jpg',
    ],
    stock: 16,
    popularity: 84,
    isFeatured: false,
    isNewArrival: false,
    isBestSeller: true,
    isTrending: false,
    createdAt: '2026-10-15T16:45:00Z',
  },
  {
    id: 'prod-kids-spark',
    name: 'AeroBlast Jr. Cyber Spark',
    brand: 'STEPZONE KIDS',
    category: 'Kids Shoes',
    audience: 'Kids',
    originalPrice: 110,
    price: 84,
    rating: 4.9,
    reviewCount: 129,
    description:
      'Built for relentless energy. Breathable cyan-and-magenta honeycomb mesh paired with a shock-absorbing air-pod heel and easy-pull webbing tabs.',
    specs: ['Impact-absorbing heel air chamber', 'Non-marking high-grip rubber sole', 'Machine-washable breathable insole'],
    sizes: [6, 7, 8, 9],
    colors: [
      { name: 'Cyan Magenta', hex: '#06B6D4' },
      { name: 'Neon Berry', hex: '#EC4899' },
    ],
    images: [
      '/src/assets/images/shoe_kids_spark_1795699386647.jpg',
    ],
    stock: 38,
    popularity: 91,
    isFeatured: true,
    isNewArrival: true,
    isBestSeller: false,
    isTrending: true,
    createdAt: '2026-11-21T07:50:00Z',
  },
  {
    id: 'prod-womens-stratos',
    name: 'Nocturne Stratos Knit',
    brand: 'VELORA STUDIO',
    category: 'Running Shoes',
    audience: 'Women',
    originalPrice: 210,
    price: 169,
    rating: 4.7,
    reviewCount: 74,
    description:
      'Sleek women’s night-run trainer engineered with luminous ultraviolet heel framing and springy responsive foam for effortless evening miles.',
    specs: ['360-degree reflective weave', 'Responsive nitrogen-foam core', 'Sock-fit seamless collar'],
    sizes: [6, 7, 8, 9, 10],
    colors: [
      { name: 'Ultraviolet Noir', hex: '#8B5CF6' },
      { name: 'Pink Glow', hex: '#F472B6' },
    ],
    images: [
      '/src/assets/images/shoe_phantom_neon_1795699382972.jpg',
      '/src/assets/images/shoe_womens_lumina_1795699387048.jpg',
    ],
    stock: 25,
    popularity: 86,
    isFeatured: false,
    isNewArrival: true,
    isBestSeller: false,
    isTrending: true,
    createdAt: '2026-11-23T15:10:00Z',
  },
];

const SEED_REVIEWS: Review[] = [
  {
    id: 'rev-1',
    productId: 'prod-phantom-x',
    author: 'Zainab Tariq',
    rating: 5,
    comment: 'The translucent violet-pink sole catches city light like nothing else in my rotation. Cushioning feels unreal on 10K runs.',
    verified: true,
    createdAt: '2026-11-20T14:22:00Z',
  },
  {
    id: 'rev-2',
    productId: 'prod-phantom-x',
    author: 'Hamza Raza',
    rating: 5,
    comment: 'True to UK size 9. Arrived in 48 hours via Cash on Delivery in sleek matte packaging.',
    verified: true,
    createdAt: '2026-11-19T09:40:00Z',
  },
  {
    id: 'rev-3',
    productId: 'prod-crimson-air',
    author: 'Daniel Chen',
    rating: 5,
    comment: 'Leather quality on the NB-01 Midnight Iridescent punches way above its price tier.',
    verified: true,
    createdAt: '2026-11-16T19:05:00Z',
  },
  {
    id: 'rev-4',
    productId: 'prod-cobalt-sprint',
    author: 'Omar Farooq',
    rating: 5,
    comment: 'Snappy carbon plate propulsion without feeling harsh. Shaved two minutes off my half-marathon PB.',
    verified: true,
    createdAt: '2026-11-21T07:15:00Z',
  },
];

const SEED_ORDERS: Order[] = [
  {
    id: 'ord-1001',
    orderNumber: 'SZ-2026-1041',
    customerName: 'Ayesha Siddiqui',
    customerEmail: 'ayesha.s@example.com',
    customerPhone: '+92 300 4128890',
    shippingAddress: '42-B Gulberg III, Main Boulevard',
    city: 'Lahore',
    postalCode: '54660',
    items: [
      {
        productId: 'prod-womens-lumina',
        name: 'Aethel Lumina Wave',
        brand: 'VELORA STUDIO',
        image: '/src/assets/images/shoe_womens_lumina_1795699387048.jpg',
        size: 7,
        color: 'Lilac Rose',
        price: 159,
        quantity: 1,
      },
    ],
    subtotal: 159,
    discountAmount: 15.9,
    couponCode: 'STEP10',
    shippingFee: 0,
    total: 143.1,
    paymentMethod: 'JazzCash',
    paymentReference: 'JC-88392014',
    paymentStatus: 'Paid',
    status: 'Delivered',
    createdAt: '2026-11-18T11:20:00Z',
  },
  {
    id: 'ord-1002',
    orderNumber: 'SZ-2026-1042',
    customerName: 'Bilal Mahmood',
    customerEmail: 'bilal.m@example.com',
    customerPhone: '+92 321 9041123',
    shippingAddress: 'House 18, Street 7, F-7/2',
    city: 'Islamabad',
    postalCode: '44000',
    items: [
      {
        productId: 'prod-phantom-x',
        name: 'Aether-X Phantom Neon',
        brand: 'STEPZONE LAB',
        image: '/src/assets/images/shoe_phantom_neon_1795699382972.jpg',
        size: 9,
        color: 'Ultraviolet Pink',
        price: 189,
        quantity: 1,
      },
      {
        productId: 'prod-velvet-formal',
        name: 'Monolith Lug Derby',
        brand: 'MONOLITH MILANO',
        image: '/src/assets/images/shoe_velvet_formal_1795699389787.jpg',
        size: 9,
        color: 'Onyx Black',
        price: 235,
        quantity: 1,
      },
    ],
    subtotal: 424,
    discountAmount: 0,
    shippingFee: 0,
    total: 424,
    paymentMethod: 'COD',
    paymentStatus: 'COD Due',
    status: 'Shipped',
    createdAt: '2026-11-23T16:45:00Z',
  },
  {
    id: 'ord-1003',
    orderNumber: 'SZ-2026-1043',
    customerName: 'Sanaullah Khan',
    customerEmail: 'sana.khan@example.com',
    customerPhone: '+92 333 7781234',
    shippingAddress: 'Plot 14, Clifton Block 4',
    city: 'Karachi',
    postalCode: '75600',
    items: [
      {
        productId: 'prod-cobalt-sprint',
        name: 'Carb-X 01 Cobalt Velocity',
        brand: 'AETHER SPORT',
        image: '/src/assets/images/shoe_cobalt_sprint_1795699383053.jpg',
        size: 10,
        color: 'Cobalt Carbon',
        price: 215,
        quantity: 1,
      },
    ],
    subtotal: 215,
    discountAmount: 43,
    couponCode: 'NEON20',
    shippingFee: 0,
    total: 172,
    paymentMethod: 'Easypaisa',
    paymentReference: 'EP-55910233',
    paymentStatus: 'Paid',
    status: 'Processing',
    createdAt: '2026-11-25T09:10:00Z',
  },
];

export function hashPassword(password: string, existingSalt?: string): { hash: string; salt: string } {
  const salt = existingSalt ?? crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  return { hash, salt };
}

export function verifyPassword(password: string, expectedHash: string, salt: string): boolean {
  const { hash } = hashPassword(password, salt);
  const a = Buffer.from(hash, 'hex');
  const b = Buffer.from(expectedHash, 'hex');
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

function createInitialDatabase(): DatabaseSchema {
  return {
    products: structuredClone(SEED_PRODUCTS),
    categories: structuredClone(SEED_CATEGORIES),
    reviews: structuredClone(SEED_REVIEWS),
    orders: structuredClone(SEED_ORDERS),
    users: [],
    coupons: structuredClone(SEED_COUPONS),
    siteContent: structuredClone(DEFAULT_SITE_CONTENT),
    whatsappLogs: [],
    newsletter: [],
    contacts: [],
  };
}

function hydrateDatabase(parsed: Partial<DatabaseSchema>): DatabaseSchema {
  return {
    products: parsed.products ?? structuredClone(SEED_PRODUCTS),
    categories: parsed.categories ?? structuredClone(SEED_CATEGORIES),
    reviews: parsed.reviews ?? structuredClone(SEED_REVIEWS),
    orders: parsed.orders ?? structuredClone(SEED_ORDERS),
    users: parsed.users ?? [],
    coupons: Array.isArray(parsed.coupons) ? parsed.coupons : structuredClone(SEED_COUPONS),
    siteContent: {
      ...DEFAULT_SITE_CONTENT,
      ...(parsed.siteContent ?? {}),
      aboutStats: Array.isArray(parsed.siteContent?.aboutStats)
        ? parsed.siteContent.aboutStats
        : structuredClone(DEFAULT_SITE_CONTENT.aboutStats),
      testimonials: Array.isArray(parsed.siteContent?.testimonials)
        ? parsed.siteContent.testimonials
        : structuredClone(DEFAULT_SITE_CONTENT.testimonials),
      gallery: Array.isArray(parsed.siteContent?.gallery)
        ? parsed.siteContent.gallery
        : structuredClone(DEFAULT_SITE_CONTENT.gallery),
      faqs: Array.isArray(parsed.siteContent?.faqs)
        ? parsed.siteContent.faqs
        : structuredClone(DEFAULT_SITE_CONTENT.faqs),
    },
    adminCredential: parsed.adminCredential,
    whatsappConfig: parsed.whatsappConfig,
    whatsappLogs: parsed.whatsappLogs ?? [],
    newsletter: parsed.newsletter ?? [],
    contacts: parsed.contacts ?? [],
  };
}

export function loadDatabase(): DatabaseSchema {
  try {
    if (fs.existsSync(DB_FILE)) {
      const raw = fs.readFileSync(DB_FILE, 'utf-8');
      const hydrated = hydrateDatabase(JSON.parse(raw) as Partial<DatabaseSchema>);
      memoryDbCache = hydrated;
      return hydrated;
    }
  } catch {
    if (memoryDbCache) return memoryDbCache;
  }

  if (memoryDbCache) return memoryDbCache;

  const initial = createInitialDatabase();
  memoryDbCache = initial;
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    fs.writeFileSync(DB_FILE, JSON.stringify(initial, null, 2), 'utf-8');
  } catch {
    // Read-only filesystem fallback: keep working from in-memory cache
  }
  return initial;
}

export function saveDatabase(db: DatabaseSchema): void {
  memoryDbCache = db;
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    fs.writeFileSync(DB_FILE, JSON.stringify(db, null, 2), 'utf-8');
  } catch {
    // Keep changes in memory when filesystem is read-only
  }
}

export function computeSalesReport(db: DatabaseSchema) {
  const validOrders = db.orders.filter((o) => o.status !== 'Cancelled');
  const totalRevenue = validOrders.reduce((sum, o) => sum + o.total, 0);
  const totalOrders = db.orders.length;
  const averageOrderValue = validOrders.length > 0 ? totalRevenue / validOrders.length : 0;

  const productMap = new Map(db.products.map((p) => [p.id, p]));
  const catStats = new Map<string, { revenue: number; units: number }>();

  for (const order of validOrders) {
    for (const item of order.items) {
      const cat = productMap.get(item.productId)?.category ?? 'Footwear';
      const prev = catStats.get(cat) ?? { revenue: 0, units: 0 };
      catStats.set(cat, {
        revenue: Number((prev.revenue + item.price * item.quantity).toFixed(2)),
        units: prev.units + item.quantity,
      });
    }
  }

  const paymentMap = new Map<string, { revenue: number; count: number }>();
  for (const order of validOrders) {
    const prev = paymentMap.get(order.paymentMethod) ?? { revenue: 0, count: 0 };
    paymentMap.set(order.paymentMethod, {
      revenue: Number((prev.revenue + order.total).toFixed(2)),
      count: prev.count + 1,
    });
  }

  const statuses: OrderStatus[] = ['Pending', 'Processing', 'Shipped', 'Delivered', 'Cancelled'];
  const ordersByStatus = statuses.map((status) => ({
    status,
    count: db.orders.filter((o) => o.status === status).length,
  }));

  const uniqueEmails = new Set([
    ...db.users.filter((u) => u.role === 'customer').map((u) => u.email.toLowerCase()),
    ...db.orders.map((o) => o.customerEmail.toLowerCase()),
  ]);

  return {
    totalRevenue: Number(totalRevenue.toFixed(2)),
    totalOrders,
    averageOrderValue: Number(averageOrderValue.toFixed(2)),
    totalProducts: db.products.length,
    totalCustomers: uniqueEmails.size,
    revenueByCategory: Array.from(catStats.entries())
      .map(([category, val]) => ({ category, ...val }))
      .sort((a, b) => b.revenue - a.revenue),
    revenueByPayment: Array.from(paymentMap.entries()).map(([method, val]) => ({ method, ...val })),
    ordersByStatus,
  };
}
