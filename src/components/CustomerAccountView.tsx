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
  LogIn,
  LogOut,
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

  const myOrders = currentUser
    ? orders.filter(o =>
        o.userId === currentUser.id ||
        o.shippingAddress.email?.toLowerCase() === currentUser.email?.toLowerCase() ||
        o.userId.startsWith('guest-')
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

  if (!currentUser) {
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-16 text-center space-y-6 bg-[#FFFFFF] text-[#0B0D0C]">
        <div className="w-16 h-16 rounded-2xl bg-[#F3F5F2] border border-[#E3E7E0] text-[#4A7700] flex items-center justify-center mx-auto">
          <User className="w-8 h-8" />
        </div>

        <div>
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#0B0D0C]">
            Customer Account & Order Portal
          </h2>
          <p className="text-sm text-[#4E5550] mt-2 max-w-md mx-auto">
            Sign in to access your past car accessories purchases, view real-time Pakistan payment verification statuses, and manage your delivery addresses.
          </p>
        </div>

        <div className="pt-2 flex flex-col sm:flex-row items-center justify-center gap-3">
          <button
            onClick={() => setIsAuthModalOpen(true)}
            className="w-full sm:w-auto px-6 py-3 bg-[#75B900] hover:bg-[#66A300] text-[#0B0D0C] font-bold text-sm rounded-xl flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            <LogIn className="w-4 h-4" />
            <span>Sign In or Register</span>
          </button>

          <button
            onClick={() => setActiveTab('store')}
            className="w-full sm:w-auto px-5 py-3 bg-[#F3F5F2] hover:bg-[#E7ECE4] text-[#0B0D0C] font-medium text-sm rounded-xl border border-[#D7DDD3] transition-colors cursor-pointer"
          >
            Continue Shopping
          </button>
        </div>

        <div className="p-4 bg-[#F3F5F2] border border-[#E3E7E0] rounded-xl text-xs text-[#4E5550] max-w-md mx-auto text-left">
          <p className="font-semibold text-[#0B0D0C] mb-1">Verified Account Access</p>
          <p className="leading-relaxed">
            Customer profiles, delivery addresses, and order records are protected by your registered account credentials on our Django backend.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8 sm:py-12 space-y-8 bg-[#FFFFFF] text-[#0B0D0C]">
      {/* Title */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-[#E3E7E0]">
        <div>
          <div className="text-xs font-mono font-semibold text-[#4A7700] uppercase tracking-wider mb-1 flex items-center gap-2">
            <span>CUSTOMER ACCOUNT</span>
            {currentUser.isAdmin && (
              <span className="px-2 py-0.5 rounded bg-[#0B0D0C] text-[#75B900] text-[10px]">
                STORE ADMIN
              </span>
            )}
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#0B0D0C]">
            My Account & Order History
          </h1>
          <p className="text-xs sm:text-sm text-[#4E5550] mt-1">
            Manage your verified shipping address, contact profile, and past automotive accessory purchases.
          </p>
        </div>

        <button
          onClick={() => signOut()}
          className="self-start sm:self-auto px-3.5 py-2 bg-[#F3F5F2] hover:bg-rose-50 border border-[#D7DDD3] hover:border-rose-300 text-[#0B0D0C] hover:text-rose-700 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
        >
          <LogOut className="w-3.5 h-3.5" />
          <span>Sign Out</span>
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-12 gap-6">

        {/* Profile Card */}
        <div className="md:col-span-4 bg-[#F3F5F2] border border-[#E3E7E0] rounded-2xl p-5 sm:p-6 space-y-5 h-fit">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-xl bg-[#0B0D0C] text-[#75B900] flex items-center justify-center font-display font-bold text-lg">
              {currentUser.name.slice(0, 2).toUpperCase()}
            </div>
            <div>
              <h3 className="text-base font-bold text-[#0B0D0C]">{currentUser.name}</h3>
              <p className="text-xs text-[#4E5550]">
                {currentUser.isAdmin ? 'Store Administrator' : 'Verified Customer'}
              </p>
            </div>
          </div>

          {saveSuccess && (
            <div className="p-2.5 rounded-lg bg-[#FFFFFF] border border-[#75B900] text-xs text-[#0B0D0C] flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-[#4A7700]" />
              <span>Profile updated successfully!</span>
            </div>
          )}

          {!isEditing ? (
            <div className="space-y-3 text-xs text-[#373D39]">
              <div className="flex items-center gap-2.5">
                <Mail className="w-4 h-4 text-[#4A7700] shrink-0" />
                <span className="truncate">{currentUser.email}</span>
              </div>
              <div className="flex items-center gap-2.5">
                <Phone className="w-4 h-4 text-[#4A7700] shrink-0" />
                <span>{currentUser.phone || 'Phone not set'}</span>
              </div>
              <div className="flex items-start gap-2.5">
                <MapPin className="w-4 h-4 text-[#4A7700] shrink-0 mt-0.5" />
                <span>
                  {currentUser.address ? `${currentUser.address}, ${currentUser.city || 'Pakistan'}` : 'Shipping address not set'}
                </span>
              </div>

              <button
                onClick={() => setIsEditing(true)}
                className="w-full mt-3 py-2 bg-[#FFFFFF] hover:bg-[#EAEFEA] text-[#0B0D0C] rounded-lg text-xs font-semibold border border-[#D7DDD3] transition-colors cursor-pointer"
              >
                Edit Profile Info
              </button>
            </div>
          ) : (
            <form onSubmit={handleSave} className="space-y-3">
              <div>
                <label className="block text-[10px] font-mono text-[#4E5550] mb-1">Full Name</label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="w-full bg-[#FFFFFF] border border-[#D7DDD3] rounded p-2 text-xs text-[#0B0D0C] focus:outline-none focus:border-[#75B900]"
                  required
                />
              </div>
              <div>
                <label className="block text-[10px] font-mono text-[#4E5550] mb-1">Phone</label>
                <input
                  type="text"
                  value={formData.phone}
                  onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                  className="w-full bg-[#FFFFFF] border border-[#D7DDD3] rounded p-2 text-xs text-[#0B0D0C] focus:outline-none focus:border-[#75B900]"
                  required
                />
              </div>
              <div>
                <label className="block text-[10px] font-mono text-[#4E5550] mb-1">Street Address</label>
                <input
                  type="text"
                  value={formData.address}
                  onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                  className="w-full bg-[#FFFFFF] border border-[#D7DDD3] rounded p-2 text-xs text-[#0B0D0C] focus:outline-none focus:border-[#75B900]"
                  required
                />
              </div>
              <div>
                <label className="block text-[10px] font-mono text-[#4E5550] mb-1">City</label>
                <input
                  type="text"
                  value={formData.city}
                  onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                  className="w-full bg-[#FFFFFF] border border-[#D7DDD3] rounded p-2 text-xs text-[#0B0D0C] focus:outline-none focus:border-[#75B900]"
                  required
                />
              </div>
              <div className="flex gap-2 pt-2">
                <button
                  type="submit"
                  className="flex-1 py-1.5 bg-[#75B900] text-[#0B0D0C] font-bold text-xs rounded hover:bg-[#66A300] cursor-pointer"
                >
                  Save
                </button>
                <button
                  type="button"
                  onClick={() => setIsEditing(false)}
                  className="px-3 py-1.5 bg-[#FFFFFF] text-[#0B0D0C] border border-[#D7DDD3] text-xs rounded hover:bg-[#EAEFEA] cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            </form>
          )}

          {/* Seller Marketplace Status / Onboarding */}
          <div className="p-3.5 bg-[#FFFFFF] rounded-xl border border-[#E3E7E0] space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-[#0B0D0C] flex items-center gap-1.5">
                <Store className="w-3.5 h-3.5 text-[#4A7700]" />
                <span>Seller Account</span>
              </span>
              {currentSellerProfile ? (
                <span className={`text-[10px] px-1.5 py-0.5 rounded font-mono font-semibold ${
                  currentSellerProfile.status === 'approved'
                    ? 'bg-[#75B900] text-[#0B0D0C]'
                    : currentSellerProfile.status === 'pending_approval'
                    ? 'bg-amber-100 text-amber-900 border border-amber-300'
                    : 'bg-rose-100 text-rose-800 border border-rose-300'
                }`}>
                  {currentSellerProfile.status.replace('_', ' ').toUpperCase()}
                </span>
              ) : (
                <span className="text-[10px] text-[#5B635E] font-mono">5% Comm</span>
              )}
            </div>

            {currentSellerProfile ? (
              <div className="space-y-2">
                <p className="text-[11px] text-[#4E5550]">
                  Store: <span className="text-[#0B0D0C] font-medium">{currentSellerProfile.storeName}</span> ({currentSellerProfile.city})
                </p>
                <button
                  onClick={() => setActiveTab('seller-portal')}
                  className="w-full py-2 bg-[#0B0D0C] hover:bg-[#171A18] text-[#75B900] rounded text-xs font-semibold transition-colors cursor-pointer"
                >
                  Go to Seller Dashboard →
                </button>
              </div>
            ) : (
              <div className="space-y-2">
                <p className="text-[11px] text-[#4E5550]">
                  Sell car accessories across Pakistan. Direct dispatch with 7-day escrow protection.
                </p>
                <button
                  onClick={() => setIsSellerModalOpen(true)}
                  className="w-full py-2 bg-[#75B900] hover:bg-[#66A300] text-[#0B0D0C] font-bold rounded text-xs transition-colors cursor-pointer"
                >
                  Apply to Sell on Mesam
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Orders List */}
        <div className="md:col-span-8 space-y-4">
          <div className="flex items-center justify-between pb-2 border-b border-[#E3E7E0]">
            <h3 className="text-sm font-semibold text-[#0B0D0C] flex items-center gap-2">
              <Package className="w-4 h-4 text-[#4A7700]" />
              <span>Purchase History ({myOrders.length})</span>
            </h3>
            <span className="text-xs text-[#5B635E]">Latest orders first</span>
          </div>

          {myOrders.length === 0 ? (
            <div className="p-8 text-center bg-[#F3F5F2] rounded-xl border border-[#E3E7E0] space-y-3">
              <p className="text-xs text-[#4E5550]">No orders placed under this account yet.</p>
              <button
                onClick={() => setActiveTab('catalog')}
                className="px-4 py-2 bg-[#75B900] hover:bg-[#66A300] text-[#0B0D0C] text-xs font-bold rounded-lg transition-colors cursor-pointer"
              >
                Browse Automotive Catalog
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              {myOrders.map(order => (
                <div
                  key={order.id}
                  className="p-4 sm:p-5 bg-[#FFFFFF] border border-[#E3E7E0] hover:border-[#75B900] rounded-xl transition-all space-y-3.5 shadow-xs"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-[#E9ECE7]">
                    <div className="flex items-center gap-2.5 flex-wrap">
                      <span className="font-mono font-bold text-sm text-[#0B0D0C]">{order.id}</span>

                      <span className={`px-2 py-0.5 rounded text-[11px] font-semibold ${
                        order.status === 'Delivered'
                          ? 'bg-[#75B900] text-[#0B0D0C]'
                          : order.status === 'Cancelled'
                          ? 'bg-rose-100 text-rose-800 border border-rose-300'
                          : 'bg-[#0B0D0C] text-[#FFFFFF]'
                      }`}>
                        {order.status}
                      </span>

                      <span className={`px-2 py-0.5 rounded text-[11px] font-mono font-medium ${
                        order.paymentStatus === 'Paid'
                          ? 'bg-[#F3F5F2] text-[#4A7700] border border-[#75B900]'
                          : order.paymentStatus === 'Failed'
                          ? 'bg-rose-50 text-rose-800 border border-rose-300'
                          : 'bg-amber-50 text-amber-900 border border-amber-300'
                      }`}>
                        Payment: {order.paymentStatus}
                      </span>
                    </div>

                    <div className="flex items-center gap-3 text-xs">
                      <span className="text-[#5B635E]">
                        {new Date(order.createdAt).toLocaleDateString()}
                      </span>
                      <span className="font-mono font-bold text-[#0B0D0C] tabular-nums">
                        ${order.totalAmount.toFixed(2)}
                      </span>
                    </div>
                  </div>

                  {/* Payment Method & TRX Info */}
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs bg-[#F3F5F2] p-2.5 rounded-lg border border-[#E3E7E0]">
                    <div className="flex items-center gap-2 text-[#373D39]">
                      <CreditCard className="w-3.5 h-3.5 text-[#4A7700] shrink-0" />
                      <span className="text-[#5B635E]">Payment:</span>
                      <span className="font-semibold text-[#0B0D0C]">{order.paymentMethod}</span>
                    </div>

                    {order.paymentRecord?.transactionReference ? (
                      <div className="font-mono text-[11px] text-[#4E5550] flex items-center gap-1.5">
                        <span>TRX:</span>
                        <span className="text-[#0B0D0C] font-semibold bg-[#FFFFFF] px-1.5 py-0.5 rounded border border-[#D7DDD3]">
                          {order.paymentRecord.transactionReference}
                        </span>
                      </div>
                    ) : order.paymentStatus === 'Pending Verification' && order.paymentMethod !== 'Cash on Delivery (COD)' ? (
                      <div className="flex items-center gap-1.5 text-amber-800 text-[11px] font-medium">
                        <AlertCircle className="w-3.5 h-3.5" />
                        <span>Awaiting Transaction Reference</span>
                      </div>
                    ) : null}
                  </div>

                  {/* Thumbnail previews */}
                  <div className="flex items-center justify-between gap-4">
                    <div className="flex items-center gap-2 overflow-x-auto py-1">
                      {order.items.map((item, i) => (
                        <div key={i} className="flex items-center gap-2 text-xs text-[#373D39] bg-[#F3F5F2] px-2 py-1 rounded border border-[#E3E7E0]">
                          <img
                            src={resolveImage(item.productImage, item.productId)}
                            alt={item.productName}
                            onError={onImageErrorFallback}
                            className="w-6 h-6 rounded object-cover"
                            referrerPolicy="no-referrer"
                          />
                          <span className="max-w-[140px] truncate">{item.productName}</span>
                          <span className="text-[#5B635E] font-mono">x{item.quantity}</span>
                        </div>
                      ))}
                    </div>

                    <button
                      onClick={() => handleTrackOrder(order.id)}
                      className="px-3 py-1.5 bg-[#0B0D0C] hover:bg-[#171A18] text-[#FFFFFF] rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer shrink-0"
                    >
                      <span>Track & Submit TRX</span>
                      <ArrowRight className="w-3.5 h-3.5 text-[#75B900]" />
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
