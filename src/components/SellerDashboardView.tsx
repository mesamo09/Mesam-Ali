import React, { useState } from 'react';
import { useStore } from '../context/StoreContext';
import { 
  Store, 
  Package, 
  Truck, 
  DollarSign, 
  CheckCircle2, 
  Clock, 
  AlertCircle, 
  Plus, 
  Search, 
  Edit3, 
  Building2, 
  FileText, 
  ChevronRight, 
  ExternalLink,
  ShieldAlert,
  ArrowUpRight,
  TrendingUp,
  Tag,
  Check
} from 'lucide-react';
import { SubOrderStatus, CategoryId } from '../types';

export const SellerDashboardView: React.FC = () => {
  const { 
    currentSellerProfile, 
    sellers, 
    sellerOrders, 
    commissionLedgers, 
    sellerPayouts, 
    products, 
    addProduct, 
    editProduct, 
    updateInventoryStock, 
    updateSubOrderStatus,
    categories,
    setIsSellerModalOpen,
    currentUser,
    switchUserRole
  } = useStore();

  const [activeSubTab, setActiveSubTab] = useState<'overview' | 'products' | 'orders' | 'finances' | 'kyc'>('overview');
  const [selectedSubOrderStatus, setSelectedSubOrderStatus] = useState<SubOrderStatus | 'all'>('all');
  const [editingSubOrderId, setEditingSubOrderId] = useState<string | null>(null);
  const [courierNameInput, setCourierNameInput] = useState<string>('TCS Express');
  const [trackingNumberInput, setTrackingNumberInput] = useState<string>('');
  const [isAddingProduct, setIsAddingProduct] = useState<boolean>(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // New product form state
  const [newProdName, setNewProdName] = useState('');
  const [newProdCategory, setNewProdCategory] = useState<CategoryId>('interior');
  const [newProdPrice, setNewProdPrice] = useState('');
  const [newProdOriginalPrice, setNewProdOriginalPrice] = useState('');
  const [newProdStock, setNewProdStock] = useState('10');
  const [newProdImage, setNewProdImage] = useState('/images/product_seat_covers.jpg');
  const [newProdDescription, setNewProdDescription] = useState('');
  const [newProdVehicle, setNewProdVehicle] = useState('Universal');

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  // If no seller profile exists or current user is not a seller, show onboarding prompt
  const activeSeller = currentSellerProfile || (sellers.length > 0 ? sellers[0] : null);

  if (!activeSeller) {
    return (
      <div className="max-w-5xl mx-auto px-4 py-16 text-center">
        <div className="w-16 h-16 mx-auto mb-6 rounded-2xl bg-neutral-900 border border-neutral-800 flex items-center justify-center text-cyan-400">
          <Store className="w-8 h-8" />
        </div>
        <h1 className="text-3xl font-display font-bold text-white mb-3">Join Mesam Enterprises as an Independent Seller</h1>
        <p className="text-neutral-400 max-w-xl mx-auto mb-8 text-sm leading-relaxed">
          Reach thousands of car owners across Pakistan. List your automotive accessories, ship directly to customers, and receive guaranteed 95% net payouts after the 7-day inspection window.
        </p>
        <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
          <button
            onClick={() => setIsSellerModalOpen(true)}
            className="w-full sm:w-auto px-6 py-3 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-black font-semibold text-sm transition-colors cursor-pointer"
          >
            Register Your Seller Store
          </button>
          <button
            onClick={() => switchUserRole('seller')}
            className="w-full sm:w-auto px-6 py-3 rounded-lg bg-neutral-900 hover:bg-neutral-800 border border-neutral-700 text-white font-medium text-sm transition-colors cursor-pointer"
          >
            Demo as Existing Seller (Apex Performance)
          </button>
        </div>
      </div>
    );
  }

  // Filter items specifically for this seller
  const sellerId = activeSeller.id;
  const myProducts = products.filter(p => p.sellerId === sellerId);
  const mySubOrders = sellerOrders.filter(so => so.sellerId === sellerId);
  const myLedgers = commissionLedgers.filter(cl => cl.sellerId === sellerId);
  const myPayouts = sellerPayouts.filter(sp => sp.sellerId === sellerId);

  // Financial aggregates
  const totalGrossSales = myLedgers.reduce((acc, curr) => acc + curr.subtotal, 0);
  const totalPlatformCommission = myLedgers.reduce((acc, curr) => acc + curr.platformFee, 0);
  const escrowHeldBalance = myLedgers
    .filter(cl => cl.status === 'held_escrow')
    .reduce((acc, curr) => acc + curr.sellerPayoutAmount, 0);
  const availablePayoutBalance = myLedgers
    .filter(cl => cl.status === 'available_for_payout')
    .reduce((acc, curr) => acc + curr.sellerPayoutAmount, 0);
  const totalSettledPaid = myPayouts.reduce((acc, curr) => acc + curr.amount, 0);

  const pendingShipments = mySubOrders.filter(so => so.status === 'pending' || so.status === 'processing').length;

  const handleCreateProduct = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newProdName.trim() || !newProdPrice || !newProdDescription.trim()) {
      showToast('Please fill all required product fields.');
      return;
    }

    addProduct({
      name: newProdName.trim(),
      category: newProdCategory,
      price: parseFloat(newProdPrice),
      originalPrice: newProdOriginalPrice ? parseFloat(newProdOriginalPrice) : undefined,
      stock: parseInt(newProdStock) || 0,
      image: newProdImage,
      rating: 5.0,
      reviewCount: 0,
      description: newProdDescription.trim(),
      features: ['Genuine automotive grade specification', 'Direct vehicle bolt-on fitment'],
      specifications: {
        'Fulfillment City': activeSeller.city,
        'Seller': activeSeller.storeName,
        'Return Window': '7 Days Post-Delivery'
      },
      compatibleVehicles: [newProdVehicle, 'Universal'],
      sellerId: activeSeller.id,
      sellerName: activeSeller.storeName,
      dispatchCity: activeSeller.city,
      isApproved: true
    });

    setIsAddingProduct(false);
    setNewProdName('');
    setNewProdPrice('');
    setNewProdOriginalPrice('');
    setNewProdDescription('');
    showToast('New accessory successfully added to catalog!');
  };

  const handleDispatchSubOrder = async (subOrderId: string) => {
    if (!trackingNumberInput.trim()) {
      showToast('Please enter the courier parcel tracking number.');
      return;
    }

    await updateSubOrderStatus(subOrderId, 'shipped', courierNameInput, trackingNumberInput.trim());
    setEditingSubOrderId(null);
    setTrackingNumberInput('');
    showToast(`Sub-order ${subOrderId} marked as Dispatched via ${courierNameInput}!`);
  };

  const handleMarkDelivered = async (subOrderId: string) => {
    await updateSubOrderStatus(subOrderId, 'delivered');
    showToast(`Order marked Delivered. 7-day customer return countdown started.`);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Toast */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 px-4 py-3 bg-neutral-900 border border-cyan-500/50 text-neutral-100 rounded-lg shadow-xl flex items-center gap-2.5 text-xs">
          <Check className="w-4 h-4 text-cyan-400" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Seller Portal Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 border-b border-neutral-800">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-display font-bold text-white tracking-tight">
              {activeSeller.storeName}
            </h1>
            <span className={`text-[11px] font-medium px-2 py-0.5 rounded ${
              activeSeller.status === 'approved' 
                ? 'bg-emerald-950/70 border border-emerald-800 text-emerald-400' 
                : 'bg-amber-950/70 border border-amber-800 text-amber-400'
            }`}>
              {activeSeller.status === 'approved' ? 'Verified Seller' : 'Pending Verification'}
            </span>
          </div>
          <p className="text-xs text-neutral-400 mt-1">
            Dispatch Hub: {activeSeller.city} · CNIC: {activeSeller.cnicNumber} · IBAN: {activeSeller.bankIban.slice(0, 8)}...
          </p>
        </div>

        {/* Quick vendor switcher for testing */}
        <div className="flex items-center gap-2">
          <select 
            value={activeSeller.id}
            onChange={(e) => {
              const selected = sellers.find(s => s.id === e.target.value);
              if (selected && currentUser) {
                currentUser.sellerProfile = selected;
              }
            }}
            className="bg-neutral-900 border border-neutral-700 text-neutral-200 text-xs rounded-lg px-3 py-2 focus:outline-none focus:border-cyan-500"
          >
            {sellers.map(s => (
              <option key={s.id} value={s.id}>
                Store: {s.storeName} ({s.city})
              </option>
            ))}
          </select>
          <button
            onClick={() => setIsSellerModalOpen(true)}
            className="px-3 py-2 bg-neutral-800 hover:bg-neutral-700 text-white rounded-lg text-xs font-medium transition-colors"
          >
            New Store KYC
          </button>
        </div>
      </div>

      {/* Navigation Sub-Tabs */}
      <div className="flex items-center gap-2 mt-6 overflow-x-auto pb-2 border-b border-neutral-800 text-sm">
        <button
          onClick={() => setActiveSubTab('overview')}
          className={`px-4 py-2 rounded-lg font-medium transition-colors whitespace-nowrap cursor-pointer ${
            activeSubTab === 'overview' 
              ? 'bg-neutral-800 text-cyan-400 font-semibold' 
              : 'text-neutral-400 hover:text-white'
          }`}
        >
          Marketplace Overview
        </button>
        <button
          onClick={() => setActiveSubTab('products')}
          className={`px-4 py-2 rounded-lg font-medium transition-colors whitespace-nowrap cursor-pointer ${
            activeSubTab === 'products' 
              ? 'bg-neutral-800 text-cyan-400 font-semibold' 
              : 'text-neutral-400 hover:text-white'
          }`}
        >
          My Catalog & Stock ({myProducts.length})
        </button>
        <button
          onClick={() => setActiveSubTab('orders')}
          className={`px-4 py-2 rounded-lg font-medium transition-colors whitespace-nowrap cursor-pointer relative ${
            activeSubTab === 'orders' 
              ? 'bg-neutral-800 text-cyan-400 font-semibold' 
              : 'text-neutral-400 hover:text-white'
          }`}
        >
          Sub-Orders & Dispatch ({mySubOrders.length})
          {pendingShipments > 0 && (
            <span className="ml-1.5 px-1.5 py-0.5 rounded-full text-[10px] bg-rose-500/20 text-rose-400 font-bold border border-rose-500/30">
              {pendingShipments}
            </span>
          )}
        </button>
        <button
          onClick={() => setActiveSubTab('finances')}
          className={`px-4 py-2 rounded-lg font-medium transition-colors whitespace-nowrap cursor-pointer ${
            activeSubTab === 'finances' 
              ? 'bg-neutral-800 text-cyan-400 font-semibold' 
              : 'text-neutral-400 hover:text-white'
          }`}
        >
          5% Commission & Escrow Ledger
        </button>
        <button
          onClick={() => setActiveSubTab('kyc')}
          className={`px-4 py-2 rounded-lg font-medium transition-colors whitespace-nowrap cursor-pointer ${
            activeSubTab === 'kyc' 
              ? 'bg-neutral-800 text-cyan-400 font-semibold' 
              : 'text-neutral-400 hover:text-white'
          }`}
        >
          Store & Bank Details
        </button>
      </div>

      {/* TAB 1: OVERVIEW */}
      {activeSubTab === 'overview' && (
        <div className="mt-8 space-y-8">
          {/* Status Alert if Pending */}
          {activeSeller.status !== 'approved' && (
            <div className="p-4 rounded-xl bg-amber-950/40 border border-amber-800/60 flex items-start gap-3">
              <ShieldAlert className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
              <div>
                <h2 className="text-sm font-semibold text-amber-300">Seller Account Pending Approval</h2>
                <p className="text-xs text-amber-200/80 mt-1">
                  Your CNIC ({activeSeller.cnicNumber}) and Bank IBAN ({activeSeller.bankIban}) are under verification by Mesam Enterprises. You can draft products; they will become visible in the public catalog once approved.
                </p>
              </div>
            </div>
          )}

          {/* Metric KPI Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="p-5 rounded-xl bg-neutral-900 border border-neutral-800">
              <div className="flex items-center justify-between text-neutral-400 text-xs mb-2">
                <span>Gross Merchandise Sales</span>
                <TrendingUp className="w-4 h-4 text-cyan-400" />
              </div>
              <p className="text-2xl font-display font-bold text-white tabular-nums">
                Rs. {totalGrossSales.toLocaleString()}
              </p>
              <p className="text-[11px] text-neutral-500 mt-1">From {mySubOrders.length} dispatched customer sub-orders</p>
            </div>

            <div className="p-5 rounded-xl bg-neutral-900 border border-neutral-800">
              <div className="flex items-center justify-between text-neutral-400 text-xs mb-2">
                <span>Mesam 5% Commission</span>
                <Tag className="w-4 h-4 text-amber-400" />
              </div>
              <p className="text-2xl font-display font-bold text-amber-400 tabular-nums">
                -Rs. {totalPlatformCommission.toLocaleString()}
              </p>
              <p className="text-[11px] text-neutral-500 mt-1">Platform fee deducted only on completed sales</p>
            </div>

            <div className="p-5 rounded-xl bg-neutral-900 border border-neutral-800">
              <div className="flex items-center justify-between text-neutral-400 text-xs mb-2">
                <span>In 7-Day Escrow Hold</span>
                <Clock className="w-4 h-4 text-purple-400" />
              </div>
              <p className="text-2xl font-display font-bold text-purple-300 tabular-nums">
                Rs. {escrowHeldBalance.toLocaleString()}
              </p>
              <p className="text-[11px] text-neutral-500 mt-1">Clears for payout 7 days post delivery confirmation</p>
            </div>

            <div className="p-5 rounded-xl bg-neutral-900 border border-neutral-800">
              <div className="flex items-center justify-between text-neutral-400 text-xs mb-2">
                <span>Available for Payout</span>
                <DollarSign className="w-4 h-4 text-emerald-400" />
              </div>
              <p className="text-2xl font-display font-bold text-emerald-400 tabular-nums">
                Rs. {availablePayoutBalance.toLocaleString()}
              </p>
              <p className="text-[11px] text-neutral-500 mt-1">Cleared balance payable via 1Link Bank IBFT</p>
            </div>
          </div>

          {/* Quick Action Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="p-6 rounded-xl bg-neutral-900/60 border border-neutral-800">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-base font-semibold text-white">Pending Shipments</h2>
                <button 
                  onClick={() => setActiveSubTab('orders')} 
                  className="text-xs text-cyan-400 hover:text-cyan-300 flex items-center gap-1"
                >
                  View all <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
              {mySubOrders.filter(so => so.status === 'pending' || so.status === 'processing').length === 0 ? (
                <div className="py-8 text-center text-neutral-500 text-xs">
                  All current customer parcels have been packed and handed over to couriers.
                </div>
              ) : (
                <div className="space-y-3">
                  {mySubOrders
                    .filter(so => so.status === 'pending' || so.status === 'processing')
                    .slice(0, 3)
                    .map(so => (
                      <div key={so.id} className="p-3 rounded-lg bg-neutral-950 border border-neutral-800/80 flex items-center justify-between">
                        <div>
                          <p className="text-xs font-mono text-cyan-400">{so.id}</p>
                          <p className="text-xs text-neutral-300 mt-0.5">{so.items.length} items · Rs. {so.subtotalAmount.toLocaleString()}</p>
                        </div>
                        <span className="text-[11px] px-2 py-0.5 rounded bg-amber-500/10 text-amber-400 border border-amber-500/20 font-medium">
                          {so.status}
                        </span>
                      </div>
                    ))}
                </div>
              )}
            </div>

            <div className="p-6 rounded-xl bg-neutral-900/60 border border-neutral-800">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-base font-semibold text-white">Marketplace Settlement Rule</h2>
                <span className="text-[11px] font-mono text-cyan-400">5% Commission / 7-Day Hold</span>
              </div>
              <ul className="space-y-2.5 text-xs text-neutral-400">
                <li className="flex items-start gap-2">
                  <span className="text-cyan-400 font-bold">1.</span>
                  <span>Customer pays through central Mesam Enterprises checkout (Meezan Bank, JazzCash, Easypaisa).</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-cyan-400 font-bold">2.</span>
                  <span>Order is automatically routed to your seller portal as a dedicated sub-order parcel.</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-cyan-400 font-bold">3.</span>
                  <span>You pack the accessory and book dispatch via TCS, Trax, or Leopard from your city hub.</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-cyan-400 font-bold">4.</span>
                  <span>Customer delivery confirmation triggers a 7-day inspection window. On Day 8, 95% net sales $+$ 100% shipping are credited for IBFT payout.</span>
                </li>
              </ul>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: MY PRODUCTS */}
      {activeSubTab === 'products' && (
        <div className="mt-8 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-lg font-semibold text-white">Accessories Listed by {activeSeller.storeName}</h2>
              <p className="text-xs text-neutral-400 mt-0.5">Manage stock availability, selling prices, and vehicle fitment.</p>
            </div>
            <button
              onClick={() => setIsAddingProduct(!isAddingProduct)}
              className="px-4 py-2 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-black font-semibold text-xs transition-colors flex items-center gap-1.5 self-start cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>{isAddingProduct ? 'Cancel Listing' : 'List New Accessory'}</span>
            </button>
          </div>

          {/* New Product Form */}
          {isAddingProduct && (
            <form onSubmit={handleCreateProduct} className="p-6 rounded-xl bg-neutral-900 border border-cyan-500/30 space-y-4">
              <h3 className="text-sm font-semibold text-white flex items-center gap-2">
                <Package className="w-4 h-4 text-cyan-400" />
                <span>New Car Accessory Specification</span>
              </h3>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-neutral-300 mb-1">Product Title *</label>
                  <input
                    type="text"
                    required
                    value={newProdName}
                    onChange={(e) => setNewProdName(e.target.value)}
                    placeholder="e.g. UltraGrip Silicone Steering Wheel Cover"
                    className="w-full bg-neutral-950 border border-neutral-700 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-cyan-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-neutral-300 mb-1">Category *</label>
                  <select
                    value={newProdCategory}
                    onChange={(e) => setNewProdCategory(e.target.value as CategoryId)}
                    className="w-full bg-neutral-950 border border-neutral-700 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-cyan-500"
                  >
                    {categories.map(c => (
                      <option key={c.id} value={c.id}>{c.name}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-neutral-300 mb-1">Selling Price (Rs.) *</label>
                  <input
                    type="number"
                    step="0.01"
                    required
                    value={newProdPrice}
                    onChange={(e) => setNewProdPrice(e.target.value)}
                    placeholder="e.g. 4500"
                    className="w-full bg-neutral-950 border border-neutral-700 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-cyan-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-neutral-300 mb-1">Original Price (Rs.) Optional</label>
                  <input
                    type="number"
                    step="0.01"
                    value={newProdOriginalPrice}
                    onChange={(e) => setNewProdOriginalPrice(e.target.value)}
                    placeholder="e.g. 5500"
                    className="w-full bg-neutral-950 border border-neutral-700 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-cyan-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-neutral-300 mb-1">Inventory Stock *</label>
                  <input
                    type="number"
                    required
                    value={newProdStock}
                    onChange={(e) => setNewProdStock(e.target.value)}
                    className="w-full bg-neutral-950 border border-neutral-700 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-cyan-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-neutral-300 mb-1">Compatible Vehicles</label>
                  <input
                    type="text"
                    value={newProdVehicle}
                    onChange={(e) => setNewProdVehicle(e.target.value)}
                    placeholder="e.g. Universal or Toyota Corolla, Honda Civic"
                    className="w-full bg-neutral-950 border border-neutral-700 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-cyan-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-neutral-300 mb-1">Detailed Description *</label>
                <textarea
                  rows={3}
                  required
                  value={newProdDescription}
                  onChange={(e) => setNewProdDescription(e.target.value)}
                  placeholder="Detail the materials, installation steps, and warranties for vehicle buyers..."
                  className="w-full bg-neutral-950 border border-neutral-700 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-cyan-500"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setIsAddingProduct(false)}
                  className="px-4 py-2 rounded-lg bg-neutral-800 text-neutral-300 text-xs font-medium hover:bg-neutral-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-black text-xs font-semibold"
                >
                  Publish to Mesam Marketplace
                </button>
              </div>
            </form>
          )}

          {/* Product List Table */}
          <div className="bg-neutral-900 border border-neutral-800 rounded-xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-neutral-800 bg-neutral-950/60 text-neutral-400 font-medium">
                    <th className="py-3 px-4">Item</th>
                    <th className="py-3 px-4">Category</th>
                    <th className="py-3 px-4">Price (Rs.)</th>
                    <th className="py-3 px-4">5% Comm.</th>
                    <th className="py-3 px-4">Net (95%)</th>
                    <th className="py-3 px-4">Stock</th>
                    <th className="py-3 px-4 text-right">Quick Stock Update</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-800/60">
                  {myProducts.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="py-12 text-center text-neutral-500">
                        You have not listed any accessories under this seller store yet.
                      </td>
                    </tr>
                  ) : (
                    myProducts.map(prod => (
                      <tr key={prod.id} className="hover:bg-neutral-800/30 transition-colors">
                        <td className="py-3 px-4">
                          <div className="flex items-center gap-3">
                            <img 
                              src={prod.image} 
                              alt={prod.name}
                              className="w-10 h-10 rounded-lg object-cover bg-neutral-950 border border-neutral-800"
                            />
                            <div>
                              <p className="font-medium text-white truncate max-w-xs">{prod.name}</p>
                              <p className="text-[10px] text-neutral-500 font-mono">ID: {prod.id}</p>
                            </div>
                          </div>
                        </td>
                        <td className="py-3 px-4 text-neutral-300 capitalize">{prod.category}</td>
                        <td className="py-3 px-4 text-white font-mono font-medium">Rs. {prod.price.toLocaleString()}</td>
                        <td className="py-3 px-4 text-amber-400/90 font-mono">Rs. {(prod.price * 0.05).toFixed(2)}</td>
                        <td className="py-3 px-4 text-emerald-400 font-mono font-medium">Rs. {(prod.price * 0.95).toFixed(2)}</td>
                        <td className="py-3 px-4">
                          <span className={`px-2 py-0.5 rounded text-[10px] font-mono ${
                            prod.stock > 5 ? 'bg-emerald-950/60 text-emerald-400 border border-emerald-800/60' :
                            prod.stock > 0 ? 'bg-amber-950/60 text-amber-400 border border-amber-800/60' :
                            'bg-rose-950/60 text-rose-400 border border-rose-800/60'
                          }`}>
                            {prod.stock} in stock
                          </span>
                        </td>
                        <td className="py-3 px-4 text-right">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              onClick={() => updateInventoryStock(prod.id, Math.max(0, prod.stock - 1))}
                              className="w-6 h-6 rounded bg-neutral-800 hover:bg-neutral-700 text-neutral-200 flex items-center justify-center font-mono cursor-pointer"
                              title="Decrease stock"
                            >
                              -
                            </button>
                            <span className="font-mono text-xs w-6 text-center text-white">{prod.stock}</span>
                            <button
                              onClick={() => updateInventoryStock(prod.id, prod.stock + 5)}
                              className="w-6 h-6 rounded bg-neutral-800 hover:bg-neutral-700 text-neutral-200 flex items-center justify-center font-mono cursor-pointer"
                              title="Add 5 units"
                            >
                              +5
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: SUB-ORDERS & DISPATCH */}
      {activeSubTab === 'orders' && (
        <div className="mt-8 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-lg font-semibold text-white">Vendor Sub-Orders for Dispatch</h2>
              <p className="text-xs text-neutral-400 mt-0.5">
                Orders routed to your store. Enter parcel tracking to confirm dispatch.
              </p>
            </div>

            {/* Filter by status */}
            <div className="flex items-center gap-1.5 bg-neutral-900 p-1 rounded-lg border border-neutral-800 text-xs">
              {(['all', 'pending', 'processing', 'shipped', 'delivered'] as const).map(st => (
                <button
                  key={st}
                  onClick={() => setSelectedSubOrderStatus(st)}
                  className={`px-3 py-1 rounded-md transition-colors capitalize cursor-pointer ${
                    selectedSubOrderStatus === st 
                      ? 'bg-neutral-800 text-cyan-400 font-semibold' 
                      : 'text-neutral-400 hover:text-white'
                  }`}
                >
                  {st}
                </button>
              ))}
            </div>
          </div>

          {/* Sub-Orders Cards */}
          <div className="space-y-4">
            {mySubOrders
              .filter(so => selectedSubOrderStatus === 'all' || so.status === selectedSubOrderStatus)
              .map(so => (
                <div key={so.id} className="p-5 rounded-xl bg-neutral-900 border border-neutral-800 space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-neutral-800/80">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-sm font-bold text-cyan-400">{so.id}</span>
                        <span className="text-xs text-neutral-500">Parent: {so.parentOrderId}</span>
                      </div>
                      <p className="text-[11px] text-neutral-400 mt-0.5">
                        Dispatched from: {so.dispatchCity} · Shipping Allocated: Rs. {so.shippingFee}
                      </p>
                    </div>

                    <div className="flex items-center gap-2">
                      <span className={`px-2.5 py-1 rounded text-xs font-medium capitalize ${
                        so.status === 'delivered' ? 'bg-emerald-950/70 text-emerald-400 border border-emerald-800' :
                        so.status === 'shipped' ? 'bg-cyan-950/70 text-cyan-400 border border-cyan-800' :
                        so.status === 'processing' ? 'bg-indigo-950/70 text-indigo-400 border border-indigo-800' :
                        'bg-amber-950/70 text-amber-400 border border-amber-800'
                      }`}>
                        {so.status}
                      </span>
                    </div>
                  </div>

                  {/* Items in Sub-Order */}
                  <div className="space-y-2">
                    {so.items.map((item, idx) => (
                      <div key={idx} className="flex items-center justify-between text-xs py-1.5">
                        <div className="flex items-center gap-3">
                          <img 
                            src={item.productImage} 
                            alt={item.productName} 
                            className="w-9 h-9 rounded object-cover bg-neutral-950 border border-neutral-800"
                          />
                          <div>
                            <p className="font-medium text-neutral-200">{item.productName}</p>
                            <p className="text-[11px] text-neutral-500">Qty: {item.quantity} × Rs. {item.price.toLocaleString()}</p>
                          </div>
                        </div>
                        <div className="text-right">
                          <p className="text-white font-mono">Rs. {(item.price * item.quantity).toLocaleString()}</p>
                          <p className="text-[10px] text-neutral-500">5% Comm: Rs. {((item.price * item.quantity) * 0.05).toFixed(2)}</p>
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Subtotal & Financial Breakdown */}
                  <div className="p-3 rounded-lg bg-neutral-950/80 border border-neutral-800/80 flex flex-wrap items-center justify-between gap-3 text-xs">
                    <div>
                      <span className="text-neutral-400">Parcel Subtotal:</span>{' '}
                      <span className="font-mono text-white">Rs. {so.subtotalAmount.toLocaleString()}</span>
                      <span className="text-neutral-500 mx-2">|</span>
                      <span className="text-neutral-400">5% Platform Fee:</span>{' '}
                      <span className="font-mono text-amber-400">-Rs. {so.commissionAmount.toFixed(2)}</span>
                      <span className="text-neutral-500 mx-2">|</span>
                      <span className="text-neutral-400">Courier Allowance:</span>{' '}
                      <span className="font-mono text-emerald-400">+Rs. {so.shippingFee}</span>
                    </div>

                    <div className="font-medium">
                      <span className="text-neutral-400">Net Seller Settlement:</span>{' '}
                      <span className="font-mono font-bold text-emerald-400 text-sm">
                        Rs. {so.sellerNetAmount.toLocaleString()}
                      </span>
                    </div>
                  </div>

                  {/* Fulfillment Dispatch Actions */}
                  <div className="pt-2 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    {so.trackingNumber ? (
                      <div className="flex items-center gap-2 text-xs text-neutral-300">
                        <Truck className="w-4 h-4 text-cyan-400" />
                        <span>Dispatched via <strong className="text-white">{so.courierName}</strong></span>
                        <span className="font-mono text-cyan-400 bg-neutral-950 px-2 py-0.5 rounded border border-neutral-800">
                          {so.trackingNumber}
                        </span>
                      </div>
                    ) : (
                      <div className="text-xs text-amber-400/90 flex items-center gap-1.5">
                        <AlertCircle className="w-4 h-4" />
                        <span>Pending parcel pickup & tracking assignment</span>
                      </div>
                    )}

                    <div className="flex items-center gap-2">
                      {so.status === 'pending' && (
                        <button
                          onClick={() => updateSubOrderStatus(so.id, 'processing')}
                          className="px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-medium cursor-pointer"
                        >
                          Start Packaging
                        </button>
                      )}

                      {so.status !== 'shipped' && so.status !== 'delivered' && (
                        <button
                          onClick={() => setEditingSubOrderId(so.id)}
                          className="px-3 py-1.5 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-black text-xs font-semibold flex items-center gap-1 cursor-pointer"
                        >
                          <Truck className="w-3.5 h-3.5" />
                          <span>Dispatch Parcel</span>
                        </button>
                      )}

                      {so.status === 'shipped' && (
                        <button
                          onClick={() => handleMarkDelivered(so.id)}
                          className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-medium flex items-center gap-1 cursor-pointer"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>Confirm Delivered</span>
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Courier Tracking Input Modal/Bar */}
                  {editingSubOrderId === so.id && (
                    <div className="p-4 rounded-lg bg-neutral-950 border border-cyan-500/40 mt-3 space-y-3">
                      <p className="text-xs font-semibold text-white">Enter Courier Dispatch Information</p>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <label className="block text-[11px] text-neutral-400 mb-1">Select Courier Partner</label>
                          <select
                            value={courierNameInput}
                            onChange={(e) => setCourierNameInput(e.target.value)}
                            className="w-full bg-neutral-900 border border-neutral-700 rounded-lg px-2.5 py-1.5 text-xs text-white"
                          >
                            <option value="TCS Express">TCS Express</option>
                            <option value="Trax Logistics">Trax Logistics</option>
                            <option value="Leopard Courier">Leopard Courier</option>
                            <option value="Call Courier">Call Courier</option>
                            <option value="PostEx PK">PostEx PK</option>
                            <option value="M&P Courier">M&P Courier</option>
                          </select>
                        </div>
                        <div>
                          <label className="block text-[11px] text-neutral-400 mb-1">Courier Tracking / Consignment # *</label>
                          <input
                            type="text"
                            required
                            placeholder="e.g. TCS-90481029PK or 771928401"
                            value={trackingNumberInput}
                            onChange={(e) => setTrackingNumberInput(e.target.value)}
                            className="w-full bg-neutral-900 border border-neutral-700 rounded-lg px-2.5 py-1.5 text-xs text-white font-mono"
                          />
                        </div>
                      </div>
                      <div className="flex justify-end gap-2 pt-1">
                        <button
                          onClick={() => setEditingSubOrderId(null)}
                          className="px-3 py-1 rounded bg-neutral-800 text-neutral-400 text-xs hover:text-white"
                        >
                          Cancel
                        </button>
                        <button
                          onClick={() => handleDispatchSubOrder(so.id)}
                          className="px-4 py-1 rounded bg-cyan-500 hover:bg-cyan-400 text-black text-xs font-semibold"
                        >
                          Save & Mark Shipped
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              ))}
          </div>
        </div>
      )}

      {/* TAB 4: FINANCES & ESCROW LEDGER */}
      {activeSubTab === 'finances' && (
        <div className="mt-8 space-y-6">
          <div>
            <h2 className="text-lg font-semibold text-white">5% Platform Commission & 7-Day Escrow Ledger</h2>
            <p className="text-xs text-neutral-400 mt-0.5">
              Transparent, immutable breakdown of every completed sub-order and escrow release date.
            </p>
          </div>

          <div className="bg-neutral-900 border border-neutral-800 rounded-xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-neutral-800 bg-neutral-950/60 text-neutral-400 font-medium">
                    <th className="py-3 px-4">Sub-Order ID</th>
                    <th className="py-3 px-4">Subtotal</th>
                    <th className="py-3 px-4">Mesam 5% Fee</th>
                    <th className="py-3 px-4">Net Payout</th>
                    <th className="py-3 px-4">Escrow Status</th>
                    <th className="py-3 px-4">Release / Settlement Date</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-800/60">
                  {myLedgers.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-12 text-center text-neutral-500">
                        No financial records found.
                      </td>
                    </tr>
                  ) : (
                    myLedgers.map(cl => (
                      <tr key={cl.id} className="hover:bg-neutral-800/30 transition-colors">
                        <td className="py-3 px-4 font-mono text-cyan-400 font-medium">{cl.sellerOrderId}</td>
                        <td className="py-3 px-4 font-mono text-white">Rs. {cl.subtotal.toLocaleString()}</td>
                        <td className="py-3 px-4 font-mono text-amber-400">-Rs. {cl.platformFee.toFixed(2)}</td>
                        <td className="py-3 px-4 font-mono font-medium text-emerald-400">Rs. {cl.sellerPayoutAmount.toLocaleString()}</td>
                        <td className="py-3 px-4">
                          <span className={`px-2 py-0.5 rounded text-[10px] font-medium capitalize ${
                            cl.status === 'settled_paid' ? 'bg-emerald-950/60 text-emerald-400 border border-emerald-800' :
                            cl.status === 'available_for_payout' ? 'bg-cyan-950/60 text-cyan-400 border border-cyan-800' :
                            'bg-purple-950/60 text-purple-400 border border-purple-800'
                          }`}>
                            {cl.status.replace(/_/g, ' ')}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-neutral-400 font-mono text-[11px]">
                          {cl.status === 'settled_paid' && cl.payoutReference ? (
                            <span className="text-emerald-400">Settled (Ref: {cl.payoutReference})</span>
                          ) : cl.availableAt ? (
                            `Available: ${new Date(cl.availableAt).toLocaleDateString()}`
                          ) : (
                            'Pending Delivery Confirmation'
                          )}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Settled Payouts History */}
          <div className="pt-4">
            <h3 className="text-sm font-semibold text-white mb-3">1Link Bank IBFT Disbursed Settlements</h3>
            <div className="space-y-3">
              {myPayouts.length === 0 ? (
                <div className="p-4 rounded-xl bg-neutral-900 border border-neutral-800 text-neutral-500 text-xs text-center">
                  No bank payouts processed yet. Once orders clear the 7-day return inspection window, platform administrators issue 1Link IBFT transfers.
                </div>
              ) : (
                myPayouts.map(po => (
                  <div key={po.id} className="p-4 rounded-xl bg-neutral-900 border border-neutral-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                    <div>
                      <p className="font-semibold text-white">Rs. {po.amount.toLocaleString()} disbursed to {po.bankName}</p>
                      <p className="text-neutral-400 font-mono mt-0.5">IBAN: {po.bankIban} · Title: {po.bankAccountTitle}</p>
                    </div>
                    <div className="text-right">
                      <span className="font-mono text-cyan-400 bg-neutral-950 px-2.5 py-1 rounded border border-neutral-800">
                        {po.ibftReference}
                      </span>
                      <p className="text-[10px] text-neutral-500 mt-1">{new Date(po.processedAt).toLocaleDateString()}</p>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* TAB 5: KYC & BANK DETAILS */}
      {activeSubTab === 'kyc' && (
        <div className="mt-8 max-w-3xl space-y-6">
          <div className="p-6 rounded-xl bg-neutral-900 border border-neutral-800 space-y-4">
            <h2 className="text-base font-semibold text-white flex items-center gap-2">
              <Building2 className="w-4 h-4 text-cyan-400" />
              <span>Verified Store & Identity (KYC)</span>
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div>
                <p className="text-neutral-400">Store / Brand Name</p>
                <p className="text-white font-medium mt-0.5">{activeSeller.storeName}</p>
              </div>
              <div>
                <p className="text-neutral-400">Dispatch Hub City</p>
                <p className="text-white font-medium mt-0.5">{activeSeller.city}</p>
              </div>
              <div>
                <p className="text-neutral-400">Owner CNIC Number</p>
                <p className="text-white font-mono mt-0.5">{activeSeller.cnicNumber}</p>
              </div>
              <div>
                <p className="text-neutral-400">Support Phone</p>
                <p className="text-white font-mono mt-0.5">{activeSeller.storePhone}</p>
              </div>
              <div className="sm:col-span-2">
                <p className="text-neutral-400">Pickup & Return Address</p>
                <p className="text-white font-medium mt-0.5">{activeSeller.dispatchAddress}</p>
              </div>
            </div>
          </div>

          <div className="p-6 rounded-xl bg-neutral-900 border border-neutral-800 space-y-4">
            <h2 className="text-base font-semibold text-white flex items-center gap-2">
              <DollarSign className="w-4 h-4 text-emerald-400" />
              <span>Bank Settlement Account (1Link IBFT)</span>
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div>
                <p className="text-neutral-400">Bank Name</p>
                <p className="text-white font-medium mt-0.5">{activeSeller.bankName}</p>
              </div>
              <div>
                <p className="text-neutral-400">Account Title</p>
                <p className="text-white font-medium mt-0.5">{activeSeller.bankAccountTitle}</p>
              </div>
              <div className="sm:col-span-2">
                <p className="text-neutral-400">International Bank Account Number (IBAN)</p>
                <p className="text-emerald-400 font-mono text-sm font-semibold mt-0.5 tracking-wider">
                  {activeSeller.bankIban}
                </p>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
