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
  Building2,
  ChevronRight,
  ShieldAlert,
  TrendingUp,
  Tag,
  Check,
  Edit3,
  Trash2,
  Search,
  ChevronLeft,
} from 'lucide-react';
import { SubOrderStatus, CategoryId, Product } from '../types';
import { resolveImage, onImageErrorFallback, heroCockpitImg } from '../assets/images';
import { BulkCatalogControls } from './BulkCatalogControls';
import { CatalogProductFormFields, ProductEditorFormState } from './CatalogProductFormFields';
import { djangoApi } from '../lib/djangoApi';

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
    deleteProduct,
    updateInventoryStock,
    updateSubOrderStatus,
    categories,
    allCategories,
    refreshCatalog,
    setIsSellerModalOpen,
    currentUser,
    updateUserProfile,
    switchUserRole,
    isDjangoConnected,
  } = useStore();

  const [activeSubTab, setActiveSubTab] = useState<'overview' | 'products' | 'orders' | 'finances' | 'kyc'>('overview');
  const [selectedSubOrderStatus, setSelectedSubOrderStatus] = useState<SubOrderStatus | 'all'>('all');
  const [editingSubOrderId, setEditingSubOrderId] = useState<string | null>(null);
  const [courierNameInput, setCourierNameInput] = useState<string>('TCS Express');
  const [trackingNumberInput, setTrackingNumberInput] = useState<string>('');
  const [isAddingProduct, setIsAddingProduct] = useState<boolean>(false);
  const [editingSellerProductId, setEditingSellerProductId] = useState<string | null>(null);
  const [confirmDeleteSellerProdId, setConfirmDeleteSellerProdId] = useState<string | null>(null);
  const [sellerProdSearch, setSellerProdSearch] = useState<string>('');
  const [sellerProdPage, setSellerProdPage] = useState<number>(1);
  const [sellerPagedItems, setSellerPagedItems] = useState<Product[] | null>(null);
  const [sellerPagedMeta, setSellerPagedMeta] = useState<{ totalCount: number; totalPages: number } | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const [sellerProdForm, setSellerProdForm] = useState<ProductEditorFormState>({
    sku: '',
    name: '',
    brand: '',
    category: 'interior',
    subcategory: '',
    price: '',
    originalPrice: '',
    stock: '10',
    image: heroCockpitImg,
    galleryText: '',
    description: '',
    featuresText: 'Genuine automotive grade specification\nDirect vehicle bolt-on fitment',
    vehicleCompatibilities: [{ make: '', model: '', yearFrom: null, yearTo: null, isUniversal: true }],
    variations: [],
  });

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  const activeSeller = currentSellerProfile || (sellers.length > 0 ? sellers[0] : null);

  if (!activeSeller) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-16 text-center">
        <div className="bg-[#FFFFFF] border border-[#E3E7E0] rounded-2xl p-8 sm:p-12 shadow-xs">
          <div className="w-16 h-16 mx-auto mb-6 rounded-2xl bg-[#0B0D0C] flex items-center justify-center text-[#75B900]">
            <Store className="w-8 h-8" />
          </div>
          <h1 className="text-2xl sm:text-3xl font-display font-bold text-[#0B0D0C] mb-3">
            Join Mesam Enterprises as an Independent Seller
          </h1>
          <p className="text-[#4E5550] max-w-xl mx-auto mb-8 text-sm leading-relaxed">
            Reach car owners across Pakistan. List your automotive accessories, ship directly to customers, and receive guaranteed 95% net payouts after the 7-day inspection window.
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <button
              onClick={() => setIsSellerModalOpen(true)}
              className="w-full sm:w-auto px-6 py-3 rounded-lg bg-[#75B900] hover:bg-[#66A300] text-[#0B0D0C] font-bold text-sm transition-colors cursor-pointer"
            >
              Register Your Seller Store
            </button>
            <button
              onClick={() => switchUserRole('seller')}
              className="w-full sm:w-auto px-6 py-3 rounded-lg bg-[#0B0D0C] hover:bg-[#171A18] text-[#FFFFFF] font-medium text-sm transition-colors cursor-pointer"
            >
              Demo as Existing Seller (Apex Performance)
            </button>
          </div>
        </div>
      </div>
    );
  }

  const sellerId = activeSeller.id;
  const myProducts = products.filter(p => p.sellerId === sellerId);
  const mySubOrders = sellerOrders.filter(so => so.sellerId === sellerId);
  const myLedgers = commissionLedgers.filter(cl => cl.sellerId === sellerId);
  const myPayouts = sellerPayouts.filter(sp => sp.sellerId === sellerId);

  const totalGrossSales = myLedgers.reduce((acc, curr) => acc + curr.subtotal, 0);
  const totalPlatformCommission = myLedgers.reduce((acc, curr) => acc + curr.platformFee, 0);
  const escrowHeldBalance = myLedgers
    .filter(cl => cl.status === 'held_escrow')
    .reduce((acc, curr) => acc + curr.sellerPayoutAmount, 0);
  const availablePayoutBalance = myLedgers
    .filter(cl => cl.status === 'available_for_payout')
    .reduce((acc, curr) => acc + curr.sellerPayoutAmount, 0);

  const pendingShipments = mySubOrders.filter(so => so.status === 'pending' || so.status === 'processing').length;

  React.useEffect(() => {
    if (activeSubTab !== 'products' || !isDjangoConnected || !activeSeller?.id) return;
    let cancelled = false;
    const t = setTimeout(async () => {
      const res = await djangoApi.listProducts({
        sellerId: activeSeller.id,
        q: sellerProdSearch.trim() || undefined,
        includeUnapproved: true,
        sort: 'newest',
        page: sellerProdPage,
        pageSize: 12,
      });
      if (!cancelled && res.ok && res.data && Array.isArray(res.data.items)) {
        setSellerPagedItems(res.data.items.map(p => ({ ...p, image: resolveImage(p.image, p.id) })));
        setSellerPagedMeta({ totalCount: res.data.totalCount, totalPages: res.data.totalPages });
      }
    }, 180);
    return () => {
      cancelled = true;
      clearTimeout(t);
    };
  }, [activeSubTab, isDjangoConnected, activeSeller?.id, sellerProdSearch, sellerProdPage, products]);

  const displayedSellerProducts =
    sellerPagedItems ??
    myProducts.filter(p =>
      !sellerProdSearch.trim() ||
      p.name.toLowerCase().includes(sellerProdSearch.toLowerCase()) ||
      (p.sku || '').toLowerCase().includes(sellerProdSearch.toLowerCase())
    );
  const sellerProductsTotal = sellerPagedMeta?.totalCount ?? myProducts.length;
  const sellerProductsTotalPages = sellerPagedMeta?.totalPages ?? 1;

  const openSellerAddForm = () => {
    setEditingSellerProductId(null);
    setSellerProdForm({
      sku: '',
      name: '',
      brand: '',
      category: 'interior',
      subcategory: '',
      price: '',
      originalPrice: '',
      stock: '10',
      image: heroCockpitImg,
      galleryText: '',
      description: '',
      featuresText: 'Genuine automotive grade specification\nDirect vehicle bolt-on fitment',
      vehicleCompatibilities: [{ make: '', model: '', yearFrom: null, yearTo: null, isUniversal: true }],
      variations: [],
    });
    setIsAddingProduct(true);
  };

  const openSellerEditForm = (prod: Product) => {
    setEditingSellerProductId(prod.id);
    const structuredCompat =
      prod.vehicleCompatibilities && prod.vehicleCompatibilities.length > 0
        ? prod.vehicleCompatibilities
        : (prod.compatibleVehicles || []).map(lbl =>
            lbl.toLowerCase() === 'universal' || lbl.toLowerCase() === 'all vehicles'
              ? { make: '', model: '', yearFrom: null, yearTo: null, isUniversal: true }
              : { make: lbl.split(' ')[0] || '', model: lbl.split(' ').slice(1).join(' ') || lbl, yearFrom: null, yearTo: null, isUniversal: false }
          );
    const extraGallery = (prod.images || []).filter(img => img && img !== prod.image);

    setSellerProdForm({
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
    setIsAddingProduct(true);
  };

  const handleSaveSellerProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!sellerProdForm.name.trim() || !sellerProdForm.price || !sellerProdForm.description.trim()) {
      showToast('Please fill all required product fields.');
      return;
    }

    const galleryList = sellerProdForm.galleryText
      .split(/[|,\n]+/)
      .map(s => s.trim())
      .filter(Boolean);
    const featuresList = sellerProdForm.featuresText
      .split('\n')
      .map(s => s.trim())
      .filter(Boolean);
    const compatPayload = sellerProdForm.vehicleCompatibilities.filter(
      vc => vc.isUniversal || vc.make.trim() || vc.model.trim()
    );
    const cleanVars = sellerProdForm.variations.filter(v => v.sku.trim() && v.name.trim());
    const computedStock =
      cleanVars.length > 0
        ? cleanVars.reduce((sum, v) => sum + Math.max(0, Number(v.stock) || 0), 0)
        : Math.max(0, parseInt(sellerProdForm.stock, 10) || 0);

    const payload: Partial<Product> = {
      sku: sellerProdForm.sku.trim() || undefined,
      name: sellerProdForm.name.trim(),
      brand: sellerProdForm.brand.trim(),
      category: sellerProdForm.category as CategoryId,
      subcategory: sellerProdForm.subcategory || null,
      price: parseFloat(sellerProdForm.price),
      originalPrice: sellerProdForm.originalPrice ? parseFloat(sellerProdForm.originalPrice) : null,
      stock: computedStock,
      image: sellerProdForm.image,
      images: [sellerProdForm.image, ...galleryList],
      description: sellerProdForm.description.trim(),
      features: featuresList,
      vehicleCompatibilities: compatPayload,
      variations: cleanVars,
    };

    const res = editingSellerProductId
      ? await editProduct(editingSellerProductId, payload)
      : await addProduct({
          ...(payload as Omit<Product, 'id'>),
          rating: 5.0,
          reviewCount: 0,
          specifications: {
            'Fulfillment City': activeSeller.city,
            'Seller': activeSeller.storeName,
            'Return Window': '7 Days Post-Delivery',
          },
          sellerId: activeSeller.id,
          sellerName: activeSeller.storeName,
          dispatchCity: activeSeller.city,
          isApproved: true,
        });

    if (!res.success) {
      showToast(res.error || 'Could not save product. Sign in with an approved seller or admin account.');
      return;
    }

    setIsAddingProduct(false);
    setEditingSellerProductId(null);
    showToast(editingSellerProductId ? 'Accessory updated successfully!' : 'New accessory successfully added to catalog!');
  };

  const handleStockAdjust = async (productId: string, nextStock: number) => {
    const res = await updateInventoryStock(productId, nextStock);
    if (!res.success) {
      showToast(res.error || 'Not authorized to update stock for this item.');
    } else {
      showToast('Inventory stock updated.');
    }
  };

  const handleDeleteSellerProduct = async (productId: string) => {
    const res = await deleteProduct(productId);
    setConfirmDeleteSellerProdId(null);
    if (!res.success) {
      showToast(res.error || 'Not authorized to delete this product.');
    } else {
      showToast('Accessory removed from your catalogue.');
    }
  };

  const handleStartPackaging = async (subOrderId: string) => {
    const res = await updateSubOrderStatus(subOrderId, 'processing');
    showToast(res.message);
  };

  const handleDispatchSubOrder = async (subOrderId: string) => {
    if (!trackingNumberInput.trim()) {
      showToast('Please enter the courier parcel tracking number.');
      return;
    }

    const res = await updateSubOrderStatus(subOrderId, 'shipped', courierNameInput, trackingNumberInput.trim());
    if (!res.success) {
      showToast(res.message);
      return;
    }
    setEditingSubOrderId(null);
    setTrackingNumberInput('');
    showToast(`Sub-order ${subOrderId} marked as Dispatched via ${courierNameInput}!`);
  };

  const handleMarkDelivered = async (subOrderId: string) => {
    const res = await updateSubOrderStatus(subOrderId, 'delivered');
    if (!res.success) {
      showToast(res.message);
      return;
    }
    showToast('Order marked Delivered. 7-day customer return countdown started.');
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 text-[#0B0D0C]">
      {/* Toast */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 px-4 py-3 bg-[#0B0D0C] border border-[#75B900] text-[#FFFFFF] rounded-lg shadow-xl flex items-center gap-2.5 text-xs">
          <Check className="w-4 h-4 text-[#75B900]" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Seller Portal Header */}
      <div className="bg-[#FFFFFF] border border-[#E3E7E0] rounded-2xl p-5 sm:p-6 flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-xs">
        <div>
          <div className="flex items-center gap-3 flex-wrap">
            <h1 className="text-2xl font-display font-bold text-[#0B0D0C] tracking-tight">
              {activeSeller.storeName}
            </h1>
            <span className={`text-[11px] font-semibold px-2.5 py-0.5 rounded ${
              activeSeller.status === 'approved'
                ? 'bg-[#75B900] text-[#0B0D0C]'
                : 'bg-amber-100 border border-amber-300 text-amber-900'
            }`}>
              {activeSeller.status === 'approved' ? 'Verified Seller' : 'Pending Verification'}
            </span>
          </div>
          <p className="text-xs text-[#4E5550] mt-1 font-mono">
            Dispatch Hub: {activeSeller.city} · CNIC: {activeSeller.cnicNumber} · IBAN: {activeSeller.bankIban.slice(0, 8)}...
          </p>
        </div>

        {/* Quick vendor switcher */}
        <div className="flex items-center gap-2 flex-wrap">
          <select
            value={activeSeller.id}
            onChange={(e) => {
              const selected = sellers.find(s => s.id === e.target.value);
              if (selected && currentUser) {
                updateUserProfile({ sellerProfile: selected });
              }
            }}
            className="bg-[#F3F5F2] border border-[#D7DDD3] text-[#0B0D0C] text-xs rounded-lg px-3 py-2 focus:outline-none focus:border-[#75B900]"
          >
            {sellers.map(s => (
              <option key={s.id} value={s.id}>
                Store: {s.storeName} ({s.city})
              </option>
            ))}
          </select>
          <button
            onClick={() => setIsSellerModalOpen(true)}
            className="px-3.5 py-2 bg-[#0B0D0C] hover:bg-[#171A18] text-[#FFFFFF] rounded-lg text-xs font-semibold transition-colors cursor-pointer"
          >
            New Store KYC
          </button>
        </div>
      </div>

      {/* Navigation Sub-Tabs */}
      <div className="flex items-center gap-2 mt-6 overflow-x-auto pb-2 border-b border-[#D7DDD3] text-xs sm:text-sm">
        <button
          onClick={() => setActiveSubTab('overview')}
          className={`px-4 py-2 rounded-lg font-medium transition-colors whitespace-nowrap cursor-pointer ${
            activeSubTab === 'overview'
              ? 'bg-[#0B0D0C] text-[#75B900] font-semibold'
              : 'text-[#4E5550] hover:text-[#0B0D0C] hover:bg-[#FFFFFF]'
          }`}
        >
          Marketplace Overview
        </button>
        <button
          onClick={() => setActiveSubTab('products')}
          className={`px-4 py-2 rounded-lg font-medium transition-colors whitespace-nowrap cursor-pointer ${
            activeSubTab === 'products'
              ? 'bg-[#0B0D0C] text-[#75B900] font-semibold'
              : 'text-[#4E5550] hover:text-[#0B0D0C] hover:bg-[#FFFFFF]'
          }`}
        >
          My Catalog & Stock ({myProducts.length})
        </button>
        <button
          onClick={() => setActiveSubTab('orders')}
          className={`px-4 py-2 rounded-lg font-medium transition-colors whitespace-nowrap cursor-pointer relative ${
            activeSubTab === 'orders'
              ? 'bg-[#0B0D0C] text-[#75B900] font-semibold'
              : 'text-[#4E5550] hover:text-[#0B0D0C] hover:bg-[#FFFFFF]'
          }`}
        >
          Sub-Orders & Dispatch ({mySubOrders.length})
          {pendingShipments > 0 && (
            <span className="ml-1.5 px-1.5 py-0.5 rounded-full text-[10px] bg-[#75B900] text-[#0B0D0C] font-bold">
              {pendingShipments}
            </span>
          )}
        </button>
        <button
          onClick={() => setActiveSubTab('finances')}
          className={`px-4 py-2 rounded-lg font-medium transition-colors whitespace-nowrap cursor-pointer ${
            activeSubTab === 'finances'
              ? 'bg-[#0B0D0C] text-[#75B900] font-semibold'
              : 'text-[#4E5550] hover:text-[#0B0D0C] hover:bg-[#FFFFFF]'
          }`}
        >
          5% Commission & Escrow Ledger
        </button>
        <button
          onClick={() => setActiveSubTab('kyc')}
          className={`px-4 py-2 rounded-lg font-medium transition-colors whitespace-nowrap cursor-pointer ${
            activeSubTab === 'kyc'
              ? 'bg-[#0B0D0C] text-[#75B900] font-semibold'
              : 'text-[#4E5550] hover:text-[#0B0D0C] hover:bg-[#FFFFFF]'
          }`}
        >
          Store & Bank Details
        </button>
      </div>

      {/* TAB 1: OVERVIEW */}
      {activeSubTab === 'overview' && (
        <div className="mt-8 space-y-8">
          {activeSeller.status !== 'approved' && (
            <div className="p-4 rounded-xl bg-amber-50 border border-amber-300 flex items-start gap-3">
              <ShieldAlert className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
              <div>
                <h2 className="text-sm font-semibold text-amber-950">Seller Account Pending Approval</h2>
                <p className="text-xs text-amber-900 mt-1">
                  Your CNIC ({activeSeller.cnicNumber}) and Bank IBAN ({activeSeller.bankIban}) are under verification by Mesam Enterprises. You can draft products; they will become visible in the public catalog once approved.
                </p>
              </div>
            </div>
          )}

          {/* Metric KPI Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="p-5 rounded-xl bg-[#FFFFFF] border border-[#E3E7E0] shadow-xs">
              <div className="flex items-center justify-between text-[#5B635E] text-xs mb-2">
                <span>Gross Merchandise Sales</span>
                <TrendingUp className="w-4 h-4 text-[#4A7700]" />
              </div>
              <p className="text-2xl font-display font-bold text-[#0B0D0C] tabular-nums">
                Rs. {totalGrossSales.toLocaleString()}
              </p>
              <p className="text-[11px] text-[#5B635E] mt-1">From {mySubOrders.length} dispatched customer sub-orders</p>
            </div>

            <div className="p-5 rounded-xl bg-[#FFFFFF] border border-[#E3E7E0] shadow-xs">
              <div className="flex items-center justify-between text-[#5B635E] text-xs mb-2">
                <span>Mesam 5% Commission</span>
                <Tag className="w-4 h-4 text-amber-700" />
              </div>
              <p className="text-2xl font-display font-bold text-amber-800 tabular-nums">
                -Rs. {totalPlatformCommission.toLocaleString()}
              </p>
              <p className="text-[11px] text-[#5B635E] mt-1">Platform fee deducted only on completed sales</p>
            </div>

            <div className="p-5 rounded-xl bg-[#FFFFFF] border border-[#E3E7E0] shadow-xs">
              <div className="flex items-center justify-between text-[#5B635E] text-xs mb-2">
                <span>In 7-Day Escrow Hold</span>
                <Clock className="w-4 h-4 text-[#0B0D0C]" />
              </div>
              <p className="text-2xl font-display font-bold text-[#0B0D0C] tabular-nums">
                Rs. {escrowHeldBalance.toLocaleString()}
              </p>
              <p className="text-[11px] text-[#5B635E] mt-1">Clears for payout 7 days post delivery confirmation</p>
            </div>

            <div className="p-5 rounded-xl bg-[#0B0D0C] text-[#FFFFFF] border border-[#1E221F] shadow-xs">
              <div className="flex items-center justify-between text-[#B5BEB7] text-xs mb-2">
                <span>Available for Payout</span>
                <DollarSign className="w-4 h-4 text-[#75B900]" />
              </div>
              <p className="text-2xl font-display font-bold text-[#75B900] tabular-nums">
                Rs. {availablePayoutBalance.toLocaleString()}
              </p>
              <p className="text-[11px] text-[#A3ACA6] mt-1">Cleared balance payable via 1Link Bank IBFT</p>
            </div>
          </div>

          {/* Quick Action Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="p-6 rounded-xl bg-[#FFFFFF] border border-[#E3E7E0] shadow-xs">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-base font-semibold text-[#0B0D0C]">Pending Shipments</h2>
                <button
                  onClick={() => setActiveSubTab('orders')}
                  className="text-xs font-semibold text-[#4A7700] hover:text-[#0B0D0C] flex items-center gap-1 cursor-pointer"
                >
                  View all <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
              {mySubOrders.filter(so => so.status === 'pending' || so.status === 'processing').length === 0 ? (
                <div className="py-8 text-center text-[#5B635E] text-xs">
                  All current customer parcels have been packed and handed over to couriers.
                </div>
              ) : (
                <div className="space-y-3">
                  {mySubOrders
                    .filter(so => so.status === 'pending' || so.status === 'processing')
                    .slice(0, 3)
                    .map(so => (
                      <div key={so.id} className="p-3 rounded-lg bg-[#F3F5F2] border border-[#E3E7E0] flex items-center justify-between">
                        <div>
                          <p className="text-xs font-mono font-bold text-[#0B0D0C]">{so.id}</p>
                          <p className="text-xs text-[#4E5550] mt-0.5 tabular-nums">{so.items.length} items · Rs. {so.subtotalAmount.toLocaleString()}</p>
                        </div>
                        <span className="text-[11px] px-2.5 py-0.5 rounded bg-amber-100 text-amber-900 border border-amber-300 font-semibold capitalize">
                          {so.status}
                        </span>
                      </div>
                    ))}
                </div>
              )}
            </div>

            <div className="p-6 rounded-xl bg-[#FFFFFF] border border-[#E3E7E0] shadow-xs">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-base font-semibold text-[#0B0D0C]">Marketplace Settlement Rule</h2>
                <span className="text-[11px] font-mono font-semibold text-[#4A7700]">5% Commission / 7-Day Hold</span>
              </div>
              <ul className="space-y-2.5 text-xs text-[#4E5550]">
                <li className="flex items-start gap-2">
                  <span className="text-[#4A7700] font-bold">1.</span>
                  <span>Customer pays through central Mesam Enterprises checkout (Meezan Bank, JazzCash, Easypaisa).</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-[#4A7700] font-bold">2.</span>
                  <span>Order is automatically routed to your seller portal as a dedicated sub-order parcel.</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-[#4A7700] font-bold">3.</span>
                  <span>You pack the accessory and book dispatch via TCS, Trax, or Leopard from your city hub.</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-[#4A7700] font-bold">4.</span>
                  <span>Customer delivery confirmation triggers a 7-day inspection window. On Day 8, 95% net sales + 100% shipping are credited for IBFT payout.</span>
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
              <h2 className="text-lg font-semibold text-[#0B0D0C]">
                Accessories Listed by {activeSeller.storeName} ({sellerProductsTotal})
              </h2>
              <p className="text-xs text-[#4E5550] mt-0.5">
                Manage SKUs, subcategories, variations, vehicle fitment, stock &amp; bulk spreadsheets.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2.5">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-[#6E7771] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Search my SKU / name..."
                  value={sellerProdSearch}
                  onChange={e => {
                    setSellerProdSearch(e.target.value);
                    setSellerProdPage(1);
                  }}
                  className="bg-[#FFFFFF] border border-[#D7DDD3] rounded-lg pl-8 pr-3 py-2 text-xs text-[#0B0D0C] focus:outline-none focus:border-[#75B900]"
                />
              </div>

              <button
                onClick={() => (isAddingProduct ? setIsAddingProduct(false) : openSellerAddForm())}
                className="px-4 py-2.5 rounded-lg bg-[#75B900] hover:bg-[#66A300] text-[#0B0D0C] font-bold text-xs transition-colors flex items-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>{isAddingProduct ? 'Close Form' : 'List New Accessory'}</span>
              </button>
            </div>
          </div>

          <BulkCatalogControls
            scopeLabel={activeSeller.storeName}
            sellerId={activeSeller.id}
            onImportCommitted={refreshCatalog}
          />

          {isAddingProduct && (
            <form onSubmit={handleSaveSellerProduct} className="p-6 rounded-xl bg-[#FFFFFF] border border-[#75B900] space-y-4 shadow-xs">
              <h3 className="text-sm font-semibold text-[#0B0D0C] flex items-center gap-2">
                <Package className="w-4 h-4 text-[#4A7700]" />
                <span>{editingSellerProductId ? 'Edit Car Accessory' : 'New Car Accessory Specification'}</span>
              </h3>

              <CatalogProductFormFields
                form={sellerProdForm}
                setForm={setSellerProdForm}
                categories={categories}
                allCategories={allCategories}
              />

              <div className="flex items-center justify-end gap-3 pt-2 border-t border-[#E3E7E0]">
                <button
                  type="button"
                  onClick={() => {
                    setIsAddingProduct(false);
                    setEditingSellerProductId(null);
                  }}
                  className="px-4 py-2 rounded-lg bg-[#F3F5F2] text-[#0B0D0C] border border-[#D7DDD3] text-xs font-medium hover:bg-[#E7ECE4] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-lg bg-[#75B900] hover:bg-[#66A300] text-[#0B0D0C] text-xs font-bold cursor-pointer"
                >
                  {editingSellerProductId ? 'Save Changes' : 'Publish to Mesam Marketplace'}
                </button>
              </div>
            </form>
          )}

          {/* Product List Table */}
          <div className="bg-[#FFFFFF] border border-[#E3E7E0] rounded-xl overflow-hidden shadow-xs">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-[#E3E7E0] bg-[#F3F5F2] text-[#4E5550] font-semibold">
                    <th className="py-3 px-4">Item &amp; SKU</th>
                    <th className="py-3 px-4">Category / Brand</th>
                    <th className="py-3 px-4">Price</th>
                    <th className="py-3 px-4">Net (95%)</th>
                    <th className="py-3 px-4">Stock / Variants</th>
                    <th className="py-3 px-4 text-right">Manage</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E9ECE7]">
                  {displayedSellerProducts.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-12 text-center text-[#5B635E]">
                        No matching accessories listed under this seller store yet.
                      </td>
                    </tr>
                  ) : (
                    displayedSellerProducts.map(prod => (
                      <tr key={prod.id} className="hover:bg-[#F3F5F2]/60 transition-colors">
                        <td className="py-3 px-4">
                          <div className="flex items-center gap-3">
                            <img
                              src={resolveImage(prod.image, prod.id)}
                              alt={prod.name}
                              onError={onImageErrorFallback}
                              className="w-10 h-10 rounded-lg object-cover bg-[#F3F5F2] border border-[#E3E7E0]"
                            />
                            <div>
                              <p className="font-semibold text-[#0B0D0C] truncate max-w-xs">{prod.name}</p>
                              <p className="text-[10px] text-[#5B635E] font-mono">
                                {prod.sku ? `SKU: ${prod.sku} · ` : ''}{prod.id}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="py-3 px-4 text-[#373D39] text-[11px]">
                          <span className="capitalize font-medium">{prod.categoryName || prod.category}</span>
                          {prod.subcategoryName && <span className="block text-[#4A7700]">{prod.subcategoryName}</span>}
                          {prod.brand && <span className="block text-[#6E7771]">{prod.brand}</span>}
                        </td>
                        <td className="py-3 px-4 text-[#0B0D0C] font-mono font-medium tabular-nums">${prod.price.toFixed(2)}</td>
                        <td className="py-3 px-4 text-[#4A7700] font-mono font-semibold tabular-nums">${(prod.price * 0.95).toFixed(2)}</td>
                        <td className="py-3 px-4">
                          <div className="flex items-center gap-1.5">
                            <button
                              onClick={() => handleStockAdjust(prod.id, Math.max(0, prod.stock - 1))}
                              className="w-6 h-6 rounded bg-[#F3F5F2] hover:bg-[#E7ECE4] border border-[#D7DDD3] text-[#0B0D0C] flex items-center justify-center font-mono cursor-pointer"
                              title="Decrease stock"
                            >
                              -
                            </button>
                            <span className="font-mono text-xs min-w-[28px] text-center text-[#0B0D0C] tabular-nums">{prod.stock}</span>
                            <button
                              onClick={() => handleStockAdjust(prod.id, prod.stock + 5)}
                              className="w-6 h-6 rounded bg-[#0B0D0C] hover:bg-[#171A18] text-[#75B900] flex items-center justify-center font-mono font-bold cursor-pointer"
                              title="Add 5 units"
                            >
                              +5
                            </button>
                          </div>
                          {prod.variations && prod.variations.length > 0 && (
                            <span className="block text-[10px] text-[#5B635E] font-mono mt-1">
                              {prod.variations.length} variants
                            </span>
                          )}
                        </td>
                        <td className="py-3 px-4 text-right whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => openSellerEditForm(prod)}
                            className="p-1.5 text-[#4E5550] hover:text-[#0B0D0C] hover:bg-[#F3F5F2] rounded mr-1 cursor-pointer"
                            title="Edit product"
                            aria-label={`Edit ${prod.name}`}
                          >
                            <Edit3 className="w-4 h-4" />
                          </button>
                          {confirmDeleteSellerProdId === prod.id ? (
                            <span className="inline-flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => handleDeleteSellerProduct(prod.id)}
                                className="px-2 py-1 bg-rose-600 text-white text-[10px] font-semibold rounded cursor-pointer"
                              >
                                Delete
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteSellerProdId(null)}
                                className="px-2 py-1 bg-[#F3F5F2] text-[#0B0D0C] text-[10px] rounded cursor-pointer"
                              >
                                Cancel
                              </button>
                            </span>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteSellerProdId(prod.id)}
                              className="p-1.5 text-[#4E5550] hover:text-rose-600 hover:bg-rose-50 rounded cursor-pointer"
                              title="Delete product"
                              aria-label={`Delete ${prod.name}`}
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            {sellerProductsTotalPages > 1 && (
              <div className="p-3 border-t border-[#E3E7E0] bg-[#F3F5F2] flex items-center justify-between text-xs">
                <span className="font-mono text-[#5B635E]">
                  Page {sellerProdPage} of {sellerProductsTotalPages}
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={sellerProdPage <= 1}
                    onClick={() => setSellerProdPage(p => Math.max(1, p - 1))}
                    className="px-2.5 py-1 rounded bg-[#FFFFFF] border border-[#D7DDD3] text-[#0B0D0C] inline-flex items-center gap-1 cursor-pointer disabled:opacity-40"
                  >
                    <ChevronLeft className="w-3.5 h-3.5" /> Prev
                  </button>
                  <button
                    type="button"
                    disabled={sellerProdPage >= sellerProductsTotalPages}
                    onClick={() => setSellerProdPage(p => Math.min(sellerProductsTotalPages, p + 1))}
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

      {/* TAB 3: SUB-ORDERS & DISPATCH */}
      {activeSubTab === 'orders' && (
        <div className="mt-8 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-lg font-semibold text-[#0B0D0C]">Vendor Sub-Orders for Dispatch</h2>
              <p className="text-xs text-[#4E5550] mt-0.5">
                Orders routed to your store. Enter parcel tracking to confirm dispatch.
              </p>
            </div>

            <div className="flex items-center gap-1.5 bg-[#FFFFFF] p-1 rounded-lg border border-[#E3E7E0] text-xs">
              {(['all', 'pending', 'processing', 'shipped', 'delivered'] as const).map(st => (
                <button
                  key={st}
                  onClick={() => setSelectedSubOrderStatus(st)}
                  className={`px-3 py-1 rounded-md transition-colors capitalize cursor-pointer ${
                    selectedSubOrderStatus === st
                      ? 'bg-[#0B0D0C] text-[#75B900] font-semibold'
                      : 'text-[#4E5550] hover:text-[#0B0D0C]'
                  }`}
                >
                  {st}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-4">
            {mySubOrders
              .filter(so => selectedSubOrderStatus === 'all' || so.status === selectedSubOrderStatus)
              .map(so => (
                <div key={so.id} className="p-5 rounded-xl bg-[#FFFFFF] border border-[#E3E7E0] space-y-4 shadow-xs">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-[#E3E7E0]">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-sm font-bold text-[#0B0D0C]">{so.id}</span>
                        <span className="text-xs text-[#5B635E]">Parent: {so.parentOrderId}</span>
                      </div>
                      <p className="text-[11px] text-[#4E5550] mt-0.5">
                        Dispatched from: {so.dispatchCity} · Shipping Allocated: Rs. {so.shippingFee}
                      </p>
                    </div>

                    <div className="flex items-center gap-2">
                      <span className={`px-2.5 py-1 rounded text-xs font-semibold capitalize ${
                        so.status === 'delivered' ? 'bg-[#75B900] text-[#0B0D0C]' :
                        so.status === 'shipped' ? 'bg-[#0B0D0C] text-[#FFFFFF]' :
                        so.status === 'processing' ? 'bg-[#F3F5F2] text-[#0B0D0C] border border-[#D7DDD3]' :
                        'bg-amber-50 text-amber-900 border border-amber-300'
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
                            src={resolveImage(item.productImage, item.productId)}
                            alt={item.productName}
                            onError={onImageErrorFallback}
                            className="w-9 h-9 rounded object-cover bg-[#F3F5F2] border border-[#E3E7E0]"
                          />
                          <div>
                            <p className="font-medium text-[#0B0D0C]">{item.productName}</p>
                            <p className="text-[11px] text-[#5B635E] font-mono tabular-nums">Qty: {item.quantity} × Rs. {item.price.toLocaleString()}</p>
                          </div>
                        </div>
                        <div className="text-right">
                          <p className="text-[#0B0D0C] font-mono font-medium tabular-nums">Rs. {(item.price * item.quantity).toLocaleString()}</p>
                          <p className="text-[10px] text-[#5B635E] tabular-nums">5% Comm: Rs. {((item.price * item.quantity) * 0.05).toFixed(2)}</p>
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Subtotal & Financial Breakdown */}
                  <div className="p-3 rounded-lg bg-[#F3F5F2] border border-[#E3E7E0] flex flex-wrap items-center justify-between gap-3 text-xs">
                    <div>
                      <span className="text-[#4E5550]">Parcel Subtotal:</span>{' '}
                      <span className="font-mono text-[#0B0D0C] font-medium tabular-nums">Rs. {so.subtotalAmount.toLocaleString()}</span>
                      <span className="text-[#C5CCC0] mx-2">|</span>
                      <span className="text-[#4E5550]">5% Platform Fee:</span>{' '}
                      <span className="font-mono text-amber-800 tabular-nums">-Rs. {so.commissionAmount.toFixed(2)}</span>
                      <span className="text-[#C5CCC0] mx-2">|</span>
                      <span className="text-[#4E5550]">Courier Allowance:</span>{' '}
                      <span className="font-mono text-[#4A7700] tabular-nums">+Rs. {so.shippingFee}</span>
                    </div>

                    <div className="font-medium">
                      <span className="text-[#4E5550]">Net Seller Settlement:</span>{' '}
                      <span className="font-mono font-bold text-[#4A7700] text-sm tabular-nums">
                        Rs. {so.sellerNetAmount.toLocaleString()}
                      </span>
                    </div>
                  </div>

                  {/* Fulfillment Dispatch Actions */}
                  <div className="pt-2 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    {so.trackingNumber ? (
                      <div className="flex items-center gap-2 text-xs text-[#373D39]">
                        <Truck className="w-4 h-4 text-[#4A7700]" />
                        <span>Dispatched via <strong className="text-[#0B0D0C]">{so.courierName}</strong></span>
                        <span className="font-mono text-[#0B0D0C] font-semibold bg-[#F3F5F2] px-2 py-0.5 rounded border border-[#D7DDD3]">
                          {so.trackingNumber}
                        </span>
                      </div>
                    ) : (
                      <div className="text-xs text-amber-800 flex items-center gap-1.5 font-medium">
                        <AlertCircle className="w-4 h-4" />
                        <span>Pending parcel pickup & tracking assignment</span>
                      </div>
                    )}

                    <div className="flex items-center gap-2">
                      {so.status === 'pending' && (
                        <button
                          onClick={() => handleStartPackaging(so.id)}
                          className="px-3 py-1.5 rounded-lg bg-[#0B0D0C] hover:bg-[#171A18] text-[#FFFFFF] text-xs font-semibold cursor-pointer"
                        >
                          Start Packaging
                        </button>
                      )}

                      {so.status !== 'shipped' && so.status !== 'delivered' && (
                        <button
                          onClick={() => setEditingSubOrderId(so.id)}
                          className="px-3 py-1.5 rounded-lg bg-[#75B900] hover:bg-[#66A300] text-[#0B0D0C] text-xs font-bold flex items-center gap-1 cursor-pointer"
                        >
                          <Truck className="w-3.5 h-3.5" />
                          <span>Dispatch Parcel</span>
                        </button>
                      )}

                      {so.status === 'shipped' && (
                        <button
                          onClick={() => handleMarkDelivered(so.id)}
                          className="px-3 py-1.5 rounded-lg bg-[#75B900] hover:bg-[#66A300] text-[#0B0D0C] text-xs font-bold flex items-center gap-1 cursor-pointer"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>Confirm Delivered</span>
                        </button>
                      )}
                    </div>
                  </div>

                  {editingSubOrderId === so.id && (
                    <div className="p-4 rounded-lg bg-[#F3F5F2] border border-[#75B900] mt-3 space-y-3">
                      <p className="text-xs font-semibold text-[#0B0D0C]">Enter Courier Dispatch Information</p>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <label className="block text-[11px] text-[#4E5550] mb-1">Select Courier Partner</label>
                          <select
                            value={courierNameInput}
                            onChange={(e) => setCourierNameInput(e.target.value)}
                            className="w-full bg-[#FFFFFF] border border-[#D7DDD3] rounded-lg px-2.5 py-1.5 text-xs text-[#0B0D0C]"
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
                          <label className="block text-[11px] text-[#4E5550] mb-1">Courier Tracking / Consignment # *</label>
                          <input
                            type="text"
                            required
                            placeholder="e.g. TCS-90481029PK or 771928401"
                            value={trackingNumberInput}
                            onChange={(e) => setTrackingNumberInput(e.target.value)}
                            className="w-full bg-[#FFFFFF] border border-[#D7DDD3] rounded-lg px-2.5 py-1.5 text-xs text-[#0B0D0C] font-mono"
                          />
                        </div>
                      </div>
                      <div className="flex justify-end gap-2 pt-1">
                        <button
                          onClick={() => setEditingSubOrderId(null)}
                          className="px-3 py-1.5 rounded bg-[#FFFFFF] border border-[#D7DDD3] text-[#4E5550] text-xs hover:text-[#0B0D0C] cursor-pointer"
                        >
                          Cancel
                        </button>
                        <button
                          onClick={() => handleDispatchSubOrder(so.id)}
                          className="px-4 py-1.5 rounded bg-[#75B900] hover:bg-[#66A300] text-[#0B0D0C] text-xs font-bold cursor-pointer"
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
            <h2 className="text-lg font-semibold text-[#0B0D0C]">5% Platform Commission & 7-Day Escrow Ledger</h2>
            <p className="text-xs text-[#4E5550] mt-0.5">
              Transparent, immutable breakdown of every completed sub-order and escrow release date.
            </p>
          </div>

          <div className="bg-[#FFFFFF] border border-[#E3E7E0] rounded-xl overflow-hidden shadow-xs">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-[#E3E7E0] bg-[#F3F5F2] text-[#4E5550] font-semibold">
                    <th className="py-3 px-4">Sub-Order ID</th>
                    <th className="py-3 px-4">Subtotal</th>
                    <th className="py-3 px-4">Mesam 5% Fee</th>
                    <th className="py-3 px-4">Net Payout</th>
                    <th className="py-3 px-4">Escrow Status</th>
                    <th className="py-3 px-4">Release / Settlement Date</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E9ECE7]">
                  {myLedgers.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-12 text-center text-[#5B635E]">
                        No financial records found.
                      </td>
                    </tr>
                  ) : (
                    myLedgers.map(cl => (
                      <tr key={cl.id} className="hover:bg-[#F3F5F2]/60 transition-colors">
                        <td className="py-3 px-4 font-mono text-[#0B0D0C] font-semibold">{cl.sellerOrderId}</td>
                        <td className="py-3 px-4 font-mono text-[#0B0D0C] tabular-nums">Rs. {cl.subtotal.toLocaleString()}</td>
                        <td className="py-3 px-4 font-mono text-amber-800 tabular-nums">-Rs. {cl.platformFee.toFixed(2)}</td>
                        <td className="py-3 px-4 font-mono font-semibold text-[#4A7700] tabular-nums">Rs. {cl.sellerPayoutAmount.toLocaleString()}</td>
                        <td className="py-3 px-4">
                          <span className={`px-2 py-0.5 rounded text-[10px] font-semibold capitalize ${
                            cl.status === 'settled_paid' ? 'bg-[#75B900] text-[#0B0D0C]' :
                            cl.status === 'available_for_payout' ? 'bg-[#0B0D0C] text-[#FFFFFF]' :
                            'bg-[#F3F5F2] text-[#373D39] border border-[#D7DDD3]'
                          }`}>
                            {cl.status.replace(/_/g, ' ')}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-[#4E5550] font-mono text-[11px]">
                          {cl.status === 'settled_paid' && cl.payoutReference ? (
                            <span className="text-[#4A7700] font-semibold">Settled (Ref: {cl.payoutReference})</span>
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

          <div className="pt-4">
            <h3 className="text-sm font-semibold text-[#0B0D0C] mb-3">1Link Bank IBFT Disbursed Settlements</h3>
            <div className="space-y-3">
              {myPayouts.length === 0 ? (
                <div className="p-4 rounded-xl bg-[#FFFFFF] border border-[#E3E7E0] text-[#5B635E] text-xs text-center">
                  No bank payouts processed yet. Once orders clear the 7-day return inspection window, platform administrators issue 1Link IBFT transfers.
                </div>
              ) : (
                myPayouts.map(po => (
                  <div key={po.id} className="p-4 rounded-xl bg-[#FFFFFF] border border-[#E3E7E0] flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                    <div>
                      <p className="font-semibold text-[#0B0D0C]">Rs. {po.amount.toLocaleString()} disbursed to {po.bankName}</p>
                      <p className="text-[#4E5550] font-mono mt-0.5">IBAN: {po.bankIban} · Title: {po.bankAccountTitle}</p>
                    </div>
                    <div className="text-right">
                      <span className="font-mono text-[#0B0D0C] font-semibold bg-[#F3F5F2] px-2.5 py-1 rounded border border-[#D7DDD3]">
                        {po.ibftReference}
                      </span>
                      <p className="text-[10px] text-[#5B635E] mt-1">{new Date(po.processedAt).toLocaleDateString()}</p>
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
          <div className="p-6 rounded-xl bg-[#FFFFFF] border border-[#E3E7E0] space-y-4 shadow-xs">
            <h2 className="text-base font-semibold text-[#0B0D0C] flex items-center gap-2">
              <Building2 className="w-4 h-4 text-[#4A7700]" />
              <span>Verified Store & Identity (KYC)</span>
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div>
                <p className="text-[#5B635E]">Store / Brand Name</p>
                <p className="text-[#0B0D0C] font-semibold mt-0.5">{activeSeller.storeName}</p>
              </div>
              <div>
                <p className="text-[#5B635E]">Dispatch Hub City</p>
                <p className="text-[#0B0D0C] font-semibold mt-0.5">{activeSeller.city}</p>
              </div>
              <div>
                <p className="text-[#5B635E]">Owner CNIC Number</p>
                <p className="text-[#0B0D0C] font-mono mt-0.5">{activeSeller.cnicNumber}</p>
              </div>
              <div>
                <p className="text-[#5B635E]">Support Phone</p>
                <p className="text-[#0B0D0C] font-mono mt-0.5">{activeSeller.storePhone}</p>
              </div>
              <div className="sm:col-span-2">
                <p className="text-[#5B635E]">Pickup & Return Address</p>
                <p className="text-[#0B0D0C] font-medium mt-0.5">{activeSeller.dispatchAddress}</p>
              </div>
            </div>
          </div>

          <div className="p-6 rounded-xl bg-[#FFFFFF] border border-[#E3E7E0] space-y-4 shadow-xs">
            <h2 className="text-base font-semibold text-[#0B0D0C] flex items-center gap-2">
              <DollarSign className="w-4 h-4 text-[#4A7700]" />
              <span>Bank Settlement Account (1Link IBFT)</span>
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div>
                <p className="text-[#5B635E]">Bank Name</p>
                <p className="text-[#0B0D0C] font-semibold mt-0.5">{activeSeller.bankName}</p>
              </div>
              <div>
                <p className="text-[#5B635E]">Account Title</p>
                <p className="text-[#0B0D0C] font-semibold mt-0.5">{activeSeller.bankAccountTitle}</p>
              </div>
              <div className="sm:col-span-2">
                <p className="text-[#5B635E]">International Bank Account Number (IBAN)</p>
                <p className="text-[#4A7700] font-mono text-sm font-bold mt-0.5 tracking-wider">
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
