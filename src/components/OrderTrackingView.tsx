import React, { useState, useEffect } from 'react';
import { useStore } from '../context/StoreContext';
import { DeliveryAssignment, OrderStatus } from '../types';
import { resolveImage, onImageErrorFallback } from '../assets/images';
import { LiveTrackingMap } from './LiveTrackingMap';
import { djangoApi } from '../lib/djangoApi';
import { createManagedTrackingSocket, SocketConnectionState } from '../lib/trackingSocket';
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
  ShieldCheck,
  CreditCard,
  Send,
  Check,
  Navigation,
  ExternalLink,
  Radio,
} from 'lucide-react';

const STATUS_STEPS: OrderStatus[] = ['Pending', 'Confirmed', 'Processing', 'Shipped', 'Delivered'];

export const OrderTrackingView: React.FC = () => {
  const {
    orders,
    activeTrackingOrderId,
    setActiveTrackingOrderId,
    trackOrderById,
    submitPaymentProof,
    mergeOrderDeliveryAssignments,
    currentUser
  } = useStore();

  const [searchInput, setSearchInput] = useState(activeTrackingOrderId || '');
  const [lookupError, setLookupError] = useState<string | null>(null);
  const [trxInput, setTrxInput] = useState('');
  const [senderAccountInput, setSenderAccountInput] = useState('');
  const [isSubmittingTrx, setIsSubmittingTrx] = useState(false);
  const [trxFeedback, setTrxFeedback] = useState<string | null>(null);
  const [liveAssignments, setLiveAssignments] = useState<DeliveryAssignment[]>([]);
  const [wsState, setWsState] = useState<SocketConnectionState>('closed');

  const availableOrders = orders.filter(o => {
    if (!currentUser || currentUser.isAdmin) return true;
    return o.userId === currentUser.id || o.shippingAddress.email === currentUser.email || o.userId.startsWith('guest-');
  });

  const currentOrder = activeTrackingOrderId
    ? orders.find(o => o.id.toLowerCase() === activeTrackingOrderId.toLowerCase())
    : (availableOrders[0] || orders[0]);

  const currentOrderId = currentOrder?.id || null;

  useEffect(() => {
    if (!currentOrderId) {
      setLiveAssignments([]);
      return;
    }

    let cancelled = false;
    setLiveAssignments(currentOrder?.deliveryAssignments || []);

    djangoApi.getOrderTracking(currentOrderId).then((res) => {
      if (!cancelled && res.ok && Array.isArray(res.data.assignments)) {
        setLiveAssignments(res.data.assignments);
        mergeOrderDeliveryAssignments(currentOrderId, res.data.assignments);
      }
    });

    const sock = createManagedTrackingSocket(`/ws/tracking/order/${encodeURIComponent(currentOrderId)}/`, {
      onStateChange: (state) => {
        if (!cancelled) setWsState(state);
      },
      onMessage: (msg) => {
        if (!cancelled && Array.isArray(msg?.assignments)) {
          setLiveAssignments(msg.assignments);
          mergeOrderDeliveryAssignments(currentOrderId, msg.assignments);
        }
      },
    });

    return () => {
      cancelled = true;
      sock.close();
    };
  }, [currentOrderId, mergeOrderDeliveryAssignments]);

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchInput.trim()) return;
    const clean = searchInput.trim().toUpperCase();
    setLookupError(null);
    setActiveTrackingOrderId(clean);
    const res = await trackOrderById(clean);
    if (res.error && !res.order) {
      setLookupError(res.error);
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
    } catch {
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
  const routeCompletionPct =
    currentOrder?.status === 'Cancelled'
      ? 0
      : currentStepIdx >= 0
      ? Math.max(12, Math.round((currentStepIdx / (STATUS_STEPS.length - 1)) * 100))
      : 12;

  const primaryDispatchHub = currentOrder?.sellerOrders?.[0]?.dispatchCity || 'Lahore Hub';
  const primaryCourier = currentOrder?.sellerOrders?.[0]?.courierName || 'TCS / Trax Courier';

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8 sm:py-12 bg-[#FFFFFF] text-[#0B0D0C]">
      {/* Title Header */}
      <div className="text-center max-w-xl mx-auto mb-8">
        <p className="text-xs font-mono font-semibold text-[#4A7700] tracking-wide uppercase mb-1">
          Mesam Enterprises Logistics
        </p>
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#0B0D0C] text-balance">
          Order & GPS Route Delivery Tracking
        </h1>
        <p className="text-xs sm:text-sm text-[#4E5550] mt-1.5">
          Monitor your car accessories parcels from seller dispatch directly to your delivery address.
        </p>
      </div>

      {/* Order Search Input */}
      <div className="bg-[#F3F5F2] border border-[#E3E7E0] rounded-xl p-4 mb-8">
        <form onSubmit={handleSearch} className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <label htmlFor="order-track-input" className="sr-only">Order ID</label>
            <Search className="w-4 h-4 text-[#5B635E] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              id="order-track-input"
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Enter Order ID (e.g. ME-8492, ME-7815, ME-9204)"
              className="w-full bg-[#FFFFFF] border border-[#D7DDD3] rounded-lg pl-10 pr-3 py-2.5 text-xs sm:text-sm text-[#0B0D0C] uppercase placeholder-[#7D8680] focus:outline-none focus:border-[#75B900] font-mono"
            />
          </div>
          <button
            type="submit"
            className="px-6 py-2.5 bg-[#75B900] hover:bg-[#66A300] text-[#0B0D0C] font-bold text-xs sm:text-sm rounded-lg transition-colors cursor-pointer whitespace-nowrap"
          >
            Track Shipment
          </button>
        </form>

        {/* Quick Recent Order Chips */}
        <div className="flex flex-wrap items-center gap-2 mt-3 pt-3 border-t border-[#E3E7E0] text-xs">
          <span className="text-[#5B635E] text-xs font-medium">Recent Orders:</span>
          {availableOrders.slice(0, 4).map(o => (
            <button
              key={o.id}
              type="button"
              onClick={() => {
                setSearchInput(o.id);
                setLookupError(null);
                setActiveTrackingOrderId(o.id);
              }}
              className={`px-2.5 py-1 rounded text-xs font-mono transition-colors cursor-pointer ${
                currentOrder?.id === o.id
                  ? 'bg-[#0B0D0C] text-[#75B900] font-bold'
                  : 'bg-[#FFFFFF] text-[#373D39] hover:text-[#0B0D0C] border border-[#D7DDD3]'
              }`}
            >
              {o.id} · {o.status}
            </button>
          ))}
        </div>

        {lookupError && (
          <div className="mt-3 p-2.5 rounded-lg bg-rose-50 border border-rose-300 text-xs text-rose-800 flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{lookupError}</span>
          </div>
        )}
      </div>

      {currentOrder ? (
        <div className="space-y-6">
          {/* GPS Courier Route & Delivery Visualizer */}
          <div className="bg-[#0B0D0C] text-[#FFFFFF] rounded-2xl p-5 sm:p-6 border border-[#1E221F] space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[#1E221F]">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-lg bg-[#171A18] border border-[#2F3531] flex items-center justify-center text-[#75B900] shrink-0">
                  <Navigation className="w-4 h-4" />
                </div>
                <div>
                  <p className="text-[11px] font-mono text-[#75B900] uppercase tracking-wider">
                    Courier Route Dispatch
                  </p>
                  <h2 className="text-base font-bold text-[#FFFFFF]">
                    {primaryDispatchHub} → {currentOrder.shippingAddress.city}
                  </h2>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 text-xs font-mono">
                <span className="px-2.5 py-1 rounded bg-[#171A18] border border-[#2F3531] text-[#D5DBD2] flex items-center gap-1.5">
                  <Radio className={`w-3.5 h-3.5 ${wsState === 'connected' ? 'text-[#75B900]' : 'text-[#8B948D]'}`} />
                  <span>{wsState === 'connected' ? 'Live Feed Active' : 'Syncing'}</span>
                </span>
                <span className="px-2.5 py-1 rounded bg-[#171A18] border border-[#2F3531] text-[#D5DBD2]">
                  {primaryCourier}
                </span>
                <span className="px-2.5 py-1 rounded bg-[#75B900] text-[#0B0D0C] font-bold">
                  {currentOrder.trackingNumber || 'Pending Tracking'}
                </span>
              </div>
            </div>

            {/* Hybrid Delivery Live Assignments + Interactive Map */}
            {liveAssignments.length > 0 ? (
              <div className="space-y-5">
                {liveAssignments.map((assignment) => (
                  <div key={assignment.id} className="space-y-3 border-t border-[#1E221F] pt-4 first:border-t-0 first:pt-0">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="px-2 py-0.5 rounded bg-[#75B900] text-[#0B0D0C] font-mono font-bold uppercase text-[10px]">
                          {assignment.deliveryMode === 'own_rider' ? 'Mesam Rider' : 'Courier Shipment'}
                        </span>
                        <span className="font-semibold text-[#FFFFFF]">
                          {assignment.deliveryMode === 'own_rider'
                            ? assignment.rider
                              ? `${assignment.rider.name} (${assignment.rider.vehicleType.toUpperCase()})`
                              : 'Rider Assigned'
                            : assignment.courierTracking?.courierName || 'Courier Dispatch'}
                        </span>
                        {assignment.sellerOrderId && (
                          <span className="font-mono text-[#A3ACA6]">({assignment.sellerOrderId})</span>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-2 font-mono text-[11px]">
                        <span className="px-2 py-0.5 rounded bg-[#171A18] border border-[#2F3531] text-[#D5DBD2] uppercase">
                          {assignment.status.replace('_', ' ')}
                        </span>
                        {assignment.courierTracking?.trackingUrl && (
                          <a
                            href={assignment.courierTracking.trackingUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="px-2.5 py-1 rounded bg-[#171A18] hover:bg-[#232825] border border-[#75B900] text-[#75B900] inline-flex items-center gap-1"
                          >
                            <span>Courier Portal</span>
                            <ExternalLink className="w-3 h-3" />
                          </a>
                        )}
                      </div>
                    </div>

                    {assignment.courierTracking && (
                      <div className="p-3 rounded-xl bg-[#171A18] border border-[#2F3531] flex flex-wrap items-center justify-between gap-2 text-xs">
                        <div>
                          <span className="text-[#A3ACA6]">Tracking #: </span>
                          <span className="font-mono text-[#FFFFFF] font-semibold">
                            {assignment.courierTracking.trackingNumber}
                          </span>
                        </div>
                        <div className="text-[#D5DBD2]">
                          Checkpoint: <strong className="text-[#75B900]">{assignment.courierTracking.externalStatus || assignment.status}</strong>
                        </div>
                      </div>
                    )}

                    <LiveTrackingMap assignment={assignment} />
                  </div>
                ))}
              </div>
            ) : (
              <div className="relative py-2">
                <div className="grid grid-cols-3 gap-2 text-[11px] text-[#A3ACA6] mb-3">
                  <div>
                    <span className="block font-mono text-[#75B900] uppercase text-[10px]">Origin Hub</span>
                    <span className="font-semibold text-[#FFFFFF]">{primaryDispatchHub}</span>
                  </div>
                  <div className="text-center">
                    <span className="block font-mono text-[#75B900] uppercase text-[10px]">Corridor Stage</span>
                    <span className="font-semibold text-[#FFFFFF]">{currentOrder.status}</span>
                  </div>
                  <div className="text-right">
                    <span className="block font-mono text-[#75B900] uppercase text-[10px]">Destination</span>
                    <span className="font-semibold text-[#FFFFFF]">{currentOrder.shippingAddress.city}</span>
                  </div>
                </div>

                <div className="relative h-2.5 rounded-full bg-[#171A18] border border-[#2A2F2C] overflow-hidden">
                  <div
                    className="h-full bg-[#75B900] transition-all duration-500 rounded-full"
                    style={{ width: `${routeCompletionPct}%` }}
                  />
                </div>

                <div className="flex items-center justify-between text-[11px] text-[#A3ACA6] mt-3 font-mono">
                  <span>Awaiting rider or courier assignment</span>
                  <span className="text-[#75B900] font-semibold">ETA: {currentOrder.estimatedDelivery || '3-5 business days'}</span>
                </div>
              </div>
            )}
          </div>

          {/* Main Status Visualizer Card */}
          <div className="bg-[#FFFFFF] border border-[#E3E7E0] rounded-2xl p-5 sm:p-6 shadow-xs">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-5 border-b border-[#E3E7E0]">
              <div>
                <div className="flex flex-wrap items-center gap-2.5">
                  <h2 className="text-lg font-bold text-[#0B0D0C] font-mono">{currentOrder.id}</h2>
                  <span className={`px-2.5 py-0.5 rounded text-xs font-semibold ${
                    currentOrder.status === 'Delivered'
                      ? 'bg-[#75B900] text-[#0B0D0C]'
                      : currentOrder.status === 'Cancelled'
                      ? 'bg-rose-100 text-rose-800 border border-rose-300'
                      : 'bg-[#0B0D0C] text-[#FFFFFF]'
                  }`}>
                    {currentOrder.status}
                  </span>
                  <span className={`px-2.5 py-0.5 rounded text-xs font-mono ${
                    currentOrder.paymentStatus === 'Paid'
                      ? 'bg-[#F3F5F2] text-[#4A7700] border border-[#75B900]'
                      : 'bg-amber-50 text-amber-900 border border-amber-300'
                  }`}>
                    Payment: {currentOrder.paymentStatus}
                  </span>
                </div>
                <p className="text-xs text-[#5B635E] mt-1.5">
                  Placed on {new Date(currentOrder.createdAt).toLocaleDateString(undefined, { dateStyle: 'long' })}
                </p>
              </div>

              <div className="text-left sm:text-right font-mono">
                <span className="text-xs text-[#5B635E] block">Courier Tracking</span>
                <span className="text-xs text-[#4A7700] font-semibold">{currentOrder.trackingNumber || 'Pending Assignment'}</span>
              </div>
            </div>

            {/* 5-Step Progress Bar */}
            {currentOrder.status === 'Cancelled' ? (
              <div className="py-8 text-center text-rose-700 flex flex-col items-center gap-2">
                <AlertCircle className="w-8 h-8" />
                <span className="text-sm font-semibold">This order has been cancelled.</span>
              </div>
            ) : (
              <div className="py-7">
                <div className="relative">
                  <div className="absolute top-4 sm:top-5 left-0 right-0 h-1 bg-[#E3E7E0]" />
                  <div
                    className="absolute top-4 sm:top-5 left-0 h-1 bg-[#75B900] transition-all duration-500"
                    style={{
                      width: `${(currentStepIdx / (STATUS_STEPS.length - 1)) * 100}%`
                    }}
                  />

                  <div className="relative z-10 flex justify-between items-start gap-1">
                    {STATUS_STEPS.map((step, idx) => {
                      const isCompleted = idx <= currentStepIdx;
                      const isCurrent = idx === currentStepIdx;

                      return (
                        <div key={step} className="flex flex-col items-center flex-1 min-w-0">
                          <div
                            className={`w-8 h-8 sm:w-10 sm:h-10 rounded-full flex items-center justify-center transition-all ${
                              isCompleted
                                ? isCurrent
                                  ? 'bg-[#75B900] text-[#0B0D0C] ring-4 ring-[#75B900]/25 font-bold'
                                  : 'bg-[#0B0D0C] text-[#75B900]'
                                : 'bg-[#F3F5F2] text-[#6E7771] border border-[#D7DDD3]'
                            }`}
                          >
                            {step === 'Pending' && <Clock className="w-3.5 h-3.5 sm:w-4 sm:h-4" />}
                            {step === 'Confirmed' && <ShieldCheck className="w-3.5 h-3.5 sm:w-4 sm:h-4" />}
                            {step === 'Processing' && <Package className="w-3.5 h-3.5 sm:w-4 sm:h-4" />}
                            {step === 'Shipped' && <Truck className="w-3.5 h-3.5 sm:w-4 sm:h-4" />}
                            {step === 'Delivered' && <Home className="w-3.5 h-3.5 sm:w-4 sm:h-4" />}
                          </div>

                          <span className={`text-[10px] sm:text-xs font-medium mt-2 text-center truncate w-full ${
                            isCurrent
                              ? 'text-[#0B0D0C] font-bold'
                              : isCompleted
                              ? 'text-[#373D39]'
                              : 'text-[#7D8680]'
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

            {/* Estimated Delivery */}
            <div className="mt-2 p-3.5 bg-[#F3F5F2] rounded-xl border border-[#E3E7E0] flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="flex items-center gap-2 text-[#373D39]">
                <Calendar className="w-4 h-4 text-[#4A7700] shrink-0" />
                <span>
                  Estimated Delivery: <strong className="text-[#0B0D0C] font-mono">{currentOrder.estimatedDelivery || 'In 3-5 business days'}</strong>
                </span>
              </div>
              <span className="text-[#5B635E] text-xs font-medium">TCS / Trax Courier Logistics</span>
            </div>
          </div>

          {/* Pakistan Manual Payment Verification Panel */}
          {currentOrder.paymentMethod !== 'Cash on Delivery (COD)' && (
            <div className="bg-[#FFFFFF] border border-[#E3E7E0] rounded-2xl p-5 sm:p-6 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-[#E3E7E0]">
                <div>
                  <h3 className="text-xs font-mono font-semibold text-[#0B0D0C] uppercase tracking-wider flex items-center gap-2">
                    <CreditCard className="w-4 h-4 text-[#4A7700]" />
                    <span>Payment Verification ({currentOrder.paymentMethod})</span>
                  </h3>
                  <p className="text-xs text-[#4E5550] mt-0.5">
                    Bank and mobile wallet transfers are verified before dispatch.
                  </p>
                </div>

                <span className={`px-2.5 py-1 rounded text-xs font-mono font-bold self-start sm:self-auto ${
                  currentOrder.paymentStatus === 'Paid'
                    ? 'bg-[#75B900] text-[#0B0D0C]'
                    : currentOrder.paymentStatus === 'Failed'
                    ? 'bg-rose-100 text-rose-800 border border-rose-300'
                    : 'bg-amber-50 text-amber-900 border border-amber-300'
                }`}>
                  {currentOrder.paymentStatus}
                </span>
              </div>

              {currentOrder.paymentStatus === 'Paid' ? (
                <div className="p-3 rounded-xl bg-[#F3F5F2] border border-[#75B900] text-xs text-[#0B0D0C] flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 shrink-0 text-[#4A7700]" />
                  <span>
                    Payment verified. Reference: <strong className="font-mono">{currentOrder.paymentRecord?.transactionReference || 'VERIFIED'}</strong>.
                  </span>
                </div>
              ) : (
                <div className="space-y-3">
                  <div className="p-3 rounded-xl bg-[#F3F5F2] border border-[#E3E7E0] text-xs text-[#0B0D0C] flex items-start gap-2">
                    <Clock className="w-4 h-4 shrink-0 mt-0.5 text-[#4A7700]" />
                    <div>
                      <p className="font-semibold">Payment Verification In Progress</p>
                      <p className="text-[#4E5550] text-xs mt-0.5">
                        Submit your Transaction ID (TRX ID) from your bank app or JazzCash/Easypaisa SMS to confirm payment.
                      </p>
                    </div>
                  </div>

                  {currentOrder.paymentRecord?.transactionReference && (
                    <div className="p-3 bg-[#F3F5F2] rounded-xl border border-[#E3E7E0] text-xs flex justify-between items-center">
                      <div>
                        <span className="text-[10px] text-[#5B635E] uppercase font-mono block">Submitted TRX Reference</span>
                        <span className="font-mono text-[#0B0D0C] font-bold">{currentOrder.paymentRecord.transactionReference}</span>
                      </div>
                      <span className="text-xs text-[#4A7700] font-mono font-semibold">Under Review</span>
                    </div>
                  )}

                  {trxFeedback && (
                    <div className="p-2.5 rounded-lg bg-[#F3F5F2] border border-[#75B900] text-xs text-[#0B0D0C] flex items-center gap-2">
                      <Check className="w-4 h-4 text-[#4A7700]" />
                      <span>{trxFeedback}</span>
                    </div>
                  )}

                  <form onSubmit={handleSubmitTrx} className="grid grid-cols-1 sm:grid-cols-12 gap-3 pt-1">
                    <div className="sm:col-span-6">
                      <label htmlFor="trx-submit-id" className="block text-xs font-medium text-[#373D39] mb-1">
                        Transaction ID (TRX ID)
                      </label>
                      <input
                        id="trx-submit-id"
                        type="text"
                        required
                        value={trxInput}
                        onChange={(e) => setTrxInput(e.target.value)}
                        placeholder="e.g. 02938192841"
                        className="w-full bg-[#F3F5F2] border border-[#D7DDD3] rounded-lg px-3 py-2 text-xs text-[#0B0D0C] font-mono placeholder-[#7D8680] focus:outline-none focus:border-[#75B900] focus:bg-[#FFFFFF]"
                      />
                    </div>

                    <div className="sm:col-span-4">
                      <label htmlFor="trx-sender-acc" className="block text-xs font-medium text-[#373D39] mb-1">
                        Sender Mobile / Account
                      </label>
                      <input
                        id="trx-sender-acc"
                        type="text"
                        value={senderAccountInput}
                        onChange={(e) => setSenderAccountInput(e.target.value)}
                        placeholder="e.g. 0300 1234567"
                        className="w-full bg-[#F3F5F2] border border-[#D7DDD3] rounded-lg px-3 py-2 text-xs text-[#0B0D0C] font-mono placeholder-[#7D8680] focus:outline-none focus:border-[#75B900] focus:bg-[#FFFFFF]"
                      />
                    </div>

                    <div className="sm:col-span-2 flex items-end">
                      <button
                        type="submit"
                        disabled={isSubmittingTrx || !trxInput.trim()}
                        className="w-full py-2 px-3 bg-[#75B900] hover:bg-[#66A300] disabled:opacity-40 text-[#0B0D0C] font-bold text-xs rounded-lg transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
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
            <div className="bg-[#FFFFFF] border border-[#E3E7E0] rounded-xl p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-xs font-mono font-semibold text-[#0B0D0C] uppercase tracking-wider flex items-center gap-2">
                  <Truck className="w-4 h-4 text-[#4A7700]" />
                  <span>Seller Parcels ({currentOrder.sellerOrders.length})</span>
                </h3>
                <span className="text-xs text-[#5B635E]">
                  Direct dispatch from each seller hub
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {currentOrder.sellerOrders.map((so) => (
                  <div key={so.id} className="p-4 rounded-xl bg-[#F3F5F2] border border-[#E3E7E0] space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="text-xs font-mono text-[#4A7700] font-bold shrink-0">{so.id}</span>
                        <span className="text-xs font-semibold text-[#0B0D0C] truncate">{so.sellerStoreName}</span>
                      </div>
                      <span className={`px-2 py-0.5 rounded text-[11px] font-semibold capitalize shrink-0 ${
                        so.status === 'delivered' ? 'bg-[#75B900] text-[#0B0D0C]' :
                        so.status === 'shipped' ? 'bg-[#0B0D0C] text-[#FFFFFF]' :
                        'bg-[#FFFFFF] text-[#373D39] border border-[#D7DDD3]'
                      }`}>
                        {so.status}
                      </span>
                    </div>

                    <div className="text-xs text-[#4E5550] space-y-1">
                      <p>Dispatch Hub: <span className="text-[#0B0D0C] font-medium">{so.dispatchCity}</span></p>
                      <p>Courier: <span className="text-[#0B0D0C] font-medium">{so.courierName || 'Pending Courier Pickup'}</span></p>
                      {so.trackingNumber && (
                        <p className="font-mono text-[#0B0D0C] text-[11px] bg-[#FFFFFF] px-2 py-1 rounded border border-[#D7DDD3] inline-block mt-1">
                          Tracking: {so.trackingNumber}
                        </p>
                      )}
                    </div>

                    <div className="pt-2 border-t border-[#E3E7E0] text-xs text-[#4E5550] flex justify-between">
                      <span>{so.items.length} item(s)</span>
                      <span className="font-mono font-semibold text-[#0B0D0C] tabular-nums">${so.subtotalAmount.toFixed(2)}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Order Items & Delivery Destination */}
          <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
            <div className="md:col-span-7 bg-[#FFFFFF] border border-[#E3E7E0] rounded-xl p-5 space-y-4">
              <h3 className="text-xs font-mono font-semibold text-[#0B0D0C] uppercase tracking-wider">
                Order Items ({currentOrder.items.reduce((s, i) => s + i.quantity, 0)})
              </h3>

              <div className="divide-y divide-[#E9ECE7] space-y-3">
                {currentOrder.items.map((item, idx) => (
                  <div key={idx} className="pt-3 first:pt-0 flex items-center gap-3">
                    <img
                      src={resolveImage(item.productImage, item.productId)}
                      alt={item.productName}
                      onError={onImageErrorFallback}
                      className="w-14 h-14 rounded-lg object-cover bg-[#F3F5F2] border border-[#E3E7E0] shrink-0"
                      referrerPolicy="no-referrer"
                    />
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-semibold text-[#0B0D0C] truncate">
                        {item.productName}
                      </p>
                      <p className="text-xs text-[#5B635E] font-mono tabular-nums">
                        Qty: {item.quantity} · ${item.price.toFixed(2)} each
                      </p>
                    </div>
                    <span className="text-xs font-bold font-mono text-[#0B0D0C] tabular-nums">
                      ${(item.price * item.quantity).toFixed(2)}
                    </span>
                  </div>
                ))}
              </div>

              <div className="pt-3 border-t border-[#E3E7E0] space-y-1.5 text-xs">
                <div className="flex justify-between text-[#4E5550]">
                  <span>Payment Method</span>
                  <span className="text-[#0B0D0C] font-medium">{currentOrder.paymentMethod}</span>
                </div>
                <div className="flex justify-between text-[#4E5550]">
                  <span>Payment Status</span>
                  <span className="text-[#4A7700] font-semibold">{currentOrder.paymentStatus}</span>
                </div>
                <div className="flex justify-between text-sm font-bold text-[#0B0D0C] pt-2 border-t border-[#E3E7E0]">
                  <span>Total Amount</span>
                  <span className="font-mono text-[#0B0D0C] tabular-nums">${currentOrder.totalAmount.toFixed(2)}</span>
                </div>
              </div>
            </div>

            <div className="md:col-span-5 space-y-6">
              <div className="bg-[#F3F5F2] border border-[#E3E7E0] rounded-xl p-5 space-y-2">
                <h3 className="text-xs font-mono font-semibold text-[#0B0D0C] uppercase tracking-wider flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-[#4A7700]" />
                  <span>Delivery Address</span>
                </h3>
                <div className="text-xs text-[#373D39] space-y-0.5">
                  <p className="font-semibold text-[#0B0D0C]">{currentOrder.shippingAddress.fullName}</p>
                  <p>{currentOrder.shippingAddress.address}</p>
                  <p>{currentOrder.shippingAddress.city}, {currentOrder.shippingAddress.postalCode}</p>
                  <p className="text-[#5B635E] font-mono pt-1">Phone: {currentOrder.shippingAddress.phone}</p>
                </div>
              </div>

              <div className="bg-[#F3F5F2] border border-[#E3E7E0] rounded-xl p-5 space-y-3">
                <h3 className="text-xs font-mono font-semibold text-[#0B0D0C] uppercase tracking-wider">
                  Event Timeline
                </h3>
                <div className="space-y-3">
                  {currentOrder.statusHistory.map((history, idx) => (
                    <div key={idx} className="flex gap-2.5 text-xs">
                      <div className="w-2 h-2 rounded-full bg-[#75B900] mt-1.5 shrink-0" />
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-semibold text-[#0B0D0C]">{history.status}</span>
                          <span className="text-[11px] text-[#5B635E] font-mono">{history.timestamp}</span>
                        </div>
                        <p className="text-xs text-[#4E5550] mt-0.5">{history.note}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div className="p-10 sm:p-12 text-center rounded-2xl bg-[#F3F5F2] border border-[#E3E7E0]">
          <AlertCircle className="w-10 h-10 text-[#5B635E] mx-auto mb-3" />
          <h2 className="text-base font-semibold text-[#0B0D0C] mb-1">
            Order not found
          </h2>
          <p className="text-xs text-[#4E5550] max-w-sm mx-auto mb-4">
            Could not find an order matching "{activeTrackingOrderId || searchInput}". Please verify your Order ID and try again.
          </p>
          {availableOrders[0] && (
            <button
              type="button"
              onClick={() => {
                setSearchInput(availableOrders[0].id);
                setActiveTrackingOrderId(availableOrders[0].id);
              }}
              className="px-4 py-2 bg-[#0B0D0C] hover:bg-[#171A18] text-[#FFFFFF] font-medium text-xs rounded-lg transition-colors cursor-pointer"
            >
              Load Recent Order ({availableOrders[0].id})
            </button>
          )}
        </div>
      )}
    </div>
  );
};
