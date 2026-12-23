import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  BarChart3,
  CheckCircle2,
  Edit3,
  FolderPlus,
  ImagePlus,
  Inbox,
  LayoutTemplate,
  MessageCircle,
  MessageSquare,
  Package,
  Plus,
  RefreshCw,
  Send,
  ShoppingBag,
  Tag,
  Trash2,
  Users,
} from 'lucide-react';
import { api } from '../api/client.ts';
import type {
  Audience,
  CategoryItem,
  ContactSubmission,
  Coupon,
  CustomerSummary,
  NewsletterSubscriber,
  Order,
  OrderStatus,
  PaymentMethod,
  Product,
  Review,
  SalesReport,
  SiteContent,
  WhatsAppLogEntry,
  WhatsAppPublicSettings,
} from '../types.ts';
import { ShoeImage } from './ShoeImage.tsx';
import { CouponsTab, InboxTab, ReviewsTab } from './admin/AdminExtraTabs.tsx';
import { SiteContentEditor } from './admin/SiteContentEditor.tsx';

interface AdminDashboardProps {
  products: Product[];
  categories: CategoryItem[];
  onBack: () => void;
  onRefreshCatalog: () => Promise<void>;
}

type AdminTab =
  | 'reports'
  | 'products'
  | 'categories'
  | 'orders'
  | 'customers'
  | 'coupons'
  | 'reviews'
  | 'content'
  | 'inbox'
  | 'whatsapp';

