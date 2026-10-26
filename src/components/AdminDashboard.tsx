import React, { useState } from 'react';
import { useStore } from '../context/StoreContext';
import { Product, OrderStatus, CategoryId } from '../types';
import { resolveImage, AVAILABLE_IMAGE_OPTIONS, heroCockpitImg, onImageErrorFallback } from '../assets/images';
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
  ExternalLink,
  Store,
  Clock,
  Send
} from 'lucide-react';

export const AdminDashboard: React.FC = () => {
  const { 
    products, 
    categories, 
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
    resetAllDemoData,
    setIsAdminMode,
    setActiveTab,
    setIsAuthModalOpen,
    signIn,
    isSupabaseActive
  } = useStore();

  const [adminTab, setAdminTab] = useState<'overview' | 'orders' | 'payments' | 'products' | 'inventory' | 'categories' | 'customers' | 'sellers' | 'commissions' | 'payouts'>('overview');
  const [productSearch, setProductSearch] = useState('');
  const [orderFilter, setOrderFilter] = useState<string>('all');
  const [rejectReasonMap, setRejectReasonMap] = useState<Record<string, string>>({});
  
  // Payout submission state
  const [selectedPayoutSellerId, setSelectedPayoutSellerId] = useState<string>('');
  const [payoutAmountInput, setPayoutAmountInput] = useState<string>('');
  const [payoutIbftInput, setPayoutIbftInput] = useState<string>('');
  const [payoutNotesInput, setPayoutNotesInput] = useState<string>('Bi-monthly cleared sales settlement');
  const [payoutSuccessMessage, setPayoutSuccessMessage] = useState<string | null>(null);

  // Modal states for Product Add/Edit
  const [isProductModalOpen, setIsProductModalOpen] = useState(false);
  const [editingProductId, setEditingProductId] = useState<string | null>(null);
  const [productForm, setProductForm] = useState({
    name: '',
    category: 'interior' as CategoryId,
    price: 49.99,
    originalPrice: 65.00,
    stock: 20,
    image: heroCockpitImg,
    description: '',
    features: ['Universal ergonomic fit', 'Durable automotive-grade materials', 'Easy 5-minute toolless installation'],
    compatibleVehicles: ['Universal', 'Toyota Corolla', 'Honda Civic']
  });

  // Category Add State
  const [newCatName, setNewCatName] = useState('');
  const [newCatDesc, setNewCatDesc] = useState('');

  // Metrics calculation
  const totalRevenue = orders.reduce((sum, o) => sum + (o.status !== 'Cancelled' ? o.totalAmount : 0), 0);
  const activeOrdersCount = orders.filter(o => o.status === 'Pending' || o.status === 'Confirmed' || o.status === 'Processing' || o.status === 'Shipped').length;
  const lowStockCount = products.filter(p => p.stock <= 5).length;
  const outOfStockCount = products.filter(p => p.stock === 0).length;
  
  // Pending Pakistan manual payment verifications
  const pendingPaymentApprovals = orders.filter(o => 
    o.paymentStatus === 'Pending Verification' && o.paymentMethod !== 'Cash on Delivery (COD)'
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
  const totalSettledDisbursements = sellerPayouts.reduce((acc, curr) => acc + curr.amount, 0);

  // Authorization Guard: Require Admin Role
  if (!currentUser?.isAdmin) {
    return (
      <div className="max-w-xl mx-auto px-4 py-16 text-center space-y-6">
        <div className="w-16 h-16 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-amber-400 flex items-center justify-center mx-auto">
          <ShieldAlert className="w-8 h-8" />
        </div>

        <div className="space-y-2">
          <div className="text-xs font-mono text-amber-400 uppercase tracking-wider">
            ADMIN AUTHORIZATION REQUIRED
          </div>
          <h2 className="font-display text-2xl font-bold text-white">
            Restricted Administrator Portal
          </h2>
          <p className="text-xs text-neutral-400 max-w-md mx-auto">
            Access to catalog modifications, inventory levels, order dispatches, and Pakistan bank transfer payment verification is strictly protected by administrative authorization.
          </p>
        </div>

        <div className="p-4 bg-neutral-900 border border-neutral-800 rounded-xl text-left text-xs space-y-2">
          <span className="font-semibold text-neutral-300 block">Current Session:</span>
          <p className="text-neutral-400">
            Signed in as: <span className="text-white font-mono">{currentUser?.email || 'Guest / Unauthenticated'}</span>
          </p>
          <p className="text-neutral-400">
            Administrative Role: <span className="text-rose-400 font-mono">Unauthorized</span>
          </p>
        </div>

        <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
          <button
            onClick={() => {
              // Quick sign-in with default admin credential
              signIn('admin@mesam.pk', 'admin123456');
            }}
            className="w-full sm:w-auto px-5 py-2.5 bg-amber-500 hover:bg-amber-400 text-neutral-950 font-bold text-xs rounded-xl flex items-center justify-center gap-2 cursor-pointer shadow-lg shadow-amber-500/20"
          >
            <ShieldCheck className="w-4 h-4" />
            <span>Sign In as Store Administrator (admin@mesam.pk)</span>
          </button>

          <button
            onClick={() => {
              setIsAdminMode(false);
              setActiveTab('store');
            }}
            className="w-full sm:w-auto px-4 py-2.5 bg-neutral-900 hover:bg-neutral-800 text-neutral-300 text-xs rounded-xl border border-neutral-800 cursor-pointer"
          >
            Return to Customer Store
          </button>
        </div>
      </div>
    );
  }

  const handleOpenAddProduct = () => {
    setEditingProductId(null);
    setProductForm({
      name: '',
      category: 'interior',
      price: 49.99,
      originalPrice: 65.00,
      stock: 15,
      image: heroCockpitImg,
      description: 'Engineered for exceptional automotive endurance, seamless vehicle fitment, and elevated interior aesthetics.',
      features: ['Universal modular installation', 'High-heat resistant composite', 'Precision CAD engineered'],
      compatibleVehicles: ['Universal', 'All Vehicles']
    });
    setIsProductModalOpen(true);
  };

  const handleOpenEditProduct = (prod: Product) => {
    setEditingProductId(prod.id);
    setProductForm({
      name: prod.name,
      category: prod.category,
      price: prod.price,
      originalPrice: prod.originalPrice || prod.price,
      stock: prod.stock,
      image: prod.image,
      description: prod.description,
      features: prod.features,
      compatibleVehicles: prod.compatibleVehicles || ['Universal']
    });
    setIsProductModalOpen(true);
  };

  const handleSaveProduct = (e: React.FormEvent) => {
    e.preventDefault();
    if (!productForm.name.trim()) return;

    if (editingProductId) {
      editProduct(editingProductId, {
        name: productForm.name,
        category: productForm.category,
        price: Number(productForm.price),
        originalPrice: Number(productForm.originalPrice),
        stock: Number(productForm.stock),
        image: productForm.image,
        description: productForm.description,
        features: productForm.features,
        compatibleVehicles: productForm.compatibleVehicles
      });
    } else {
      addProduct({
        name: productForm.name,
        category: productForm.category,
        price: Number(productForm.price),
        originalPrice: Number(productForm.originalPrice),
        stock: Number(productForm.stock),
        image: productForm.image,
        rating: 5.0,
        reviewCount: 1,
        description: productForm.description,
        features: productForm.features,
        specifications: {
          'Origin': 'Mesam Enterprises Engineering',
          'Condition': 'Brand New Factory Sealed',
          'Warranty': '1 Year Standard Warranty'
        },
        compatibleVehicles: productForm.compatibleVehicles,
        isFeatured: false
      });
    }
    setIsProductModalOpen(false);
  };

  const handleAddCategorySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (newCatName.trim()) {
      addCategory(newCatName.trim(), newCatDesc.trim() || 'Automotive accessories and parts');
      setNewCatName('');
      setNewCatDesc('');
    }
  };

  // Filtered lists
  const filteredProducts = products.filter(p => 
    p.name.toLowerCase().includes(productSearch.toLowerCase()) ||
    p.category.toLowerCase().includes(productSearch.toLowerCase())
  );

  const filteredOrders = orders.filter(o => {
    if (orderFilter === 'all') return true;
    return o.status.toLowerCase() === orderFilter.toLowerCase();
  });

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      
      {/* Admin Top Header Banner */}
      <div className="bg-amber-950/20 border border-amber-500/30 rounded-2xl p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-amber-500/20 border border-amber-500/40 text-amber-400 flex items-center justify-center shrink-0">
            <ShieldCheck className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="text-lg font-bold text-white font-display">Store Administrator Control Panel</h2>
              <span className="px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-500/30 text-[10px] font-mono uppercase">
                Admin: {currentUser.name}
              </span>
              {isSupabaseActive && (
                <span className="px-2 py-0.5 rounded bg-emerald-950 text-emerald-400 border border-emerald-800 text-[10px] font-mono flex items-center gap-1">
                  <Database className="w-2.5 h-2.5" />
                  <span>PostgreSQL Active</span>
                </span>
              )}
            </div>
            <p className="text-xs text-neutral-400 mt-0.5">
              Manage automotive products, stock levels, order dispatches, and Pakistan bank & wallet payment verifications.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => {
              if (confirm('Reset demo inventory, orders, and customer accounts to default?')) {
                resetAllDemoData();
              }
            }}
            className="px-3 py-1.5 bg-neutral-900 hover:bg-neutral-800 text-neutral-400 hover:text-white rounded-lg text-xs border border-neutral-700 flex items-center gap-1.5 transition-colors cursor-pointer"
            title="Reset store data to default state"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Reset Demo Data</span>
          </button>

          <button
            onClick={() => {
              setIsAdminMode(false);
              setActiveTab('store');
            }}
            className="px-4 py-1.5 bg-cyan-500 hover:bg-cyan-400 text-neutral-950 rounded-lg text-xs font-bold transition-colors cursor-pointer"
          >
            View Customer Store
          </button>
        </div>
      </div>

      {/* Tab Navigation */}
      <div className="flex items-center gap-2 overflow-x-auto pb-2 border-b border-neutral-800 text-xs">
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
          { 
            id: 'payments', 
            label: `Payment Approvals (${pendingPaymentApprovals.length})`, 
            icon: CreditCard,
            badge: pendingPaymentApprovals.length > 0 ? pendingPaymentApprovals.length : undefined
          },
          { id: 'products', label: `Products (${products.length})`, icon: Package },
          { id: 'inventory', label: 'Inventory & Pricing', icon: ArrowUpDown },
          { id: 'categories', label: `Categories (${categories.length})`, icon: Layers },
          { id: 'customers', label: 'Customers', icon: Users },
        ].map(tab => {
          const Icon = tab.icon;
          const isActive = adminTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setAdminTab(tab.id as any)}
              className={`px-3.5 py-2 rounded-lg font-medium flex items-center gap-2 whitespace-nowrap transition-colors cursor-pointer relative ${
                isActive
                  ? 'bg-neutral-800 text-white border border-neutral-700 shadow-sm'
                  : 'text-neutral-400 hover:text-white hover:bg-neutral-900'
              }`}
            >
              <Icon className={`w-4 h-4 ${isActive ? 'text-amber-400' : 'text-neutral-500'}`} />
              <span>{tab.label}</span>
              {tab.badge && (
                <span className="w-2 h-2 rounded-full bg-amber-400 animate-pulse ml-0.5" />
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
            <div className="bg-neutral-900 border border-neutral-800 rounded-xl p-4">
              <div className="flex items-center justify-between text-neutral-400 mb-2">
                <span className="text-xs font-mono">GROSS REVENUE</span>
                <DollarSign className="w-4 h-4 text-emerald-400" />
              </div>
              <div className="text-2xl font-bold text-white font-mono tabular-nums">
                ${totalRevenue.toFixed(2)}
              </div>
              <span className="text-[11px] text-neutral-500 mt-1 block">From non-cancelled orders</span>
            </div>

            <div className="bg-neutral-900 border border-neutral-800 rounded-xl p-4">
              <div className="flex items-center justify-between text-neutral-400 mb-2">
                <span className="text-xs font-mono">ACTIVE SHIPMENTS</span>
                <ShoppingBag className="w-4 h-4 text-cyan-400" />
              </div>
              <div className="text-2xl font-bold text-white font-mono tabular-nums">
                {activeOrdersCount}
              </div>
              <span className="text-[11px] text-neutral-500 mt-1 block">In processing or in transit</span>
            </div>

            <div className="bg-neutral-900 border border-neutral-800 rounded-xl p-4">
              <div className="flex items-center justify-between text-neutral-400 mb-2">
                <span className="text-xs font-mono">PENDING VERIFICATIONS</span>
                <CreditCard className={`w-4 h-4 ${pendingPaymentApprovals.length > 0 ? 'text-amber-400' : 'text-neutral-500'}`} />
              </div>
              <div className={`text-2xl font-bold font-mono tabular-nums ${pendingPaymentApprovals.length > 0 ? 'text-amber-400' : 'text-white'}`}>
                {pendingPaymentApprovals.length}
              </div>
              <span className="text-[11px] text-neutral-500 mt-1 block">Bank / JazzCash / Easypaisa TRX</span>
            </div>

            <div className="bg-neutral-900 border border-neutral-800 rounded-xl p-4">
              <div className="flex items-center justify-between text-neutral-400 mb-2">
                <span className="text-xs font-mono">STOCK ALERT ITEMS</span>
                <AlertTriangle className={`w-4 h-4 ${lowStockCount > 0 ? 'text-rose-400' : 'text-neutral-500'}`} />
              </div>
              <div className={`text-2xl font-bold font-mono tabular-nums ${lowStockCount > 0 ? 'text-rose-400' : 'text-white'}`}>
                {lowStockCount}
              </div>
              <span className="text-[11px] text-neutral-500 mt-1 block">{outOfStockCount} zero-stock items</span>
            </div>
          </div>

          {/* Quick Actions & Recent Orders Preview */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Category Distribution */}
            <div className="lg:col-span-6 bg-neutral-900 border border-neutral-800 rounded-2xl p-5 space-y-4">
              <h3 className="text-xs font-mono font-semibold text-neutral-300 uppercase tracking-wider">
                Category Inventory Distribution
              </h3>
              <div className="space-y-2.5">
                {categories.map(c => {
                  const count = products.filter(p => p.category === c.id).length;
                  const percent = Math.round((count / (products.length || 1)) * 100);
                  return (
                    <div key={c.id} className="space-y-1">
                      <div className="flex justify-between text-xs">
                        <span className="text-neutral-300">{c.name}</span>
                        <span className="font-mono text-neutral-400 tabular-nums">{count} items ({percent}%)</span>
                      </div>
                      <div className="w-full bg-neutral-950 h-2 rounded-full overflow-hidden border border-neutral-800">
                        <div 
                          className="bg-cyan-500 h-full rounded-full transition-all"
                          style={{ width: `${percent}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Quick Dispatch Table */}
            <div className="lg:col-span-6 bg-neutral-900 border border-neutral-800 rounded-2xl p-5 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-mono font-semibold text-neutral-300 uppercase tracking-wider">
                  Recent Orders Needing Dispatch
                </h3>
                <button
                  onClick={() => setAdminTab('orders')}
                  className="text-xs text-cyan-400 hover:underline"
                >
                  View All Orders
                </button>
              </div>

              <div className="space-y-3">
                {orders.slice(0, 4).map(ord => (
                  <div key={ord.id} className="p-3 bg-neutral-950 rounded-xl border border-neutral-800 flex items-center justify-between gap-3 text-xs">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-mono font-bold text-white">{ord.id}</span>
                        <span className="text-neutral-400">{ord.shippingAddress.fullName}</span>
                      </div>
                      <span className="text-[11px] text-neutral-500 font-mono">
                        ${ord.totalAmount.toFixed(2)} · {ord.paymentMethod}
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      <select
                        value={ord.status}
                        onChange={(e) => updateOrderStatus(ord.id, e.target.value as OrderStatus)}
                        className="bg-neutral-900 border border-neutral-700 rounded px-2 py-1 text-xs text-white focus:outline-none focus:border-amber-400 cursor-pointer"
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
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <Store className="w-5 h-5 text-amber-400" />
                <span>Seller KYC Verification & Onboarding Pipeline</span>
              </h3>
              <p className="text-xs text-neutral-400">
                Verify Pakistani CNIC, mobile contact, and Bank IBAN before approving independent vendors to list automotive accessories.
              </p>
            </div>
            <span className="text-xs font-mono text-neutral-400 bg-neutral-900 px-3 py-1.5 rounded-lg border border-neutral-800">
              {sellers.length} Total Registered Vendors · {pendingSellersCount} Pending KYC
            </span>
          </div>

          <div className="bg-neutral-900 border border-neutral-800 rounded-2xl overflow-hidden shadow-xl">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-neutral-800 bg-neutral-950/80 text-neutral-400 font-medium">
                    <th className="py-3.5 px-4">Store & Location</th>
                    <th className="py-3.5 px-4">Owner CNIC & Phone</th>
                    <th className="py-3.5 px-4">Bank Settlement Account</th>
                    <th className="py-3.5 px-4">Fulfillment City</th>
                    <th className="py-3.5 px-4">Status</th>
                    <th className="py-3.5 px-4 text-right">Verification Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-800/60">
                  {sellers.map(s => (
                    <tr key={s.id} className="hover:bg-neutral-800/30 transition-colors">
                      <td className="py-4 px-4">
                        <div className="font-semibold text-white">{s.storeName}</div>
                        <div className="text-[11px] text-neutral-400 font-mono mt-0.5">{s.supportEmail}</div>
                      </td>
                      <td className="py-4 px-4 font-mono">
                        <div className="text-white font-medium">{s.cnicNumber}</div>
                        <div className="text-neutral-400 text-[11px]">{s.storePhone}</div>
                      </td>
                      <td className="py-4 px-4">
                        <div className="text-neutral-200 font-medium">{s.bankName}</div>
                        <div className="text-[11px] text-neutral-400 font-mono">Title: {s.bankAccountTitle}</div>
                        <div className="text-[10px] text-emerald-400 font-mono mt-0.5 tracking-wider">{s.bankIban}</div>
                      </td>
                      <td className="py-4 px-4">
                        <span className="text-neutral-300 font-medium">{s.city}</span>
                        <div className="text-[10px] text-neutral-500 truncate max-w-[150px]">{s.dispatchAddress}</div>
                      </td>
                      <td className="py-4 px-4">
                        <span className={`px-2 py-0.5 rounded text-[10px] font-medium capitalize ${
                          s.status === 'approved' ? 'bg-emerald-950/70 text-emerald-400 border border-emerald-800' :
                          s.status === 'rejected' ? 'bg-rose-950/70 text-rose-400 border border-rose-800' :
                          'bg-amber-950/70 text-amber-400 border border-amber-800'
                        }`}>
                          {s.status.replace(/_/g, ' ')}
                        </span>
                      </td>
                      <td className="py-4 px-4 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          {s.status !== 'approved' && (
                            <button
                              onClick={() => approveSellerKYC(s.id)}
                              className="px-2.5 py-1 rounded bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-semibold transition-colors cursor-pointer"
                              title="Approve seller store"
                            >
                              Approve Store
                            </button>
                          )}
                          {s.status !== 'rejected' && (
                            <button
                              onClick={() => rejectSellerKYC(s.id, 'CNIC / Bank details verification incomplete')}
                              className="px-2.5 py-1 rounded bg-rose-950/80 hover:bg-rose-900 border border-rose-800 text-rose-300 text-[11px] transition-colors cursor-pointer"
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
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <DollarSign className="w-5 h-5 text-emerald-400" />
                <span>Mesam Enterprises 5% Marketplace Revenue & Escrow</span>
              </h3>
              <p className="text-xs text-neutral-400">
                Automated 5% commission calculation, return window hold (7 days post-delivery), and seller liabilities.
              </p>
            </div>
            <button
              onClick={() => {
                matureEscrowLedgers();
                alert('Checked delivered orders. Matured escrow balances have been released for payout!');
              }}
              className="px-4 py-2 rounded-lg bg-neutral-800 hover:bg-neutral-700 border border-neutral-700 text-xs font-semibold text-cyan-400 flex items-center gap-1.5 cursor-pointer self-start"
            >
              <Clock className="w-4 h-4" />
              <span>Mature Escrows (Check &gt; 7 Days)</span>
            </button>
          </div>

          {/* Metric Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="p-4 rounded-xl bg-neutral-900 border border-neutral-800">
              <span className="text-[11px] font-mono text-neutral-400 block mb-1">TOTAL MARKETPLACE GMV</span>
              <p className="text-2xl font-bold font-mono text-white tabular-nums">
                Rs. {totalMarketplaceGMV.toLocaleString()}
              </p>
              <span className="text-[10px] text-neutral-500 mt-0.5 block">Total customer product volume</span>
            </div>

            <div className="p-4 rounded-xl bg-neutral-900 border border-neutral-800">
              <span className="text-[11px] font-mono text-emerald-400 block mb-1">MESAM 5% PLATFORM REVENUE</span>
              <p className="text-2xl font-bold font-mono text-emerald-400 tabular-nums">
                Rs. {totalPlatformComm.toLocaleString()}
              </p>
              <span className="text-[10px] text-neutral-500 mt-0.5 block">Earned on completed sales</span>
            </div>

            <div className="p-4 rounded-xl bg-neutral-900 border border-neutral-800">
              <span className="text-[11px] font-mono text-purple-400 block mb-1">HELD IN 7-DAY ESCROW</span>
              <p className="text-2xl font-bold font-mono text-purple-300 tabular-nums">
                Rs. {totalEscrowHeld.toLocaleString()}
              </p>
              <span className="text-[10px] text-neutral-500 mt-0.5 block">Awaiting return window expiry</span>
            </div>

            <div className="p-4 rounded-xl bg-neutral-900 border border-neutral-800">
              <span className="text-[11px] font-mono text-cyan-400 block mb-1">CLEARED PAYOUT LIABILITIES</span>
              <p className="text-2xl font-bold font-mono text-cyan-400 tabular-nums">
                Rs. {totalAvailablePayouts.toLocaleString()}
              </p>
              <span className="text-[10px] text-neutral-500 mt-0.5 block">Ready for 1Link IBFT transfer</span>
            </div>
          </div>

          {/* Ledger Table */}
          <div className="bg-neutral-900 border border-neutral-800 rounded-2xl overflow-hidden shadow-xl">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-neutral-800 bg-neutral-950/80 text-neutral-400 font-medium">
                    <th className="py-3.5 px-4">Sub-Order</th>
                    <th className="py-3.5 px-4">Fulfilling Seller</th>
                    <th className="py-3.5 px-4">Gross Subtotal</th>
                    <th className="py-3.5 px-4">Mesam 5% Fee</th>
                    <th className="py-3.5 px-4">Seller Net Credit</th>
                    <th className="py-3.5 px-4">Escrow Status</th>
                    <th className="py-3.5 px-4">Maturation / Payout Ref</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-800/60">
                  {commissionLedgers.map(cl => (
                    <tr key={cl.id} className="hover:bg-neutral-800/30 transition-colors">
                      <td className="py-3 px-4 font-mono text-cyan-400 font-medium">{cl.sellerOrderId}</td>
                      <td className="py-3 px-4 text-white font-medium">{cl.sellerStoreName}</td>
                      <td className="py-3 px-4 font-mono text-white">Rs. {cl.subtotal.toLocaleString()}</td>
                      <td className="py-3 px-4 font-mono text-emerald-400 font-semibold">+Rs. {cl.platformFee.toFixed(2)}</td>
                      <td className="py-3 px-4 font-mono text-neutral-200">Rs. {cl.sellerPayoutAmount.toLocaleString()}</td>
                      <td className="py-3 px-4">
                        <span className={`px-2 py-0.5 rounded text-[10px] font-medium capitalize ${
                          cl.status === 'settled_paid' ? 'bg-emerald-950/70 text-emerald-400 border border-emerald-800' :
                          cl.status === 'available_for_payout' ? 'bg-cyan-950/70 text-cyan-400 border border-cyan-800' :
                          'bg-purple-950/70 text-purple-400 border border-purple-800'
                        }`}>
                          {cl.status.replace(/_/g, ' ')}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-neutral-400 font-mono text-[11px]">
                        {cl.status === 'settled_paid' && cl.payoutReference ? (
                          <span className="text-emerald-400">Ref: {cl.payoutReference}</span>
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
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              <Send className="w-5 h-5 text-cyan-400" />
              <span>Disburse Seller Settlements via 1Link Bank IBFT</span>
            </h3>
            <p className="text-xs text-neutral-400">
              Issue cleared funds to vendor bank accounts and record the banking transaction reference number.
            </p>
          </div>

          {payoutSuccessMessage && (
            <div className="p-3.5 rounded-lg bg-emerald-950/70 border border-emerald-800 text-emerald-300 text-xs flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4" />
              <span>{payoutSuccessMessage}</span>
            </div>
          )}

          {/* Form to Disburse Payout */}
          <div className="p-6 rounded-2xl bg-neutral-900 border border-neutral-800 space-y-4">
            <h4 className="text-xs font-semibold text-neutral-300 uppercase tracking-wider font-mono">
              Execute New Vendor Settlement
            </h4>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-neutral-400 mb-1">Select Vendor *</label>
                <select
                  value={selectedPayoutSellerId}
                  onChange={(e) => setSelectedPayoutSellerId(e.target.value)}
                  className="w-full bg-neutral-950 border border-neutral-700 rounded-lg px-3 py-2 text-xs text-white"
                >
                  <option value="">-- Choose Approved Seller --</option>
                  {sellers.filter(s => s.status === 'approved').map(s => {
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
                <label className="block text-xs font-medium text-neutral-400 mb-1">Settlement Amount (Rs.) *</label>
                <input
                  type="number"
                  step="0.01"
                  placeholder="e.g. 5400"
                  value={payoutAmountInput}
                  onChange={(e) => setPayoutAmountInput(e.target.value)}
                  className="w-full bg-neutral-950 border border-neutral-700 rounded-lg px-3 py-2 text-xs text-white font-mono"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-neutral-400 mb-1">1Link / Bank IBFT Reference ID *</label>
                <input
                  type="text"
                  placeholder="e.g. 1LINK-IBFT-904812"
                  value={payoutIbftInput}
                  onChange={(e) => setPayoutIbftInput(e.target.value)}
                  className="w-full bg-neutral-950 border border-neutral-700 rounded-lg px-3 py-2 text-xs text-cyan-400 font-mono"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-neutral-400 mb-1">Disbursement Notes</label>
                <input
                  type="text"
                  value={payoutNotesInput}
                  onChange={(e) => setPayoutNotesInput(e.target.value)}
                  className="w-full bg-neutral-950 border border-neutral-700 rounded-lg px-3 py-2 text-xs text-white"
                />
              </div>
            </div>

            <div className="flex justify-end pt-2">
              <button
                type="button"
                onClick={async () => {
                  if (!selectedPayoutSellerId || !payoutAmountInput || !payoutIbftInput.trim()) {
                    alert('Please select a vendor and fill the amount & IBFT reference.');
                    return;
                  }
                  await recordSellerPayout(selectedPayoutSellerId, parseFloat(payoutAmountInput), payoutIbftInput.trim(), payoutNotesInput);
                  setPayoutSuccessMessage(`Successfully disbursed Rs. ${payoutAmountInput} to seller. Recorded with IBFT reference ${payoutIbftInput}.`);
                  setPayoutAmountInput('');
                  setPayoutIbftInput('');
                  setTimeout(() => setPayoutSuccessMessage(null), 4000);
                }}
                className="px-6 py-2.5 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-black text-xs font-bold transition-colors cursor-pointer"
              >
                Confirm & Record IBFT Settlement
              </button>
            </div>
          </div>

          {/* Past Settlements List */}
          <div className="bg-neutral-900 border border-neutral-800 rounded-2xl overflow-hidden shadow-xl">
            <div className="p-4 border-b border-neutral-800">
              <h4 className="text-xs font-mono font-semibold text-neutral-300 uppercase tracking-wider">
                Historical Bank Transfer Receipts
              </h4>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-neutral-800 bg-neutral-950/80 text-neutral-400 font-medium">
                    <th className="py-3 px-4">Date</th>
                    <th className="py-3 px-4">Vendor Store</th>
                    <th className="py-3 px-4">Bank & Account Title</th>
                    <th className="py-3 px-4">IBAN</th>
                    <th className="py-3 px-4">Amount</th>
                    <th className="py-3 px-4">IBFT Reference</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-800/60">
                  {sellerPayouts.map(po => (
                    <tr key={po.id} className="hover:bg-neutral-800/30 transition-colors">
                      <td className="py-3 px-4 font-mono text-neutral-400">{new Date(po.processedAt).toLocaleDateString()}</td>
                      <td className="py-3 px-4 text-white font-medium">{po.sellerStoreName}</td>
                      <td className="py-3 px-4">
                        <span className="text-neutral-200">{po.bankName}</span>
                        <div className="text-[10px] text-neutral-400 font-mono">{po.bankAccountTitle}</div>
                      </td>
                      <td className="py-3 px-4 font-mono text-[11px] text-emerald-400">{po.bankIban}</td>
                      <td className="py-3 px-4 font-mono text-white font-bold">Rs. {po.amount.toLocaleString()}</td>
                      <td className="py-3 px-4 font-mono text-cyan-400 bg-neutral-950 px-2 py-0.5 rounded border border-neutral-800">
                        {po.ibftReference}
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
              <h3 className="text-base font-bold text-white">Order Fulfillment & Dispatch</h3>
              <p className="text-xs text-neutral-400">Update order status. Changes reflect instantaneously in the customer tracking portal.</p>
            </div>

            {/* Filter buttons */}
            <div className="flex items-center gap-1.5 overflow-x-auto text-xs">
              {['all', 'Pending', 'Confirmed', 'Processing', 'Shipped', 'Delivered', 'Cancelled'].map(st => (
                <button
                  key={st}
                  onClick={() => setOrderFilter(st)}
                  className={`px-3 py-1 rounded-md capitalize transition-colors cursor-pointer ${
                    orderFilter === st
                      ? 'bg-amber-500 text-neutral-950 font-bold'
                      : 'bg-neutral-900 text-neutral-400 hover:text-white border border-neutral-800'
                  }`}
                >
                  {st}
                </button>
              ))}
            </div>
          </div>

          <div className="bg-neutral-900 border border-neutral-800 rounded-2xl overflow-hidden shadow-xl">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-neutral-950 text-neutral-400 font-mono uppercase border-b border-neutral-800">
                  <tr>
                    <th className="p-3.5">Order ID</th>
                    <th className="p-3.5">Customer & City</th>
                    <th className="p-3.5">Items</th>
                    <th className="p-3.5">Amount</th>
                    <th className="p-3.5">Payment & TRX</th>
                    <th className="p-3.5">Status Update</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-800/80">
                  {filteredOrders.map(order => (
                    <tr key={order.id} className="hover:bg-neutral-850/50 transition-colors">
                      <td className="p-3.5 font-mono font-bold text-white whitespace-nowrap">
                        {order.id}
                        <span className="block text-[10px] text-neutral-500 font-normal">
                          {new Date(order.createdAt).toLocaleDateString()}
                        </span>
                      </td>
                      <td className="p-3.5">
                        <span className="font-semibold text-white block">{order.shippingAddress.fullName}</span>
                        <span className="text-[11px] text-neutral-400">{order.shippingAddress.city} · {order.shippingAddress.phone}</span>
                      </td>
                      <td className="p-3.5">
                        <span className="text-neutral-300 block">{order.items.length} unique part(s)</span>
                        <span className="text-[11px] text-neutral-500">
                          {order.items.map(i => i.productName).join(', ').slice(0, 35)}...
                        </span>
                      </td>
                      <td className="p-3.5 font-mono font-bold text-white tabular-nums">
                        ${order.totalAmount.toFixed(2)}
                      </td>
                      <td className="p-3.5">
                        <span className="block text-neutral-300">{order.paymentMethod}</span>
                        <div className="flex items-center gap-1.5 mt-0.5">
                          <span className={`text-[10px] font-semibold ${order.paymentStatus === 'Paid' ? 'text-emerald-400' : 'text-amber-400'}`}>
                            ● {order.paymentStatus}
                          </span>
                          {order.paymentRecord?.transactionReference && (
                            <span className="font-mono text-[10px] bg-neutral-950 px-1 py-0.5 rounded text-neutral-400 border border-neutral-800">
                              TRX: {order.paymentRecord.transactionReference}
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="p-3.5 whitespace-nowrap">
                        <select
                          value={order.status}
                          onChange={(e) => updateOrderStatus(order.id, e.target.value as OrderStatus)}
                          className="bg-neutral-950 border border-neutral-700 rounded-lg px-2.5 py-1.5 text-xs text-white font-medium focus:outline-none focus:border-amber-400 cursor-pointer"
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
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <CreditCard className="w-5 h-5 text-amber-400" />
                <span>Pakistan Payment Verification Hub</span>
              </h3>
              <p className="text-xs text-neutral-400">
                Verify customer-submitted transaction references for Meezan Bank, JazzCash, and Easypaisa manual transfers before marking orders as Paid.
              </p>
            </div>

            <div className="text-xs font-mono text-amber-400 bg-amber-950/40 border border-amber-800/60 px-3 py-1.5 rounded-lg">
              {pendingPaymentApprovals.length} Transfers Awaiting Verification
            </div>
          </div>

          {/* Payment list */}
          <div className="space-y-3">
            {orders.filter(o => o.paymentMethod !== 'Cash on Delivery (COD)' || o.paymentRecord?.transactionReference).length === 0 ? (
              <div className="p-8 text-center bg-neutral-900 border border-neutral-800 rounded-2xl text-xs text-neutral-400">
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
                      className={`p-5 bg-neutral-900 rounded-2xl border transition-all space-y-4 ${
                        isPending ? 'border-amber-500/40 shadow-lg shadow-amber-950/20' : 'border-neutral-800'
                      }`}
                    >
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-neutral-800">
                        <div className="flex items-center gap-3">
                          <span className="font-mono font-bold text-white text-base">{order.id}</span>
                          <span className={`px-2.5 py-0.5 rounded text-xs font-mono font-semibold ${
                            order.paymentStatus === 'Paid'
                              ? 'bg-emerald-950 text-emerald-300 border border-emerald-800'
                              : order.paymentStatus === 'Failed'
                              ? 'bg-rose-950 text-rose-300 border border-rose-800'
                              : 'bg-amber-950 text-amber-300 border border-amber-800 animate-pulse'
                          }`}>
                            ● {order.paymentStatus}
                          </span>
                        </div>

                        <div className="text-right">
                          <div className="font-mono font-bold text-white text-base">
                            ${order.totalAmount.toFixed(2)}
                            <span className="text-xs text-cyan-400 font-normal ml-1">
                              (Rs. {pkrAmount.toLocaleString()})
                            </span>
                          </div>
                          <span className="text-[11px] text-neutral-500">
                            Placed on {new Date(order.createdAt).toLocaleString()}
                          </span>
                        </div>
                      </div>

                      {/* Payment Details Grid */}
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
                        <div className="p-3 bg-neutral-950 rounded-xl border border-neutral-800 space-y-1">
                          <span className="text-[10px] font-mono text-neutral-500 uppercase">Customer Information</span>
                          <p className="font-semibold text-white">{order.shippingAddress.fullName}</p>
                          <p className="text-neutral-400">{order.shippingAddress.phone}</p>
                          <p className="text-neutral-400">{order.shippingAddress.email}</p>
                          <p className="text-neutral-500 text-[11px]">{order.shippingAddress.city}, Pakistan</p>
                        </div>

                        <div className="p-3 bg-neutral-950 rounded-xl border border-neutral-800 space-y-1">
                          <span className="text-[10px] font-mono text-neutral-500 uppercase">Transfer Channel</span>
                          <p className="font-semibold text-cyan-400">{order.paymentMethod}</p>
                          <p className="text-neutral-400">Order Ref: <span className="font-mono text-white">{order.id}</span></p>
                          {order.paymentRecord?.senderAccount && (
                            <p className="text-neutral-400">Sender Account: <span className="font-mono text-white">{order.paymentRecord.senderAccount}</span></p>
                          )}
                        </div>

                        <div className="p-3 bg-neutral-950 rounded-xl border border-neutral-800 space-y-1.5">
                          <span className="text-[10px] font-mono text-neutral-500 uppercase">Customer Submitted TRX ID</span>
                          {order.paymentRecord?.transactionReference ? (
                            <div className="font-mono text-sm text-amber-300 bg-amber-950/40 p-1.5 rounded border border-amber-800/40 select-all">
                              {order.paymentRecord.transactionReference}
                            </div>
                          ) : (
                            <p className="text-amber-400 text-xs italic">
                              Customer has not submitted a TRX ID yet.
                            </p>
                          )}
                          {order.paymentRecord?.notes && (
                            <p className="text-neutral-400 text-[11px]">Note: "{order.paymentRecord.notes}"</p>
                          )}
                          {order.paymentRecord?.verifiedBy && (
                            <p className="text-neutral-500 text-[10px]">
                              Verified by: {order.paymentRecord.verifiedBy} ({new Date(order.paymentRecord.verifiedAt || '').toLocaleDateString()})
                            </p>
                          )}
                        </div>
                      </div>

                      {/* Admin Decision Actions */}
                      <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-2">
                        <div className="text-xs text-neutral-400">
                          {order.paymentStatus === 'Paid' ? (
                            <span className="text-emerald-400 flex items-center gap-1.5">
                              <CheckCircle2 className="w-4 h-4" />
                              <span>Verified in merchant account. Ready for dispatch.</span>
                            </span>
                          ) : order.paymentStatus === 'Failed' ? (
                            <span className="text-rose-400 flex items-center gap-1.5">
                              <XCircle className="w-4 h-4" />
                              <span>Payment rejected or invalid. Customer notified.</span>
                            </span>
                          ) : (
                            <span className="text-amber-400 flex items-center gap-1.5">
                              <AlertTriangle className="w-4 h-4" />
                              <span>Check your Meezan Bank / JazzCash / Easypaisa statement before approving.</span>
                            </span>
                          )}
                        </div>

                        <div className="flex items-center gap-2 w-full sm:w-auto">
                          {order.paymentStatus !== 'Paid' && (
                            <button
                              onClick={() => {
                                verifyPaymentRecord(order.id, true, 'Verified by Store Manager');
                              }}
                              className="flex-1 sm:flex-none px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs rounded-lg flex items-center justify-center gap-1.5 transition-colors cursor-pointer shadow-md"
                            >
                              <Check className="w-4 h-4" />
                              <span>Approve & Mark Paid</span>
                            </button>
                          )}

                          {order.paymentStatus !== 'Failed' && (
                            <button
                              onClick={() => {
                                const reason = prompt('Reason for rejecting payment reference:', 'Transaction ID not found in bank statement') || 'Invalid transaction reference';
                                verifyPaymentRecord(order.id, false, reason);
                              }}
                              className="flex-1 sm:flex-none px-3.5 py-2 bg-neutral-800 hover:bg-rose-950/60 text-neutral-300 hover:text-rose-300 border border-neutral-700 hover:border-rose-800 text-xs rounded-lg flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                            >
                              <X className="w-4 h-4" />
                              <span>Reject Proof</span>
                            </button>
                          )}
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
              <h3 className="text-base font-bold text-white">Product Catalog Management</h3>
              <p className="text-xs text-neutral-400">Add, edit, or remove car accessories (PRD Section 7.2).</p>
            </div>

            <div className="flex items-center gap-3">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-neutral-500 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Filter products..."
                  value={productSearch}
                  onChange={(e) => setProductSearch(e.target.value)}
                  className="bg-neutral-900 border border-neutral-700 rounded-lg pl-8 pr-3 py-1.5 text-xs text-white focus:outline-none focus:border-amber-400"
                />
              </div>

              <button
                onClick={handleOpenAddProduct}
                className="px-3.5 py-1.5 bg-amber-500 hover:bg-amber-400 text-neutral-950 font-bold text-xs rounded-lg flex items-center gap-1.5 cursor-pointer shadow-md"
              >
                <Plus className="w-4 h-4" />
                <span>Add Product</span>
              </button>
            </div>
          </div>

          <div className="bg-neutral-900 border border-neutral-800 rounded-2xl overflow-hidden shadow-xl">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-neutral-950 text-neutral-400 font-mono uppercase border-b border-neutral-800">
                  <tr>
                    <th className="p-3.5">Product</th>
                    <th className="p-3.5">Category</th>
                    <th className="p-3.5">Price</th>
                    <th className="p-3.5">Available Stock</th>
                    <th className="p-3.5">Rating</th>
                    <th className="p-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-800/80">
                  {filteredProducts.map(p => (
                    <tr key={p.id} className="hover:bg-neutral-850/50 transition-colors">
                      <td className="p-3.5 flex items-center gap-3">
                        <img
                          src={resolveImage(p.image)}
                          alt={p.name}
                          onError={onImageErrorFallback}
                          className="w-10 h-10 rounded-lg object-cover bg-neutral-950 border border-neutral-800 shrink-0"
                          referrerPolicy="no-referrer"
                        />
                        <div className="min-w-0">
                          <span className="font-semibold text-white block truncate max-w-xs">{p.name}</span>
                          <span className="text-[10px] font-mono text-neutral-500">{p.id}</span>
                        </div>
                      </td>
                      <td className="p-3.5 text-neutral-300 font-mono uppercase text-[11px]">
                        {p.category}
                      </td>
                      <td className="p-3.5 font-mono font-bold text-white tabular-nums">
                        ${p.price.toFixed(2)}
                      </td>
                      <td className="p-3.5 font-mono tabular-nums">
                        {p.stock <= 0 ? (
                          <span className="text-rose-400 font-bold">0 (Sold Out)</span>
                        ) : p.stock <= 5 ? (
                          <span className="text-amber-400 font-bold">{p.stock} (Low)</span>
                        ) : (
                          <span className="text-emerald-400">{p.stock} units</span>
                        )}
                      </td>
                      <td className="p-3.5 font-mono text-neutral-300">
                        ★ {p.rating} ({p.reviewCount})
                      </td>
                      <td className="p-3.5 text-right whitespace-nowrap">
                        <button
                          onClick={() => handleOpenEditProduct(p)}
                          className="p-1.5 text-neutral-400 hover:text-white hover:bg-neutral-800 rounded transition-colors mr-1 cursor-pointer"
                          title="Edit product"
                        >
                          <Edit3 className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => {
                            if (confirm(`Delete "${p.name}"?`)) {
                              deleteProduct(p.id);
                            }
                          }}
                          className="p-1.5 text-neutral-400 hover:text-rose-400 hover:bg-neutral-800 rounded transition-colors cursor-pointer"
                          title="Delete product"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: INVENTORY & PRICING MATRIX */}
      {adminTab === 'inventory' && (
        <div className="space-y-4">
          <div>
            <h3 className="text-base font-bold text-white">Rapid Inventory & Price Control</h3>
            <p className="text-xs text-neutral-400">
              Immediately update quantities and retail prices. When stock reaches 0, system automatically locks customer purchases.
            </p>
          </div>

          <div className="bg-neutral-900 border border-neutral-800 rounded-2xl overflow-hidden shadow-xl p-4">
            <div className="space-y-3">
              {products.map(p => (
                <div key={p.id} className="p-3 bg-neutral-950 rounded-xl border border-neutral-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                  <div className="flex items-center gap-3">
                    <img
                      src={resolveImage(p.image)}
                      alt={p.name}
                      onError={onImageErrorFallback}
                      className="w-12 h-12 rounded-lg object-cover bg-neutral-900 border border-neutral-800 shrink-0"
                      referrerPolicy="no-referrer"
                    />
                    <div>
                      <h4 className="font-semibold text-white">{p.name}</h4>
                      <span className="text-[11px] text-neutral-400 font-mono uppercase">{p.category}</span>
                    </div>
                  </div>

                  <div className="flex items-center gap-4">
                    {/* Price adjustment */}
                    <div className="flex items-center gap-1.5">
                      <span className="text-neutral-400">Price ($):</span>
                      <input
                        type="number"
                        step="0.01"
                        value={p.price}
                        onChange={(e) => updateInventoryStock(p.id, p.stock, Number(e.target.value))}
                        className="w-20 bg-neutral-900 border border-neutral-700 rounded px-2 py-1 text-xs text-white font-mono text-right"
                      />
                    </div>

                    {/* Stock Stepper */}
                    <div className="flex items-center gap-1.5">
                      <span className="text-neutral-400">Stock:</span>
                      <button
                        onClick={() => updateInventoryStock(p.id, Math.max(0, p.stock - 1))}
                        className="w-7 h-7 bg-neutral-900 border border-neutral-700 rounded text-neutral-300 hover:text-white flex items-center justify-center cursor-pointer"
                      >
                        -
                      </button>
                      <input
                        type="number"
                        value={p.stock}
                        onChange={(e) => updateInventoryStock(p.id, Number(e.target.value))}
                        className="w-16 bg-neutral-900 border border-neutral-700 rounded px-2 py-1 text-xs text-white font-mono text-center"
                      />
                      <button
                        onClick={() => updateInventoryStock(p.id, p.stock + 1)}
                        className="w-7 h-7 bg-neutral-900 border border-neutral-700 rounded text-neutral-300 hover:text-white flex items-center justify-center cursor-pointer"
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

      {/* TAB 5: CATEGORIES */}
      {adminTab === 'categories' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
            
            {/* Category List */}
            <div className="md:col-span-8 bg-neutral-900 border border-neutral-800 rounded-2xl p-5 space-y-4">
              <h3 className="text-base font-bold text-white">Car Accessory Categories</h3>
              
              <div className="space-y-3">
                {categories.map(cat => {
                  const itemCount = products.filter(p => p.category === cat.id).length;
                  return (
                    <div key={cat.id} className="p-3.5 bg-neutral-950 rounded-xl border border-neutral-800 flex items-center justify-between text-xs">
                      <div>
                        <h4 className="font-semibold text-white text-sm">{cat.name}</h4>
                        <p className="text-neutral-400 mt-0.5">{cat.description}</p>
                      </div>
                      <span className="px-3 py-1 bg-neutral-900 text-cyan-400 border border-neutral-800 rounded-md font-mono tabular-nums">
                        {itemCount} products
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Add Category Form */}
            <div className="md:col-span-4 bg-neutral-900 border border-neutral-800 rounded-2xl p-5 space-y-4 h-fit">
              <h3 className="text-sm font-bold text-white">Create New Category</h3>
              <form onSubmit={handleAddCategorySubmit} className="space-y-3 text-xs">
                <div>
                  <label className="block text-neutral-400 mb-1">Category Name</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Performance Exhausts"
                    value={newCatName}
                    onChange={(e) => setNewCatName(e.target.value)}
                    className="w-full bg-neutral-950 border border-neutral-700 rounded-lg p-2 text-white"
                  />
                </div>
                <div>
                  <label className="block text-neutral-400 mb-1">Description</label>
                  <textarea
                    rows={3}
                    placeholder="Category overview..."
                    value={newCatDesc}
                    onChange={(e) => setNewCatDesc(e.target.value)}
                    className="w-full bg-neutral-950 border border-neutral-700 rounded-lg p-2 text-white"
                  />
                </div>
                <button
                  type="submit"
                  className="w-full py-2 bg-amber-500 hover:bg-amber-400 text-neutral-950 font-bold rounded-lg cursor-pointer transition-colors"
                >
                  Add Category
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
            <h3 className="text-base font-bold text-white">Registered Customers</h3>
            <p className="text-xs text-neutral-400">View customer profile contacts, shipping destinations, and lifetime orders.</p>
          </div>

          <div className="bg-neutral-900 border border-neutral-800 rounded-2xl overflow-hidden p-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="p-4 bg-neutral-950 rounded-xl border border-neutral-800 space-y-2 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-white text-sm">Customer Profile (Demo User)</span>
                  <span className="text-cyan-400 font-mono text-[11px]">Active</span>
                </div>
                <p className="text-neutral-400">Name: Mesam Ali</p>
                <p className="text-neutral-400">Email: customer@mesam.pk</p>
                <p className="text-neutral-400">Phone: +92 300 1234567</p>
                <p className="text-neutral-400">Address: Model Town, Quetta</p>
                <div className="pt-2 border-t border-neutral-850 flex justify-between text-neutral-300 font-mono">
                  <span>Total Orders Placed:</span>
                  <span className="text-white font-bold">{orders.length}</span>
                </div>
              </div>

              <div className="p-4 bg-neutral-950 rounded-xl border border-neutral-800 space-y-2 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-white text-sm">Ahmed Raza</span>
                  <span className="text-neutral-400 font-mono text-[11px]">Verified Buyer</span>
                </div>
                <p className="text-neutral-400">Email: ahmed.raza@example.com</p>
                <p className="text-neutral-400">Phone: +92 321 9876543</p>
                <p className="text-neutral-400">Address: Flat 4B, Executive Heights, Lahore</p>
                <div className="pt-2 border-t border-neutral-850 flex justify-between text-neutral-300 font-mono">
                  <span>Total Orders Placed:</span>
                  <span className="text-white font-bold">1</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Product Add/Edit Modal */}
      {isProductModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm overflow-y-auto">
          <div className="relative w-full max-w-xl bg-neutral-900 border border-neutral-800 rounded-2xl p-6 shadow-2xl my-6">
            <div className="flex items-center justify-between pb-3 border-b border-neutral-800 mb-4">
              <h3 className="text-base font-bold text-white">
                {editingProductId ? 'Edit Car Accessory' : 'Add New Car Accessory'}
              </h3>
              <button
                onClick={() => setIsProductModalOpen(false)}
                className="text-neutral-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveProduct} className="space-y-4 text-xs">
              <div>
                <label className="block text-neutral-400 mb-1">Product Title</label>
                <input
                  type="text"
                  required
                  value={productForm.name}
                  onChange={(e) => setProductForm({ ...productForm, name: e.target.value })}
                  className="w-full bg-neutral-950 border border-neutral-700 rounded-lg p-2 text-white"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-neutral-400 mb-1">Category</label>
                  <select
                    value={productForm.category}
                    onChange={(e) => setProductForm({ ...productForm, category: e.target.value as CategoryId })}
                    className="w-full bg-neutral-950 border border-neutral-700 rounded-lg p-2 text-white"
                  >
                    {categories.map(c => (
                      <option key={c.id} value={c.id}>{c.name}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-neutral-400 mb-1">Stock Quantity</label>
                  <input
                    type="number"
                    required
                    min={0}
                    value={productForm.stock}
                    onChange={(e) => setProductForm({ ...productForm, stock: Number(e.target.value) })}
                    className="w-full bg-neutral-950 border border-neutral-700 rounded-lg p-2 text-white font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-neutral-400 mb-1">Retail Price ($)</label>
                  <input
                    type="number"
                    step="0.01"
                    required
                    value={productForm.price}
                    onChange={(e) => setProductForm({ ...productForm, price: Number(e.target.value) })}
                    className="w-full bg-neutral-950 border border-neutral-700 rounded-lg p-2 text-white font-mono"
                  />
                </div>

                <div>
                  <label className="block text-neutral-400 mb-1">Compare-At Price ($)</label>
                  <input
                    type="number"
                    step="0.01"
                    value={productForm.originalPrice}
                    onChange={(e) => setProductForm({ ...productForm, originalPrice: Number(e.target.value) })}
                    className="w-full bg-neutral-950 border border-neutral-700 rounded-lg p-2 text-white font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="block text-neutral-400 mb-1">Image Asset</label>
                <select
                  value={productForm.image}
                  onChange={(e) => setProductForm({ ...productForm, image: e.target.value })}
                  className="w-full bg-neutral-950 border border-neutral-700 rounded-lg p-2 text-white"
                >
                  {AVAILABLE_IMAGE_OPTIONS.map(opt => (
                    <option key={opt.value} value={opt.url}>{opt.label}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-neutral-400 mb-1">Description</label>
                <textarea
                  rows={3}
                  value={productForm.description}
                  onChange={(e) => setProductForm({ ...productForm, description: e.target.value })}
                  className="w-full bg-neutral-950 border border-neutral-700 rounded-lg p-2 text-white"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-neutral-800">
                <button
                  type="button"
                  onClick={() => setIsProductModalOpen(false)}
                  className="px-4 py-2 bg-neutral-800 text-neutral-300 rounded-lg hover:bg-neutral-700 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-amber-500 hover:bg-amber-400 text-neutral-950 font-bold rounded-lg cursor-pointer"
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
