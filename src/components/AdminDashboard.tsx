import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  BarChart3,
  Edit3,
  FolderPlus,
  ImagePlus,
  Package,
  Plus,
  ShoppingBag,
  Trash2,
  Users,
} from 'lucide-react';
import { api } from '../api/client.ts';
import type {
  Audience,
  CategoryItem,
  CustomerSummary,
  Order,
  OrderStatus,
  Product,
  SalesReport,
} from '../types.ts';
import { ShoeImage } from './ShoeImage.tsx';

interface AdminDashboardProps {
  products: Product[];
  categories: CategoryItem[];
  onBack: () => void;
  onRefreshCatalog: () => Promise<void>;
}

type AdminTab = 'reports' | 'products' | 'categories' | 'orders' | 'customers';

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
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState('');

  // Product Form State
  const [editingId, setEditingId] = useState<string | null>(null);
  const [prodName, setProdName] = useState('');
  const [prodBrand, setProdBrand] = useState('STEPZONE LAB');
  const [prodCategory, setProdCategory] = useState('Sneakers');
  const [prodAudience, setProdAudience] = useState<Audience>('Unisex');
  const [prodOrigPrice, setProdOrigPrice] = useState('220');
  const [prodPrice, setProdPrice] = useState('179');
  const [prodStock, setProdStock] = useState('25');
  const [prodDesc, setProdDesc] = useState('');
  const [prodImageUrl, setProdImageUrl] = useState(
    '/src/assets/images/shoe_phantom_neon_1795699382972.jpg'
  );
  const [uploadingImg, setUploadingImg] = useState(false);

  // Category Form State
  const [catName, setCatName] = useState('');
  const [catSubtitle, setCatSubtitle] = useState('');
  const [catImage, setCatImage] = useState(
    '/src/assets/images/shoe_cobalt_sprint_1795699383053.jpg'
  );

  const loadOverview = async () => {
    setLoading(true);
    try {
      const data = await api.getAdminOverview();
      setReport(data.report);
      setOrders(data.orders);
      setCustomers(data.customers);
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
    setProdName('');
    setProdBrand('STEPZONE LAB');
    setProdCategory('Sneakers');
    setProdAudience('Unisex');
    setProdOrigPrice('220');
    setProdPrice('179');
    setProdStock('25');
    setProdDesc('');
    setProdImageUrl('/src/assets/images/shoe_phantom_neon_1795699382972.jpg');
  };

  const handleEditProduct = (p: Product) => {
    setEditingId(p.id);
    setProdName(p.name);
    setProdBrand(p.brand);
    setProdCategory(p.category);
    setProdAudience(p.audience);
    setProdOrigPrice(String(p.originalPrice));
    setProdPrice(String(p.price));
    setProdStock(String(p.stock));
    setProdDesc(p.description);
    setProdImageUrl(p.images[0] ?? '');
    setTab('products');
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingImg(true);
    const reader = new FileReader();
    reader.onload = async () => {
      try {
        const res = await api.uploadAdminImage(String(reader.result));
        setProdImageUrl(res.url);
        setFeedback('Product image uploaded successfully.');
      } catch (err) {
        setFeedback(err instanceof Error ? err.message : 'Image upload failed');
      } finally {
        setUploadingImg(false);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback('');
    try {
      const payload = {
        name: prodName,
        brand: prodBrand,
        category: prodCategory,
        audience: prodAudience,
        originalPrice: Number(prodOrigPrice),
        price: Number(prodPrice),
        stock: Number(prodStock),
        description: prodDesc,
        images: [prodImageUrl],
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

  const handleAddCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.createCategory({
        name: catName,
        subtitle: catSubtitle,
        image: catImage,
        filterType: 'category',
        filterValue: catName,
      });
      setCatName('');
      setCatSubtitle('');
      setFeedback('Category created.');
      await onRefreshCatalog();
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'Failed to create category');
    }
  };

  const handleDeleteCategory = async (id: string) => {
    try {
      await api.deleteCategory(id);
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

  const tabs: { id: AdminTab; label: string; icon: typeof BarChart3 }[] = [
    { id: 'reports', label: 'Sales Reports', icon: BarChart3 },
    { id: 'products', label: 'Products', icon: Package },
    { id: 'categories', label: 'Categories', icon: FolderPlus },
    { id: 'orders', label: 'Orders', icon: ShoppingBag },
    { id: 'customers', label: 'Customers', icon: Users },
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
            <h1 className="font-display text-3xl font-bold text-white">STEPZONE Owner Console</h1>
          </div>

          {feedback && (
            <div className="rounded-xl border border-violet-500/40 bg-violet-950/30 px-4 py-2 text-xs font-medium text-violet-200">
              {feedback}
            </div>
          )}
        </div>

        {/* Navigation Tabs */}
        <div className="flex flex-wrap gap-2 rounded-2xl border border-white/[0.08] bg-[#101018] p-2 mb-8">
          {tabs.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-semibold transition whitespace-nowrap ${
                  tab === item.id
                    ? 'bg-gradient-to-r from-violet-600 via-blue-600 to-pink-600 text-white'
                    : 'text-zinc-400 hover:text-white'
                }`}
              >
                <Icon className="w-4 h-4" />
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
                  {/* Category Breakdown */}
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

                  {/* Payment Breakdown */}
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

        {/* TAB 2: PRODUCTS */}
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

              <div>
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

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-zinc-400 mb-1">Brand</label>
                  <input
                    required
                    type="text"
                    value={prodBrand}
                    onChange={(e) => setProdBrand(e.target.value)}
                    className="w-full rounded-xl border border-white/10 bg-[#07070B] px-3.5 py-2.5 text-sm text-white focus:border-violet-500 focus:outline-none"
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

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-zinc-400 mb-1">Category</label>
                  <select
                    value={prodCategory}
                    onChange={(e) => setProdCategory(e.target.value)}
                    className="w-full rounded-xl border border-white/10 bg-[#07070B] px-3.5 py-2.5 text-sm text-white"
                  >
                    <option value="Sneakers">Sneakers</option>
                    <option value="Running Shoes">Running Shoes</option>
                    <option value="Sports Shoes">Sports Shoes</option>
                    <option value="Casual Shoes">Casual Shoes</option>
                    <option value="Formal Shoes">Formal Shoes</option>
                    <option value="Kids Shoes">Kids Shoes</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs text-zinc-400 mb-1">Stock</label>
                  <input
                    required
                    type="number"
                    min={0}
                    value={prodStock}
                    onChange={(e) => setProdStock(e.target.value)}
                    className="font-mono-num w-full rounded-xl border border-white/10 bg-[#07070B] px-3.5 py-2.5 text-sm text-white"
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

              <div>
                <label className="block text-xs text-zinc-400 mb-1">
                  Product Image URL or Upload
                </label>
                <input
                  type="text"
                  value={prodImageUrl}
                  onChange={(e) => setProdImageUrl(e.target.value)}
                  className="w-full rounded-xl border border-white/10 bg-[#07070B] px-3.5 py-2 text-xs text-white mb-2"
                />
                <label className="inline-flex items-center gap-2 cursor-pointer rounded-xl border border-white/15 bg-white/[0.04] px-3.5 py-2 text-xs font-medium text-zinc-200 hover:bg-white/[0.08]">
                  <ImagePlus className="w-4 h-4 text-violet-400" />
                  {uploadingImg ? 'Uploading...' : 'Upload Image File'}
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    onChange={handleFileUpload}
                    className="hidden"
                  />
                </label>
              </div>

              <div>
                <label className="block text-xs text-zinc-400 mb-1">Description</label>
                <textarea
                  rows={3}
                  value={prodDesc}
                  onChange={(e) => setProdDesc(e.target.value)}
                  placeholder="Materials, cushioning tech, and silhouette details..."
                  className="w-full rounded-xl border border-white/10 bg-[#07070B] px-3.5 py-2.5 text-sm text-white focus:border-violet-500 focus:outline-none"
                />
              </div>

              <button
                type="submit"
                className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 via-blue-600 to-pink-600 px-5 py-3 text-sm font-semibold text-white hover:brightness-110 transition"
              >
                <Plus className="w-4 h-4" />
                {editingId ? 'Save Changes' : 'Add Product to Store'}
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

        {/* TAB 3: CATEGORIES */}
        {tab === 'categories' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            <form
              onSubmit={handleAddCategory}
              className="lg:col-span-4 rounded-2xl border border-white/[0.08] bg-[#101018] p-6 space-y-4"
            >
              <h2 className="font-display text-lg font-bold text-white">Add Category</h2>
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
              <div>
                <label className="block text-xs text-zinc-400 mb-1">Image Path</label>
                <input
                  type="text"
                  value={catImage}
                  onChange={(e) => setCatImage(e.target.value)}
                  className="w-full rounded-xl border border-white/10 bg-[#07070B] px-3.5 py-2 text-xs text-white"
                />
              </div>
              <button
                type="submit"
                className="w-full rounded-xl bg-gradient-to-r from-violet-600 to-blue-600 px-4 py-3 text-sm font-semibold text-white"
              >
                Create Category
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
                  <button
                    type="button"
                    onClick={() => handleDeleteCategory(c.id)}
                    aria-label={`Delete ${c.name}`}
                    className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/10 text-zinc-400 hover:text-rose-400"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB 4: ORDERS */}
        {tab === 'orders' && (
          <div className="space-y-4">
            {orders.map((ord) => (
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
                  </div>
                  <p className="text-sm text-zinc-200">
                    {ord.customerName} ({ord.customerPhone}) — {ord.shippingAddress}, {ord.city}
                  </p>
                  <p className="text-xs text-zinc-400">
                    {ord.items.map((i) => `${i.name} (UK ${i.size} × ${i.quantity})`).join(', ')}
                  </p>
                </div>

                <div className="flex items-center gap-4 shrink-0">
                  <span className="font-mono-num text-lg font-bold text-white">
                    ${ord.total.toFixed(2)}
                  </span>
                  <select
                    value={ord.status}
                    onChange={(e) => handleStatusChange(ord.id, e.target.value as OrderStatus)}
                    className="rounded-xl border border-white/15 bg-[#07070B] px-3 py-2 text-xs font-semibold text-white focus:border-violet-500 focus:outline-none"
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
            ))}
          </div>
        )}

        {/* TAB 5: CUSTOMERS */}
        {tab === 'customers' && (
          <div className="overflow-x-auto rounded-2xl border border-white/[0.08] bg-[#101018]">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-white/[0.08] text-xs uppercase text-zinc-400">
                <tr>
                  <th className="px-5 py-4">Customer</th>
                  <th className="px-5 py-4">Email</th>
                  <th className="px-5 py-4">Phone</th>
                  <th className="px-5 py-4">Orders</th>
                  <th className="px-5 py-4 text-right">Total Spent</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.06]">
                {customers.map((cust) => (
                  <tr key={cust.id} className="hover:bg-white/[0.02]">
                    <td className="px-5 py-4 font-medium text-white">{cust.name}</td>
                    <td className="px-5 py-4 text-zinc-300">{cust.email}</td>
                    <td className="px-5 py-4 text-zinc-400 font-mono-num">
                      {cust.phone || '—'}
                    </td>
                    <td className="px-5 py-4 font-mono-num text-zinc-200">{cust.orderCount}</td>
                    <td className="px-5 py-4 text-right font-mono-num font-semibold text-white">
                      ${cust.totalSpent.toFixed(2)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </section>
  );
}