export function AdminDashboard({
  products,
  categories,
  onBack,
  onRefreshCatalog,
}: AdminDashboardProps) {
  const [tab, setTab] = useState<AdminTab>('reports');
  const [report, setReport] = useState<SalesReport | null>(null);
  const [orders, setOrders] = useState<Order[]>([]);
  const [customers, setCustomers] = useState<CustomerSummary[]>([]);
  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [newsletter, setNewsletter] = useState<NewsletterSubscriber[]>([]);
  const [contacts, setContacts] = useState<ContactSubmission[]>([]);
  const [siteContent, setSiteContent] = useState<SiteContent | null>(null);
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState('');

  // WhatsApp Settings & Logs State
  const [waSettings, setWaSettings] = useState<WhatsAppPublicSettings>({
    enabled: false,
    businessPhoneNumber: '',
    phoneNumberId: '',
    businessAccountId: '',
    hasAccessToken: false,
    accessTokenMasked: '',
    messagingMode: 'auto',
    templateName: '',
    templateLanguage: 'en_US',
    envConfigured: false,
  });
  const [waAccessTokenInput, setWaAccessTokenInput] = useState('');
  const [waLogs, setWaLogs] = useState<WhatsAppLogEntry[]>([]);
  const [savingWa, setSavingWa] = useState(false);
  const [testingWa, setTestingWa] = useState(false);
  const [retryingOrderId, setRetryingOrderId] = useState<string | null>(null);
  const [waTestPreview, setWaTestPreview] = useState('');

  // Product Form State
  const [editingId, setEditingId] = useState<string | null>(null);
  const [prodSku, setProdSku] = useState('');
  const [prodName, setProdName] = useState('');
  const [prodBrand, setProdBrand] = useState('STEPZONE LAB');
  const [prodCategory, setProdCategory] = useState('Sneakers');
  const [prodAudience, setProdAudience] = useState<Audience>('Unisex');
  const [prodOrigPrice, setProdOrigPrice] = useState('220');
  const [prodPrice, setProdPrice] = useState('179');
  const [prodStock, setProdStock] = useState('25');
  const [prodRating, setProdRating] = useState('4.8');
  const [prodSizesText, setProdSizesText] = useState('6, 7, 8, 9, 10, 11');
  const [prodColorsText, setProdColorsText] = useState('Obsidian Violet:#8B5CF6');
  const [prodSpecsText, setProdSpecsText] = useState('');
  const [prodDesc, setProdDesc] = useState('');
  const [prodImagesText, setProdImagesText] = useState(
    '/src/assets/images/shoe_phantom_neon_1795699382972.jpg'
  );
  const [prodFeatured, setProdFeatured] = useState(true);
  const [prodNewArrival, setProdNewArrival] = useState(true);
  const [prodBestSeller, setProdBestSeller] = useState(false);
  const [prodTrending, setProdTrending] = useState(true);
  const [uploadingImg, setUploadingImg] = useState(false);

  // Category Form State
  const [editingCatId, setEditingCatId] = useState<string | null>(null);
  const [catName, setCatName] = useState('');
  const [catSubtitle, setCatSubtitle] = useState('');
  const [catImage, setCatImage] = useState(
    '/src/assets/images/shoe_cobalt_sprint_1795699383053.jpg'
  );
  const [catFilterType, setCatFilterType] = useState<'category' | 'audience'>('category');
  const [catFilterValue, setCatFilterValue] = useState('');
  const [uploadingCatImg, setUploadingCatImg] = useState(false);

  // Order Edit State
  const [editingOrder, setEditingOrder] = useState<Order | null>(null);

  // Customer Edit State
  const [editingCustomer, setEditingCustomer] = useState<CustomerSummary | null>(null);

  const loadOverview = async () => {
    setLoading(true);
    try {
      const [data, waData] = await Promise.all([
        api.getAdminOverview(),
        api.getWhatsAppSettings().catch(() => null),
      ]);
      setReport(data.report);
      setOrders(data.orders);
      setCustomers(data.customers);
      setCoupons(data.coupons);
      setReviews(data.reviews);
      setNewsletter(data.newsletter);
      setContacts(data.contacts);
      setSiteContent(data.siteContent);
      if (waData) {
        setWaSettings(waData.settings);
        setWaLogs(waData.logs);
      }
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'Unable to load admin data');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadOverview();
  }, []);

  const resetProductForm = () => {
    setEditingId(null);
    setProdSku('');
    setProdName('');
    setProdBrand('STEPZONE LAB');
    setProdCategory('Sneakers');
    setProdAudience('Unisex');
    setProdOrigPrice('220');
    setProdPrice('179');
    setProdStock('25');
    setProdRating('4.8');
    setProdSizesText('6, 7, 8, 9, 10, 11');
    setProdColorsText('Obsidian Violet:#8B5CF6');
    setProdSpecsText('');
    setProdDesc('');
    setProdImagesText('/src/assets/images/shoe_phantom_neon_1795699382972.jpg');
    setProdFeatured(true);
    setProdNewArrival(true);
    setProdBestSeller(false);
    setProdTrending(true);
  };

  const handleEditProduct = (p: Product) => {
    setEditingId(p.id);
    setProdSku(p.sku ?? '');
    setProdName(p.name);
    setProdBrand(p.brand);
    setProdCategory(p.category);
    setProdAudience(p.audience);
    setProdOrigPrice(String(p.originalPrice));
    setProdPrice(String(p.price));
    setProdStock(String(p.stock));
    setProdRating(String(p.rating));
    setProdSizesText(p.sizes.join(', '));
    setProdColorsText(p.colors.map((c) => `${c.name}:${c.hex}`).join(', '));
    setProdSpecsText(p.specs.join('\n'));
    setProdDesc(p.description);
    setProdImagesText(p.images.join('\n'));
    setProdFeatured(p.isFeatured);
    setProdNewArrival(p.isNewArrival);
    setProdBestSeller(p.isBestSeller);
    setProdTrending(p.isTrending);
    setTab('products');
  };

  const handleFileUpload = (
    e: React.ChangeEvent<HTMLInputElement>,
    target: 'product' | 'category'
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (target === 'product') setUploadingImg(true);
    else setUploadingCatImg(true);
    const reader = new FileReader();
    reader.onload = async () => {
      try {
        const res = await api.uploadAdminImage(String(reader.result));
        if (target === 'product') {
          setProdImagesText((prev) => (prev.trim() ? `${res.url}\n${prev.trim()}` : res.url));
          setFeedback('Product image uploaded and added to gallery.');
        } else {
          setCatImage(res.url);
          setFeedback('Category image uploaded.');
        }
      } catch (err) {
        setFeedback(err instanceof Error ? err.message : 'Image upload failed');
      } finally {
        if (target === 'product') setUploadingImg(false);
        else setUploadingCatImg(false);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback('');
    try {
      const sizes = prodSizesText
        .split(',')
        .map((s) => Number(s.trim()))
        .filter((n) => Number.isFinite(n) && n >= 1 && n <= 16);
      const colors = prodColorsText
        .split(',')
        .map((part) => {
          const [rawName, rawHex] = part.split(':').map((s) => s.trim());
          return {
            name: rawName || 'Standard',
            hex: rawHex && /^#[0-9A-Fa-f]{6}$/.test(rawHex) ? rawHex : '#8B5CF6',
          };
        })
        .filter((c) => Boolean(c.name));
      const specs = prodSpecsText
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean);
      const images = prodImagesText
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean);

      const payload: Partial<Product> = {
        sku: prodSku.trim() || undefined,
        name: prodName,
        brand: prodBrand,
        category: prodCategory,
        audience: prodAudience,
        originalPrice: Number(prodOrigPrice),
        price: Number(prodPrice),
        stock: Number(prodStock),
        rating: Number(prodRating),
        sizes: sizes.length > 0 ? sizes : [6, 7, 8, 9, 10, 11],
        colors: colors.length > 0 ? colors : [{ name: 'Obsidian Violet', hex: '#8B5CF6' }],
        specs: specs.length > 0 ? specs : undefined,
        description: prodDesc,
        images,
        isFeatured: prodFeatured,
        isNewArrival: prodNewArrival,
        isBestSeller: prodBestSeller,
        isTrending: prodTrending,
      };
      if (editingId) {
        await api.updateProduct(editingId, payload);
        setFeedback('Product updated.');
      } else {
        await api.createProduct(payload);
        setFeedback('New shoe added to catalog.');
      }
      resetProductForm();
      await onRefreshCatalog();
      await loadOverview();
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'Failed to save product');
    }
  };

  const handleDeleteProduct = async (id: string) => {
    try {
      await api.deleteProduct(id);
      setFeedback('Product removed from catalog.');
      await onRefreshCatalog();
      await loadOverview();
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'Failed to delete product');
    }
  };

  const resetCategoryForm = () => {
    setEditingCatId(null);
    setCatName('');
    setCatSubtitle('');
    setCatImage('/src/assets/images/shoe_cobalt_sprint_1795699383053.jpg');
    setCatFilterType('category');
    setCatFilterValue('');
  };

  const handleSaveCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const payload: Partial<CategoryItem> = {
        name: catName,
        subtitle: catSubtitle,
        image: catImage,
        filterType: catFilterType,
        filterValue: catFilterValue.trim() || catName,
      };
      if (editingCatId) {
        await api.updateCategory(editingCatId, payload);
        setFeedback('Category updated.');
      } else {
        await api.createCategory(payload);
        setFeedback('Category created.');
      }
      resetCategoryForm();
      await onRefreshCatalog();
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'Failed to save category');
    }
  };

  const handleDeleteCategory = async (id: string) => {
    try {
      await api.deleteCategory(id);
      setFeedback('Category deleted.');
      await onRefreshCatalog();
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'Failed to delete category');
    }
  };

  const handleStatusChange = async (orderId: string, status: OrderStatus) => {
    try {
      const res = await api.updateOrderStatus(orderId, status);
      setOrders((prev) => prev.map((o) => (o.id === orderId ? res.order : o)));
      await loadOverview();
      setFeedback(`Order ${res.order.orderNumber} updated to ${status}.`);
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'Failed to update order status');
    }
  };

  const handleSaveOrderEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingOrder) return;
    try {
      const res = await api.updateOrder(editingOrder.id, {
        customerName: editingOrder.customerName,
        customerEmail: editingOrder.customerEmail,
        customerPhone: editingOrder.customerPhone,
        shippingAddress: editingOrder.shippingAddress,
        city: editingOrder.city,
        postalCode: editingOrder.postalCode,
        paymentMethod: editingOrder.paymentMethod,
        paymentStatus: editingOrder.paymentStatus,
        paymentReference: editingOrder.paymentReference,
        status: editingOrder.status,
      });
      setOrders((prev) => prev.map((o) => (o.id === res.order.id ? res.order : o)));
      setEditingOrder(null);
      await loadOverview();
      setFeedback(`Order ${res.order.orderNumber} saved.`);
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'Failed to update order');
    }
  };

  const handleDeleteOrder = async (orderId: string) => {
    try {
      await api.deleteOrder(orderId);
      setOrders((prev) => prev.filter((o) => o.id !== orderId));
      await loadOverview();
      setFeedback('Order deleted.');
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'Failed to delete order');
    }
  };

  const handleSaveCustomerEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingCustomer) return;
    try {
      await api.updateCustomer(editingCustomer.id, {
        name: editingCustomer.name,
        email: editingCustomer.email,
        phone: editingCustomer.phone,
      });
      setEditingCustomer(null);
      await loadOverview();
      setFeedback('Customer profile updated.');
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'Failed to update customer');
    }
  };

  const handleDeleteCustomer = async (id: string) => {
    try {
      await api.deleteCustomer(id);
      await loadOverview();
      setFeedback('Registered customer removed.');
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'Failed to delete customer');
    }
  };

  const handleSaveWhatsAppSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingWa(true);
    setFeedback('');
    try {
      const res = await api.updateWhatsAppSettings({
        enabled: waSettings.enabled,
        businessPhoneNumber: waSettings.businessPhoneNumber,
        phoneNumberId: waSettings.phoneNumberId,
        businessAccountId: waSettings.businessAccountId,
        accessToken: waAccessTokenInput.trim() || undefined,
        messagingMode: waSettings.messagingMode,
        templateName: waSettings.templateName,
        templateLanguage: waSettings.templateLanguage,
      });
      setWaSettings(res.settings);
      setWaAccessTokenInput('');
      setFeedback('WhatsApp Business API settings saved securely on the server.');
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'Failed to save WhatsApp settings');
    } finally {
      setSavingWa(false);
    }
  };

  const handleTestWhatsApp = async () => {
    setTestingWa(true);
    setFeedback('');
    try {
      const res = await api.testWhatsAppIntegration();
      setWaLogs(res.logs);
      setWaTestPreview(res.preview);
      setFeedback(`Test WhatsApp message delivered (${res.messageId || res.mode}).`);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'WhatsApp test failed';
      setFeedback(`WhatsApp test failed: ${msg}`);
      const refreshed = await api.getWhatsAppSettings().catch(() => null);
      if (refreshed) setWaLogs(refreshed.logs);
    } finally {
      setTestingWa(false);
    }
  };

  const handleRetryOrderWhatsApp = async (orderId: string) => {
    setRetryingOrderId(orderId);
    setFeedback('');
    try {
      const res = await api.retryOrderWhatsApp(orderId);
      setOrders((prev) => prev.map((o) => (o.id === orderId && res.order ? res.order : o)));
      setWaLogs(res.logs);
      if (res.result.status === 'sent') {
        setFeedback(`WhatsApp notification sent for order ${res.order.orderNumber}.`);
      } else {
        setFeedback(`WhatsApp delivery ${res.result.status}: ${res.result.error || 'Check logs'}`);
      }
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'Retry failed');
    } finally {
      setRetryingOrderId(null);
    }
  };

  const tabs: { id: AdminTab; label: string; icon: typeof BarChart3 }[] = [
    { id: 'reports', label: 'Reports', icon: BarChart3 },
    { id: 'products', label: 'Products', icon: Package },
    { id: 'categories', label: 'Categories', icon: FolderPlus },
    { id: 'orders', label: 'Orders', icon: ShoppingBag },
    { id: 'customers', label: 'Customers', icon: Users },
    { id: 'coupons', label: 'Coupons', icon: Tag },
    { id: 'reviews', label: 'Reviews', icon: MessageSquare },
    { id: 'content', label: 'Site Content', icon: LayoutTemplate },
    { id: 'inbox', label: 'Inbox', icon: Inbox },
    { id: 'whatsapp', label: 'WhatsApp', icon: MessageCircle },
  ];

  return (
    <section className="py-10 sm:py-14 min-h-[85vh] bg-[#07070B]">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
          <div>
            <button
              type="button"
              onClick={onBack}
              className="inline-flex items-center gap-2 text-xs font-medium text-zinc-400 hover:text-white mb-2"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Return to Storefront
            </button>
            <h1 className="font-display text-3xl font-bold text-white">STEPZONE Admin Panel</h1>
            <p className="text-xs text-zinc-400 mt-1">
              Manage products, categories, orders, customers, coupons, reviews, site text, inbox & WhatsApp.
            </p>
          </div>

          {feedback && (
            <div className="rounded-xl border border-violet-500/40 bg-violet-950/30 px-4 py-2 text-xs font-medium text-violet-200 max-w-md">
              {feedback}
            </div>
          )}
        </div>

        {/* Navigation Tabs */}
        <div className="flex flex-wrap gap-1.5 rounded-2xl border border-white/[0.08] bg-[#101018] p-2 mb-8">
          {tabs.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition whitespace-nowrap ${
                  tab === item.id
                    ? 'bg-gradient-to-r from-violet-600 via-blue-600 to-pink-600 text-white'
                    : 'text-zinc-400 hover:text-white'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {item.label}
              </button>
            );
          })}
        </div>

        {/* TAB 1: SALES REPORTS */}
        {tab === 'reports' && (
          <div className="space-y-8">
            {loading || !report ? (
              <p className="text-sm text-zinc-400">Loading analytics...</p>
            ) : (
              <>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
                  {[
                    { label: 'Total Revenue', val: `$${report.totalRevenue.toFixed(2)}` },
                    { label: 'Total Orders', val: String(report.totalOrders) },
                    { label: 'Avg. Order Value', val: `$${report.averageOrderValue.toFixed(2)}` },
                    { label: 'Active Customers', val: String(report.totalCustomers) },
                  ].map((kpi) => (
                    <div
                      key={kpi.label}
                      className="rounded-2xl border border-white/[0.08] bg-[#101018] p-5"
                    >
                      <p className="text-xs uppercase tracking-wider text-zinc-400">{kpi.label}</p>
                      <p className="mt-2 font-mono-num text-3xl font-bold text-white">{kpi.val}</p>
                    </div>
                  ))}
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  <div className="rounded-2xl border border-white/[0.08] bg-[#101018] p-6">
                    <h2 className="font-display text-lg font-bold text-white mb-4">
                      Revenue by Category
                    </h2>
                    <div className="space-y-4">
                      {report.revenueByCategory.map((c) => {
                        const pct =
                          report.totalRevenue > 0
                            ? Math.min(100, Math.round((c.revenue / report.totalRevenue) * 100))
                            : 0;
                        return (
                          <div key={c.category}>
                            <div className="flex justify-between text-xs mb-1.5">
                              <span className="text-zinc-200 font-medium">
                                {c.category} ({c.units} pairs)
                              </span>
                              <span className="font-mono-num text-white font-semibold">
                                ${c.revenue.toFixed(2)}
                              </span>
                            </div>
                            <div className="h-2 rounded-full bg-white/[0.06] overflow-hidden">
                              <div
                                className="h-full rounded-full bg-gradient-to-r from-violet-500 via-blue-500 to-pink-500"
                                style={{ width: `${pct}%` }}
                              />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  <div className="rounded-2xl border border-white/[0.08] bg-[#101018] p-6">
                    <h2 className="font-display text-lg font-bold text-white mb-4">
                      Payment Channel Split
                    </h2>
                    <div className="space-y-3">
                      {report.revenueByPayment.map((p) => (
                        <div
                          key={p.method}
                          className="flex items-center justify-between rounded-xl border border-white/[0.06] bg-[#07070B] px-4 py-3 text-sm"
                        >
                          <div>
                            <p className="font-semibold text-white">{p.method}</p>
                            <p className="text-xs text-zinc-400 font-mono-num">
                              {p.count} orders
                            </p>
                          </div>
                          <span className="font-mono-num font-bold text-violet-300">
                            ${p.revenue.toFixed(2)}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </>
            )}
          </div>
        )}

        {/* TAB 2: PRODUCTS (FULL EDIT) */}
        {tab === 'products' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            <form
              onSubmit={handleSaveProduct}
              className="lg:col-span-5 rounded-2xl border border-white/[0.08] bg-[#101018] p-6 space-y-4"
            >
              <div className="flex items-center justify-between">
                <h2 className="font-display text-lg font-bold text-white">
                  {editingId ? 'Edit Footwear Product' : 'Add New Shoe'}
                </h2>
                {editingId && (
                  <button
                    type="button"
                    onClick={resetProductForm}
                    className="text-xs text-zinc-400 hover:text-white"
                  >
                    Cancel Edit
                  </button>
                )}
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div className="col-span-2">
                  <label className="block text-xs text-zinc-400 mb-1">Product Name</label>
                  <input
                    required
                    type="text"
                    value={prodName}
                    onChange={(e) => setProdName(e.target.value)}
                    placeholder="Nova Pulse Carbon"
                    className="w-full rounded-xl border border-white/10 bg-[#07070B] px-3.5 py-2.5 text-sm text-white focus:border-violet-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs text-zinc-400 mb-1">SKU</label>
                  <input
                    type="text"
                    value={prodSku}
                    onChange={(e) => setProdSku(e.target.value)}
                    placeholder="SZ-001"
                    className="font-mono-num w-full rounded-xl border border-white/10 bg-[#07070B] px-3 py-2.5 text-xs text-white focus:border-violet-500 focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-zinc-400 mb-1">Brand</label>
                  <input
                    required
                    type="text"
                    value={prodBrand}
                    onChange={(e) => setProdBrand(e.target.value)}
                    className="w-full rounded-xl border border-white/10 bg-[#07070B] px-3.5 py-2.5 text-sm text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs text-zinc-400 mb-1">Audience</label>
                  <select
                    value={prodAudience}
                    onChange={(e) => setProdAudience(e.target.value as Audience)}
                    className="w-full rounded-xl border border-white/10 bg-[#07070B] px-3.5 py-2.5 text-sm text-white"
                  >
                    <option value="Men">Men</option>
                    <option value="Women">Women</option>
                    <option value="Kids">Kids</option>
                    <option value="Unisex">Unisex</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs text-zinc-400 mb-1">Category</label>
                  <input
                    list="sz-cat-options"
                    value={prodCategory}
                    onChange={(e) => setProdCategory(e.target.value)}
                    className="w-full rounded-xl border border-white/10 bg-[#07070B] px-3 py-2.5 text-xs text-white"
                  />
                  <datalist id="sz-cat-options">
                    <option value="Sneakers" />
                    <option value="Running Shoes" />
                    <option value="Sports Shoes" />
                    <option value="Casual Shoes" />
                    <option value="Formal Shoes" />
                    <option value="Kids Shoes" />
                  </datalist>
                </div>
                <div>
                  <label className="block text-xs text-zinc-400 mb-1">Stock</label>
                  <input
                    required
                    type="number"
                    min={0}
                    value={prodStock}
                    onChange={(e) => setProdStock(e.target.value)}
                    className="font-mono-num w-full rounded-xl border border-white/10 bg-[#07070B] px-3 py-2.5 text-sm text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs text-zinc-400 mb-1">Rating</label>
                  <input
                    type="number"
                    min={1}
                    max={5}
                    step="0.1"
                    value={prodRating}
                    onChange={(e) => setProdRating(e.target.value)}
                    className="font-mono-num w-full rounded-xl border border-white/10 bg-[#07070B] px-3 py-2.5 text-sm text-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-zinc-400 mb-1">Original Price ($)</label>
                  <input
                    required
                    type="number"
                    min={1}
                    value={prodOrigPrice}
                    onChange={(e) => setProdOrigPrice(e.target.value)}
                    className="font-mono-num w-full rounded-xl border border-white/10 bg-[#07070B] px-3.5 py-2.5 text-sm text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs text-zinc-400 mb-1">Sale Price ($)</label>
                  <input
                    required
                    type="number"
                    min={1}
                    value={prodPrice}
                    onChange={(e) => setProdPrice(e.target.value)}
                    className="font-mono-num w-full rounded-xl border border-white/10 bg-[#07070B] px-3.5 py-2.5 text-sm text-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-zinc-400 mb-1">UK Sizes (comma sep.)</label>
                  <input
                    type="text"
                    value={prodSizesText}
                    onChange={(e) => setProdSizesText(e.target.value)}
                    placeholder="6, 7, 8, 9, 10, 11"
                    className="font-mono-num w-full rounded-xl border border-white/10 bg-[#07070B] px-3 py-2 text-xs text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs text-zinc-400 mb-1">Colors (Name:#hex)</label>
                  <input
                    type="text"
                    value={prodColorsText}
                    onChange={(e) => setProdColorsText(e.target.value)}
                    placeholder="Obsidian:#18181B, Pink:#EC4899"
                    className="w-full rounded-xl border border-white/10 bg-[#07070B] px-3 py-2 text-xs text-white"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs text-zinc-400 mb-1">
                  Image URLs (one per line) or Upload
                </label>
                <textarea
                  rows={2}
                  value={prodImagesText}
                  onChange={(e) => setProdImagesText(e.target.value)}
                  className="w-full rounded-xl border border-white/10 bg-[#07070B] px-3 py-2 text-xs text-white mb-2"
                />
                <label className="inline-flex items-center gap-2 cursor-pointer rounded-xl border border-white/15 bg-white/[0.04] px-3.5 py-2 text-xs font-medium text-zinc-200 hover:bg-white/[0.08]">
                  <ImagePlus className="w-4 h-4 text-violet-400" />
                  {uploadingImg ? 'Uploading...' : 'Upload Image File'}
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    onChange={(e) => handleFileUpload(e, 'product')}
                    className="hidden"
                  />
                </label>
              </div>

              <div>
                <label className="block text-xs text-zinc-400 mb-1">
                  Key Specs (one per line)
                </label>
                <textarea
                  rows={2}
                  value={prodSpecsText}
                  onChange={(e) => setProdSpecsText(e.target.value)}
                  placeholder="Carbon propulsion plate&#10;Breathable 3D knit upper"
                  className="w-full rounded-xl border border-white/10 bg-[#07070B] px-3.5 py-2 text-xs text-white"
                />
              </div>

              <div>
                <label className="block text-xs text-zinc-400 mb-1">Description</label>
                <textarea
                  rows={3}
                  value={prodDesc}
                  onChange={(e) => setProdDesc(e.target.value)}
                  placeholder="Materials, cushioning tech, and silhouette details..."
                  className="w-full rounded-xl border border-white/10 bg-[#07070B] px-3.5 py-2.5 text-sm text-white"
                />
              </div>

              <div className="grid grid-cols-2 gap-2 pt-1 text-xs text-zinc-200">
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={prodFeatured}
                    onChange={(e) => setProdFeatured(e.target.checked)}
                    className="accent-violet-500"
                  />
                  Featured Drop
                </label>
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={prodNewArrival}
                    onChange={(e) => setProdNewArrival(e.target.checked)}
                    className="accent-blue-500"
                  />
                  New Arrival
                </label>
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={prodBestSeller}
                    onChange={(e) => setProdBestSeller(e.target.checked)}
                    className="accent-emerald-500"
                  />
                  Best Seller
                </label>
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={prodTrending}
                    onChange={(e) => setProdTrending(e.target.checked)}
                    className="accent-pink-500"
                  />
                  Trending
                </label>
              </div>

              <button
                type="submit"
                className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 via-blue-600 to-pink-600 px-5 py-3 text-sm font-semibold text-white hover:brightness-110 transition"
              >
                <Plus className="w-4 h-4" />
                {editingId ? 'Save Product Changes' : 'Add Product to Store'}
              </button>
            </form>

            <div className="lg:col-span-7 space-y-3">
              {products.map((p) => (
                <div
                  key={p.id}
                  className="flex items-center gap-4 rounded-2xl border border-white/[0.08] bg-[#101018] p-4"
                >
                  <div className="h-16 w-20 shrink-0 overflow-hidden rounded-xl bg-[#07070B]">
                    <ShoeImage src={p.images[0]} alt={p.name} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-display text-sm font-bold text-white truncate">{p.name}</p>
                    <p className="text-xs text-zinc-400">
                      {p.brand} · {p.category} · Stock{' '}
                      <span className="font-mono-num text-zinc-200">{p.stock}</span>
                      {p.sku ? ` · ${p.sku}` : ''}
                    </p>
                  </div>
                  <div className="text-right font-mono-num shrink-0">
                    <p className="text-sm font-bold text-white">${p.price}</p>
                    {p.originalPrice > p.price && (
                      <p className="text-xs text-zinc-500 line-through">${p.originalPrice}</p>
                    )}
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleEditProduct(p)}
                      aria-label={`Edit ${p.name}`}
                      className="flex h-9 w-9 items-center justify-center rounded-lg border border-white/10 text-zinc-300 hover:border-blue-400 hover:text-white"
                    >
                      <Edit3 className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteProduct(p.id)}
                      aria-label={`Delete ${p.name}`}
                      className="flex h-9 w-9 items-center justify-center rounded-lg border border-white/10 text-zinc-400 hover:border-rose-500 hover:text-rose-400"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB 3: CATEGORIES (CREATE / EDIT / DELETE) */}
        {tab === 'categories' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            <form
              onSubmit={handleSaveCategory}
              className="lg:col-span-4 rounded-2xl border border-white/[0.08] bg-[#101018] p-6 space-y-4"
            >
              <div className="flex items-center justify-between">
                <h2 className="font-display text-lg font-bold text-white">
                  {editingCatId ? 'Edit Category' : 'Add Category'}
                </h2>
                {editingCatId && (
                  <button
                    type="button"
                    onClick={resetCategoryForm}
                    className="text-xs text-zinc-400 hover:text-white"
                  >
                    Cancel
                  </button>
                )}
              </div>
              <div>
                <label className="block text-xs text-zinc-400 mb-1">Category Name</label>
                <input
                  required
                  type="text"
                  value={catName}
                  onChange={(e) => setCatName(e.target.value)}
                  placeholder="Basketball Shoes"
                  className="w-full rounded-xl border border-white/10 bg-[#07070B] px-3.5 py-2.5 text-sm text-white"
                />
              </div>
              <div>
                <label className="block text-xs text-zinc-400 mb-1">Subtitle</label>
                <input
                  required
                  type="text"
                  value={catSubtitle}
                  onChange={(e) => setCatSubtitle(e.target.value)}
                  placeholder="High-ankle court stability"
                  className="w-full rounded-xl border border-white/10 bg-[#07070B] px-3.5 py-2.5 text-sm text-white"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-zinc-400 mb-1">Filter By</label>
                  <select
                    value={catFilterType}
                    onChange={(e) => setCatFilterType(e.target.value as 'category' | 'audience')}
                    className="w-full rounded-xl border border-white/10 bg-[#07070B] px-3 py-2 text-xs text-white"
                  >
                    <option value="category">Category</option>
                    <option value="audience">Audience</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs text-zinc-400 mb-1">Filter Value</label>
                  <input
                    type="text"
                    value={catFilterValue}
                    onChange={(e) => setCatFilterValue(e.target.value)}
                    placeholder={catName || 'Sneakers'}
                    className="w-full rounded-xl border border-white/10 bg-[#07070B] px-3 py-2 text-xs text-white"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs text-zinc-400 mb-1">Image Path or Upload</label>
                <input
                  type="text"
                  value={catImage}
                  onChange={(e) => setCatImage(e.target.value)}
                  className="w-full rounded-xl border border-white/10 bg-[#07070B] px-3.5 py-2 text-xs text-white mb-2"
                />
                <label className="inline-flex items-center gap-2 cursor-pointer rounded-xl border border-white/15 bg-white/[0.04] px-3 py-2 text-xs font-medium text-zinc-200 hover:bg-white/[0.08]">
                  <ImagePlus className="w-4 h-4 text-violet-400" />
                  {uploadingCatImg ? 'Uploading...' : 'Upload Image'}
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    onChange={(e) => handleFileUpload(e, 'category')}
                    className="hidden"
                  />
                </label>
              </div>
              <button
                type="submit"
                className="w-full rounded-xl bg-gradient-to-r from-violet-600 to-blue-600 px-4 py-3 text-sm font-semibold text-white"
              >
                {editingCatId ? 'Save Category Changes' : 'Create Category'}
              </button>
            </form>

            <div className="lg:col-span-8 grid grid-cols-1 sm:grid-cols-2 gap-4">
              {categories.map((c) => (
                <div
                  key={c.id}
                  className="flex items-center gap-3 rounded-2xl border border-white/[0.08] bg-[#101018] p-3.5"
                >
                  <div className="h-14 w-16 shrink-0 overflow-hidden rounded-xl bg-[#07070B]">
                    <ShoeImage src={c.image} alt={c.name} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-display text-sm font-bold text-white truncate">{c.name}</p>
                    <p className="text-xs text-zinc-400 truncate">{c.subtitle}</p>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingCatId(c.id);
                        setCatName(c.name);
                        setCatSubtitle(c.subtitle);
                        setCatImage(c.image);
                        setCatFilterType(c.filterType);
                        setCatFilterValue(c.filterValue);
                      }}
                      aria-label={`Edit ${c.name}`}
                      className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/10 text-zinc-300 hover:border-blue-400 hover:text-white"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteCategory(c.id)}
                      aria-label={`Delete ${c.name}`}
                      className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/10 text-zinc-400 hover:text-rose-400"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB 4: ORDERS (FULL EDIT & DELETE) */}
        {tab === 'orders' && (
          <div className="space-y-4">
            {editingOrder && (
              <form
                onSubmit={handleSaveOrderEdit}
                className="rounded-2xl border border-violet-500/40 bg-[#101018] p-6 space-y-4"
              >
                <div className="flex items-center justify-between">
                  <h2 className="font-display text-lg font-bold text-white">
                    Edit Order {editingOrder.orderNumber}
                  </h2>
                  <button
                    type="button"
                    onClick={() => setEditingOrder(null)}
                    className="text-xs text-zinc-400 hover:text-white"
                  >
                    Cancel
                  </button>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs text-zinc-400 mb-1">Customer Name</label>
                    <input
                      type="text"
                      value={editingOrder.customerName}
                      onChange={(e) =>
                        setEditingOrder({ ...editingOrder, customerName: e.target.value })
                      }
                      className="w-full rounded-xl border border-white/10 bg-[#07070B] px-3 py-2 text-sm text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-zinc-400 mb-1">Email</label>
                    <input
                      type="email"
                      value={editingOrder.customerEmail}
                      onChange={(e) =>
                        setEditingOrder({ ...editingOrder, customerEmail: e.target.value })
                      }
                      className="w-full rounded-xl border border-white/10 bg-[#07070B] px-3 py-2 text-sm text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-zinc-400 mb-1">Phone / WhatsApp</label>
                    <input
                      type="text"
                      value={editingOrder.customerPhone}
                      onChange={(e) =>
                        setEditingOrder({ ...editingOrder, customerPhone: e.target.value })
                      }
                      className="w-full rounded-xl border border-white/10 bg-[#07070B] px-3 py-2 text-sm text-white"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                  <div className="sm:col-span-2">
                    <label className="block text-xs text-zinc-400 mb-1">Delivery Address</label>
                    <input
                      type="text"
                      value={editingOrder.shippingAddress}
                      onChange={(e) =>
                        setEditingOrder({ ...editingOrder, shippingAddress: e.target.value })
                      }
                      className="w-full rounded-xl border border-white/10 bg-[#07070B] px-3 py-2 text-sm text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-zinc-400 mb-1">City</label>
                    <input
                      type="text"
                      value={editingOrder.city}
                      onChange={(e) => setEditingOrder({ ...editingOrder, city: e.target.value })}
                      className="w-full rounded-xl border border-white/10 bg-[#07070B] px-3 py-2 text-sm text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-zinc-400 mb-1">Postal Code</label>
                    <input
                      type="text"
                      value={editingOrder.postalCode}
                      onChange={(e) =>
                        setEditingOrder({ ...editingOrder, postalCode: e.target.value })
                      }
                      className="w-full rounded-xl border border-white/10 bg-[#07070B] px-3 py-2 text-sm text-white"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                  <div>
                    <label className="block text-xs text-zinc-400 mb-1">Payment Method</label>
                    <select
                      value={editingOrder.paymentMethod}
                      onChange={(e) =>
                        setEditingOrder({
                          ...editingOrder,
                          paymentMethod: e.target.value as PaymentMethod,
                        })
                      }
                      className="w-full rounded-xl border border-white/10 bg-[#07070B] px-3 py-2 text-sm text-white"
                    >
                      <option value="COD">COD</option>
                      <option value="JazzCash">JazzCash</option>
                      <option value="Easypaisa">Easypaisa</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs text-zinc-400 mb-1">Payment Status</label>
                    <select
                      value={editingOrder.paymentStatus}
                      onChange={(e) =>
                        setEditingOrder({
                          ...editingOrder,
                          paymentStatus: e.target.value as Order['paymentStatus'],
                        })
                      }
                      className="w-full rounded-xl border border-white/10 bg-[#07070B] px-3 py-2 text-sm text-white"
                    >
                      <option value="Pending">Pending</option>
                      <option value="Paid">Paid</option>
                      <option value="COD Due">COD Due</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs text-zinc-400 mb-1">Payment Reference</label>
                    <input
                      type="text"
                      value={editingOrder.paymentReference ?? ''}
                      onChange={(e) =>
                        setEditingOrder({ ...editingOrder, paymentReference: e.target.value })
                      }
                      className="font-mono-num w-full rounded-xl border border-white/10 bg-[#07070B] px-3 py-2 text-sm text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-zinc-400 mb-1">Order Status</label>
                    <select
                      value={editingOrder.status}
                      onChange={(e) =>
                        setEditingOrder({
                          ...editingOrder,
                          status: e.target.value as OrderStatus,
                        })
                      }
                      className="w-full rounded-xl border border-white/10 bg-[#07070B] px-3 py-2 text-sm text-white"
                    >
                      {(['Pending', 'Processing', 'Shipped', 'Delivered', 'Cancelled'] as const).map(
                        (st) => (
                          <option key={st} value={st}>
                            {st}
                          </option>
                        )
                      )}
                    </select>
                  </div>
                </div>
                <button
                  type="submit"
                  className="rounded-xl bg-gradient-to-r from-violet-600 to-blue-600 px-5 py-2.5 text-sm font-semibold text-white"
                >
                  Save Order Changes
                </button>
              </form>
            )}

            {orders.map((ord) => {
              const waStatus = ord.whatsappNotification?.status;
              return (
                <div
                  key={ord.id}
                  className="rounded-2xl border border-white/[0.08] bg-[#101018] p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-3">
                      <span className="font-mono-num text-sm font-bold text-white">
                        {ord.orderNumber}
                      </span>
                      <span className="text-xs text-zinc-400">
                        {new Date(ord.createdAt).toLocaleString()}
                      </span>
                      <span className="text-xs text-violet-300 font-medium">
                        {ord.paymentMethod} · {ord.paymentStatus}
                      </span>
                      {waStatus && (
                        <span
                          className={`text-xs font-medium ${
                            waStatus === 'sent'
                              ? 'text-emerald-400'
                              : waStatus === 'failed'
                                ? 'text-rose-400'
                                : 'text-amber-300'
                          }`}
                        >
                          WhatsApp: {waStatus}
                        </span>
                      )}
                    </div>
                    <p className="text-sm text-zinc-200">
                      {ord.customerName} ({ord.customerPhone}) — {ord.shippingAddress}, {ord.city}
                    </p>
                    <p className="text-xs text-zinc-400">
                      {ord.items.map((i) => `${i.name} (UK ${i.size} × ${i.quantity})`).join(', ')}
                    </p>
                    {ord.whatsappNotification?.error && waStatus !== 'sent' && (
                      <p className="text-xs text-rose-300/90">{ord.whatsappNotification.error}</p>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                    {waStatus && waStatus !== 'sent' && (
                      <button
                        type="button"
                        disabled={retryingOrderId === ord.id}
                        onClick={() => handleRetryOrderWhatsApp(ord.id)}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-3 py-2 text-xs font-semibold text-emerald-300 hover:bg-emerald-500/20 disabled:opacity-40 transition"
                      >
                        <RefreshCw className="w-3.5 h-3.5" />
                        {retryingOrderId === ord.id ? 'Sending...' : 'Retry WA'}
                      </button>
                    )}
                    <span className="font-mono-num text-lg font-bold text-white">
                      ${ord.total.toFixed(2)}
                    </span>
                    <select
                      value={ord.status}
                      onChange={(e) => handleStatusChange(ord.id, e.target.value as OrderStatus)}
                      className="rounded-xl border border-white/15 bg-[#07070B] px-3 py-2 text-xs font-semibold text-white"
                    >
                      {(['Pending', 'Processing', 'Shipped', 'Delivered', 'Cancelled'] as const).map(
                        (st) => (
                          <option key={st} value={st}>
                            {st}
                          </option>
                        )
                      )}
                    </select>
                    <button
                      type="button"
                      onClick={() => setEditingOrder(ord)}
                      aria-label={`Edit order ${ord.orderNumber}`}
                      className="flex h-9 w-9 items-center justify-center rounded-lg border border-white/10 text-zinc-300 hover:border-blue-400 hover:text-white"
                    >
                      <Edit3 className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteOrder(ord.id)}
                      aria-label={`Delete order ${ord.orderNumber}`}
                      className="flex h-9 w-9 items-center justify-center rounded-lg border border-white/10 text-zinc-400 hover:border-rose-500 hover:text-rose-400"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* TAB 5: CUSTOMERS (EDIT REGISTERED) */}
        {tab === 'customers' && (
          <div className="space-y-4">
            {editingCustomer && (
              <form
                onSubmit={handleSaveCustomerEdit}
                className="rounded-2xl border border-violet-500/40 bg-[#101018] p-5 space-y-3"
              >
                <div className="flex items-center justify-between">
                  <h3 className="font-display text-base font-bold text-white">
                    Edit Customer Profile
                  </h3>
                  <button
                    type="button"
                    onClick={() => setEditingCustomer(null)}
                    className="text-xs text-zinc-400 hover:text-white"
                  >
                    Cancel
                  </button>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <input
                    required
                    type="text"
                    value={editingCustomer.name}
                    onChange={(e) =>
                      setEditingCustomer({ ...editingCustomer, name: e.target.value })
                    }
                    placeholder="Full Name"
                    className="rounded-xl border border-white/10 bg-[#07070B] px-3.5 py-2 text-sm text-white"
                  />
                  <input
                    required
                    type="email"
                    value={editingCustomer.email}
                    onChange={(e) =>
                      setEditingCustomer({ ...editingCustomer, email: e.target.value })
                    }
                    placeholder="Email"
                    className="rounded-xl border border-white/10 bg-[#07070B] px-3.5 py-2 text-sm text-white"
                  />
                  <input
                    type="text"
                    value={editingCustomer.phone ?? ''}
                    onChange={(e) =>
                      setEditingCustomer({ ...editingCustomer, phone: e.target.value })
                    }
                    placeholder="Phone"
                    className="rounded-xl border border-white/10 bg-[#07070B] px-3.5 py-2 text-sm text-white"
                  />
                </div>
                <button
                  type="submit"
                  className="rounded-xl bg-gradient-to-r from-violet-600 to-blue-600 px-4 py-2 text-xs font-semibold text-white"
                >
                  Save Customer
                </button>
              </form>
            )}

            <div className="overflow-x-auto rounded-2xl border border-white/[0.08] bg-[#101018]">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-white/[0.08] text-xs uppercase text-zinc-400">
                  <tr>
                    <th className="px-5 py-4">Customer</th>
                    <th className="px-5 py-4">Email</th>
                    <th className="px-5 py-4">Phone</th>
                    <th className="px-5 py-4">Orders</th>
                    <th className="px-5 py-4 text-right">Total Spent</th>
                    <th className="px-5 py-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.06]">
                  {customers.map((cust) => (
                    <tr key={cust.id} className="hover:bg-white/[0.02]">
                      <td className="px-5 py-4 font-medium text-white">
                        {cust.name}
                        {!cust.isRegistered && (
                          <span className="ml-2 text-[10px] text-zinc-500">(guest)</span>
                        )}
                      </td>
                      <td className="px-5 py-4 text-zinc-300">{cust.email}</td>
                      <td className="px-5 py-4 text-zinc-400 font-mono-num">
                        {cust.phone || '—'}
                      </td>
                      <td className="px-5 py-4 font-mono-num text-zinc-200">{cust.orderCount}</td>
                      <td className="px-5 py-4 text-right font-mono-num font-semibold text-white">
                        ${cust.totalSpent.toFixed(2)}
                      </td>
                      <td className="px-5 py-4 text-right">
                        {cust.isRegistered ? (
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => setEditingCustomer(cust)}
                              aria-label={`Edit ${cust.name}`}
                              className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/10 text-zinc-300 hover:border-blue-400 hover:text-white"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteCustomer(cust.id)}
                              aria-label={`Delete ${cust.name}`}
                              className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/10 text-zinc-400 hover:text-rose-400"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        ) : (
                          <span className="text-[11px] text-zinc-500">Edit in Orders</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 6: COUPONS */}
        {tab === 'coupons' && (
          <CouponsTab coupons={coupons} onRefresh={loadOverview} onFeedback={setFeedback} />
        )}

        {/* TAB 7: REVIEWS */}
        {tab === 'reviews' && (
          <ReviewsTab
            reviews={reviews}
            products={products}
            onRefresh={async () => {
              await loadOverview();
              await onRefreshCatalog();
            }}
            onFeedback={setFeedback}
          />
        )}

        {/* TAB 8: SITE CONTENT */}
        {tab === 'content' && (
          <SiteContentEditor
            initialContent={siteContent}
            onSaved={async (updated) => {
              setSiteContent(updated);
              await onRefreshCatalog();
            }}
            onFeedback={setFeedback}
          />
        )}

        {/* TAB 9: INBOX & SUBSCRIBERS */}
        {tab === 'inbox' && (
          <InboxTab
            newsletter={newsletter}
            contacts={contacts}
            onRefresh={loadOverview}
            onFeedback={setFeedback}
          />
        )}

        {/* TAB 10: WHATSAPP SETTINGS & DELIVERY LOGS */}
        {tab === 'whatsapp' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            <form
              onSubmit={handleSaveWhatsAppSettings}
              className="lg:col-span-6 rounded-2xl border border-white/[0.08] bg-[#101018] p-6 space-y-5"
            >
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="font-display text-lg font-bold text-white">
                    Meta WhatsApp Business Cloud API
                  </h2>
                  <p className="text-xs text-zinc-400 mt-0.5">
                    Credentials are stored securely on the server and never exposed to customers.
                  </p>
                </div>
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={waSettings.enabled}
                    onChange={(e) =>
                      setWaSettings((s) => ({ ...s, enabled: e.target.checked }))
                    }
                    className="h-4 w-4 accent-emerald-500 rounded"
                  />
                  <span className="text-xs font-semibold text-white">
                    {waSettings.enabled ? 'Enabled' : 'Disabled'}
                  </span>
                </label>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs text-zinc-400 mb-1">
                    WhatsApp Business Phone Number
                  </label>
                  <input
                    type="text"
                    value={waSettings.businessPhoneNumber}
                    onChange={(e) =>
                      setWaSettings((s) => ({ ...s, businessPhoneNumber: e.target.value }))
                    }
                    placeholder="923001234567"
                    className="font-mono-num w-full rounded-xl border border-white/10 bg-[#07070B] px-3.5 py-2.5 text-sm text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs text-zinc-400 mb-1">
                    WhatsApp Business Phone Number ID
                  </label>
                  <input
                    type="text"
                    value={waSettings.phoneNumberId}
                    onChange={(e) =>
                      setWaSettings((s) => ({ ...s, phoneNumberId: e.target.value }))
                    }
                    placeholder="109876543210123"
                    className="font-mono-num w-full rounded-xl border border-white/10 bg-[#07070B] px-3.5 py-2.5 text-sm text-white"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs text-zinc-400 mb-1">
                  Meta WhatsApp Business Account ID (WABA ID)
                </label>
                <input
                  type="text"
                  value={waSettings.businessAccountId}
                  onChange={(e) =>
                    setWaSettings((s) => ({ ...s, businessAccountId: e.target.value }))
                  }
                  placeholder="209876543210987"
                  className="font-mono-num w-full rounded-xl border border-white/10 bg-[#07070B] px-3.5 py-2.5 text-sm text-white"
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-xs text-zinc-400">
                    WhatsApp Cloud API Access Token
                  </label>
                  {waSettings.hasAccessToken && (
                    <span className="font-mono-num text-[11px] text-emerald-400">
                      Saved: {waSettings.accessTokenMasked}
                    </span>
                  )}
                </div>
                <input
                  type="password"
                  value={waAccessTokenInput}
                  onChange={(e) => setWaAccessTokenInput(e.target.value)}
                  placeholder={
                    waSettings.hasAccessToken
                      ? 'Leave blank to keep existing token, or paste new token'
                      : 'Paste permanent Meta system user access token'
                  }
                  className="w-full rounded-xl border border-white/10 bg-[#07070B] px-3.5 py-2.5 text-sm text-white"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 border-t border-white/[0.06]">
                <div>
                  <label className="block text-xs text-zinc-400 mb-1">Messaging Mode</label>
                  <select
                    value={waSettings.messagingMode}
                    onChange={(e) =>
                      setWaSettings((s) => ({
                        ...s,
                        messagingMode: e.target.value as 'auto' | 'text' | 'template',
                      }))
                    }
                    className="w-full rounded-xl border border-white/10 bg-[#07070B] px-3 py-2.5 text-xs text-white"
                  >
                    <option value="auto">Auto (Text + Template Fallback)</option>
                    <option value="text">Formatted Order Text</option>
                    <option value="template">Approved Meta Template</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs text-zinc-400 mb-1">
                    Approved Template Name
                  </label>
                  <input
                    type="text"
                    value={waSettings.templateName}
                    onChange={(e) =>
                      setWaSettings((s) => ({ ...s, templateName: e.target.value }))
                    }
                    placeholder="new_website_order"
                    className="w-full rounded-xl border border-white/10 bg-[#07070B] px-3 py-2.5 text-xs text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs text-zinc-400 mb-1">Template Lang</label>
                  <input
                    type="text"
                    value={waSettings.templateLanguage}
                    onChange={(e) =>
                      setWaSettings((s) => ({ ...s, templateLanguage: e.target.value }))
                    }
                    placeholder="en_US"
                    className="w-full rounded-xl border border-white/10 bg-[#07070B] px-3 py-2.5 text-xs text-white"
                  />
                </div>
              </div>

              <div className="flex flex-wrap gap-3 pt-2">
                <button
                  type="submit"
                  disabled={savingWa}
                  className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 via-blue-600 to-pink-600 px-5 py-3 text-sm font-semibold text-white hover:brightness-110 disabled:opacity-50 transition"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  {savingWa ? 'Saving...' : 'Save Settings'}
                </button>
                <button
                  type="button"
                  disabled={testingWa}
                  onClick={handleTestWhatsApp}
                  className="inline-flex items-center justify-center gap-2 rounded-xl border border-emerald-500/40 bg-emerald-500/15 px-5 py-3 text-sm font-semibold text-emerald-300 hover:bg-emerald-500/25 disabled:opacity-50 transition"
                >
                  <Send className="w-4 h-4" />
                  {testingWa ? 'Testing...' : 'Test WhatsApp'}
                </button>
              </div>
            </form>

            <div className="lg:col-span-6 space-y-6">
              {waTestPreview && (
                <div className="rounded-2xl border border-white/[0.08] bg-[#101018] p-5">
                  <h3 className="font-display text-sm font-bold text-white mb-2">
                    Latest WhatsApp Message Payload Preview
                  </h3>
                  <pre className="whitespace-pre-wrap text-xs text-zinc-300 bg-[#07070B] rounded-xl p-4 border border-white/[0.06] max-h-60 overflow-y-auto font-sans">
                    {waTestPreview}
                  </pre>
                </div>
              )}

              <div className="rounded-2xl border border-white/[0.08] bg-[#101018] p-6">
                <h2 className="font-display text-lg font-bold text-white mb-4">
                  WhatsApp Notification Logs
                </h2>
                {waLogs.length === 0 ? (
                  <p className="text-sm text-zinc-400">
                    No WhatsApp delivery logs yet. Place a test order or click Test WhatsApp.
                  </p>
                ) : (
                  <div className="space-y-3 max-h-[460px] overflow-y-auto pr-1">
                    {waLogs.map((log) => (
                      <div
                        key={log.id}
                        className="rounded-xl border border-white/[0.06] bg-[#07070B] p-4 space-y-1.5"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2 text-xs">
                            <span className="font-mono-num font-bold text-white">
                              {log.orderNumber || 'TEST'}
                            </span>
                            <span className="text-zinc-500">·</span>
                            <span className="text-zinc-400">{log.mode}</span>
                            <span className="text-zinc-500">·</span>
                            <span className="font-mono-num text-zinc-400">
                              To: {log.recipient}
                            </span>
                          </div>
                          <span
                            className={`text-xs font-semibold ${
                              log.status === 'sent'
                                ? 'text-emerald-400'
                                : log.status === 'failed'
                                  ? 'text-rose-400'
                                  : 'text-amber-300'
                            }`}
                          >
                            {log.status}
                          </span>
                        </div>
                        {log.messageId && (
                          <p className="font-mono-num text-[11px] text-zinc-400 truncate">
                            Meta ID: {log.messageId}
                          </p>
                        )}
                        {log.error && (
                          <p className="text-xs text-rose-300">{log.error}</p>
                        )}
                        <p className="text-[11px] text-zinc-500">
                          {new Date(log.createdAt).toLocaleString()}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
