import React, { useState } from 'react';
import { useStore } from '../context/StoreContext';
import { OrderStatus } from '../types';
import { resolveImage, onImageErrorFallback } from '../assets/images';
import { PAKISTAN_PAYMENT_CONFIG } from '../lib/supabase';
import { 
  Search, 
  Package, 
  CheckCircle2, 
  Clock, 
  Truck, 
  Home, 
  AlertCircle, 
  MapPin, 
  Calendar,
  ExternalLink,
  ShieldCheck,
  CreditCard,
  Send,
  Check,
  Copy,
  Info
} from 'lucide-react';

const STATUS_STEPS: OrderStatus[] = ['Pending', 'Confirmed', 'Processing', 'Shipped', 'Delivered'];

export const OrderTrackingView: React.FC = () => {
  const { 
    orders, 
    activeTrackingOrderId, 
    setActiveTrackingOrderId, 
    setIsAdminMode, 
    setActiveTab,
    submitPaymentProof,
    currentUser
  } = useStore();

  const [searchInput, setSearchInput] = useState(activeTrackingOrderId || '');
  const [trxInput, setTrxInput] = useState('');
  const [senderAccountInput, setSenderAccountInput] = useState('');
  const [isSubmittingTrx, setIsSubmittingTrx] = useState(false);
  const [trxFeedback, setTrxFeedback] = useState<string | null>(null);

  // If customer is logged in and not admin, only their orders should be in quick track
  const availableOrders = orders.filter(o => {
    if (!currentUser || currentUser.isAdmin) return true;
    return o.userId === currentUser.id || o.shippingAddress.email === currentUser.email;
  });

  // Find active order or fallback
  const currentOrder = orders.find(o => o.id.toLowerCase() === (activeTrackingOrderId || '').toLowerCase()) 
    || availableOrders[0] 
    || orders[0];

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchInput.trim()) {
      setActiveTrackingOrderId(searchInput.trim().toUpperCase());
    }
  };

  const handleSubmitTrx = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentOrder || !trxInput.trim()) return;

    setIsSubmittingTrx(true);
    setTrxFeedback(null);
    try {
      const res = await submitPaymentProof(
        currentOrder.id, 
        trxInput.trim(), 
        senderAccountInput.trim()
      );
      setTrxFeedback(res.message);
      setTrxInput('');
    } catch (e: any) {
      setTrxFeedback('Failed to submit reference. Please try again.');
    } finally {
      setIsSubmittingTrx(false);
    }
  };

  const getStepIndex = (status: OrderStatus) => {
    if (status === 'Cancelled') return -1;
    return STATUS_STEPS.indexOf(status);
  };

  const currentStepIdx = currentOrder ? getStepIndex(currentOrder.status) : 0;

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8 sm:py-12">
      {/* Title Header */}
      <div className="text-center max-w-xl mx-auto mb-8">
        <div className="text-xs font-mono text-cyan-400 uppercase tracking-wider mb-1">
          MESAM ENTERPRISES LOGISTICS
        </div>
        <h2 className="font-display text-2xl sm:text-3xl font-bold text-white">
          Real-Time Order Tracking & Verification
        </h2>
        <p className="text-xs sm:text-sm text-neutral-400 mt-1">
          Monitor your car accessories package from our fulfillment hub directly to your garage door.
        </p>
      </div>

      {/* Order Search Input */}
      <div className="bg-neutral-900 border border-neutral-800 rounded-xl p-4 mb-8 shadow-lg">
        <form onSubmit={handleSearch} className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-neutral-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Enter Order ID (e.g. ME-8492, ME-7815, ME-9204)"
              className="w-full bg-neutral-950 border border-neutral-700 rounded-lg pl-10 pr-3 py-2.5 text-xs sm:text-sm text-white uppercase placeholder-neutral-500 focus:outline-none focus:border-cyan-500 font-mono"
            />
          </div>
          <button
            type="submit"
            className="px-6 py-2.5 bg-cyan-500 hover:bg-cyan-400 text-neutral-950 font-bold text-xs sm:text-sm rounded-lg transition-colors cursor-pointer whitespace-nowrap"
          >
            Track Shipment
          </button>
        </form>

        {/* Quick Recent Order Chips */}
        <div className="flex flex-wrap items-center gap-2 mt-3 pt-3 border-t border-neutral-800/80 text-xs">
          <span className="text-neutral-500 text-[11px]">Quick Track:</span>
          {availableOrders.slice(0, 4).map(o => (
            <button
              key={o.id}
              onClick={() => {
                setSearchInput(o.id);
                setActiveTrackingOrderId(o.id);
              }}
              className={`px-2.5 py-1 rounded text-[11px] font-mono transition-colors cursor-pointer ${
                currentOrder?.id === o.id
                  ? 'bg-cyan-500 text-neutral-950 font-bold'
                  : 'bg-neutral-950 text-neutral-400 hover:text-white border border-neutral-800'
              }`}
            >
              {o.id} ({o.status})
            </button>
          ))}
        </div>
      </div>

      {currentOrder ? (
        <div className="space-y-6">
          {/* Main Status Visualizer Card */}
          <div className="bg-neutral-900/90 border border-neutral-800 rounded-2xl p-6 shadow-xl">
            {/* Order Meta Header */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-6 border-b border-neutral-800">
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-lg font-bold text-white font-mono">{currentOrder.id}</h3>
                  <span className={`px-2.5 py-0.5 rounded text-[11px] font-semibold ${
                    currentOrder.status === 'Delivered'
                      ? 'bg-emerald-950 text-emerald-300 border border-emerald-800'
                      : currentOrder.status === 'Cancelled'
                      ? 'bg-rose-950 text-rose-300 border border-rose-800'
                      : 'bg-cyan-950 text-cyan-300 border border-cyan-800'
                  }`}>
                    {currentOrder.status.toUpperCase()}
                  </span>

                  <span className={`px-2 py-0.5 rounded text-[10px] font-mono font-medium ${
                    currentOrder.paymentStatus === 'Paid'
                      ? 'bg-emerald-950/80 text-emerald-400 border border-emerald-800/60'
                      : 'bg-amber-950/80 text-amber-300 border border-amber-800/60'
                  }`}>
                    ● {currentOrder.paymentStatus}
                  </span>
                </div>
                <p className="text-xs text-neutral-400 mt-1">
                  Placed on {new Date(currentOrder.createdAt).toLocaleDateString(undefined, { dateStyle: 'long' })}
                </p>
              </div>

              <div className="text-left sm:text-right font-mono">
                <span className="text-xs text-neutral-400 block">Courier Tracking Code:</span>
                <span className="text-xs text-cyan-400 font-semibold">{currentOrder.trackingNumber || 'Pending Assignment'}</span>
              </div>
            </div>

            {/* 5-Step Visual Progress Bar */}
            {currentOrder.status === 'Cancelled' ? (
              <div className="py-8 text-center text-rose-400 flex flex-col items-center gap-2">
                <AlertCircle className="w-8 h-8" />
                <span className="text-sm font-semibold">This order has been cancelled.</span>
              </div>
            ) : (
              <div className="py-8">
                <div className="relative">
                  {/* Progress Line */}
                  <div className="absolute top-5 left-0 right-0 h-1 bg-neutral-800 -z-0" />
                  <div 
                    className="absolute top-5 left-0 h-1 bg-cyan-500 transition-all duration-500 -z-0"
                    style={{ 
                      width: `${(currentStepIdx / (STATUS_STEPS.length - 1)) * 100}%` 
                    }}
                  />

                  {/* Step Nodes */}
                  <div className="relative z-10 flex justify-between items-start">
                    {STATUS_STEPS.map((step, idx) => {
                      const isCompleted = idx <= currentStepIdx;
                      const isCurrent = idx === currentStepIdx;

                      return (
                        <div key={step} className="flex flex-col items-center">
                          <div 
                            className={`w-10 h-10 rounded-full flex items-center justify-center transition-all ${
                              isCompleted
                                ? isCurrent
                                  ? 'bg-cyan-500 text-neutral-950 ring-4 ring-cyan-500/20 shadow-lg shadow-cyan-500/30'
                                  : 'bg-cyan-600 text-neutral-950'
                                : 'bg-neutral-800 text-neutral-500 border border-neutral-700'
                            }`}
                          >
                            {step === 'Pending' && <Clock className="w-4 h-4" />}
                            {step === 'Confirmed' && <ShieldCheck className="w-4 h-4" />}
                            {step === 'Processing' && <Package className="w-4 h-4" />}
                            {step === 'Shipped' && <Truck className="w-4 h-4" />}
                            {step === 'Delivered' && <Home className="w-4 h-4" />}
                          </div>

                          <span className={`text-[11px] font-medium mt-2 text-center ${
                            isCurrent 
                              ? 'text-cyan-400 font-bold' 
                              : isCompleted 
                              ? 'text-white' 
                              : 'text-neutral-500'
                          }`}>
                            {step}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            {/* Estimated Delivery Banner */}
            <div className="mt-4 p-3.5 bg-neutral-950 rounded-xl border border-neutral-800 flex items-center justify-between text-xs">
              <div className="flex items-center gap-2 text-neutral-300">
                <Calendar className="w-4 h-4 text-cyan-400" />
                <span>
                  Estimated Delivery: <strong className="text-white font-mono">{currentOrder.estimatedDelivery || 'In 3-5 business days'}</strong>
                </span>
              </div>
              <span className="text-neutral-500 text-[11px]">TCS Express Logistics</span>
            </div>
          </div>

          {/* Pakistan Manual Payment Verification Panel */}
          {currentOrder.paymentMethod !== 'Cash on Delivery (COD)' && (
            <div className="bg-neutral-900/90 border border-neutral-800 rounded-2xl p-5 sm:p-6 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-neutral-800">
                <div>
                  <h4 className="text-xs font-mono font-semibold text-neutral-300 uppercase tracking-wider flex items-center gap-2">
                    <CreditCard className="w-4 h-4 text-emerald-400" />
                    <span>Payment Verification Status ({currentOrder.paymentMethod})</span>
                  </h4>
                  <p className="text-[11px] text-neutral-400 mt-0.5">
                    For bank and mobile wallet transfers, verification is completed before dispatch.
                  </p>
                </div>

                <span className={`px-2.5 py-1 rounded text-xs font-mono font-bold ${
                  currentOrder.paymentStatus === 'Paid'
                    ? 'bg-emerald-950 text-emerald-300 border border-emerald-800'
                    : currentOrder.paymentStatus === 'Failed'
                    ? 'bg-rose-950 text-rose-300 border border-rose-800'
                    : 'bg-amber-950 text-amber-300 border border-amber-800'
                }`}>
                  {currentOrder.paymentStatus}
                </span>
              </div>

              {currentOrder.paymentStatus === 'Paid' ? (
                <div className="p-3 rounded-xl bg-emerald-950/40 border border-emerald-800/60 text-xs text-emerald-300 flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-400" />
                  <span>
                    Payment verified & confirmed by accounting team. Transaction Reference: <strong className="font-mono text-white">{currentOrder.paymentRecord?.transactionReference || 'VERIFIED'}</strong>.
                  </span>
                </div>
              ) : (
                <div className="space-y-3">
                  <div className="p-3 rounded-xl bg-amber-950/30 border border-amber-800/40 text-xs text-amber-300 flex items-start gap-2">
                    <Clock className="w-4 h-4 shrink-0 mt-0.5 text-amber-400" />
                    <div>
                      <p className="font-semibold text-white">Payment Verification In Progress</p>
                      <p className="text-neutral-400 text-[11px] mt-0.5">
                        Please provide your Transaction ID (TRX ID) from your bank app or JazzCash/Easypaisa SMS so we can confirm the transfer.
                      </p>
                    </div>
                  </div>

                  {currentOrder.paymentRecord?.transactionReference && (
                    <div className="p-3 bg-neutral-950 rounded-xl border border-neutral-800 text-xs flex justify-between items-center">
                      <div>
                        <span className="text-[10px] text-neutral-500 uppercase font-mono block">Submitted TRX Reference</span>
                        <span className="font-mono text-cyan-400 font-bold">{currentOrder.paymentRecord.transactionReference}</span>
                      </div>
                      <span className="text-[11px] text-neutral-400 font-mono">Under Admin Audit</span>
                    </div>
                  )}

                  {trxFeedback && (
                    <div className="p-2.5 rounded-lg bg-cyan-950/50 border border-cyan-800 text-xs text-cyan-300 flex items-center gap-2">
                      <Check className="w-4 h-4" />
                      <span>{trxFeedback}</span>
                    </div>
                  )}

                  <form onSubmit={handleSubmitTrx} className="grid grid-cols-1 sm:grid-cols-12 gap-3 pt-1">
                    <div className="sm:col-span-6">
                      <label className="block text-[11px] font-medium text-neutral-300 mb-1">
                        Enter / Update TRX ID (11-digit or Bank Reference)
                      </label>
                      <input
                        type="text"
                        required
                        value={trxInput}
                        onChange={(e) => setTrxInput(e.target.value)}
                        placeholder="e.g. 02938192841"
                        className="w-full bg-neutral-950 border border-neutral-700 rounded-lg px-3 py-2 text-xs text-white font-mono placeholder-neutral-500 focus:outline-none focus:border-cyan-500"
                      />
                    </div>

                    <div className="sm:col-span-4">
                      <label className="block text-[11px] font-medium text-neutral-300 mb-1">
                        Sender Mobile / Account (Optional)
                      </label>
                      <input
                        type="text"
                        value={senderAccountInput}
                        onChange={(e) => setSenderAccountInput(e.target.value)}
                        placeholder="e.g. 0300 1234567"
                        className="w-full bg-neutral-950 border border-neutral-700 rounded-lg px-3 py-2 text-xs text-white font-mono placeholder-neutral-500 focus:outline-none focus:border-cyan-500"
                      />
                    </div>

                    <div className="sm:col-span-2 flex items-end">
                      <button
                        type="submit"
                        disabled={isSubmittingTrx || !trxInput.trim()}
                        className="w-full py-2 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-40 text-white font-bold text-xs rounded-lg transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <Send className="w-3.5 h-3.5" />
                        <span>Submit</span>
                      </button>
                    </div>
                  </form>
                </div>
              )}
            </div>
          )}

          {/* Multi-Vendor Independent Dispatched Parcels */}
          {currentOrder.sellerOrders && currentOrder.sellerOrders.length > 0 && (
            <div className="bg-neutral-900/90 border border-neutral-800 rounded-xl p-5 space-y-4 shadow-xl">
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-mono font-semibold text-neutral-300 uppercase tracking-wider flex items-center gap-2">
                  <Truck className="w-4 h-4 text-cyan-400" />
                  <span>Independent Vendor Parcels ({currentOrder.sellerOrders.length})</span>
                </h4>
                <span className="text-[11px] text-neutral-400">
                  Each vendor packs & ships directly from their warehouse
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {currentOrder.sellerOrders.map((so, idx) => (
                  <div key={so.id} className="p-4 rounded-xl bg-neutral-950 border border-neutral-800 space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-mono text-cyan-400 font-bold">{so.id}</span>
                        <span className="text-xs font-semibold text-white truncate max-w-[140px]">{so.sellerStoreName}</span>
                      </div>
                      <span className={`px-2 py-0.5 rounded text-[10px] font-medium capitalize ${
                        so.status === 'delivered' ? 'bg-emerald-950 text-emerald-400 border border-emerald-800' :
                        so.status === 'shipped' ? 'bg-cyan-950 text-cyan-400 border border-cyan-800' :
                        'bg-amber-950 text-amber-400 border border-amber-800'
                      }`}>
                        {so.status}
                      </span>
                    </div>

                    <div className="text-xs text-neutral-400 space-y-1">
                      <p>Dispatch Location: <span className="text-neutral-200">{so.dispatchCity}</span></p>
                      <p>Courier: <span className="text-white font-medium">{so.courierName || 'Pending Courier Pickup'}</span></p>
                      {so.trackingNumber && (
                        <p className="font-mono text-cyan-400 text-[11px] bg-neutral-900 px-2 py-1 rounded inline-block">
                          Tracking: {so.trackingNumber}
                        </p>
                      )}
                    </div>

                    <div className="pt-2 border-t border-neutral-800/80 text-[11px] text-neutral-400">
                      <span>{so.items.length} item(s) · Parcel Subtotal: </span>
                      <span className="font-mono text-white">Rs. {so.subtotalAmount.toLocaleString()}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Details Grid: Order Items & Delivery Destination */}
          <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
            
            {/* Items List */}
            <div className="md:col-span-7 bg-neutral-900/90 border border-neutral-800 rounded-xl p-5 space-y-4">
              <h4 className="text-xs font-mono font-semibold text-neutral-300 uppercase tracking-wider">
                Order Items ({currentOrder.items.reduce((s, i) => s + i.quantity, 0)})
              </h4>

              <div className="divide-y divide-neutral-800 space-y-3">
                {currentOrder.items.map((item, idx) => (
                  <div key={idx} className="pt-3 first:pt-0 flex items-center gap-3">
                    <img
                      src={resolveImage(item.productImage)}
                      alt={item.productName}
                      onError={onImageErrorFallback}
                      className="w-14 h-14 rounded-lg object-cover bg-neutral-950 border border-neutral-800 shrink-0"
                      referrerPolicy="no-referrer"
                    />
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-semibold text-white truncate">
                        {item.productName}
                      </p>
                      <p className="text-[11px] text-neutral-400 font-mono">
                        Qty: {item.quantity} · ${item.price.toFixed(2)} each
                      </p>
                    </div>
                    <span className="text-xs font-bold font-mono text-cyan-400 tabular-nums">
                      ${(item.price * item.quantity).toFixed(2)}
                    </span>
                  </div>
                ))}
              </div>

              {/* Price summary */}
              <div className="pt-3 border-t border-neutral-800 space-y-1 text-xs">
                <div className="flex justify-between text-neutral-400">
                  <span>Payment Method</span>
                  <span className="text-neutral-200">{currentOrder.paymentMethod}</span>
                </div>
                <div className="flex justify-between text-neutral-400">
                  <span>Payment Status</span>
                  <span className="text-emerald-400 font-medium">{currentOrder.paymentStatus}</span>
                </div>
                <div className="flex justify-between text-sm font-bold text-white pt-2 border-t border-neutral-800">
                  <span>Total Amount</span>
                  <span className="font-mono text-cyan-400 tabular-nums">${currentOrder.totalAmount.toFixed(2)}</span>
                </div>
              </div>
            </div>

            {/* Delivery Destination & Timeline */}
            <div className="md:col-span-5 space-y-6">
              {/* Shipping Address */}
              <div className="bg-neutral-900/90 border border-neutral-800 rounded-xl p-5 space-y-2">
                <h4 className="text-xs font-mono font-semibold text-neutral-300 uppercase tracking-wider flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-cyan-400" />
                  <span>Delivery Address</span>
                </h4>
                <div className="text-xs text-neutral-300 space-y-0.5">
                  <p className="font-semibold text-white">{currentOrder.shippingAddress.fullName}</p>
                  <p>{currentOrder.shippingAddress.address}</p>
                  <p>{currentOrder.shippingAddress.city}, {currentOrder.shippingAddress.postalCode}</p>
                  <p className="text-neutral-400 font-mono pt-1">Phone: {currentOrder.shippingAddress.phone}</p>
                </div>
              </div>

              {/* Status Timeline History */}
              <div className="bg-neutral-900/90 border border-neutral-800 rounded-xl p-5 space-y-3">
                <h4 className="text-xs font-mono font-semibold text-neutral-300 uppercase tracking-wider">
                  Event Timeline
                </h4>
                <div className="space-y-3">
                  {currentOrder.statusHistory.map((history, idx) => (
                    <div key={idx} className="flex gap-2.5 text-xs">
                      <div className="w-2 h-2 rounded-full bg-cyan-400 mt-1 shrink-0" />
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-white">{history.status}</span>
                          <span className="text-[10px] text-neutral-500 font-mono">{history.timestamp}</span>
                        </div>
                        <p className="text-[11px] text-neutral-400 mt-0.5">{history.note}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Admin update helper banner */}
              <div className="p-3 bg-neutral-950 rounded-xl border border-neutral-800 text-xs flex items-center justify-between">
                <span className="text-neutral-400">Store Administrator Portal</span>
                <button
                  onClick={() => {
                    setIsAdminMode(true);
                    setActiveTab('admin');
                  }}
                  className="text-amber-400 hover:text-amber-300 font-medium flex items-center gap-1 cursor-pointer"
                >
                  <span>Admin Controls</span>
                  <ExternalLink className="w-3 h-3" />
                </button>
              </div>
            </div>

          </div>
        </div>
      ) : (
        <div className="p-12 text-center rounded-2xl bg-neutral-900 border border-neutral-800">
          <AlertCircle className="w-10 h-10 text-neutral-500 mx-auto mb-3" />
          <h3 className="text-base font-semibold text-white mb-1">
            Order not found
          </h3>
          <p className="text-xs text-neutral-400 max-w-sm mx-auto mb-4">
            Could not find an order matching "{searchInput}". Please double check your order reference.
          </p>
          <button
            onClick={() => {
              if (availableOrders[0]) setActiveTrackingOrderId(availableOrders[0].id);
            }}
            className="px-4 py-2 bg-neutral-800 hover:bg-neutral-700 text-white font-medium text-xs rounded-lg transition-colors cursor-pointer"
          >
            Load Recent Order
          </button>
        </div>
      )}
    </div>
  );
};
