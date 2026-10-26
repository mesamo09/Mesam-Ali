import React, { useState } from 'react';
import { useStore } from '../context/StoreContext';
import { ShippingAddress, PaymentMethod } from '../types';
import { PAKISTAN_PAYMENT_CONFIG } from '../lib/supabase';
import { 
  X, 
  CreditCard, 
  Banknote, 
  Building2, 
  ShieldCheck, 
  CheckCircle2, 
  ArrowRight, 
  Copy,
  Check,
  Smartphone,
  Info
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
    fullName: currentUser?.name || 'Mesam Ali',
    email: currentUser?.email || 'mesamali159@gmail.com',
    phone: currentUser?.phone || '+92 300 1234567',
    address: currentUser?.address || 'House #42, IT Campus Boulevard, BUITEMS City',
    city: currentUser?.city || 'Quetta',
    postalCode: currentUser?.postalCode || '87300',
    notes: 'Please call before delivery.'
  });

  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('Cash on Delivery (COD)');
  const [transactionRef, setTransactionRef] = useState('');
  const [senderAccount, setSenderAccount] = useState('');
  const [copiedField, setCopiedField] = useState<string | null>(null);

  // Card fields
  const [cardNumber, setCardNumber] = useState('');
  const [cardExpiry, setCardExpiry] = useState('');
  const [cardCvv, setCardCvv] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!isCheckoutModalOpen) return null;

  const uniqueVendors = Array.from(new Set(cart.map(i => i.product.sellerId || 'seller-mesam-direct')));
  // User Confirmed Decision: Per-seller shipping fee for each dispatched parcel (Rs. 250 per parcel)
  const perSellerShipping = 250;
  const shippingFee = cart.length === 0 ? 0 : uniqueVendors.length * perSellerShipping;
  const grandTotal = cartTotal + shippingFee;

  const copyToClipboard = (text: string, label: string) => {
    navigator.clipboard.writeText(text);
    setCopiedField(label);
    setTimeout(() => setCopiedField(null), 2000);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!address.fullName || !address.phone || !address.address || !address.city) {
      alert('Please fill out all required shipping fields.');
      return;
    }

    setIsSubmitting(true);
    try {
      await placeOrder(address, paymentMethod, 0, {
        transactionReference: transactionRef.trim(),
        senderAccount: senderAccount.trim()
      });
    } catch (err) {
      console.error(err);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/85 backdrop-blur-sm overflow-y-auto">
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
              <span>CHECKOUT & DISPATCH</span>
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

        <form onSubmit={handleSubmit} className="p-4 sm:p-6 space-y-6 max-h-[85vh] overflow-y-auto">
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
                  placeholder="0300 1234567"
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

          {/* Step 2: Pakistan Payment Methods */}
          <div className="space-y-3 pt-2 border-t border-neutral-800">
            <h3 className="text-xs font-mono font-semibold text-neutral-300 uppercase tracking-wider flex items-center justify-between">
              <span>2. Select Payment Method</span>
              <span className="text-[10px] text-cyan-400 font-mono normal-case">Meezan Bank, JazzCash, Easypaisa, COD</span>
            </h3>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {/* COD */}
              <label 
                className={`p-3 rounded-xl border flex flex-col justify-between cursor-pointer transition-all ${
                  paymentMethod === 'Cash on Delivery (COD)'
                    ? 'border-cyan-500 bg-cyan-950/25 text-white'
                    : 'border-neutral-800 bg-neutral-950/60 text-neutral-400 hover:border-neutral-700'
                }`}
              >
                <div className="flex items-center justify-between mb-1.5">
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
                  <div className="text-[10px] text-neutral-400">Pay cash upon arrival</div>
                </div>
              </label>

              {/* Meezan Bank */}
              <label 
                className={`p-3 rounded-xl border flex flex-col justify-between cursor-pointer transition-all ${
                  paymentMethod === 'Meezan Bank Transfer'
                    ? 'border-cyan-500 bg-cyan-950/25 text-white'
                    : 'border-neutral-800 bg-neutral-950/60 text-neutral-400 hover:border-neutral-700'
                }`}
              >
                <div className="flex items-center justify-between mb-1.5">
                  <Building2 className="w-4 h-4 text-emerald-400" />
                  <input
                    type="radio"
                    name="payment"
                    checked={paymentMethod === 'Meezan Bank Transfer'}
                    onChange={() => setPaymentMethod('Meezan Bank Transfer')}
                    className="text-cyan-500"
                  />
                </div>
                <div>
                  <div className="text-xs font-bold text-white">Meezan Bank</div>
                  <div className="text-[10px] text-neutral-400">IBFT / Raast / Online</div>
                </div>
              </label>

              {/* JazzCash */}
              <label 
                className={`p-3 rounded-xl border flex flex-col justify-between cursor-pointer transition-all ${
                  paymentMethod === 'JazzCash'
                    ? 'border-cyan-500 bg-cyan-950/25 text-white'
                    : 'border-neutral-800 bg-neutral-950/60 text-neutral-400 hover:border-neutral-700'
                }`}
              >
                <div className="flex items-center justify-between mb-1.5">
                  <Smartphone className="w-4 h-4 text-amber-400" />
                  <input
                    type="radio"
                    name="payment"
                    checked={paymentMethod === 'JazzCash'}
                    onChange={() => setPaymentMethod('JazzCash')}
                    className="text-cyan-500"
                  />
                </div>
                <div>
                  <div className="text-xs font-bold text-white">JazzCash</div>
                  <div className="text-[10px] text-neutral-400">Mobile Wallet / Till ID</div>
                </div>
              </label>

              {/* Easypaisa */}
              <label 
                className={`p-3 rounded-xl border flex flex-col justify-between cursor-pointer transition-all ${
                  paymentMethod === 'Easypaisa'
                    ? 'border-cyan-500 bg-cyan-950/25 text-white'
                    : 'border-neutral-800 bg-neutral-950/60 text-neutral-400 hover:border-neutral-700'
                }`}
              >
                <div className="flex items-center justify-between mb-1.5">
                  <Smartphone className="w-4 h-4 text-emerald-400" />
                  <input
                    type="radio"
                    name="payment"
                    checked={paymentMethod === 'Easypaisa'}
                    onChange={() => setPaymentMethod('Easypaisa')}
                    className="text-cyan-500"
                  />
                </div>
                <div>
                  <div className="text-xs font-bold text-white">Easypaisa</div>
                  <div className="text-[10px] text-neutral-400">App / *786# Direct</div>
                </div>
              </label>

              {/* Card */}
              <label 
                className={`p-3 rounded-xl border flex flex-col justify-between cursor-pointer transition-all ${
                  paymentMethod === 'Debit / Credit Card'
                    ? 'border-cyan-500 bg-cyan-950/25 text-white'
                    : 'border-neutral-800 bg-neutral-950/60 text-neutral-400 hover:border-neutral-700'
                }`}
              >
                <div className="flex items-center justify-between mb-1.5">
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
                  <div className="text-[10px] text-neutral-400">Visa, Mastercard, PayPak</div>
                </div>
              </label>
            </div>

            {/* Meezan Bank Account Instruction Panel */}
            {paymentMethod === 'Meezan Bank Transfer' && (
              <div className="p-4 bg-neutral-950 rounded-xl border border-emerald-900/50 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-emerald-400 uppercase tracking-wider font-mono">
                    {PAKISTAN_PAYMENT_CONFIG.meezanBank.bankName}
                  </span>
                  <span className="text-[11px] text-neutral-400 font-mono">
                    Amount: <strong className="text-white">${grandTotal.toFixed(2)}</strong>
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                  <div className="bg-neutral-900 p-2.5 rounded-lg border border-neutral-800 flex justify-between items-center">
                    <div>
                      <span className="text-[10px] text-neutral-500 uppercase block font-mono">Account Title</span>
                      <span className="font-semibold text-white">{PAKISTAN_PAYMENT_CONFIG.meezanBank.accountTitle}</span>
                    </div>
                  </div>

                  <div className="bg-neutral-900 p-2.5 rounded-lg border border-neutral-800 flex justify-between items-center">
                    <div>
                      <span className="text-[10px] text-neutral-500 uppercase block font-mono">Account Number</span>
                      <span className="font-mono text-cyan-400 font-bold">{PAKISTAN_PAYMENT_CONFIG.meezanBank.accountNumber}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => copyToClipboard(PAKISTAN_PAYMENT_CONFIG.meezanBank.accountNumber, 'acc')}
                      className="p-1 hover:bg-neutral-800 rounded text-neutral-400 hover:text-white"
                      title="Copy account number"
                    >
                      {copiedField === 'acc' ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                    </button>
                  </div>

                  <div className="bg-neutral-900 p-2.5 rounded-lg border border-neutral-800 flex justify-between items-center sm:col-span-2">
                    <div>
                      <span className="text-[10px] text-neutral-500 uppercase block font-mono">IBAN (1Link Raast / Any Bank)</span>
                      <span className="font-mono text-white text-xs">{PAKISTAN_PAYMENT_CONFIG.meezanBank.iban}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => copyToClipboard(PAKISTAN_PAYMENT_CONFIG.meezanBank.iban, 'iban')}
                      className="p-1 hover:bg-neutral-800 rounded text-neutral-400 hover:text-white"
                      title="Copy IBAN"
                    >
                      {copiedField === 'iban' ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                    </button>
                  </div>
                </div>

                {/* Transaction Reference input */}
                <div className="pt-2 border-t border-neutral-850 space-y-2">
                  <div>
                    <label className="block text-[11px] font-medium text-neutral-300 mb-1">
                      Bank Transaction ID / Reference (TRX ID)
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. 84920194812"
                      value={transactionRef}
                      onChange={(e) => setTransactionRef(e.target.value)}
                      className="w-full bg-neutral-900 border border-neutral-700 rounded-lg px-3 py-2 text-xs text-white font-mono placeholder-neutral-500 focus:outline-none focus:border-emerald-500"
                    />
                  </div>
                  <p className="text-[11px] text-neutral-400 flex items-start gap-1.5">
                    <Info className="w-3.5 h-3.5 text-cyan-400 shrink-0 mt-0.5" />
                    <span>You can submit your TRX ID right now or submit it later from the Track Order portal. Payment status remains "Pending Verification" until verified by our accountant.</span>
                  </p>
                </div>
              </div>
            )}

            {/* JazzCash Panel */}
            {paymentMethod === 'JazzCash' && (
              <div className="p-4 bg-neutral-950 rounded-xl border border-amber-900/50 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-amber-400 uppercase tracking-wider font-mono">
                    JazzCash Mobile Account / Till Payment
                  </span>
                  <span className="text-[11px] text-neutral-400 font-mono">
                    Amount: <strong className="text-white">${grandTotal.toFixed(2)}</strong>
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                  <div className="bg-neutral-900 p-2.5 rounded-lg border border-neutral-800 flex justify-between items-center">
                    <div>
                      <span className="text-[10px] text-neutral-500 uppercase block font-mono">Account Title</span>
                      <span className="font-semibold text-white">{PAKISTAN_PAYMENT_CONFIG.jazzCash.accountTitle}</span>
                    </div>
                  </div>

                  <div className="bg-neutral-900 p-2.5 rounded-lg border border-neutral-800 flex justify-between items-center">
                    <div>
                      <span className="text-[10px] text-neutral-500 uppercase block font-mono">JazzCash Mobile Number</span>
                      <span className="font-mono text-amber-400 font-bold">{PAKISTAN_PAYMENT_CONFIG.jazzCash.mobileNumber}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => copyToClipboard(PAKISTAN_PAYMENT_CONFIG.jazzCash.mobileNumber, 'jc')}
                      className="p-1 hover:bg-neutral-800 rounded text-neutral-400 hover:text-white"
                    >
                      {copiedField === 'jc' ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                    </button>
                  </div>
                </div>

                {/* TRX ID input */}
                <div className="pt-2 border-t border-neutral-850 space-y-2">
                  <div>
                    <label className="block text-[11px] font-medium text-neutral-300 mb-1">
                      JazzCash Transaction Reference (TID / TRX ID)
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. 02938192841"
                      value={transactionRef}
                      onChange={(e) => setTransactionRef(e.target.value)}
                      className="w-full bg-neutral-900 border border-neutral-700 rounded-lg px-3 py-2 text-xs text-white font-mono placeholder-neutral-500 focus:outline-none focus:border-amber-500"
                    />
                  </div>
                  <p className="text-[11px] text-neutral-400">
                    Payment status is kept as "Pending Verification" until verified in our JazzCash merchant ledger.
                  </p>
                </div>
              </div>
            )}

            {/* Easypaisa Panel */}
            {paymentMethod === 'Easypaisa' && (
              <div className="p-4 bg-neutral-950 rounded-xl border border-emerald-900/50 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-emerald-400 uppercase tracking-wider font-mono">
                    Easypaisa Mobile Transfer
                  </span>
                  <span className="text-[11px] text-neutral-400 font-mono">
                    Amount: <strong className="text-white">${grandTotal.toFixed(2)}</strong>
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                  <div className="bg-neutral-900 p-2.5 rounded-lg border border-neutral-800 flex justify-between items-center">
                    <div>
                      <span className="text-[10px] text-neutral-500 uppercase block font-mono">Account Title</span>
                      <span className="font-semibold text-white">{PAKISTAN_PAYMENT_CONFIG.easypaisa.accountTitle}</span>
                    </div>
                  </div>

                  <div className="bg-neutral-900 p-2.5 rounded-lg border border-neutral-800 flex justify-between items-center">
                    <div>
                      <span className="text-[10px] text-neutral-500 uppercase block font-mono">Easypaisa Mobile Number</span>
                      <span className="font-mono text-emerald-400 font-bold">{PAKISTAN_PAYMENT_CONFIG.easypaisa.mobileNumber}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => copyToClipboard(PAKISTAN_PAYMENT_CONFIG.easypaisa.mobileNumber, 'ep')}
                      className="p-1 hover:bg-neutral-800 rounded text-neutral-400 hover:text-white"
                    >
                      {copiedField === 'ep' ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                    </button>
                  </div>
                </div>

                {/* TRX ID input */}
                <div className="pt-2 border-t border-neutral-850 space-y-2">
                  <div>
                    <label className="block text-[11px] font-medium text-neutral-300 mb-1">
                      Easypaisa Transaction ID (TRX ID)
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. 19283748291"
                      value={transactionRef}
                      onChange={(e) => setTransactionRef(e.target.value)}
                      className="w-full bg-neutral-900 border border-neutral-700 rounded-lg px-3 py-2 text-xs text-white font-mono placeholder-neutral-500 focus:outline-none focus:border-emerald-500"
                    />
                  </div>
                  <p className="text-[11px] text-neutral-400">
                    Enter the 11-digit TRX ID received in your Easypaisa confirmation SMS.
                  </p>
                </div>
              </div>
            )}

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
              <span>Items Total ({cart.reduce((s, i) => s + i.quantity, 0)} items)</span>
              <span className="font-mono text-white tabular-nums">${cartTotal.toFixed(2)}</span>
            </div>
            <div className="flex justify-between text-neutral-400">
              <span>Courier Delivery Charges ({uniqueVendors.length} {uniqueVendors.length === 1 ? 'vendor parcel' : 'vendor parcels'})</span>
              <span className="font-mono text-white tabular-nums">
                ${shippingFee.toFixed(2)}
              </span>
            </div>
            <div className="flex justify-between text-sm font-bold text-white pt-2 border-t border-neutral-800">
              <span>Grand Total</span>
              <span className="font-mono text-cyan-400 text-lg tabular-nums">
                ${grandTotal.toFixed(2)}
              </span>
            </div>
            <p className="text-[10px] text-neutral-500 pt-1">
              Multi-vendor guarantee: Each seller fulfills directly from their city hub with a 7-day return inspection window.
            </p>
          </div>

          <button
            type="submit"
            disabled={isSubmitting || cart.length === 0}
            className="w-full py-3 bg-cyan-500 hover:bg-cyan-400 disabled:opacity-50 text-neutral-950 font-bold text-sm rounded-lg transition-all flex items-center justify-center gap-2 cursor-pointer shadow-lg shadow-cyan-950/50"
          >
            {isSubmitting ? (
              <span>Saving Order to Database...</span>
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
