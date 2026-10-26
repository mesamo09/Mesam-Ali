import React, { useState, useEffect } from 'react';
import { useStore } from '../context/StoreContext';
import { resolveImage, onImageErrorFallback } from '../assets/images';
import { 
  User, 
  Package, 
  MapPin, 
  Phone, 
  Mail, 
  CheckCircle2, 
  ArrowRight, 
  Clock, 
  LogIn, 
  LogOut, 
  ShieldCheck, 
  CreditCard,
  AlertCircle,
  Store
} from 'lucide-react';

export const CustomerAccountView: React.FC = () => {
  const { 
    currentUser, 
    updateUserProfile, 
    orders, 
    setActiveTrackingOrderId, 
    setActiveTab, 
    setIsAuthModalOpen,
    signOut,
    currentSellerProfile,
    setIsSellerModalOpen
  } = useStore();


  const [isEditing, setIsEditing] = useState(false);
  const [formData, setFormData] = useState({
    name: currentUser?.name || '',
    email: currentUser?.email || '',
    phone: currentUser?.phone || '',
    address: currentUser?.address || '',
    city: currentUser?.city || ''
  });
  const [saveSuccess, setSaveSuccess] = useState(false);

  useEffect(() => {
    if (currentUser) {
      setFormData({
        name: currentUser.name || '',
        email: currentUser.email || '',
        phone: currentUser.phone || '',
        address: currentUser.address || '',
        city: currentUser.city || ''
      });
    }
  }, [currentUser]);

  // Customer data isolation: Filter orders matching this customer
  const myOrders = currentUser
    ? orders.filter(o => 
        o.userId === currentUser.id || 
        o.shippingAddress.email?.toLowerCase() === currentUser.email?.toLowerCase() ||
        o.userId.startsWith('guest-') // show guest orders placed in this session as well
      )
    : [];

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    updateUserProfile(formData);
    setIsEditing(false);
    setSaveSuccess(true);
    setTimeout(() => setSaveSuccess(false), 2000);
  };

  const handleTrackOrder = (orderId: string) => {
    setActiveTrackingOrderId(orderId);
    setActiveTab('tracking');
  };

  // If user is not logged in, show an inviting login banner
  if (!currentUser) {
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-16 text-center space-y-6">
        <div className="w-16 h-16 rounded-2xl bg-cyan-500/10 border border-cyan-500/20 text-cyan-400 flex items-center justify-center mx-auto">
          <User className="w-8 h-8" />
        </div>

        <div>
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-white">
            Customer Account & Order Portal
          </h2>
          <p className="text-sm text-neutral-400 mt-2 max-w-md mx-auto">
            Sign in to access your past car accessories purchases, view real-time Pakistan payment verification statuses, and manage your delivery addresses.
          </p>
        </div>

        <div className="pt-2 flex flex-col sm:flex-row items-center justify-center gap-3">
          <button
            onClick={() => setIsAuthModalOpen(true)}
            className="w-full sm:w-auto px-6 py-3 bg-cyan-500 hover:bg-cyan-400 text-neutral-950 font-bold text-sm rounded-xl flex items-center justify-center gap-2 transition-all cursor-pointer shadow-lg shadow-cyan-500/20"
          >
            <LogIn className="w-4 h-4" />
            <span>Sign In or Register</span>
          </button>
          
          <button
            onClick={() => setActiveTab('store')}
            className="w-full sm:w-auto px-5 py-3 bg-neutral-900 hover:bg-neutral-800 text-neutral-300 hover:text-white text-sm rounded-xl border border-neutral-800 transition-colors cursor-pointer"
          >
            Continue Shopping
          </button>
        </div>

        <div className="p-4 bg-neutral-900/60 border border-neutral-800 rounded-xl text-xs text-neutral-400 max-w-md mx-auto text-left">
          <p className="font-medium text-neutral-300 mb-1">Quick Demo Accounts Available:</p>
          <ul className="space-y-1 font-mono text-[11px] text-neutral-400">
            <li>• Customer: <span className="text-cyan-400">customer@mesam.pk</span></li>
            <li>• Administrator: <span className="text-amber-400">admin@mesam.pk</span></li>
          </ul>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8 sm:py-12 space-y-8">
      {/* Title */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="text-xs font-mono text-cyan-400 uppercase tracking-wider mb-1 flex items-center gap-2">
            <span>CUSTOMER ACCOUNT</span>
            {currentUser.isAdmin && (
              <span className="px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-500/30 text-[10px]">
                STORE ADMIN
              </span>
            )}
          </div>
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-white">
            My Account & Order History
          </h2>
          <p className="text-xs sm:text-sm text-neutral-400 mt-1">
            Manage your verified shipping address, contact profile, and past automotive accessory purchases.
          </p>
        </div>

        <button
          onClick={() => signOut()}
          className="self-start sm:self-auto px-3.5 py-1.5 bg-neutral-900 hover:bg-rose-950/40 border border-neutral-800 hover:border-rose-800/60 text-neutral-300 hover:text-rose-300 rounded-lg text-xs font-medium flex items-center gap-1.5 transition-colors cursor-pointer"
        >
          <LogOut className="w-3.5 h-3.5" />
          <span>Sign Out</span>
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
        
        {/* Profile Card */}
        <div className="md:col-span-4 bg-neutral-900 border border-neutral-800 rounded-2xl p-5 sm:p-6 space-y-5 h-fit">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-xl bg-cyan-500/10 border border-cyan-500/20 text-cyan-400 flex items-center justify-center font-display font-bold text-lg">
              {currentUser.name.slice(0, 2).toUpperCase()}
            </div>
            <div>
              <h3 className="text-base font-bold text-white">{currentUser.name}</h3>
              <p className="text-xs text-neutral-400">
                {currentUser.isAdmin ? 'Store Administrator' : 'Verified Customer'}
              </p>
            </div>
          </div>

          {saveSuccess && (
            <div className="p-2.5 rounded-lg bg-emerald-950/60 border border-emerald-800 text-xs text-emerald-300 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4" />
              <span>Profile updated successfully!</span>
            </div>
          )}

          {!isEditing ? (
            <div className="space-y-3 text-xs text-neutral-300">
              <div className="flex items-center gap-2.5 text-neutral-400">
                <Mail className="w-4 h-4 text-cyan-400 shrink-0" />
                <span className="truncate">{currentUser.email}</span>
              </div>
              <div className="flex items-center gap-2.5 text-neutral-400">
                <Phone className="w-4 h-4 text-cyan-400 shrink-0" />
                <span>{currentUser.phone || 'Phone not set'}</span>
              </div>
              <div className="flex items-start gap-2.5 text-neutral-400">
                <MapPin className="w-4 h-4 text-cyan-400 shrink-0 mt-0.5" />
                <span>
                  {currentUser.address ? `${currentUser.address}, ${currentUser.city || 'Pakistan'}` : 'Shipping address not set'}
                </span>
              </div>

              <button
                onClick={() => setIsEditing(true)}
                className="w-full mt-3 py-2 bg-neutral-800 hover:bg-neutral-700 text-white rounded-lg text-xs font-semibold border border-neutral-700 transition-colors cursor-pointer"
              >
                Edit Profile Info
              </button>
            </div>
          ) : (
            <form onSubmit={handleSave} className="space-y-3">
              <div>
                <label className="block text-[10px] font-mono text-neutral-400 mb-1">Full Name</label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="w-full bg-neutral-950 border border-neutral-700 rounded p-2 text-xs text-white"
                  required
                />
              </div>
              <div>
                <label className="block text-[10px] font-mono text-neutral-400 mb-1">Phone</label>
                <input
                  type="text"
                  value={formData.phone}
                  onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                  className="w-full bg-neutral-950 border border-neutral-700 rounded p-2 text-xs text-white"
                  required
                />
              </div>
              <div>
                <label className="block text-[10px] font-mono text-neutral-400 mb-1">Street Address</label>
                <input
                  type="text"
                  value={formData.address}
                  onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                  className="w-full bg-neutral-950 border border-neutral-700 rounded p-2 text-xs text-white"
                  required
                />
              </div>
              <div>
                <label className="block text-[10px] font-mono text-neutral-400 mb-1">City</label>
                <input
                  type="text"
                  value={formData.city}
                  onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                  className="w-full bg-neutral-950 border border-neutral-700 rounded p-2 text-xs text-white"
                  required
                />
              </div>
              <div className="flex gap-2 pt-2">
                <button
                  type="submit"
                  className="flex-1 py-1.5 bg-cyan-500 text-neutral-950 font-bold text-xs rounded hover:bg-cyan-400 cursor-pointer"
                >
                  Save
                </button>
                <button
                  type="button"
                  onClick={() => setIsEditing(false)}
                  className="px-3 py-1.5 bg-neutral-800 text-neutral-300 text-xs rounded hover:bg-neutral-700 cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            </form>
          )}

          {/* Seller Marketplace Status / Onboarding */}
          <div className="p-3.5 bg-neutral-950 rounded-xl border border-neutral-800 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-white flex items-center gap-1.5">
                <Store className="w-3.5 h-3.5 text-emerald-400" />
                <span>Seller Account</span>
              </span>
              {currentSellerProfile ? (
                <span className={`text-[10px] px-1.5 py-0.5 rounded font-mono ${
                  currentSellerProfile.status === 'approved'
                    ? 'bg-emerald-950 text-emerald-300 border border-emerald-800'
                    : currentSellerProfile.status === 'pending_approval'
                    ? 'bg-amber-950 text-amber-300 border border-amber-800'
                    : 'bg-rose-950 text-rose-300 border border-rose-800'
                }`}>
                  {currentSellerProfile.status.replace('_', ' ').toUpperCase()}
                </span>
              ) : (
                <span className="text-[10px] text-neutral-400 font-mono">5% Comm</span>
              )}
            </div>

            {currentSellerProfile ? (
              <div className="space-y-2">
                <p className="text-[11px] text-neutral-400">
                  Store: <span className="text-white font-medium">{currentSellerProfile.storeName}</span> ({currentSellerProfile.city})
                </p>
                <button
                  onClick={() => setActiveTab('seller-portal')}
                  className="w-full py-1.5 bg-neutral-900 hover:bg-neutral-800 text-emerald-400 border border-emerald-900/60 rounded text-xs font-semibold transition-colors cursor-pointer"
                >
                  Go to Seller Dashboard →
                </button>
              </div>
            ) : (
              <div className="space-y-2">
                <p className="text-[11px] text-neutral-400">
                  Sell car accessories across Pakistan. Direct dispatch with 7-day escrow protection.
                </p>
                <button
                  onClick={() => setIsSellerModalOpen(true)}
                  className="w-full py-1.5 bg-emerald-600 hover:bg-emerald-500 text-neutral-950 font-bold rounded text-xs transition-colors cursor-pointer"
                >
                  Apply to Sell on Mesam
                </button>
              </div>
            )}
          </div>

          {/* Academic project note */}
          <div className="p-3 bg-neutral-950 rounded-xl border border-neutral-800 text-[11px] text-neutral-400">
            <span className="font-semibold text-neutral-200 block mb-0.5">Project Credits:</span>
            <span>Mesam Ali • BUITEMS 4th Semester • Information Technology</span>
          </div>
        </div>

        {/* Orders List */}
        <div className="md:col-span-8 space-y-4">
          <div className="flex items-center justify-between pb-2 border-b border-neutral-800">
            <h3 className="text-sm font-semibold text-white flex items-center gap-2">
              <Package className="w-4 h-4 text-cyan-400" />
              <span>Purchase History ({myOrders.length})</span>
            </h3>
            <span className="text-xs text-neutral-400">Latest orders first</span>
          </div>

          {myOrders.length === 0 ? (
            <div className="p-8 text-center bg-neutral-900/60 rounded-xl border border-neutral-800 space-y-3">
              <p className="text-xs text-neutral-400">No orders placed under this account yet.</p>
              <button
                onClick={() => setActiveTab('catalog')}
                className="px-4 py-2 bg-neutral-800 hover:bg-neutral-700 text-cyan-400 text-xs font-semibold rounded-lg border border-neutral-700 transition-colors"
              >
                Browse Automotive Catalog
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              {myOrders.map(order => (
                <div 
                  key={order.id}
                  className="p-4 sm:p-5 bg-neutral-900 border border-neutral-800 hover:border-neutral-700 rounded-xl transition-all space-y-3.5"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-neutral-800/80">
                    <div className="flex items-center gap-2.5 flex-wrap">
                      <span className="font-mono font-bold text-sm text-white">{order.id}</span>
                      
                      {/* Order Fulfillment Status */}
                      <span className={`px-2 py-0.5 rounded text-[11px] font-semibold ${
                        order.status === 'Delivered'
                          ? 'bg-emerald-950 text-emerald-300 border border-emerald-800'
                          : order.status === 'Cancelled'
                          ? 'bg-rose-950 text-rose-300 border border-rose-800'
                          : 'bg-cyan-950 text-cyan-300 border border-cyan-800'
                      }`}>
                        {order.status}
                      </span>

                      {/* Pakistan Payment Status Badge */}
                      <span className={`px-2 py-0.5 rounded text-[11px] font-mono font-medium ${
                        order.paymentStatus === 'Paid'
                          ? 'bg-emerald-950 text-emerald-300 border border-emerald-800'
                          : order.paymentStatus === 'Failed'
                          ? 'bg-rose-950 text-rose-300 border border-rose-800'
                          : 'bg-amber-950/80 text-amber-300 border border-amber-800'
                      }`}>
                        Payment: {order.paymentStatus}
                      </span>
                    </div>

                    <div className="flex items-center gap-3 text-xs">
                      <span className="text-neutral-400">
                        {new Date(order.createdAt).toLocaleDateString()}
                      </span>
                      <span className="font-mono font-bold text-cyan-400 tabular-nums">
                        ${order.totalAmount.toFixed(2)}
                      </span>
                    </div>
                  </div>

                  {/* Payment Method & TRX Info if available */}
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs bg-neutral-950 p-2.5 rounded-lg border border-neutral-800/80">
                    <div className="flex items-center gap-2 text-neutral-300">
                      <CreditCard className="w-3.5 h-3.5 text-neutral-500 shrink-0" />
                      <span className="text-neutral-400">Payment:</span>
                      <span className="font-semibold text-neutral-200">{order.paymentMethod}</span>
                    </div>

                    {order.paymentRecord?.transactionReference ? (
                      <div className="font-mono text-[11px] text-neutral-400 flex items-center gap-1.5">
                        <span>TRX:</span>
                        <span className="text-amber-300 bg-amber-950/40 px-1.5 py-0.5 rounded border border-amber-800/40">
                          {order.paymentRecord.transactionReference}
                        </span>
                      </div>
                    ) : order.paymentStatus === 'Pending Verification' && order.paymentMethod !== 'Cash on Delivery (COD)' ? (
                      <div className="flex items-center gap-1.5 text-amber-400 text-[11px]">
                        <AlertCircle className="w-3.5 h-3.5" />
                        <span>Awaiting Transaction Reference</span>
                      </div>
                    ) : null}
                  </div>

                  {/* Thumbnail previews */}
                  <div className="flex items-center justify-between gap-4">
                    <div className="flex items-center gap-2 overflow-x-auto py-1">
                      {order.items.map((item, i) => (
                        <div key={i} className="flex items-center gap-2 text-xs text-neutral-300 bg-neutral-950 px-2 py-1 rounded border border-neutral-800">
                          <img
                            src={resolveImage(item.productImage)}
                            alt={item.productName}
                            onError={onImageErrorFallback}
                            className="w-6 h-6 rounded object-cover"
                            referrerPolicy="no-referrer"
                          />
                          <span className="max-w-[140px] truncate">{item.productName}</span>
                          <span className="text-neutral-500 font-mono">x{item.quantity}</span>
                        </div>
                      ))}
                    </div>

                    <button
                      onClick={() => handleTrackOrder(order.id)}
                      className="px-3 py-1.5 bg-neutral-800 hover:bg-neutral-700 text-white rounded-lg text-xs font-medium flex items-center gap-1.5 transition-colors cursor-pointer shrink-0"
                    >
                      <span>Track & Submit TRX</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

      </div>
    </div>
  );
};
