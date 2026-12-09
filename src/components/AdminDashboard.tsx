import React, { useState, useEffect } from 'react';
import { useStore } from '../context/StoreContext';
import { Product, OrderStatus, CategoryId } from '../types';
import { resolveImage, heroCockpitImg, onImageErrorFallback } from '../assets/images';
import {
  ShieldCheck,
  Package,
  ShoppingBag,
  DollarSign,
  AlertTriangle,
  Plus,
  Trash2,
  Edit3,
  Search,
  Check,
  X,
  RefreshCw,
  Users,
  Layers,
  ArrowUpDown,
  TrendingUp,
  CreditCard,
  CheckCircle2,
  XCircle,
  ShieldAlert,
  Database,
  Store,
  Clock,
  Send,
  Navigation,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import { AdminDeliveriesTab } from './AdminDeliveriesTab';
import { BulkCatalogControls } from './BulkCatalogControls';
import { CatalogProductFormFields, ProductEditorFormState } from './CatalogProductFormFields';
import { djangoApi } from '../lib/djangoApi';

export const AdminDashboard: React.FC = () => {
  const {
    products,
    categories,
    allCategories,
    totalProductsCount,
    orders,
    currentUser,
    sellers,
    commissionLedgers,
    sellerPayouts,
    approveSellerKYC,
    rejectSellerKYC,
    recordSellerPayout,
    matureEscrowLedgers,
    addProduct,
    editProduct,
    deleteProduct,
    updateInventoryStock,
    updateOrderStatus,
    verifyPaymentRecord,
    addCategory,
    refreshCatalog,
    resetAllDemoData,
    setIsAdminMode,
    setActiveTab,
    signIn,
    claimAdminAccount,
    adminClaimed,
    isSupabaseActive,
    isDjangoConnected,
  } = useStore();

  const [adminTab, setAdminTab] = useState<
    'overview' | 'orders' | 'deliveries' | 'payments' | 'products' | 'inventory' | 'categories' | 'customers' | 'sellers' | 'commissions' | 'payouts'
  >('overview');
  const [productSearch, setProductSearch] = useState('');
  const [adminProdCategoryFilter, setAdminProdCategoryFilter] = useState('all');
  const [adminProdPage, setAdminProdPage] = useState(1);
  const [adminPagedItems, setAdminPagedItems] = useState<Product[] | null>(null);
  const [adminPagedMeta, setAdminPagedMeta] = useState<{ totalCount: number; totalPages: number } | null>(null);
  const [productSaveError, setProductSaveError] = useState<string | null>(null);
  const [categoryError, setCategoryError] = useState<string | null>(null);

  const [orderFilter, setOrderFilter] = useState<string>('all');
  const [rejectReasonMap, setRejectReasonMap] = useState<Record<string, string>>({});
  const [rejectingOrderId, setRejectingOrderId] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const [confirmDeleteProductId, setConfirmDeleteProductId] = useState<string | null>(null);
  const [escrowNotice, setEscrowNotice] = useState<string | null>(null);

  // Payout submission state
  const [selectedPayoutSellerId, setSelectedPayoutSellerId] = useState<string>('');
  const [payoutAmountInput, setPayoutAmountInput] = useState<string>('');
  const [payoutIbftInput, setPayoutIbftInput] = useState<string>('');
  const [payoutNotesInput, setPayoutNotesInput] = useState<string>('Bi-monthly cleared sales settlement');
  const [payoutSuccessMessage, setPayoutSuccessMessage] = useState<string | null>(null);
  const [payoutErrorMessage, setPayoutErrorMessage] = useState<string | null>(null);

  // Modal states for Product Add/Edit
  const [isProductModalOpen, setIsProductModalOpen] = useState(false);

  useEffect(() => {
    if (!isProductModalOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsProductModalOpen(false);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isProductModalOpen]);

  const [editingProductId, setEditingProductId] = useState<string | null>(null);
  const [productForm, setProductForm] = useState<ProductEditorFormState>({
    sku: '',
    name: '',
    brand: '',
    category: 'interior',
    subcategory: '',
    price: '49.99',
    originalPrice: '65.00',
    stock: '20',
    image: heroCockpitImg,
    galleryText: '',
    description: '',
    featuresText: 'Universal ergonomic fit\nDurable automotive-grade materials',
    vehicleCompatibilities: [{ make: '', model: '', yearFrom: null, yearTo: null, isUniversal: true }],
    variations: [],
  });

  // Category Add State
  const [newCatName, setNewCatName] = useState('');
  const [newCatDesc, setNewCatDesc] = useState('');
  const [newCatParentId, setNewCatParentId] = useState<string>('');

  // Server-backed paginated product search for Admin Products tab
  useEffect(() => {
    if (adminTab !== 'products' || !isDjangoConnected || !currentUser?.isAdmin) {
      return;
    }
    let cancelled = false;
    const timer = setTimeout(async () => {
      const res = await djangoApi.listProducts({
        q: productSearch.trim() || undefined,
        category: adminProdCategoryFilter !== 'all' ? adminProdCategoryFilter : undefined,
        includeUnapproved: true,
        sort: 'newest',
        page: adminProdPage,
        pageSize: 15,
      });
      if (!cancelled && res.ok && res.data && Array.isArray(res.data.items)) {
        setAdminPagedItems(res.data.items.map(p => ({ ...p, image: resolveImage(p.image, p.id) })));
        setAdminPagedMeta({ totalCount: res.data.totalCount, totalPages: res.data.totalPages });
      }
    }, 180);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [adminTab, isDjangoConnected, currentUser?.isAdmin, productSearch, adminProdCategoryFilter, adminProdPage, products]);

  // Metrics calculation
  const totalRevenue = orders.reduce((sum, o) => sum + (o.status !== 'Cancelled' ? o.totalAmount : 0), 0);
  const activeOrdersCount = orders.filter(
    o => o.status === 'Pending' || o.status === 'Confirmed' || o.status === 'Processing' || o.status === 'Shipped'
  ).length;
  const lowStockCount = products.filter(p => p.stock <= 5).length;
  const outOfStockCount = products.filter(p => p.stock === 0).length;

  // Pending Pakistan manual payment verifications
  const pendingPaymentApprovals = orders.filter(
    o => o.paymentStatus === 'Pending Verification' && o.paymentMethod !== 'Cash on Delivery (COD)'
  );

  // Multi-vendor marketplace metrics
  const pendingSellersCount = sellers.filter(s => s.status === 'pending_approval').length;
  const totalMarketplaceGMV = commissionLedgers.reduce((acc, curr) => acc + curr.subtotal, 0);
  const totalPlatformComm = commissionLedgers.reduce((acc, curr) => acc + curr.platformFee, 0);
  const totalEscrowHeld = commissionLedgers
    .filter(cl => cl.status === 'held_escrow')
    .reduce((acc, curr) => acc + curr.sellerPayoutAmount, 0);
  const totalAvailablePayouts = commissionLedgers
    .filter(cl => cl.status === 'available_for_payout')
    .reduce((acc, curr) => acc + curr.sellerPayoutAmount, 0);

  // Authorization Guard: Require Admin Role
  if (!currentUser?.isAdmin) {
    return (
      <div className="max-w-xl mx-auto px-4 py-16 text-center space-y-6 text-[#0B0D0C]">
        <div className="w-16 h-16 rounded-2xl bg-[#0B0D0C] text-[#75B900] flex items-center justify-center mx-auto shadow-sm">
          <ShieldAlert className="w-8 h-8" />
        </div>

        <div className="space-y-2">
          <div className="text-xs font-mono font-semibold text-[#4A7700] uppercase tracking-wider">
            Admin Authorization Required
          </div>
          <h1 className="font-display text-2xl font-bold text-[#0B0D0C]">
            Restricted Administrator Portal
          </h1>
          <p className="text-xs text-[#4E5550] max-w-md mx-auto leading-relaxed">
            Access to catalog modifications, inventory levels, order dispatches, and Pakistan bank transfer payment verification is strictly protected by administrative authorization.
          </p>
        </div>

        <div className="p-4 bg-[#FFFFFF] border border-[#E3E7E0] rounded-xl text-left text-xs space-y-2 shadow-xs">
          <span className="font-semibold text-[#0B0D0C] block">Current Session</span>
          <p className="text-[#4E5550]">
            Signed in as: <span className="text-[#0B0D0C] font-mono font-medium">{currentUser?.email || 'Guest / Unauthenticated'}</span>
          </p>
          <p className="text-[#4E5550]">
            Administrative Role: <span className="text-rose-600 font-mono font-semibold">Unauthorized</span>
          </p>
        </div>

        <AdminAuthForm
          adminClaimed={adminClaimed}
          signIn={signIn}
          claimAdminAccount={claimAdminAccount}
          onBack={() => {
            setIsAdminMode(false);
            setActiveTab('store');
          }}
        />
      </div>
    );
  }

  const handleOpenAddProduct = () => {
    setEditingProductId(null);
    setProductSaveError(null);
    setProductForm({
      sku: '',
      name: '',
      brand: '',
      category: 'interior',
      subcategory: '',
      price: '49.99',
      originalPrice: '65.00',
      stock: '15',
      image: heroCockpitImg,
      galleryText: '',
      description: 'Engineered for exceptional automotive endurance, seamless vehicle fitment, and elevated interior aesthetics.',
      featuresText: 'Universal modular installation\nHigh-heat resistant composite\nPrecision CAD engineered',
      vehicleCompatibilities: [{ make: '', model: '', yearFrom: null, yearTo: null, isUniversal: true }],
      variations: [],
    });
    setIsProductModalOpen(true);
  };

  const handleOpenEditProduct = (prod: Product) => {
    setEditingProductId(prod.id);
    setProductSaveError(null);
    const structuredCompat =
      prod.vehicleCompatibilities && prod.vehicleCompatibilities.length > 0
        ? prod.vehicleCompatibilities
        : (prod.compatibleVehicles || []).map(lbl =>
            lbl.toLowerCase() === 'universal' || lbl.toLowerCase() === 'all vehicles'
              ? { make: '', model: '', yearFrom: null, yearTo: null, isUniversal: true }
              : { make: lbl.split(' ')[0] || '', model: lbl.split(' ').slice(1).join(' ') || lbl, yearFrom: null, yearTo: null, isUniversal: false }
          );
    const extraGallery = (prod.images || []).filter(img => img && img !== prod.image);

    setProductForm({
      sku: prod.sku || '',
      name: prod.name,
      brand: prod.brand || '',
      category: prod.category,
      subcategory: prod.subcategory || '',
      price: String(prod.price),
      originalPrice: prod.originalPrice ? String(prod.originalPrice) : '',
      stock: String(prod.stock),
      image: prod.image,
      galleryText: extraGallery.join(' | '),
      description: prod.description,
      featuresText: (prod.features || []).join('\n'),
      vehicleCompatibilities: structuredCompat,
      variations: prod.variations || [],
    });
    setIsProductModalOpen(true);
  };

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!productForm.name.trim()) return;
    setProductSaveError(null);

    const galleryList = productForm.galleryText
      .split(/[|,\n]+/)
      .map(s => s.trim())
      .filter(Boolean);
    const featuresList = productForm.featuresText
      .split('\n')
      .map(s => s.trim())
      .filter(Boolean);
    const compatPayload = productForm.vehicleCompatibilities.filter(
      vc => vc.isUniversal || vc.make.trim() || vc.model.trim()
    );
    const cleanVars = productForm.variations.filter(v => v.sku.trim() && v.name.trim());
    const computedStock =
      cleanVars.length > 0
        ? cleanVars.reduce((sum, v) => sum + Math.max(0, Number(v.stock) || 0), 0)
        : Math.max(0, Number(productForm.stock) || 0);

    const payload: Partial<Product> = {
      sku: productForm.sku.trim() || undefined,
      name: productForm.name.trim(),
      brand: productForm.brand.trim(),
      category: productForm.category as CategoryId,
      subcategory: productForm.subcategory || null,
      price: Number(productForm.price),
      originalPrice: productForm.originalPrice ? Number(productForm.originalPrice) : null,
      stock: computedStock,
      image: productForm.image,
      images: [productForm.image, ...galleryList],
      description: productForm.description.trim(),
      features: featuresList,
      vehicleCompatibilities: compatPayload,
      variations: cleanVars,
    };

    const res = editingProductId
      ? await editProduct(editingProductId, payload)
      : await addProduct({
          ...(payload as Omit<Product, 'id'>),
          rating: 5.0,
          reviewCount: 0,
          specifications: {
            Origin: 'Mesam Enterprises Engineering',
            Condition: 'Brand New Factory Sealed',
            Warranty: '1 Year Standard Warranty',
          },
          isFeatured: false,
        });

    if (!res.success) {
      setProductSaveError(res.error || 'Could not save product.');
      return;
    }
    setIsProductModalOpen(false);
  };

  const handleAddCategorySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setCategoryError(null);
    if (newCatName.trim()) {
      const res = await addCategory(
        newCatName.trim(),
        newCatDesc.trim() || 'Automotive accessories and parts',
        newCatParentId || null
      );
      if (!res.success) {
        setCategoryError(res.error || 'Unable to create category.');
        return;
      }
      setNewCatName('');
      setNewCatDesc('');
      setNewCatParentId('');
    }
  };

  const localAdminProducts = products.filter(
    p =>
      (adminProdCategoryFilter === 'all' || p.category === adminProdCategoryFilter || p.subcategory === adminProdCategoryFilter) &&
      (p.name.toLowerCase().includes(productSearch.toLowerCase()) ||
        (p.sku || '').toLowerCase().includes(productSearch.toLowerCase()) ||
        (p.brand || '').toLowerCase().includes(productSearch.toLowerCase()) ||
        p.category.toLowerCase().includes(productSearch.toLowerCase()))
  );
  const filteredProducts = adminPagedItems ?? localAdminProducts;
  const adminProductsTotal = adminPagedMeta?.totalCount ?? localAdminProducts.length;
  const adminProductsTotalPages = adminPagedMeta?.totalPages ?? 1;

  const filteredOrders = orders.filter(o => {
    if (orderFilter === 'all') return true;
    return o.status.toLowerCase() === orderFilter.toLowerCase();
  });

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6 text-[#0B0D0C]">
      {/* Admin Top Header Banner */}
      <div className="bg-[#0B0D0C] text-[#FFFFFF] rounded-2xl p-5 sm:p-6 flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-xs">
        <div className="flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-xl bg-[#171A18] border border-white/10 text-[#75B900] flex items-center justify-center shrink-0">
            <ShieldCheck className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-lg sm:text-xl font-bold text-[#FFFFFF] font-display">
                Store Administrator Control Panel
              </h1>
              <span className="px-2.5 py-0.5 rounded bg-[#75B900] text-[#0B0D0C] text-[10px] font-mono font-bold uppercase">
                Admin: {currentUser.name}
              </span>
              {isSupabaseActive && (
                <span className="px-2 py-0.5 rounded bg-[#171A18] text-[#75B900] border border-white/15 text-[10px] font-mono flex items-center gap-1">
                  <Database className="w-2.5 h-2.5" />
                  <span>PostgreSQL Active</span>
                </span>
              )}
            </div>
            <p className="text-xs text-[#C5CCC0] mt-1">
              Manage automotive products, stock levels, order dispatches, seller KYC, and Pakistan bank & wallet payment verifications.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {confirmReset ? (
            <div className="flex items-center gap-1.5 bg-[#171A18] border border-rose-500/40 rounded-lg px-2.5 py-1.5 text-xs">
              <span className="text-rose-300">Reset demo data?</span>
              <button
                type="button"
                onClick={() => {
                  resetAllDemoData();
                  setConfirmReset(false);
                }}
                className="px-2 py-0.5 bg-rose-600 hover:bg-rose-500 text-white font-semibold rounded cursor-pointer"
              >
                Confirm
              </button>
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="px-2 py-0.5 bg-white/10 hover:bg-white/20 text-[#FFFFFF] rounded cursor-pointer"
              >
                Cancel
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="px-3 py-2 bg-[#171A18] hover:bg-white/10 text-[#C5CCC0] hover:text-[#FFFFFF] rounded-lg text-xs border border-white/15 flex items-center gap-1.5 transition-colors cursor-pointer"
              title="Reset store data to default state"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Reset Demo Data</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => {
              setIsAdminMode(false);
              setActiveTab('store');
            }}
            className="px-4 py-2 bg-[#75B900] hover:bg-[#66A300] text-[#0B0D0C] rounded-lg text-xs font-bold transition-colors cursor-pointer"
          >
            View Customer Store
          </button>
        </div>
      </div>

      {/* Tab Navigation */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-2.5 border-b border-[#D7DDD3] text-xs">
        {[
          { id: 'overview', label: 'Overview & Reports', icon: TrendingUp },
          {
            id: 'sellers',
            label: `Seller KYC Approvals (${pendingSellersCount})`,
            icon: Store,
            badge: pendingSellersCount > 0 ? pendingSellersCount : undefined
          },
          { id: 'commissions', label: '5% Commission & Escrow', icon: DollarSign },
          { id: 'payouts', label: 'Disburse Payouts (IBFT)', icon: Send },
          { id: 'orders', label: `Orders (${orders.length})`, icon: ShoppingBag },
          { id: 'deliveries', label: 'Deliveries & Riders', icon: Navigation },
          {
            id: 'payments',
            label: `Payment Approvals (${pendingPaymentApprovals.length})`,
            icon: CreditCard,
            badge: pendingPaymentApprovals.length > 0 ? pendingPaymentApprovals.length : undefined
          },
          { id: 'products', label: `Products (${totalProductsCount || products.length})`, icon: Package },
          { id: 'inventory', label: 'Inventory & Pricing', icon: ArrowUpDown },
          { id: 'categories', label: `Categories (${allCategories.length})`, icon: Layers },
          { id: 'customers', label: 'Customers', icon: Users }
        ].map(tab => {
          const Icon = tab.icon;
          const isActive = adminTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setAdminTab(tab.id as typeof adminTab)}
              className={`px-3.5 py-2 rounded-lg font-medium flex items-center gap-2 whitespace-nowrap transition-colors cursor-pointer relative ${
                isActive
                  ? 'bg-[#0B0D0C] text-[#75B900] font-semibold'
                  : 'text-[#4E5550] hover:text-[#0B0D0C] hover:bg-[#FFFFFF]'
              }`}
            >
              <Icon className={`w-4 h-4 ${isActive ? 'text-[#75B900]' : 'text-[#6E7771]'}`} />
              <span>{tab.label}</span>
              {tab.badge && (
                <span className="w-2 h-2 rounded-full bg-[#75B900] ml-0.5" aria-hidden="true" />
              )}
            </button>
          );
        })}
      </div>

      {/* TAB 1: OVERVIEW & REPORTS */}
      {adminTab === 'overview' && (
        <div className="space-y-6">
          {/* Key Stat Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-[#FFFFFF] border border-[#E3E7E0] rounded-xl p-4 shadow-xs">
              <div className="flex items-center justify-between text-[#4E5550] mb-2">
                <span className="text-xs font-mono uppercase">Gross Revenue</span>
                <DollarSign className="w-4 h-4 text-[#4A7700]" />
              </div>
              <div className="text-2xl font-bold text-[#0B0D0C] font-mono tabular-nums">
                ${totalRevenue.toFixed(2)}
              </div>
              <span className="text-[11px] text-[#6E7771] mt-1 block">From non-cancelled orders</span>
            </div>

            <div className="bg-[#FFFFFF] border border-[#E3E7E0] rounded-xl p-4 shadow-xs">
              <div className="flex items-center justify-between text-[#4E5550] mb-2">
                <span className="text-xs font-mono uppercase">Active Shipments</span>
                <ShoppingBag className="w-4 h-4 text-[#0B0D0C]" />
              </div>
              <div className="text-2xl font-bold text-[#0B0D0C] font-mono tabular-nums">
                {activeOrdersCount}
              </div>
              <span className="text-[11px] text-[#6E7771] mt-1 block">In processing or in transit</span>
            </div>

            <div className="bg-[#FFFFFF] border border-[#E3E7E0] rounded-xl p-4 shadow-xs">
              <div className="flex items-center justify-between text-[#4E5550] mb-2">
                <span className="text-xs font-mono uppercase">Pending Verifications</span>
                <CreditCard
                  className={`w-4 h-4 ${pendingPaymentApprovals.length > 0 ? 'text-amber-600' : 'text-[#6E7771]'}`}
                />
              </div>
              <div
                className={`text-2xl font-bold font-mono tabular-nums ${
                  pendingPaymentApprovals.length > 0 ? 'text-amber-700' : 'text-[#0B0D0C]'
                }`}
              >
                {pendingPaymentApprovals.length}
              </div>
              <span className="text-[11px] text-[#6E7771] mt-1 block">Bank / JazzCash / Easypaisa TRX</span>
            </div>

            <div className="bg-[#FFFFFF] border border-[#E3E7E0] rounded-xl p-4 shadow-xs">
              <div className="flex items-center justify-between text-[#4E5550] mb-2">
                <span className="text-xs font-mono uppercase">Stock Alert Items</span>
                <AlertTriangle
                  className={`w-4 h-4 ${lowStockCount > 0 ? 'text-rose-600' : 'text-[#6E7771]'}`}
                />
              </div>
              <div
                className={`text-2xl font-bold font-mono tabular-nums ${
                  lowStockCount > 0 ? 'text-rose-600' : 'text-[#0B0D0C]'
                }`}
              >
                {lowStockCount}
              </div>
              <span className="text-[11px] text-[#6E7771] mt-1 block">{outOfStockCount} zero-stock items</span>
            </div>
          </div>

          {/* Quick Actions & Recent Orders Preview */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Category Distribution */}
            <div className="lg:col-span-6 bg-[#FFFFFF] border border-[#E3E7E0] rounded-2xl p-5 space-y-4 shadow-xs">
              <h3 className="text-xs font-mono font-semibold text-[#0B0D0C] uppercase tracking-wider">
                Category Inventory Distribution
              </h3>
              <div className="space-y-3">
                {categories.map(c => {
                  const count = products.filter(p => p.category === c.id).length;
                  const percent = Math.round((count / (products.length || 1)) * 100);
                  return (
                    <div key={c.id} className="space-y-1">
                      <div className="flex justify-between text-xs">
                        <span className="text-[#0B0D0C] font-medium">{c.name}</span>
                        <span className="font-mono text-[#4E5550] tabular-nums">
                          {count} items ({percent}%)
                        </span>
                      </div>
                      <div className="w-full bg-[#F3F5F2] h-2 rounded-full overflow-hidden border border-[#E3E7E0]">
                        <div
                          className="bg-[#75B900] h-full rounded-full transition-all"
                          style={{ width: `${percent}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Quick Dispatch Table */}
            <div className="lg:col-span-6 bg-[#FFFFFF] border border-[#E3E7E0] rounded-2xl p-5 space-y-4 shadow-xs">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-mono font-semibold text-[#0B0D0C] uppercase tracking-wider">
                  Recent Orders Needing Dispatch
                </h3>
                <button
                  onClick={() => setAdminTab('orders')}
                  className="text-xs text-[#4A7700] font-semibold hover:underline cursor-pointer"
                >
                  View All Orders
                </button>
              </div>

              <div className="space-y-2.5">
                {orders.slice(0, 4).map(ord => (
                  <div
                    key={ord.id}
                    className="p-3 bg-[#F3F5F2] rounded-xl border border-[#E3E7E0] flex items-center justify-between gap-3 text-xs"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-mono font-bold text-[#0B0D0C]">{ord.id}</span>
                        <span className="text-[#4E5550]">{ord.shippingAddress.fullName}</span>
                      </div>
                      <span className="text-[11px] text-[#6E7771] font-mono tabular-nums">
                        ${ord.totalAmount.toFixed(2)} · {ord.paymentMethod}
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      <select
                        value={ord.status}
                        onChange={e => updateOrderStatus(ord.id, e.target.value as OrderStatus)}
                        className="bg-[#FFFFFF] border border-[#D7DDD3] rounded-lg px-2.5 py-1.5 text-xs text-[#0B0D0C] font-medium focus:outline-none focus:border-[#75B900] cursor-pointer"
                      >
                        <option value="Pending">Pending</option>
                        <option value="Confirmed">Confirmed</option>
                        <option value="Processing">Processing</option>
                        <option value="Shipped">Shipped</option>
                        <option value="Delivered">Delivered</option>
                        <option value="Cancelled">Cancelled</option>
                      </select>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB: SELLER KYC APPROVALS */}
      {adminTab === 'sellers' && (
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h3 className="text-base font-display font-bold text-[#0B0D0C] flex items-center gap-2">
                <Store className="w-5 h-5 text-[#4A7700]" />
                <span>Seller KYC Verification & Onboarding Pipeline</span>
              </h3>
              <p className="text-xs text-[#4E5550] mt-0.5">
                Verify Pakistani CNIC, mobile contact, and Bank IBAN before approving independent vendors to list automotive accessories.
              </p>
            </div>
            <span className="text-xs font-mono text-[#0B0D0C] bg-[#FFFFFF] px-3 py-1.5 rounded-lg border border-[#E3E7E0]">
              {sellers.length} Total Registered Vendors · {pendingSellersCount} Pending KYC
            </span>
          </div>

          <div className="bg-[#FFFFFF] border border-[#E3E7E0] rounded-2xl overflow-hidden shadow-xs">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-[#E3E7E0] bg-[#F3F5F2] text-[#4E5550] font-semibold">
                    <th className="py-3.5 px-4">Store & Location</th>
                    <th className="py-3.5 px-4">Owner CNIC & Phone</th>
                    <th className="py-3.5 px-4">Bank Settlement Account</th>
                    <th className="py-3.5 px-4">Fulfillment City</th>
                    <th className="py-3.5 px-4">Status</th>
                    <th className="py-3.5 px-4 text-right">Verification Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E3E7E0]">
                  {sellers.map(s => (
                    <tr key={s.id} className="hover:bg-[#F3F5F2]/60 transition-colors">
                      <td className="py-4 px-4">
                        <div className="font-semibold text-[#0B0D0C]">{s.storeName}</div>
                        <div className="text-[11px] text-[#6E7771] font-mono mt-0.5">{s.supportEmail}</div>
                      </td>
                      <td className="py-4 px-4 font-mono">
                        <div className="text-[#0B0D0C] font-medium">{s.cnicNumber}</div>
                        <div className="text-[#4E5550] text-[11px]">{s.storePhone}</div>
                      </td>
                      <td className="py-4 px-4">
                        <div className="text-[#0B0D0C] font-medium">{s.bankName}</div>
                        <div className="text-[11px] text-[#4E5550] font-mono">Title: {s.bankAccountTitle}</div>
                        <div className="text-[10px] text-[#4A7700] font-mono font-semibold mt-0.5 tracking-wider">
                          {s.bankIban}
                        </div>
                      </td>
                      <td className="py-4 px-4">
                        <span className="text-[#0B0D0C] font-medium">{s.city}</span>
                        <div className="text-[10px] text-[#6E7771] truncate max-w-[150px]">{s.dispatchAddress}</div>
                      </td>
                      <td className="py-4 px-4">
                        <span
                          className={`px-2.5 py-0.5 rounded text-[10px] font-semibold capitalize ${
                            s.status === 'approved'
                              ? 'bg-[#75B900] text-[#0B0D0C]'
                              : s.status === 'rejected'
                              ? 'bg-rose-50 text-rose-700 border border-rose-200'
                              : 'bg-amber-50 text-amber-800 border border-amber-200'
                          }`}
                        >
                          {s.status.replace(/_/g, ' ')}
                        </span>
                      </td>
                      <td className="py-4 px-4 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          {s.status !== 'approved' && (
                            <button
                              onClick={() => approveSellerKYC(s.id)}
                              className="px-2.5 py-1 rounded bg-[#75B900] hover:bg-[#66A300] text-[#0B0D0C] text-[11px] font-bold transition-colors cursor-pointer"
                              title="Approve seller store"
                            >
                              Approve Store
                            </button>
                          )}
                          {s.status !== 'rejected' && (
                            <button
                              onClick={() => rejectSellerKYC(s.id, 'CNIC / Bank details verification incomplete')}
                              className="px-2.5 py-1 rounded bg-rose-50 hover:bg-rose-100 border border-rose-200 text-rose-700 text-[11px] font-semibold transition-colors cursor-pointer"
                              title="Reject application"
                            >
                              Reject
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB: 5% COMMISSION & ESCROW LEDGER */}
      {adminTab === 'commissions' && (
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h3 className="text-base font-display font-bold text-[#0B0D0C] flex items-center gap-2">
                <DollarSign className="w-5 h-5 text-[#4A7700]" />
                <span>Mesam Enterprises 5% Marketplace Revenue & Escrow</span>
              </h3>
              <p className="text-xs text-[#4E5550] mt-0.5">
                Automated 5% commission calculation, return window hold (7 days post-delivery), and seller liabilities.
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                matureEscrowLedgers();
                setEscrowNotice('Checked delivered orders. Eligible matured escrow balances have been released for payout.');
                setTimeout(() => setEscrowNotice(null), 5000);
              }}
              className="px-4 py-2 rounded-lg bg-[#0B0D0C] hover:bg-[#171A18] text-xs font-semibold text-[#75B900] flex items-center gap-1.5 cursor-pointer self-start"
            >
              <Clock className="w-4 h-4" />
              <span>Mature Escrows (Check &gt; 7 Days)</span>
            </button>
          </div>

          {escrowNotice && (
            <div className="p-3 rounded-xl bg-[#F3F5F2] border border-[#75B900] text-[#0B0D0C] text-xs flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-[#4A7700] shrink-0" />
              <span>{escrowNotice}</span>
            </div>
          )}

          {/* Metric Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="p-4 rounded-xl bg-[#FFFFFF] border border-[#E3E7E0] shadow-xs">
              <span className="text-[11px] font-mono text-[#6E7771] uppercase block mb-1">Total Marketplace GMV</span>
              <p className="text-2xl font-bold font-mono text-[#0B0D0C] tabular-nums">
                Rs. {totalMarketplaceGMV.toLocaleString()}
              </p>
              <span className="text-[10px] text-[#6E7771] mt-0.5 block">Total customer product volume</span>
            </div>

            <div className="p-4 rounded-xl bg-[#FFFFFF] border border-[#E3E7E0] shadow-xs">
              <span className="text-[11px] font-mono text-[#4A7700] uppercase font-semibold block mb-1">
                Mesam 5% Platform Revenue
              </span>
              <p className="text-2xl font-bold font-mono text-[#4A7700] tabular-nums">
                Rs. {totalPlatformComm.toLocaleString()}
              </p>
              <span className="text-[10px] text-[#6E7771] mt-0.5 block">Earned on completed sales</span>
            </div>

            <div className="p-4 rounded-xl bg-[#FFFFFF] border border-[#E3E7E0] shadow-xs">
              <span className="text-[11px] font-mono text-amber-700 uppercase font-semibold block mb-1">
                Held in 7-Day Escrow
              </span>
              <p className="text-2xl font-bold font-mono text-amber-700 tabular-nums">
                Rs. {totalEscrowHeld.toLocaleString()}
              </p>
              <span className="text-[10px] text-[#6E7771] mt-0.5 block">Awaiting return window expiry</span>
            </div>

            <div className="p-4 rounded-xl bg-[#FFFFFF] border border-[#E3E7E0] shadow-xs">
              <span className="text-[11px] font-mono text-[#0B0D0C] uppercase font-semibold block mb-1">
                Cleared Payout Liabilities
              </span>
              <p className="text-2xl font-bold font-mono text-[#0B0D0C] tabular-nums">
                Rs. {totalAvailablePayouts.toLocaleString()}
              </p>
              <span className="text-[10px] text-[#6E7771] mt-0.5 block">Ready for 1Link IBFT transfer</span>
            </div>
          </div>

          {/* Ledger Table */}
          <div className="bg-[#FFFFFF] border border-[#E3E7E0] rounded-2xl overflow-hidden shadow-xs">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-[#E3E7E0] bg-[#F3F5F2] text-[#4E5550] font-semibold">
                    <th className="py-3.5 px-4">Sub-Order</th>
                    <th className="py-3.5 px-4">Fulfilling Seller</th>
                    <th className="py-3.5 px-4">Gross Subtotal</th>
                    <th className="py-3.5 px-4">Mesam 5% Fee</th>
                    <th className="py-3.5 px-4">Seller Net Credit</th>
                    <th className="py-3.5 px-4">Escrow Status</th>
                    <th className="py-3.5 px-4">Maturation / Payout Ref</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E3E7E0]">
                  {commissionLedgers.map(cl => (
                    <tr key={cl.id} className="hover:bg-[#F3F5F2]/60 transition-colors">
                      <td className="py-3 px-4 font-mono text-[#0B0D0C] font-semibold">{cl.sellerOrderId}</td>
                      <td className="py-3 px-4 text-[#0B0D0C] font-medium">{cl.sellerStoreName}</td>
                      <td className="py-3 px-4 font-mono text-[#0B0D0C] tabular-nums">Rs. {cl.subtotal.toLocaleString()}</td>
                      <td className="py-3 px-4 font-mono text-[#4A7700] font-bold tabular-nums">
                        +Rs. {cl.platformFee.toFixed(2)}
                      </td>
                      <td className="py-3 px-4 font-mono text-[#0B0D0C] tabular-nums">
                        Rs. {cl.sellerPayoutAmount.toLocaleString()}
                      </td>
                      <td className="py-3 px-4">
                        <span
                          className={`px-2 py-0.5 rounded text-[10px] font-semibold capitalize ${
                            cl.status === 'settled_paid'
                              ? 'bg-[#75B900] text-[#0B0D0C]'
                              : cl.status === 'available_for_payout'
                              ? 'bg-[#0B0D0C] text-[#75B900]'
                              : 'bg-amber-50 text-amber-800 border border-amber-200'
                          }`}
                        >
                          {cl.status.replace(/_/g, ' ')}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-[#4E5550] font-mono text-[11px]">
                        {cl.status === 'settled_paid' && cl.payoutReference ? (
                          <span className="text-[#4A7700] font-semibold">Ref: {cl.payoutReference}</span>
                        ) : cl.availableAt ? (
                          new Date(cl.availableAt).toLocaleDateString()
                        ) : (
                          'Delivery Pending'
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB: DISBURSE PAYOUTS (1LINK IBFT) */}
      {adminTab === 'payouts' && (
        <div className="space-y-6">
          <div>
            <h3 className="text-base font-display font-bold text-[#0B0D0C] flex items-center gap-2">
              <Send className="w-5 h-5 text-[#4A7700]" />
              <span>Disburse Seller Settlements via 1Link Bank IBFT</span>
            </h3>
            <p className="text-xs text-[#4E5550] mt-0.5">
              Issue cleared funds to vendor bank accounts and record the banking transaction reference number.
            </p>
          </div>

          {payoutSuccessMessage && (
            <div className="p-3.5 rounded-lg bg-[#F3F5F2] border border-[#75B900] text-[#0B0D0C] text-xs flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-[#4A7700] shrink-0" />
              <span>{payoutSuccessMessage}</span>
            </div>
          )}

          {payoutErrorMessage && (
            <div className="p-3.5 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>{payoutErrorMessage}</span>
            </div>
          )}

          {/* Form to Disburse Payout */}
          <div className="p-6 rounded-2xl bg-[#FFFFFF] border border-[#E3E7E0] space-y-4 shadow-xs">
            <h4 className="text-xs font-semibold text-[#0B0D0C] uppercase tracking-wider font-mono">
              Execute New Vendor Settlement
            </h4>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-[#4E5550] mb-1">Select Vendor *</label>
                <select
                  value={selectedPayoutSellerId}
                  onChange={e => setSelectedPayoutSellerId(e.target.value)}
                  className="w-full bg-[#F3F5F2] border border-[#D7DDD3] rounded-lg px-3 py-2 text-xs text-[#0B0D0C] focus:outline-none focus:border-[#75B900]"
                >
                  <option value="">-- Choose Approved Seller --</option>
                  {sellers
                    .filter(s => s.status === 'approved')
                    .map(s => {
                      const clearedAmt = commissionLedgers
                        .filter(cl => cl.sellerId === s.id && cl.status === 'available_for_payout')
                        .reduce((acc, curr) => acc + curr.sellerPayoutAmount, 0);
                      return (
                        <option key={s.id} value={s.id}>
                          {s.storeName} ({s.bankName}) - Cleared: Rs. {clearedAmt.toLocaleString()}
                        </option>
                      );
                    })}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#4E5550] mb-1">Settlement Amount (Rs.) *</label>
                <input
                  type="number"
                  step="0.01"
                  placeholder="e.g. 5400"
                  value={payoutAmountInput}
                  onChange={e => setPayoutAmountInput(e.target.value)}
                  className="w-full bg-[#F3F5F2] border border-[#D7DDD3] rounded-lg px-3 py-2 text-xs text-[#0B0D0C] font-mono focus:outline-none focus:border-[#75B900]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#4E5550] mb-1">1Link / Bank IBFT Reference ID *</label>
                <input
                  type="text"
                  placeholder="e.g. 1LINK-IBFT-904812"
                  value={payoutIbftInput}
                  onChange={e => setPayoutIbftInput(e.target.value)}
                  className="w-full bg-[#F3F5F2] border border-[#D7DDD3] rounded-lg px-3 py-2 text-xs text-[#4A7700] font-semibold font-mono focus:outline-none focus:border-[#75B900]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#4E5550] mb-1">Disbursement Notes</label>
                <input
                  type="text"
                  value={payoutNotesInput}
                  onChange={e => setPayoutNotesInput(e.target.value)}
                  className="w-full bg-[#F3F5F2] border border-[#D7DDD3] rounded-lg px-3 py-2 text-xs text-[#0B0D0C] focus:outline-none focus:border-[#75B900]"
                />
              </div>
            </div>

            <div className="flex justify-end pt-2">
              <button
                type="button"
                onClick={async () => {
                  setPayoutErrorMessage(null);
                  if (!selectedPayoutSellerId || !payoutAmountInput || !payoutIbftInput.trim()) {
                    setPayoutErrorMessage(
                      'Please select a vendor and fill in both the settlement amount and 1Link IBFT reference.'
                    );
                    return;
                  }
                  const payoutRes = await recordSellerPayout(
                    selectedPayoutSellerId,
                    parseFloat(payoutAmountInput),
                    payoutIbftInput.trim(),
                    payoutNotesInput
                  );
                  if (!payoutRes.success) {
                    setPayoutErrorMessage(payoutRes.error || 'Could not record payout.');
                    return;
                  }
                  setPayoutSuccessMessage(
                    `Successfully disbursed Rs. ${payoutAmountInput} to seller. Recorded with IBFT reference ${payoutIbftInput}.`
                  );
                  setPayoutAmountInput('');
                  setPayoutIbftInput('');
                  setTimeout(() => setPayoutSuccessMessage(null), 4000);
                }}
                className="px-6 py-2.5 rounded-lg bg-[#75B900] hover:bg-[#66A300] text-[#0B0D0C] text-xs font-bold transition-colors cursor-pointer"
              >
                Confirm & Record IBFT Settlement
              </button>
            </div>
          </div>

          {/* Past Settlements List */}
          <div className="bg-[#FFFFFF] border border-[#E3E7E0] rounded-2xl overflow-hidden shadow-xs">
            <div className="p-4 border-b border-[#E3E7E0]">
              <h4 className="text-xs font-mono font-semibold text-[#0B0D0C] uppercase tracking-wider">
                Historical Bank Transfer Receipts
              </h4>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-[#E3E7E0] bg-[#F3F5F2] text-[#4E5550] font-semibold">
                    <th className="py-3 px-4">Date</th>
                    <th className="py-3 px-4">Vendor Store</th>
                    <th className="py-3 px-4">Bank & Account Title</th>
                    <th className="py-3 px-4">IBAN</th>
                    <th className="py-3 px-4">Amount</th>
                    <th className="py-3 px-4">IBFT Reference</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E3E7E0]">
                  {sellerPayouts.map(po => (
                    <tr key={po.id} className="hover:bg-[#F3F5F2]/60 transition-colors">
                      <td className="py-3 px-4 font-mono text-[#4E5550]">
                        {new Date(po.processedAt).toLocaleDateString()}
                      </td>
                      <td className="py-3 px-4 text-[#0B0D0C] font-medium">{po.sellerStoreName}</td>
                      <td className="py-3 px-4">
                        <span className="text-[#0B0D0C] font-medium">{po.bankName}</span>
                        <div className="text-[10px] text-[#6E7771] font-mono">{po.bankAccountTitle}</div>
                      </td>
                      <td className="py-3 px-4 font-mono text-[11px] text-[#4A7700] font-semibold">{po.bankIban}</td>
                      <td className="py-3 px-4 font-mono text-[#0B0D0C] font-bold tabular-nums">
                        Rs. {po.amount.toLocaleString()}
                      </td>
                      <td className="py-3 px-4">
                        <span className="font-mono text-[#0B0D0C] bg-[#F3F5F2] px-2 py-0.5 rounded border border-[#D7DDD3]">
                          {po.ibftReference}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: ORDERS MANAGEMENT */}
      {adminTab === 'orders' && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h3 className="text-base font-display font-bold text-[#0B0D0C]">Order Fulfillment & Dispatch</h3>
              <p className="text-xs text-[#4E5550]">
                Update order status. Changes reflect instantaneously in the customer tracking portal.
              </p>
            </div>

            {/* Filter buttons */}
            <div className="flex items-center gap-1.5 overflow-x-auto text-xs">
              {['all', 'Pending', 'Confirmed', 'Processing', 'Shipped', 'Delivered', 'Cancelled'].map(st => (
                <button
                  key={st}
                  onClick={() => setOrderFilter(st)}
                  className={`px-3 py-1.5 rounded-lg capitalize transition-colors cursor-pointer ${
                    orderFilter === st
                      ? 'bg-[#75B900] text-[#0B0D0C] font-bold'
                      : 'bg-[#FFFFFF] text-[#4E5550] hover:text-[#0B0D0C] border border-[#E3E7E0]'
                  }`}
                >
                  {st}
                </button>
              ))}
            </div>
          </div>

          <div className="bg-[#FFFFFF] border border-[#E3E7E0] rounded-2xl overflow-hidden shadow-xs">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#F3F5F2] text-[#4E5550] font-mono uppercase border-b border-[#E3E7E0]">
                  <tr>
                    <th className="p-3.5">Order ID</th>
                    <th className="p-3.5">Customer & City</th>
                    <th className="p-3.5">Items</th>
                    <th className="p-3.5">Amount</th>
                    <th className="p-3.5">Payment & TRX</th>
                    <th className="p-3.5">Status Update</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E3E7E0]">
                  {filteredOrders.map(order => (
                    <tr key={order.id} className="hover:bg-[#F3F5F2]/60 transition-colors">
                      <td className="p-3.5 font-mono font-bold text-[#0B0D0C] whitespace-nowrap">
                        {order.id}
                        <span className="block text-[10px] text-[#6E7771] font-normal">
                          {new Date(order.createdAt).toLocaleDateString()}
                        </span>
                      </td>
                      <td className="p-3.5">
                        <span className="font-semibold text-[#0B0D0C] block">{order.shippingAddress.fullName}</span>
                        <span className="text-[11px] text-[#4E5550]">
                          {order.shippingAddress.city} · {order.shippingAddress.phone}
                        </span>
                      </td>
                      <td className="p-3.5">
                        <span className="text-[#0B0D0C] font-medium block">{order.items.length} unique part(s)</span>
                        <span className="text-[11px] text-[#6E7771]">
                          {order.items.map(i => i.productName).join(', ').slice(0, 35)}...
                        </span>
                      </td>
                      <td className="p-3.5 font-mono font-bold text-[#0B0D0C] tabular-nums">
                        ${order.totalAmount.toFixed(2)}
                      </td>
                      <td className="p-3.5">
                        <span className="block text-[#0B0D0C] font-medium">{order.paymentMethod}</span>
                        <div className="flex items-center gap-1.5 mt-0.5 flex-wrap">
                          <span
                            className={`text-[10px] font-semibold ${
                              order.paymentStatus === 'Paid' ? 'text-[#4A7700]' : 'text-amber-700'
                            }`}
                          >
                            {order.paymentStatus}
                          </span>
                          {order.paymentRecord?.transactionReference && (
                            <span className="font-mono text-[10px] bg-[#F3F5F2] px-1.5 py-0.5 rounded text-[#4E5550] border border-[#D7DDD3]">
                              TRX: {order.paymentRecord.transactionReference}
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="p-3.5 whitespace-nowrap">
                        <select
                          value={order.status}
                          onChange={e => updateOrderStatus(order.id, e.target.value as OrderStatus)}
                          className="bg-[#F3F5F2] border border-[#D7DDD3] rounded-lg px-2.5 py-1.5 text-xs text-[#0B0D0C] font-medium focus:outline-none focus:border-[#75B900] cursor-pointer"
                        >
                          <option value="Pending">Pending</option>
                          <option value="Confirmed">Confirmed</option>
                          <option value="Processing">Processing</option>
                          <option value="Shipped">Shipped</option>
                          <option value="Delivered">Delivered</option>
                          <option value="Cancelled">Cancelled</option>
                        </select>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB: PAYMENT VERIFICATION (PAKISTAN METHODS) */}
      {adminTab === 'payments' && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h3 className="text-base font-display font-bold text-[#0B0D0C] flex items-center gap-2">
                <CreditCard className="w-5 h-5 text-[#4A7700]" />
                <span>Pakistan Payment Verification Hub</span>
              </h3>
              <p className="text-xs text-[#4E5550] mt-0.5">
                Verify customer-submitted transaction references for Meezan Bank, JazzCash, and Easypaisa manual transfers before marking orders as Paid.
              </p>
            </div>

            <div className="text-xs font-mono font-semibold text-amber-800 bg-amber-50 border border-amber-200 px-3 py-1.5 rounded-lg">
              {pendingPaymentApprovals.length} Transfers Awaiting Verification
            </div>
          </div>

          <div className="space-y-3">
            {orders.filter(o => o.paymentMethod !== 'Cash on Delivery (COD)' || o.paymentRecord?.transactionReference)
              .length === 0 ? (
              <div className="p-8 text-center bg-[#FFFFFF] border border-[#E3E7E0] rounded-2xl text-xs text-[#4E5550]">
                No bank transfer or digital wallet payments have been placed yet.
              </div>
            ) : (
              orders
                .filter(o => o.paymentMethod !== 'Cash on Delivery (COD)' || o.paymentRecord?.transactionReference)
                .map(order => {
                  const pkrAmount = Math.round(order.totalAmount * 280);
                  const isPending = order.paymentStatus === 'Pending Verification';
                  const rejectReason = rejectReasonMap[order.id] || '';

                  return (
                    <div
                      key={order.id}
                      className={`p-5 bg-[#FFFFFF] rounded-2xl border transition-all space-y-4 shadow-xs ${
                        isPending ? 'border-[#75B900]' : 'border-[#E3E7E0]'
                      }`}
                    >
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-[#E3E7E0]">
                        <div className="flex items-center gap-3">
                          <span className="font-mono font-bold text-[#0B0D0C] text-base">{order.id}</span>
                          <span
                            className={`px-2.5 py-0.5 rounded text-xs font-mono font-semibold ${
                              order.paymentStatus === 'Paid'
                                ? 'bg-[#75B900] text-[#0B0D0C]'
                                : order.paymentStatus === 'Failed'
                                ? 'bg-rose-50 text-rose-700 border border-rose-200'
                                : 'bg-amber-50 text-amber-800 border border-amber-200'
                            }`}
                          >
                            {order.paymentStatus}
                          </span>
                        </div>

                        <div className="text-right">
                          <div className="font-mono font-bold text-[#0B0D0C] text-base tabular-nums">
                            ${order.totalAmount.toFixed(2)}
                            <span className="text-xs text-[#4A7700] font-semibold ml-1.5">
                              (Rs. {pkrAmount.toLocaleString()})
                            </span>
                          </div>
                          <span className="text-[11px] text-[#6E7771]">
                            Placed on {new Date(order.createdAt).toLocaleString()}
                          </span>
                        </div>
                      </div>

                      {/* Payment Details Grid */}
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
                        <div className="p-3 bg-[#F3F5F2] rounded-xl border border-[#E3E7E0] space-y-1">
                          <span className="text-[10px] font-mono text-[#6E7771] uppercase">Customer Information</span>
                          <p className="font-semibold text-[#0B0D0C]">{order.shippingAddress.fullName}</p>
                          <p className="text-[#4E5550]">{order.shippingAddress.phone}</p>
                          <p className="text-[#4E5550]">{order.shippingAddress.email}</p>
                          <p className="text-[#6E7771] text-[11px]">{order.shippingAddress.city}, Pakistan</p>
                        </div>

                        <div className="p-3 bg-[#F3F5F2] rounded-xl border border-[#E3E7E0] space-y-1">
                          <span className="text-[10px] font-mono text-[#6E7771] uppercase">Transfer Channel</span>
                          <p className="font-semibold text-[#4A7700]">{order.paymentMethod}</p>
                          <p className="text-[#4E5550]">
                            Order Ref: <span className="font-mono text-[#0B0D0C] font-semibold">{order.id}</span>
                          </p>
                          {order.paymentRecord?.senderAccount && (
                            <p className="text-[#4E5550]">
                              Sender Account:{' '}
                              <span className="font-mono text-[#0B0D0C]">{order.paymentRecord.senderAccount}</span>
                            </p>
                          )}
                        </div>

                        <div className="p-3 bg-[#F3F5F2] rounded-xl border border-[#E3E7E0] space-y-1.5">
                          <span className="text-[10px] font-mono text-[#6E7771] uppercase">
                            Customer Submitted TRX ID
                          </span>
                          {order.paymentRecord?.transactionReference ? (
                            <div className="font-mono text-sm font-bold text-[#0B0D0C] bg-[#FFFFFF] p-1.5 rounded border border-[#D7DDD3] select-all">
                              {order.paymentRecord.transactionReference}
                            </div>
                          ) : (
                            <p className="text-amber-700 text-xs italic">
                              Customer has not submitted a TRX ID yet.
                            </p>
                          )}
                          {order.paymentRecord?.notes && (
                            <p className="text-[#4E5550] text-[11px]">Note: &ldquo;{order.paymentRecord.notes}&rdquo;</p>
                          )}
                          {order.paymentRecord?.verifiedBy && (
                            <p className="text-[#6E7771] text-[10px]">
                              Verified by: {order.paymentRecord.verifiedBy} (
                              {new Date(order.paymentRecord.verifiedAt || '').toLocaleDateString()})
                            </p>
                          )}
                        </div>
                      </div>

                      {/* Admin Decision Actions */}
                      <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-2">
                        <div className="text-xs text-[#4E5550]">
                          {order.paymentStatus === 'Paid' ? (
                            <span className="text-[#4A7700] font-semibold flex items-center gap-1.5">
                              <CheckCircle2 className="w-4 h-4" />
                              <span>Verified in merchant account. Ready for dispatch.</span>
                            </span>
                          ) : order.paymentStatus === 'Failed' ? (
                            <span className="text-rose-600 font-semibold flex items-center gap-1.5">
                              <XCircle className="w-4 h-4" />
                              <span>Payment rejected or invalid. Customer notified.</span>
                            </span>
                          ) : (
                            <span className="text-amber-700 font-medium flex items-center gap-1.5">
                              <AlertTriangle className="w-4 h-4" />
                              <span>Check your Meezan Bank / JazzCash / Easypaisa statement before approving.</span>
                            </span>
                          )}
                        </div>

                        <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
                          {order.paymentStatus !== 'Paid' && (
                            <button
                              type="button"
                              onClick={() => {
                                verifyPaymentRecord(order.id, true, 'Verified by Store Manager');
                                setRejectingOrderId(null);
                              }}
                              className="flex-1 sm:flex-none px-4 py-2 bg-[#75B900] hover:bg-[#66A300] text-[#0B0D0C] font-bold text-xs rounded-lg flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                            >
                              <Check className="w-4 h-4" />
                              <span>Approve & Mark Paid</span>
                            </button>
                          )}

                          {order.paymentStatus !== 'Failed' &&
                            (rejectingOrderId === order.id ? (
                              <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto bg-[#F3F5F2] border border-rose-300 rounded-lg p-1.5">
                                <input
                                  type="text"
                                  value={rejectReason}
                                  onChange={e =>
                                    setRejectReasonMap(prev => ({ ...prev, [order.id]: e.target.value }))
                                  }
                                  placeholder="Rejection reason..."
                                  className="bg-[#FFFFFF] border border-[#D7DDD3] rounded px-2 py-1 text-xs text-[#0B0D0C] focus:outline-none focus:border-rose-500"
                                />
                                <button
                                  type="button"
                                  onClick={() => {
                                    verifyPaymentRecord(
                                      order.id,
                                      false,
                                      rejectReason.trim() || 'Transaction ID not found in bank statement'
                                    );
                                    setRejectingOrderId(null);
                                  }}
                                  className="px-2.5 py-1 bg-rose-600 hover:bg-rose-500 text-white text-xs font-semibold rounded cursor-pointer"
                                >
                                  Confirm Reject
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setRejectingOrderId(null)}
                                  className="px-2 py-1 bg-[#FFFFFF] border border-[#D7DDD3] text-[#4E5550] text-xs rounded hover:bg-[#F3F5F2] cursor-pointer"
                                >
                                  Cancel
                                </button>
                              </div>
                            ) : (
                              <button
                                type="button"
                                onClick={() => {
                                  setRejectReasonMap(prev => ({
                                    ...prev,
                                    [order.id]: prev[order.id] || 'Transaction ID not found in bank statement'
                                  }));
                                  setRejectingOrderId(order.id);
                                }}
                                className="flex-1 sm:flex-none px-3.5 py-2 bg-[#FFFFFF] hover:bg-rose-50 text-[#4E5550] hover:text-rose-700 border border-[#D7DDD3] hover:border-rose-300 text-xs font-semibold rounded-lg flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                              >
                                <X className="w-4 h-4" />
                                <span>Reject Proof</span>
                              </button>
                            ))}
                        </div>
                      </div>
                    </div>
                  );
                })
            )}
          </div>
        </div>
      )}

      {/* TAB 3: PRODUCTS MANAGEMENT */}
      {adminTab === 'products' && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h3 className="text-base font-display font-bold text-[#0B0D0C]">
                Product Catalog Management ({adminProductsTotal} items)
              </h3>
              <p className="text-xs text-[#4E5550]">
                Search, add, edit, or remove accessories, variations, SKUs, and vehicle fitments across all sellers.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-[#6E7771] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Search SKU, name, brand..."
                  value={productSearch}
                  onChange={e => {
                    setProductSearch(e.target.value);
                    setAdminProdPage(1);
                  }}
                  className="bg-[#FFFFFF] border border-[#D7DDD3] rounded-lg pl-8 pr-3 py-1.5 text-xs text-[#0B0D0C] focus:outline-none focus:border-[#75B900]"
                />
              </div>

              <select
                value={adminProdCategoryFilter}
                onChange={e => {
                  setAdminProdCategoryFilter(e.target.value);
                  setAdminProdPage(1);
                }}
                aria-label="Filter by category"
                className="bg-[#FFFFFF] border border-[#D7DDD3] rounded-lg px-2.5 py-1.5 text-xs text-[#0B0D0C]"
              >
                <option value="all">All Categories</option>
                {categories.map(c => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>

              <button
                onClick={handleOpenAddProduct}
                className="px-3.5 py-1.5 bg-[#75B900] hover:bg-[#66A300] text-[#0B0D0C] font-bold text-xs rounded-lg flex items-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Add Product</span>
              </button>
            </div>
          </div>

          <BulkCatalogControls
            scopeLabel="Global Catalogue"
            onImportCommitted={refreshCatalog}
          />

          <div className="bg-[#FFFFFF] border border-[#E3E7E0] rounded-2xl overflow-hidden shadow-xs">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#F3F5F2] text-[#4E5550] font-mono uppercase border-b border-[#E3E7E0]">
                  <tr>
                    <th className="p-3.5">Product &amp; SKU</th>
                    <th className="p-3.5">Category / Brand</th>
                    <th className="p-3.5">Seller</th>
                    <th className="p-3.5">Price</th>
                    <th className="p-3.5">Stock / Variants</th>
                    <th className="p-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E3E7E0]">
                  {filteredProducts.map(p => (
                    <tr key={p.id} className="hover:bg-[#F3F5F2]/60 transition-colors">
                      <td className="p-3.5 flex items-center gap-3">
                        <img
                          src={resolveImage(p.image, p.id)}
                          alt={p.name}
                          onError={onImageErrorFallback}
                          className="w-10 h-10 rounded-lg object-cover bg-[#F3F5F2] border border-[#E3E7E0] shrink-0"
                          referrerPolicy="no-referrer"
                        />
                        <div className="min-w-0">
                          <span className="font-semibold text-[#0B0D0C] block truncate max-w-xs">{p.name}</span>
                          <span className="text-[10px] font-mono text-[#6E7771]">
                            {p.sku ? `SKU: ${p.sku} · ` : ''}{p.id}
                          </span>
                        </div>
                      </td>
                      <td className="p-3.5 text-[#4E5550] text-[11px]">
                        <span className="font-mono uppercase font-semibold text-[#0B0D0C]">
                          {p.categoryName || p.category}
                        </span>
                        {p.subcategoryName && <span className="block text-[#4A7700]">{p.subcategoryName}</span>}
                        {p.brand && <span className="block text-[#6E7771]">Brand: {p.brand}</span>}
                      </td>
                      <td className="p-3.5 text-[#4E5550] text-[11px]">{p.sellerName || 'Mesam Direct'}</td>
                      <td className="p-3.5 font-mono font-bold text-[#0B0D0C] tabular-nums">
                        ${p.price.toFixed(2)}
                      </td>
                      <td className="p-3.5 font-mono tabular-nums">
                        {p.stock <= 0 ? (
                          <span className="text-rose-600 font-bold">0 (Sold Out)</span>
                        ) : p.stock <= 5 ? (
                          <span className="text-amber-700 font-bold">{p.stock} (Low)</span>
                        ) : (
                          <span className="text-[#4A7700] font-semibold">{p.stock} units</span>
                        )}
                        {p.variations && p.variations.length > 0 && (
                          <span className="block text-[10px] text-[#5B635E]">{p.variations.length} variants</span>
                        )}
                      </td>
                      <td className="p-3.5 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => handleOpenEditProduct(p)}
                          className="p-1.5 text-[#4E5550] hover:text-[#0B0D0C] hover:bg-[#F3F5F2] rounded transition-colors mr-1 cursor-pointer"
                          title="Edit product"
                          aria-label={`Edit ${p.name}`}
                        >
                          <Edit3 className="w-4 h-4" />
                        </button>
                        {confirmDeleteProductId === p.id ? (
                          <span className="inline-flex items-center gap-1 ml-1">
                            <button
                              type="button"
                              onClick={() => {
                                deleteProduct(p.id);
                                setConfirmDeleteProductId(null);
                              }}
                              className="px-2 py-1 bg-rose-600 hover:bg-rose-500 text-white text-[11px] font-semibold rounded cursor-pointer"
                            >
                              Delete
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteProductId(null)}
                              className="px-2 py-1 bg-[#F3F5F2] hover:bg-[#E3E7E0] text-[#0B0D0C] text-[11px] rounded cursor-pointer"
                            >
                              Cancel
                            </button>
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteProductId(p.id)}
                            className="p-1.5 text-[#4E5550] hover:text-rose-600 hover:bg-rose-50 rounded transition-colors cursor-pointer"
                            title="Delete product"
                            aria-label={`Delete ${p.name}`}
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {adminProductsTotalPages > 1 && (
              <div className="p-3 border-t border-[#E3E7E0] bg-[#F3F5F2] flex items-center justify-between text-xs">
                <span className="font-mono text-[#5B635E]">
                  Page {adminProdPage} of {adminProductsTotalPages}
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={adminProdPage <= 1}
                    onClick={() => setAdminProdPage(p => Math.max(1, p - 1))}
                    className="px-2.5 py-1 rounded bg-[#FFFFFF] border border-[#D7DDD3] text-[#0B0D0C] inline-flex items-center gap-1 cursor-pointer disabled:opacity-40"
                  >
                    <ChevronLeft className="w-3.5 h-3.5" /> Prev
                  </button>
                  <button
                    type="button"
                    disabled={adminProdPage >= adminProductsTotalPages}
                    onClick={() => setAdminProdPage(p => Math.min(adminProductsTotalPages, p + 1))}
                    className="px-2.5 py-1 rounded bg-[#0B0D0C] text-[#75B900] font-semibold inline-flex items-center gap-1 cursor-pointer disabled:opacity-40"
                  >
                    Next <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 4: INVENTORY & PRICING MATRIX */}
      {adminTab === 'inventory' && (
        <div className="space-y-4">
          <div>
            <h3 className="text-base font-display font-bold text-[#0B0D0C]">Rapid Inventory & Price Control</h3>
            <p className="text-xs text-[#4E5550]">
              Immediately update quantities and retail prices. When stock reaches 0, system automatically locks customer purchases.
            </p>
          </div>

          <div className="bg-[#FFFFFF] border border-[#E3E7E0] rounded-2xl overflow-hidden shadow-xs p-4">
            <div className="space-y-2.5">
              {products.map(p => (
                <div
                  key={p.id}
                  className="p-3 bg-[#F3F5F2] rounded-xl border border-[#E3E7E0] flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
                >
                  <div className="flex items-center gap-3">
                    <img
                      src={resolveImage(p.image, p.id)}
                      alt={p.name}
                      onError={onImageErrorFallback}
                      className="w-12 h-12 rounded-lg object-cover bg-[#FFFFFF] border border-[#E3E7E0] shrink-0"
                      referrerPolicy="no-referrer"
                    />
                    <div>
                      <h4 className="font-semibold text-[#0B0D0C]">{p.name}</h4>
                      <span className="text-[11px] text-[#6E7771] font-mono uppercase">{p.category}</span>
                    </div>
                  </div>

                  <div className="flex items-center gap-4 flex-wrap">
                    {/* Price adjustment */}
                    <div className="flex items-center gap-1.5">
                      <span className="text-[#4E5550]">Price ($):</span>
                      <input
                        type="number"
                        step="0.01"
                        value={p.price}
                        onChange={e => updateInventoryStock(p.id, p.stock, Number(e.target.value))}
                        className="w-20 bg-[#FFFFFF] border border-[#D7DDD3] rounded px-2 py-1 text-xs text-[#0B0D0C] font-mono text-right focus:outline-none focus:border-[#75B900]"
                      />
                    </div>

                    {/* Stock Stepper */}
                    <div className="flex items-center gap-1.5">
                      <span className="text-[#4E5550]">Stock:</span>
                      <button
                        onClick={() => updateInventoryStock(p.id, Math.max(0, p.stock - 1))}
                        className="w-7 h-7 bg-[#FFFFFF] border border-[#D7DDD3] rounded text-[#0B0D0C] hover:bg-[#0B0D0C] hover:text-[#FFFFFF] flex items-center justify-center cursor-pointer transition-colors"
                      >
                        -
                      </button>
                      <input
                        type="number"
                        value={p.stock}
                        onChange={e => updateInventoryStock(p.id, Number(e.target.value))}
                        className="w-16 bg-[#FFFFFF] border border-[#D7DDD3] rounded px-2 py-1 text-xs text-[#0B0D0C] font-mono text-center focus:outline-none focus:border-[#75B900]"
                      />
                      <button
                        onClick={() => updateInventoryStock(p.id, p.stock + 1)}
                        className="w-7 h-7 bg-[#FFFFFF] border border-[#D7DDD3] rounded text-[#0B0D0C] hover:bg-[#0B0D0C] hover:text-[#FFFFFF] flex items-center justify-center cursor-pointer transition-colors"
                      >
                        +
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 5: CATEGORIES & SUBCATEGORIES */}
      {adminTab === 'categories' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
            {/* Category List */}
            <div className="md:col-span-8 bg-[#FFFFFF] border border-[#E3E7E0] rounded-2xl p-5 space-y-4 shadow-xs">
              <h3 className="text-base font-display font-bold text-[#0B0D0C]">
                Car Accessory Categories &amp; Subcategories
              </h3>

              <div className="space-y-3">
                {categories.map(cat => {
                  const itemCount =
                    typeof cat.itemCount === 'number'
                      ? cat.itemCount
                      : products.filter(p => p.category === cat.id || p.subcategory === cat.id).length;
                  const subcats = cat.subcategories || allCategories.filter(sc => sc.parentId === cat.id);
                  return (
                    <div
                      key={cat.id}
                      className="p-3.5 bg-[#F3F5F2] rounded-xl border border-[#E3E7E0] space-y-2 text-xs"
                    >
                      <div className="flex items-center justify-between">
                        <div>
                          <h4 className="font-semibold text-[#0B0D0C] text-sm">{cat.name}</h4>
                          <p className="text-[#4E5550] mt-0.5">{cat.description}</p>
                        </div>
                        <span className="px-3 py-1 bg-[#FFFFFF] text-[#4A7700] border border-[#D7DDD3] rounded-md font-mono font-semibold tabular-nums shrink-0">
                          {itemCount} products
                        </span>
                      </div>

                      {subcats.length > 0 && (
                        <div className="pl-3 pt-2 border-t border-[#E3E7E0] space-y-1.5">
                          <span className="text-[10px] font-mono uppercase text-[#5B635E]">Subcategories:</span>
                          <div className="flex flex-wrap gap-2">
                            {subcats.map(sub => (
                              <span
                                key={sub.id}
                                className="px-2.5 py-1 rounded-md bg-[#FFFFFF] border border-[#D7DDD3] text-[#0B0D0C] font-medium text-[11px]"
                              >
                                {sub.name}
                                {typeof sub.itemCount === 'number' ? ` (${sub.itemCount})` : ''}
                              </span>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Add Category / Subcategory Form */}
            <div className="md:col-span-4 bg-[#FFFFFF] border border-[#E3E7E0] rounded-2xl p-5 space-y-4 h-fit shadow-xs">
              <h3 className="text-sm font-display font-bold text-[#0B0D0C]">Create Category or Subcategory</h3>
              {categoryError && (
                <div className="p-2.5 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-700">
                  {categoryError}
                </div>
              )}
              <form onSubmit={handleAddCategorySubmit} className="space-y-3 text-xs">
                <div>
                  <label className="block text-[#4E5550] mb-1">Parent Category (Optional)</label>
                  <select
                    value={newCatParentId}
                    onChange={e => setNewCatParentId(e.target.value)}
                    className="w-full bg-[#F3F5F2] border border-[#D7DDD3] rounded-lg p-2 text-[#0B0D0C] focus:outline-none focus:border-[#75B900]"
                  >
                    <option value="">None (Create Top-Level Category)</option>
                    {categories.map(c => (
                      <option key={c.id} value={c.id}>
                        Under: {c.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[#4E5550] mb-1">
                    {newCatParentId ? 'Subcategory Name *' : 'Category Name *'}
                  </label>
                  <input
                    type="text"
                    required
                    placeholder={newCatParentId ? 'e.g. Projector Fog Lamps' : 'e.g. Performance Exhausts'}
                    value={newCatName}
                    onChange={e => setNewCatName(e.target.value)}
                    className="w-full bg-[#F3F5F2] border border-[#D7DDD3] rounded-lg p-2 text-[#0B0D0C] focus:outline-none focus:border-[#75B900]"
                  />
                </div>
                <div>
                  <label className="block text-[#4E5550] mb-1">Description</label>
                  <textarea
                    rows={3}
                    placeholder="Category overview..."
                    value={newCatDesc}
                    onChange={e => setNewCatDesc(e.target.value)}
                    className="w-full bg-[#F3F5F2] border border-[#D7DDD3] rounded-lg p-2 text-[#0B0D0C] focus:outline-none focus:border-[#75B900]"
                  />
                </div>
                <button
                  type="submit"
                  className="w-full py-2.5 bg-[#75B900] hover:bg-[#66A300] text-[#0B0D0C] font-bold rounded-lg cursor-pointer transition-colors"
                >
                  {newCatParentId ? 'Add Subcategory' : 'Add Category'}
                </button>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* TAB 6: CUSTOMERS */}
      {adminTab === 'customers' && (
        <div className="space-y-4">
          <div>
            <h3 className="text-base font-display font-bold text-[#0B0D0C]">Registered Customers</h3>
            <p className="text-xs text-[#4E5550]">
              View customer profile contacts, shipping destinations, and lifetime orders.
            </p>
          </div>

          <div className="bg-[#FFFFFF] border border-[#E3E7E0] rounded-2xl overflow-hidden p-4 shadow-xs">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="p-4 bg-[#F3F5F2] rounded-xl border border-[#E3E7E0] space-y-2 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-[#0B0D0C] text-sm">Customer Profile (Demo User)</span>
                  <span className="text-[#4A7700] font-mono font-semibold text-[11px]">Active</span>
                </div>
                <p className="text-[#4E5550]">Name: Mesam Ali</p>
                <p className="text-[#4E5550]">Email: customer@mesam.pk</p>
                <p className="text-[#4E5550]">Phone: +92 300 1234567</p>
                <p className="text-[#4E5550]">Address: Model Town, Quetta</p>
                <div className="pt-2 border-t border-[#D7DDD3] flex justify-between text-[#4E5550] font-mono">
                  <span>Total Orders Placed:</span>
                  <span className="text-[#0B0D0C] font-bold tabular-nums">{orders.length}</span>
                </div>
              </div>

              <div className="p-4 bg-[#F3F5F2] rounded-xl border border-[#E3E7E0] space-y-2 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-[#0B0D0C] text-sm">Ahmed Raza</span>
                  <span className="text-[#6E7771] font-mono text-[11px]">Verified Buyer</span>
                </div>
                <p className="text-[#4E5550]">Email: ahmed.raza@example.com</p>
                <p className="text-[#4E5550]">Phone: +92 321 9876543</p>
                <p className="text-[#4E5550]">Address: Flat 4B, Executive Heights, Lahore</p>
                <div className="pt-2 border-t border-[#D7DDD3] flex justify-between text-[#4E5550] font-mono">
                  <span>Total Orders Placed:</span>
                  <span className="text-[#0B0D0C] font-bold tabular-nums">1</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {adminTab === 'deliveries' && <AdminDeliveriesTab />}

      {/* Product Add/Edit Modal */}
      {isProductModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#0B0D0C]/70 backdrop-blur-xs overflow-y-auto"
          role="dialog"
          aria-modal="true"
          aria-label={editingProductId ? 'Edit Car Accessory' : 'Add New Car Accessory'}
          onClick={e => {
            if (e.target === e.currentTarget) setIsProductModalOpen(false);
          }}
        >
          <div className="relative w-full max-w-3xl bg-[#FFFFFF] border border-[#E3E7E0] rounded-2xl p-6 shadow-2xl my-6 text-[#0B0D0C] max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-[#E3E7E0] mb-4">
              <h3 className="text-base font-display font-bold text-[#0B0D0C]">
                {editingProductId ? 'Edit Car Accessory' : 'Add New Car Accessory'}
              </h3>
              <button
                type="button"
                onClick={() => setIsProductModalOpen(false)}
                className="text-[#6E7771] hover:text-[#0B0D0C] cursor-pointer"
                aria-label="Close product modal"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {productSaveError && (
              <div className="mb-4 p-3 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-800">
                {productSaveError}
              </div>
            )}

            <form onSubmit={handleSaveProduct} className="space-y-4 text-xs">
              <CatalogProductFormFields
                form={productForm}
                setForm={setProductForm}
                categories={categories}
                allCategories={allCategories}
              />

              <div className="flex justify-end gap-2 pt-3 border-t border-[#E3E7E0]">
                <button
                  type="button"
                  onClick={() => setIsProductModalOpen(false)}
                  className="px-4 py-2 bg-[#F3F5F2] text-[#4E5550] rounded-lg hover:bg-[#E3E7E0] cursor-pointer font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-[#75B900] hover:bg-[#66A300] text-[#0B0D0C] font-bold rounded-lg cursor-pointer"
                >
                  Save Car Accessory
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

interface AdminAuthFormProps {
  adminClaimed: boolean;
  signIn: (email: string, password: string) => Promise<{ success: boolean; error?: string }>;
  claimAdminAccount: (
    email: string,
    password: string,
    fullName?: string
  ) => Promise<{ success: boolean; error?: string }>;
  onBack: () => void;
}

const AdminAuthForm: React.FC<AdminAuthFormProps> = ({
  adminClaimed,
  signIn,
  claimAdminAccount,
  onBack
}) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('Mesam Administrator');
  const [errorMsg, setErrorMsg] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setLoading(true);
    const res = adminClaimed
      ? await signIn(email, password)
      : await claimAdminAccount(email, password, fullName);
    if (!res.success) {
      setErrorMsg(res.error || 'Authentication failed.');
    }
    setLoading(false);
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="bg-[#FFFFFF] border border-[#E3E7E0] rounded-2xl p-6 text-left space-y-3.5 shadow-xs"
    >
      <div className="space-y-1">
        <p className="text-xs font-mono font-semibold text-[#4A7700] uppercase">
          {adminClaimed ? 'Administrator Sign In' : 'First-Time Admin Account Setup'}
        </p>
        <p className="text-xs text-[#4E5550]">
          {adminClaimed
            ? 'Enter your Django administrator email and password.'
            : 'No administrator exists yet. Create your private administrator account (min 8 characters) to lock this portal.'}
        </p>
      </div>

      {errorMsg && (
        <div className="p-2.5 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-700">
          {errorMsg}
        </div>
      )}

      {!adminClaimed && (
        <div>
          <label className="block text-[11px] font-mono text-[#4E5550] mb-1">Administrator Name</label>
          <input
            type="text"
            required
            value={fullName}
            onChange={e => setFullName(e.target.value)}
            className="w-full bg-[#F3F5F2] border border-[#D7DDD3] rounded-lg px-3 py-2 text-xs text-[#0B0D0C] focus:outline-none focus:border-[#75B900]"
          />
        </div>
      )}

      <div>
        <label className="block text-[11px] font-mono text-[#4E5550] mb-1">Admin Email</label>
        <input
          type="email"
          required
          value={email}
          onChange={e => setEmail(e.target.value)}
          placeholder="admin@yourdomain.com"
          className="w-full bg-[#F3F5F2] border border-[#D7DDD3] rounded-lg px-3 py-2 text-xs text-[#0B0D0C] focus:outline-none focus:border-[#75B900]"
        />
      </div>

      <div>
        <label className="block text-[11px] font-mono text-[#4E5550] mb-1">Password</label>
        <input
          type="password"
          required
          minLength={adminClaimed ? 6 : 8}
          value={password}
          onChange={e => setPassword(e.target.value)}
          placeholder={adminClaimed ? 'Enter password' : 'Minimum 8 characters'}
          className="w-full bg-[#F3F5F2] border border-[#D7DDD3] rounded-lg px-3 py-2 text-xs text-[#0B0D0C] font-mono focus:outline-none focus:border-[#75B900]"
        />
      </div>

      <div className="flex flex-col sm:flex-row items-center gap-2.5 pt-1">
        <button
          type="submit"
          disabled={loading}
          className="w-full sm:flex-1 px-4 py-2.5 bg-[#75B900] hover:bg-[#66A300] disabled:opacity-50 text-[#0B0D0C] font-bold text-xs rounded-xl flex items-center justify-center gap-2 cursor-pointer"
        >
          <ShieldCheck className="w-4 h-4" />
          <span>{loading ? 'Verifying...' : adminClaimed ? 'Sign In to Admin Portal' : 'Activate Admin Portal'}</span>
        </button>
        <button
          type="button"
          onClick={onBack}
          className="w-full sm:w-auto px-4 py-2.5 bg-[#0B0D0C] hover:bg-[#171A18] text-[#FFFFFF] text-xs font-medium rounded-xl cursor-pointer"
        >
          Back to Storefront
        </button>
      </div>
    </form>
  );
};
