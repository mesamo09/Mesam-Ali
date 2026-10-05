import React, { useState } from 'react';
import { useStore } from '../context/StoreContext';
import { ShippingAddress, PaymentMethod } from '../types';
import { 
  X, 
  CreditCard, 
  Banknote, 
  Building2, 
  ShieldCheck, 
  CheckCircle2, 
  ArrowRight, 
  Truck 
} from 'lucide-react';

export const CheckoutModal: React.FC = () => {
  const { 
    isCheckoutModalOpen, 
    setIsCheckoutModalOpen, 
    cart, 
    cartTotal, 
    currentUser, 
    placeOrder 
  } = useStore();

  const [address, setAddress] = useState<ShippingAddress>({
    fullName: currentUser.name || 'Mesam Ali',
    email: currentUser.email || 'mesamali159@gmail.com',
    phone: currentUser.phone || '+92 300 1234567',
    address: currentUser.address || 'House #42, IT Campus Boulevard, BUITEMS City',
    city: currentUser.city || 'Quetta',
    postalCode: '87300',
    notes: 'Please call before delivery.'
  });

  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('Cash on Delivery (COD)');
  const [cardNumber, setCardNumber] = useState('');
  const [cardExpiry, setCardExpiry] = useState('');
  const [cardCvv, setCardCvv] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!isCheckoutModalOpen) return null;

  const shippingFee = cartTotal > 99 ? 0 : 9.99;
  const grandTotal = cartTotal + shippingFee;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!address.fullName || !address.phone || !address.address || !address.city) {
      alert('Please fill out all required shipping fields.');
      return;
    }

    setIsSubmitting(true);
    setTimeout(() => {
      placeOrder(address, paymentMethod, 0);
      setIsSubmitting(false);
    }, 700);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm overflow-y-auto">
      <div 
        className="relative w-full max-w-2xl bg-neutral-900 border border-neutral-800 rounded-2xl overflow-hidden shadow-2xl my-6"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="p-4 sm:p-5 border-b border-neutral-800 flex items-center justify-between bg-neutral-950">
          <div>
            <div className="flex items-center gap-2 text-xs font-mono text-cyan-400">
              <span>MESAM ENTERPRISES</span>
              <span aria-hidden="true">·</span>
              <span>SECURE CHECKOUT</span>
            </div>
            <h2 className="text-lg font-bold text-white">Shipping & Payment Confirmation</h2>
          </div>
          <button
            onClick={() => setIsCheckoutModalOpen(false)}
            className="p-1.5 text-neutral-400 hover:text-white rounded-lg hover:bg-neutral-800 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-4 sm:p-6 space-y-6">
          {/* Step 1: Customer & Shipping Details */}
          <div className="space-y-3">
            <h3 className="text-xs font-mono font-semibold text-neutral-300 uppercase tracking-wider flex items-center gap-1.5">
              <span>1. Customer & Delivery Address</span>
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-medium text-neutral-400 mb-1">
                  Full Name *
                </label>
                <input
                  type="text"
                  required
                  value={address.fullName}
                  onChange={(e) => setAddress({ ...address, fullName: e.target.value })}
                  className="w-full bg-neutral-950 border border-neutral-700 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-cyan-500"
                />
              </div>

              <div>
                <label className="block text-[11px] font-medium text-neutral-400 mb-1">
                  Phone Number *
                </label>
                <input
                  type="tel"
                  required
                  value={address.phone}
                  onChange={(e) => setAddress({ ...address, phone: e.target.value })}
                  className="w-full bg-neutral-950 border border-neutral-700 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-cyan-500"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-[11px] font-medium text-neutral-400 mb-1">
                  Email Address *
                </label>
                <input
                  type="email"
                  required
                  value={address.email}
                  onChange={(e) => setAddress({ ...address, email: e.target.value })}
                  className="w-full bg-neutral-950 border border-neutral-700 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-cyan-500"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-[11px] font-medium text-neutral-400 mb-1">
                  Street Address / House / Flat *
                </label>
                <input
                  type="text"
                  required
                  value={address.address}
                  onChange={(e) => setAddress({ ...address, address: e.target.value })}
                  className="w-full bg-neutral-950 border border-neutral-700 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-cyan-500"
                />
              </div>

              <div>
                <label className="block text-[11px] font-medium text-neutral-400 mb-1">
                  City *
                </label>
                <input
                  type="text"
                  required
                  value={address.city}
                  onChange={(e) => setAddress({ ...address, city: e.target.value })}
                  className="w-full bg-neutral-950 border border-neutral-700 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-cyan-500"
                />
              </div>

              <div>
                <label className="block text-[11px] font-medium text-neutral-400 mb-1">
                  Postal Code
                </label>
                <input
                  type="text"
                  value={address.postalCode}
                  onChange={(e) => setAddress({ ...address, postalCode: e.target.value })}
                  className="w-full bg-neutral-950 border border-neutral-700 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-cyan-500"
                />
              </div>
            </div>
          </div>

          {/* Step 2: Payment Method */}
          <div className="space-y-3 pt-2 border-t border-neutral-800">
            <h3 className="text-xs font-mono font-semibold text-neutral-300 uppercase tracking-wider">
              2. Select Payment Method (PRD Section 14)
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              {/* COD */}
              <label 
                className={`p-3 rounded-xl border flex flex-col justify-between cursor-pointer transition-all ${
                  paymentMethod === 'Cash on Delivery (COD)'
                    ? 'border-cyan-500 bg-cyan-950/20 text-white'
                    : 'border-neutral-800 bg-neutral-950/60 text-neutral-400 hover:border-neutral-700'
                }`}
              >
                <div className="flex items-center justify-between mb-2">
                  <Banknote className="w-4 h-4 text-cyan-400" />
                  <input
                    type="radio"
                    name="payment"
                    checked={paymentMethod === 'Cash on Delivery (COD)'}
                    onChange={() => setPaymentMethod('Cash on Delivery (COD)')}
                    className="text-cyan-500"
                  />
                </div>
                <div>
                  <div className="text-xs font-bold text-white">Cash on Delivery</div>
                  <div className="text-[10px] text-neutral-400 mt-0.5">Pay upon parcel arrival</div>
                </div>
              </label>

              {/* Card */}
              <label 
                className={`p-3 rounded-xl border flex flex-col justify-between cursor-pointer transition-all ${
                  paymentMethod === 'Debit / Credit Card'
                    ? 'border-cyan-500 bg-cyan-950/20 text-white'
                    : 'border-neutral-800 bg-neutral-950/60 text-neutral-400 hover:border-neutral-700'
                }`}
              >
                <div className="flex items-center justify-between mb-2">
                  <CreditCard className="w-4 h-4 text-cyan-400" />
                  <input
                    type="radio"
                    name="payment"
                    checked={paymentMethod === 'Debit / Credit Card'}
                    onChange={() => setPaymentMethod('Debit / Credit Card')}
                    className="text-cyan-500"
                  />
                </div>
                <div>
                  <div className="text-xs font-bold text-white">Card Payment</div>
                  <div className="text-[10px] text-neutral-400 mt-0.5">Visa, Mastercard, PayPak</div>
                </div>
              </label>

              {/* Bank Transfer */}
              <label 
                className={`p-3 rounded-xl border flex flex-col justify-between cursor-pointer transition-all ${
                  paymentMethod === 'Direct Bank / Digital Transfer'
                    ? 'border-cyan-500 bg-cyan-950/20 text-white'
                    : 'border-neutral-800 bg-neutral-950/60 text-neutral-400 hover:border-neutral-700'
                }`}
              >
                <div className="flex items-center justify-between mb-2">
                  <Building2 className="w-4 h-4 text-cyan-400" />
                  <input
                    type="radio"
                    name="payment"
                    checked={paymentMethod === 'Direct Bank / Digital Transfer'}
                    onChange={() => setPaymentMethod('Direct Bank / Digital Transfer')}
                    className="text-cyan-500"
                  />
                </div>
                <div>
                  <div className="text-xs font-bold text-white">Bank / JazzCash</div>
                  <div className="text-[10px] text-neutral-400 mt-0.5">Direct IBFT or Mobile Wallet</div>
                </div>
              </label>
            </div>

            {/* Optional Card inputs */}
            {paymentMethod === 'Debit / Credit Card' && (
              <div className="p-3 bg-neutral-950 rounded-xl border border-neutral-800 space-y-2.5">
                <div>
                  <label className="block text-[10px] uppercase font-mono text-neutral-400 mb-1">Card Number</label>
                  <input
                    type="text"
                    placeholder="4123 •••• •••• 9921"
                    value={cardNumber}
                    onChange={(e) => setCardNumber(e.target.value)}
                    className="w-full bg-neutral-900 border border-neutral-700 rounded px-2.5 py-1.5 text-xs text-white font-mono"
                  />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-[10px] uppercase font-mono text-neutral-400 mb-1">Expiry (MM/YY)</label>
                    <input
                      type="text"
                      placeholder="12/28"
                      value={cardExpiry}
                      onChange={(e) => setCardExpiry(e.target.value)}
                      className="w-full bg-neutral-900 border border-neutral-700 rounded px-2.5 py-1.5 text-xs text-white font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] uppercase font-mono text-neutral-400 mb-1">CVV</label>
                    <input
                      type="password"
                      maxLength={4}
                      placeholder="•••"
                      value={cardCvv}
                      onChange={(e) => setCardCvv(e.target.value)}
                      className="w-full bg-neutral-900 border border-neutral-700 rounded px-2.5 py-1.5 text-xs text-white font-mono"
                    />
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Order Summary & Submit */}
          <div className="p-4 bg-neutral-950 rounded-xl border border-neutral-800 space-y-2 text-xs">
            <div className="flex justify-between text-neutral-400">
              <span>Items Total ({cart.reduce((s, i) => s + i.quantity, 0)})</span>
              <span className="font-mono text-white tabular-nums">${cartTotal.toFixed(2)}</span>
            </div>
            <div className="flex justify-between text-neutral-400">
              <span>Shipping Fee</span>
              <span className="font-mono text-white tabular-nums">
                {shippingFee === 0 ? <span className="text-emerald-400 font-semibold">FREE</span> : `$${shippingFee.toFixed(2)}`}
              </span>
            </div>
            <div className="flex justify-between text-sm font-bold text-white pt-2 border-t border-neutral-800">
              <span>Grand Total</span>
              <span className="font-mono text-cyan-400 text-lg tabular-nums">
                ${grandTotal.toFixed(2)}
              </span>
            </div>
          </div>

          <button
            type="submit"
            disabled={isSubmitting || cart.length === 0}
            className="w-full py-3 bg-cyan-500 hover:bg-cyan-400 disabled:opacity-50 text-neutral-950 font-bold text-sm rounded-lg transition-all flex items-center justify-center gap-2 cursor-pointer shadow-lg shadow-cyan-950/50"
          >
            {isSubmitting ? (
              <span>Generating Order & Dispatch Ticket...</span>
            ) : (
              <>
                <ShieldCheck className="w-4 h-4" />
                <span>Confirm & Place Order (${grandTotal.toFixed(2)})</span>
                <ArrowRight className="w-4 h-4" />
              </>
            )}
          </button>
        </form>
      </div>
    </div>
  );
};
