import React, { useState, useEffect } from 'react';
import { useStore } from '../context/StoreContext';
import { ShippingAddress, PaymentMethod } from '../types';
import {
  PAKISTAN_PAYMENT_CONFIG,
  PER_SELLER_SHIPPING_PKR,
  PER_SELLER_SHIPPING_USD,
  PKR_PER_USD
} from '../lib/supabase';
import {
  X,
  CreditCard,
  Banknote,
  Building2,
  ShieldCheck,
  ArrowRight,
  Copy,
  Check,
  Smartphone,
  Info,
  AlertCircle
} from 'lucide-react';

export const CheckoutModal: React.FC = () => {
  const {
    isCheckoutModalOpen,
    setIsCheckoutModalOpen,
    cart,
    cartTotal,
    appliedPromo,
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
  const [cardNumber, setCardNumber] = useState('');
  const [cardExpiry, setCardExpiry] = useState('');
  const [cardCvv, setCardCvv] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [validationError, setValidationError] = useState<string | null>(null);

  useEffect(() => {
    if (currentUser) {
      setAddress(prev => ({
        ...prev,
        fullName: currentUser.name || prev.fullName,
        email: currentUser.email || prev.email,
        phone: currentUser.phone || prev.phone,
        address: currentUser.address || prev.address,
        city: currentUser.city || prev.city,
        postalCode: currentUser.postalCode || prev.postalCode,
      }));
    }
  }, [currentUser, isCheckoutModalOpen]);

  useEffect(() => {
    if (!isCheckoutModalOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsCheckoutModalOpen(false);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isCheckoutModalOpen, setIsCheckoutModalOpen]);

  if (!isCheckoutModalOpen) return null;

  const uniqueVendors = Array.from(new Set(cart.map(i => i.product.sellerId || 'seller-mesam-direct')));
  const shippingFeePKR = cart.length === 0 ? 0 : uniqueVendors.length * PER_SELLER_SHIPPING_PKR;
  const shippingFeeUSD = cart.length === 0 ? 0 : Number((uniqueVendors.length * PER_SELLER_SHIPPING_USD).toFixed(2));
  const discountAmount = appliedPromo
    ? appliedPromo.code === 'BUITEMS15'
      ? Number((cartTotal * 0.15).toFixed(2))
      : appliedPromo.code === 'MESAM10'
      ? Math.min(10, cartTotal)
      : appliedPromo.code === 'AUTO5'
      ? Number((cartTotal * 0.05).toFixed(2))
      : Math.min(appliedPromo.discount, cartTotal)
    : 0;
  const grandTotal = Math.max(0, cartTotal + shippingFeeUSD - discountAmount);
  const grandTotalPKR = Math.round(grandTotal * PKR_PER_USD);

  const copyToClipboard = (text: string, label: string) => {
    navigator.clipboard.writeText(text);
    setCopiedField(label);
    setTimeout(() => setCopiedField(null), 2000);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setValidationError(null);

    if (!address.fullName.trim() || !address.phone.trim() || !address.address.trim() || !address.city.trim()) {
      setValidationError('Please complete all required customer and delivery address fields.');
      return;
    }

    setIsSubmitting(true);
    try {
      await placeOrder(address, paymentMethod, discountAmount, {
        transactionReference: transactionRef.trim(),
        senderAccount: senderAccount.trim()
      });
    } catch (err) {
      console.error(err);
      setValidationError(err instanceof Error && err.message ? err.message : 'Unable to save your order right now. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="checkout-modal-title"
      onClick={() => setIsCheckoutModalOpen(false)}
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-[#0B0D0C]/75 backdrop-blur-sm overflow-y-auto"
    >
      <div
        className="relative w-full max-w-2xl bg-[#FFFFFF] text-[#0B0D0C] border border-[#E3E7E0] rounded-2xl overflow-hidden shadow-2xl my-4"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="p-4 sm:p-5 bg-[#0B0D0C] text-[#FFFFFF] flex items-center justify-between">
          <div>
            <p className="text-xs font-mono text-[#75B900]">
              Mesam Enterprises · Checkout
            </p>
            <h2 id="checkout-modal-title" className="text-lg font-display font-bold text-[#FFFFFF]">Shipping & Payment Confirmation</h2>
          </div>
          <button
            type="button"
            onClick={() => setIsCheckoutModalOpen(false)}
            className="p-2 text-[#D5DBD2] hover:text-[#FFFFFF] rounded-lg hover:bg-[#171A18] transition-colors cursor-pointer"
            aria-label="Close checkout"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-4 sm:p-6 space-y-6 max-h-[85vh] overflow-y-auto">
          {validationError && (
            <div className="p-3 rounded-lg bg-rose-50 border border-rose-300 text-xs text-rose-800 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{validationError}</span>
            </div>
          )}

          {/* Step 1: Customer & Shipping Details */}
          <div className="space-y-3">
            <h3 className="text-xs font-mono font-semibold text-[#0B0D0C] uppercase tracking-wider">
              1. Customer & Delivery Address
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label htmlFor="checkout-name" className="block text-xs font-medium text-[#373D39] mb-1">
                  Full Name *
                </label>
                <input
                  id="checkout-name"
                  type="text"
                  required
                  value={address.fullName}
                  onChange={(e) => setAddress({ ...address, fullName: e.target.value })}
                  className="w-full bg-[#F3F5F2] border border-[#D7DDD3] rounded-lg px-3 py-2 text-xs text-[#0B0D0C] focus:outline-none focus:border-[#75B900] focus:bg-[#FFFFFF]"
                />
              </div>

              <div>
                <label htmlFor="checkout-phone" className="block text-xs font-medium text-[#373D39] mb-1">
                  Phone Number *
                </label>
                <input
                  id="checkout-phone"
                  type="tel"
                  required
                  value={address.phone}
                  onChange={(e) => setAddress({ ...address, phone: e.target.value })}
                  placeholder="0300 1234567"
                  className="w-full bg-[#F3F5F2] border border-[#D7DDD3] rounded-lg px-3 py-2 text-xs text-[#0B0D0C] focus:outline-none focus:border-[#75B900] focus:bg-[#FFFFFF]"
                />
              </div>

              <div className="sm:col-span-2">
                <label htmlFor="checkout-email" className="block text-xs font-medium text-[#373D39] mb-1">
                  Email Address *
                </label>
                <input
                  id="checkout-email"
                  type="email"
                  required
                  value={address.email}
                  onChange={(e) => setAddress({ ...address, email: e.target.value })}
                  className="w-full bg-[#F3F5F2] border border-[#D7DDD3] rounded-lg px-3 py-2 text-xs text-[#0B0D0C] focus:outline-none focus:border-[#75B900] focus:bg-[#FFFFFF]"
                />
              </div>

              <div className="sm:col-span-2">
                <label htmlFor="checkout-address" className="block text-xs font-medium text-[#373D39] mb-1">
                  Street Address / House / Flat *
                </label>
                <input
                  id="checkout-address"
                  type="text"
                  required
                  value={address.address}
                  onChange={(e) => setAddress({ ...address, address: e.target.value })}
                  className="w-full bg-[#F3F5F2] border border-[#D7DDD3] rounded-lg px-3 py-2 text-xs text-[#0B0D0C] focus:outline-none focus:border-[#75B900] focus:bg-[#FFFFFF]"
                />
              </div>

              <div>
                <label htmlFor="checkout-city" className="block text-xs font-medium text-[#373D39] mb-1">
                  City *
                </label>
                <input
                  id="checkout-city"
                  type="text"
                  required
                  value={address.city}
                  onChange={(e) => setAddress({ ...address, city: e.target.value })}
                  className="w-full bg-[#F3F5F2] border border-[#D7DDD3] rounded-lg px-3 py-2 text-xs text-[#0B0D0C] focus:outline-none focus:border-[#75B900] focus:bg-[#FFFFFF]"
                />
              </div>

              <div>
                <label htmlFor="checkout-postal" className="block text-xs font-medium text-[#373D39] mb-1">
                  Postal Code
                </label>
                <input
                  id="checkout-postal"
                  type="text"
                  value={address.postalCode}
                  onChange={(e) => setAddress({ ...address, postalCode: e.target.value })}
                  className="w-full bg-[#F3F5F2] border border-[#D7DDD3] rounded-lg px-3 py-2 text-xs text-[#0B0D0C] focus:outline-none focus:border-[#75B900] focus:bg-[#FFFFFF]"
                />
              </div>
            </div>
          </div>

          {/* Step 2: Pakistan Payment Methods */}
          <div className="space-y-3 pt-4 border-t border-[#E3E7E0]">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-xs font-mono font-semibold text-[#0B0D0C] uppercase tracking-wider">
                2. Select Payment Method
              </h3>
              <span className="text-[11px] font-medium text-[#4A7700]">COD, Meezan Bank, JazzCash, Easypaisa</span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              {/* COD */}
              <label
                className={`p-3 rounded-xl border flex flex-col justify-between cursor-pointer transition-colors ${
                  paymentMethod === 'Cash on Delivery (COD)'
                    ? 'border-[#75B900] ring-1 ring-[#75B900] bg-[#F3F5F2] text-[#0B0D0C]'
                    : 'border-[#E3E7E0] bg-[#FFFFFF] text-[#4E5550] hover:border-[#C5CCC0]'
                }`}
              >
                <div className="flex items-center justify-between mb-1.5">
                  <Banknote className="w-4 h-4 text-[#4A7700]" />
                  <input
                    type="radio"
                    name="payment"
                    checked={paymentMethod === 'Cash on Delivery (COD)'}
                    onChange={() => setPaymentMethod('Cash on Delivery (COD)')}
                    className="accent-[#75B900]"
                  />
                </div>
                <div>
                  <div className="text-xs font-bold text-[#0B0D0C]">Cash on Delivery</div>
                  <div className="text-[11px] text-[#5B635E]">Pay cash on arrival</div>
                </div>
              </label>

              {/* Meezan Bank */}
              <label
                className={`p-3 rounded-xl border flex flex-col justify-between cursor-pointer transition-colors ${
                  paymentMethod === 'Meezan Bank Transfer'
                    ? 'border-[#75B900] ring-1 ring-[#75B900] bg-[#F3F5F2] text-[#0B0D0C]'
                    : 'border-[#E3E7E0] bg-[#FFFFFF] text-[#4E5550] hover:border-[#C5CCC0]'
                }`}
              >
                <div className="flex items-center justify-between mb-1.5">
                  <Building2 className="w-4 h-4 text-[#4A7700]" />
                  <input
                    type="radio"
                    name="payment"
                    checked={paymentMethod === 'Meezan Bank Transfer'}
                    onChange={() => setPaymentMethod('Meezan Bank Transfer')}
                    className="accent-[#75B900]"
                  />
                </div>
                <div>
                  <div className="text-xs font-bold text-[#0B0D0C]">Meezan Bank</div>
                  <div className="text-[11px] text-[#5B635E]">IBFT / Raast transfer</div>
                </div>
              </label>

              {/* JazzCash */}
              <label
                className={`p-3 rounded-xl border flex flex-col justify-between cursor-pointer transition-colors ${
                  paymentMethod === 'JazzCash'
                    ? 'border-[#75B900] ring-1 ring-[#75B900] bg-[#F3F5F2] text-[#0B0D0C]'
                    : 'border-[#E3E7E0] bg-[#FFFFFF] text-[#4E5550] hover:border-[#C5CCC0]'
                }`}
              >
                <div className="flex items-center justify-between mb-1.5">
                  <Smartphone className="w-4 h-4 text-[#4A7700]" />
                  <input
                    type="radio"
                    name="payment"
                    checked={paymentMethod === 'JazzCash'}
                    onChange={() => setPaymentMethod('JazzCash')}
                    className="accent-[#75B900]"
                  />
                </div>
                <div>
                  <div className="text-xs font-bold text-[#0B0D0C]">JazzCash</div>
                  <div className="text-[11px] text-[#5B635E]">Mobile wallet / Till</div>
                </div>
              </label>

              {/* Easypaisa */}
              <label
                className={`p-3 rounded-xl border flex flex-col justify-between cursor-pointer transition-colors ${
                  paymentMethod === 'Easypaisa'
                    ? 'border-[#75B900] ring-1 ring-[#75B900] bg-[#F3F5F2] text-[#0B0D0C]'
                    : 'border-[#E3E7E0] bg-[#FFFFFF] text-[#4E5550] hover:border-[#C5CCC0]'
                }`}
              >
                <div className="flex items-center justify-between mb-1.5">
                  <Smartphone className="w-4 h-4 text-[#4A7700]" />
                  <input
                    type="radio"
                    name="payment"
                    checked={paymentMethod === 'Easypaisa'}
                    onChange={() => setPaymentMethod('Easypaisa')}
                    className="accent-[#75B900]"
                  />
                </div>
                <div>
                  <div className="text-xs font-bold text-[#0B0D0C]">Easypaisa</div>
                  <div className="text-[11px] text-[#5B635E]">App / *786# transfer</div>
                </div>
              </label>

              {/* Card */}
              <label
                className={`p-3 rounded-xl border flex flex-col justify-between cursor-pointer transition-colors ${
                  paymentMethod === 'Debit / Credit Card'
                    ? 'border-[#75B900] ring-1 ring-[#75B900] bg-[#F3F5F2] text-[#0B0D0C]'
                    : 'border-[#E3E7E0] bg-[#FFFFFF] text-[#4E5550] hover:border-[#C5CCC0]'
                }`}
              >
                <div className="flex items-center justify-between mb-1.5">
                  <CreditCard className="w-4 h-4 text-[#4A7700]" />
                  <input
                    type="radio"
                    name="payment"
                    checked={paymentMethod === 'Debit / Credit Card'}
                    onChange={() => setPaymentMethod('Debit / Credit Card')}
                    className="accent-[#75B900]"
                  />
                </div>
                <div>
                  <div className="text-xs font-bold text-[#0B0D0C]">Card Payment</div>
                  <div className="text-[11px] text-[#5B635E]">Visa, Mastercard, PayPak</div>
                </div>
              </label>
            </div>

            {/* Meezan Bank Instructions */}
            {paymentMethod === 'Meezan Bank Transfer' && (
              <div className="p-4 bg-[#F3F5F2] rounded-xl border border-[#75B900]/50 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-bold text-[#4A7700] uppercase tracking-wider font-mono">
                    {PAKISTAN_PAYMENT_CONFIG.meezanBank.bankName}
                  </span>
                  <span className="text-xs text-[#4E5550] font-mono tabular-nums">
                    Amount: <strong className="text-[#0B0D0C]">${grandTotal.toFixed(2)} (Rs. {grandTotalPKR.toLocaleString()})</strong>
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                  <div className="bg-[#FFFFFF] p-2.5 rounded-lg border border-[#E3E7E0]">
                    <span className="text-[10px] text-[#5B635E] uppercase block font-mono">Account Title</span>
                    <span className="font-semibold text-[#0B0D0C]">{PAKISTAN_PAYMENT_CONFIG.meezanBank.accountTitle}</span>
                  </div>

                  <div className="bg-[#FFFFFF] p-2.5 rounded-lg border border-[#E3E7E0] flex justify-between items-center">
                    <div>
                      <span className="text-[10px] text-[#5B635E] uppercase block font-mono">Account Number</span>
                      <span className="font-mono text-[#0B0D0C] font-bold">{PAKISTAN_PAYMENT_CONFIG.meezanBank.accountNumber}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => copyToClipboard(PAKISTAN_PAYMENT_CONFIG.meezanBank.accountNumber, 'acc')}
                      className="p-1.5 hover:bg-[#F3F5F2] rounded text-[#4E5550] hover:text-[#0B0D0C] cursor-pointer"
                      aria-label="Copy account number"
                    >
                      {copiedField === 'acc' ? <Check className="w-3.5 h-3.5 text-[#4A7700]" /> : <Copy className="w-3.5 h-3.5" />}
                    </button>
                  </div>

                  <div className="bg-[#FFFFFF] p-2.5 rounded-lg border border-[#E3E7E0] flex justify-between items-center sm:col-span-2">
                    <div className="min-w-0">
                      <span className="text-[10px] text-[#5B635E] uppercase block font-mono">IBAN (1Link Raast)</span>
                      <span className="font-mono text-[#0B0D0C] text-xs break-all">{PAKISTAN_PAYMENT_CONFIG.meezanBank.iban}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => copyToClipboard(PAKISTAN_PAYMENT_CONFIG.meezanBank.iban, 'iban')}
                      className="p-1.5 hover:bg-[#F3F5F2] rounded text-[#4E5550] hover:text-[#0B0D0C] cursor-pointer shrink-0"
                      aria-label="Copy IBAN"
                    >
                      {copiedField === 'iban' ? <Check className="w-3.5 h-3.5 text-[#4A7700]" /> : <Copy className="w-3.5 h-3.5" />}
                    </button>
                  </div>
                </div>

                <div className="pt-2 border-t border-[#E3E7E0] space-y-2">
                  <div>
                    <label htmlFor="trx-bank" className="block text-xs font-medium text-[#0B0D0C] mb-1">
                      Bank Transaction Reference (TRX ID)
                    </label>
                    <input
                      id="trx-bank"
                      type="text"
                      placeholder="e.g. 84920194812"
                      value={transactionRef}
                      onChange={(e) => setTransactionRef(e.target.value)}
                      className="w-full bg-[#FFFFFF] border border-[#D7DDD3] rounded-lg px-3 py-2 text-xs text-[#0B0D0C] font-mono placeholder-[#7D8680] focus:outline-none focus:border-[#75B900]"
                    />
                  </div>
                  <p className="text-[11px] text-[#4E5550] flex items-start gap-1.5">
                    <Info className="w-3.5 h-3.5 text-[#4A7700] shrink-0 mt-0.5" />
                    <span>Payment status remains Pending Verification until confirmed by our accounting team.</span>
                  </p>
                </div>
              </div>
            )}

            {/* JazzCash Panel */}
            {paymentMethod === 'JazzCash' && (
              <div className="p-4 bg-[#F3F5F2] rounded-xl border border-[#75B900]/50 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-bold text-[#4A7700] uppercase tracking-wider font-mono">
                    JazzCash Mobile Account
                  </span>
                  <span className="text-xs text-[#4E5550] font-mono tabular-nums">
                    Amount: <strong className="text-[#0B0D0C]">${grandTotal.toFixed(2)} (Rs. {grandTotalPKR.toLocaleString()})</strong>
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                  <div className="bg-[#FFFFFF] p-2.5 rounded-lg border border-[#E3E7E0]">
                    <span className="text-[10px] text-[#5B635E] uppercase block font-mono">Account Title</span>
                    <span className="font-semibold text-[#0B0D0C]">{PAKISTAN_PAYMENT_CONFIG.jazzCash.accountTitle}</span>
                  </div>

                  <div className="bg-[#FFFFFF] p-2.5 rounded-lg border border-[#E3E7E0] flex justify-between items-center">
                    <div>
                      <span className="text-[10px] text-[#5B635E] uppercase block font-mono">JazzCash Mobile</span>
                      <span className="font-mono text-[#0B0D0C] font-bold">{PAKISTAN_PAYMENT_CONFIG.jazzCash.mobileNumber}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => copyToClipboard(PAKISTAN_PAYMENT_CONFIG.jazzCash.mobileNumber, 'jc')}
                      className="p-1.5 hover:bg-[#F3F5F2] rounded text-[#4E5550] hover:text-[#0B0D0C] cursor-pointer"
                      aria-label="Copy JazzCash number"
                    >
                      {copiedField === 'jc' ? <Check className="w-3.5 h-3.5 text-[#4A7700]" /> : <Copy className="w-3.5 h-3.5" />}
                    </button>
                  </div>
                </div>

                <div className="pt-2 border-t border-[#E3E7E0] space-y-2">
                  <div>
                    <label htmlFor="trx-jc" className="block text-xs font-medium text-[#0B0D0C] mb-1">
                      JazzCash Transaction ID (TID)
                    </label>
                    <input
                      id="trx-jc"
                      type="text"
                      placeholder="e.g. 02938192841"
                      value={transactionRef}
                      onChange={(e) => setTransactionRef(e.target.value)}
                      className="w-full bg-[#FFFFFF] border border-[#D7DDD3] rounded-lg px-3 py-2 text-xs text-[#0B0D0C] font-mono placeholder-[#7D8680] focus:outline-none focus:border-[#75B900]"
                    />
                  </div>
                  <p className="text-[11px] text-[#4E5550]">
                    Payment remains Pending Verification until verified in our merchant ledger.
                  </p>
                </div>
              </div>
            )}

            {/* Easypaisa Panel */}
            {paymentMethod === 'Easypaisa' && (
              <div className="p-4 bg-[#F3F5F2] rounded-xl border border-[#75B900]/50 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-bold text-[#4A7700] uppercase tracking-wider font-mono">
                    Easypaisa Mobile Transfer
                  </span>
                  <span className="text-xs text-[#4E5550] font-mono tabular-nums">
                    Amount: <strong className="text-[#0B0D0C]">${grandTotal.toFixed(2)} (Rs. {grandTotalPKR.toLocaleString()})</strong>
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                  <div className="bg-[#FFFFFF] p-2.5 rounded-lg border border-[#E3E7E0]">
                    <span className="text-[10px] text-[#5B635E] uppercase block font-mono">Account Title</span>
                    <span className="font-semibold text-[#0B0D0C]">{PAKISTAN_PAYMENT_CONFIG.easypaisa.accountTitle}</span>
                  </div>

                  <div className="bg-[#FFFFFF] p-2.5 rounded-lg border border-[#E3E7E0] flex justify-between items-center">
                    <div>
                      <span className="text-[10px] text-[#5B635E] uppercase block font-mono">Easypaisa Mobile</span>
                      <span className="font-mono text-[#0B0D0C] font-bold">{PAKISTAN_PAYMENT_CONFIG.easypaisa.mobileNumber}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => copyToClipboard(PAKISTAN_PAYMENT_CONFIG.easypaisa.mobileNumber, 'ep')}
                      className="p-1.5 hover:bg-[#F3F5F2] rounded text-[#4E5550] hover:text-[#0B0D0C] cursor-pointer"
                      aria-label="Copy Easypaisa number"
                    >
                      {copiedField === 'ep' ? <Check className="w-3.5 h-3.5 text-[#4A7700]" /> : <Copy className="w-3.5 h-3.5" />}
                    </button>
                  </div>
                </div>

                <div className="pt-2 border-t border-[#E3E7E0] space-y-2">
                  <div>
                    <label htmlFor="trx-ep" className="block text-xs font-medium text-[#0B0D0C] mb-1">
                      Easypaisa Transaction ID (TRX ID)
                    </label>
                    <input
                      id="trx-ep"
                      type="text"
                      placeholder="e.g. 19283748291"
                      value={transactionRef}
                      onChange={(e) => setTransactionRef(e.target.value)}
                      className="w-full bg-[#FFFFFF] border border-[#D7DDD3] rounded-lg px-3 py-2 text-xs text-[#0B0D0C] font-mono placeholder-[#7D8680] focus:outline-none focus:border-[#75B900]"
                    />
                  </div>
                  <p className="text-[11px] text-[#4E5550]">
                    Enter the 11-digit TRX ID received in your Easypaisa confirmation SMS.
                  </p>
                </div>
              </div>
            )}

            {/* Card inputs */}
            {paymentMethod === 'Debit / Credit Card' && (
              <div className="p-3.5 bg-[#F3F5F2] rounded-xl border border-[#E3E7E0] space-y-2.5">
                <div>
                  <label htmlFor="card-num" className="block text-[11px] font-mono text-[#4E5550] mb-1">Card Number</label>
                  <input
                    id="card-num"
                    type="text"
                    placeholder="4123 •••• •••• 9921"
                    value={cardNumber}
                    onChange={(e) => setCardNumber(e.target.value)}
                    className="w-full bg-[#FFFFFF] border border-[#D7DDD3] rounded-lg px-3 py-2 text-xs text-[#0B0D0C] font-mono focus:outline-none focus:border-[#75B900]"
                  />
                </div>
                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label htmlFor="card-exp" className="block text-[11px] font-mono text-[#4E5550] mb-1">Expiry (MM/YY)</label>
                    <input
                      id="card-exp"
                      type="text"
                      placeholder="12/28"
                      value={cardExpiry}
                      onChange={(e) => setCardExpiry(e.target.value)}
                      className="w-full bg-[#FFFFFF] border border-[#D7DDD3] rounded-lg px-3 py-2 text-xs text-[#0B0D0C] font-mono focus:outline-none focus:border-[#75B900]"
                    />
                  </div>
                  <div>
                    <label htmlFor="card-cvv" className="block text-[11px] font-mono text-[#4E5550] mb-1">CVV</label>
                    <input
                      id="card-cvv"
                      type="password"
                      maxLength={4}
                      placeholder="•••"
                      value={cardCvv}
                      onChange={(e) => setCardCvv(e.target.value)}
                      className="w-full bg-[#FFFFFF] border border-[#D7DDD3] rounded-lg px-3 py-2 text-xs text-[#0B0D0C] font-mono focus:outline-none focus:border-[#75B900]"
                    />
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Order Summary & Submit */}
          <div className="p-4 bg-[#F3F5F2] rounded-xl border border-[#E3E7E0] space-y-2 text-xs">
            <div className="flex justify-between text-[#4E5550]">
              <span>Items Subtotal ({cart.reduce((s, i) => s + i.quantity, 0)} items)</span>
              <span className="font-mono text-[#0B0D0C] font-medium tabular-nums">${cartTotal.toFixed(2)}</span>
            </div>
            <div className="flex justify-between text-[#4E5550]">
              <span>Courier Delivery ({uniqueVendors.length} {uniqueVendors.length === 1 ? 'parcel' : 'parcels'})</span>
              <span className="font-mono text-[#0B0D0C] font-medium tabular-nums">
                ${shippingFeeUSD.toFixed(2)} <span className="text-[#5B635E]">(Rs. {shippingFeePKR})</span>
              </span>
            </div>
            {appliedPromo && discountAmount > 0 && (
              <div className="flex justify-between text-[#4A7700] font-medium">
                <span>Promo Code ({appliedPromo.code})</span>
                <span className="font-mono tabular-nums">-${discountAmount.toFixed(2)}</span>
              </div>
            )}
            <div className="flex justify-between text-sm font-bold text-[#0B0D0C] pt-2 border-t border-[#D7DDD3]">
              <span>Grand Total</span>
              <span className="font-mono text-[#0B0D0C] text-base sm:text-lg tabular-nums">
                ${grandTotal.toFixed(2)}
              </span>
            </div>
            <p className="text-[11px] text-[#5B635E] pt-1">
              Each verified seller fulfills directly from their city hub with a 7-day customer inspection window.
            </p>
          </div>

          <button
            type="submit"
            disabled={isSubmitting || cart.length === 0}
            className="w-full py-3 bg-[#75B900] hover:bg-[#66A300] disabled:opacity-50 text-[#0B0D0C] font-bold text-sm rounded-lg transition-colors flex items-center justify-center gap-2 cursor-pointer"
          >
            {isSubmitting ? (
              <span>Placing Order...</span>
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
