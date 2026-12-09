import React, { useState, useEffect } from 'react';
import { useStore } from '../context/StoreContext';
import { resolveImage, onImageErrorFallback } from '../assets/images';
import { PER_SELLER_SHIPPING_PKR, PER_SELLER_SHIPPING_USD } from '../lib/supabase';
import {
  X,
  Trash2,
  Plus,
  Minus,
  ShoppingBag,
  ArrowRight,
  Truck,
  Tag,
  Check
} from 'lucide-react';

export const CartDrawer: React.FC = () => {
  const {
    isCartDrawerOpen,
    setIsCartDrawerOpen,
    cart,
    updateCartQuantity,
    removeFromCart,
    cartTotal,
    appliedPromo,
    setAppliedPromo,
    setIsCheckoutModalOpen,
    setActiveTab
  } = useStore();

  const [promoCode, setPromoCode] = useState('');
  const [promoError, setPromoError] = useState('');

  useEffect(() => {
    if (!isCartDrawerOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsCartDrawerOpen(false);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isCartDrawerOpen, setIsCartDrawerOpen]);

  if (!isCartDrawerOpen) return null;

  const sellerGroups: { [sellerId: string]: { sellerName: string; city: string; items: typeof cart } } = {};
  cart.forEach(item => {
    const sId = item.product.sellerId || 'seller-mesam-direct';
    const sName = item.product.sellerName || 'Mesam Enterprises Direct';
    const sCity = item.product.dispatchCity || 'Lahore';
    if (!sellerGroups[sId]) {
      sellerGroups[sId] = { sellerName: sName, city: sCity, items: [] };
    }
    sellerGroups[sId].items.push(item);
  });

  const uniqueSellersCount = Object.keys(sellerGroups).length;
  const totalShippingPKR = cart.length === 0 ? 0 : uniqueSellersCount * PER_SELLER_SHIPPING_PKR;
  const totalShippingUSD = cart.length === 0 ? 0 : Number((uniqueSellersCount * PER_SELLER_SHIPPING_USD).toFixed(2));
  const discountAmount = appliedPromo
    ? appliedPromo.code === 'BUITEMS15'
      ? Number((cartTotal * 0.15).toFixed(2))
      : appliedPromo.code === 'MESAM10'
      ? Math.min(10, cartTotal)
      : appliedPromo.code === 'AUTO5'
      ? Number((cartTotal * 0.05).toFixed(2))
      : Math.min(appliedPromo.discount, cartTotal)
    : 0;
  const grandTotal = Math.max(0, cartTotal + totalShippingUSD - discountAmount);

  const handleApplyPromo = (e: React.FormEvent) => {
    e.preventDefault();
    setPromoError('');
    const code = promoCode.trim().toUpperCase();

    if (code === 'BUITEMS15') {
      const disc = Number((cartTotal * 0.15).toFixed(2));
      setAppliedPromo({ code, discount: disc });
    } else if (code === 'MESAM10') {
      const disc = Math.min(10, cartTotal);
      setAppliedPromo({ code, discount: disc });
    } else if (code === 'AUTO5') {
      const disc = Number((cartTotal * 0.05).toFixed(2));
      setAppliedPromo({ code, discount: disc });
    } else {
      setPromoError('Invalid coupon code. Try BUITEMS15 or MESAM10.');
    }
  };

  const handleCheckout = () => {
    setIsCartDrawerOpen(false);
    setIsCheckoutModalOpen(true);
  };

  return (
    <div role="dialog" aria-modal="true" aria-label="Shopping cart" className="fixed inset-0 z-50 overflow-hidden">
      {/* Backdrop */}
      <div
        onClick={() => setIsCartDrawerOpen(false)}
        className="absolute inset-0 bg-[#0B0D0C]/70 backdrop-blur-xs transition-opacity"
      />

      <div className="fixed inset-y-0 right-0 max-w-full flex pl-6 sm:pl-10">
        <div className="w-screen max-w-md bg-[#FFFFFF] border-l border-[#E3E7E0] text-[#0B0D0C] flex flex-col shadow-2xl">
          {/* Header */}
          <div className="p-4 sm:p-5 bg-[#0B0D0C] text-[#FFFFFF] flex items-center justify-between">
            <div className="flex items-center gap-2.5 min-w-0">
              <ShoppingBag className="w-5 h-5 text-[#75B900] shrink-0" />
              <h2 className="text-base font-display font-bold text-[#FFFFFF] truncate">Shopping Cart</h2>
              <span className="text-xs text-[#A3ACA6] font-mono shrink-0 tabular-nums">
                ({cart.reduce((sum, i) => sum + i.quantity, 0)})
              </span>
            </div>
            <button
              type="button"
              onClick={() => setIsCartDrawerOpen(false)}
              className="p-2 text-[#D5DBD2] hover:text-[#FFFFFF] rounded-lg hover:bg-[#171A18] transition-colors cursor-pointer"
              aria-label="Close cart"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Multi-Vendor Parcel Info Banner */}
          {uniqueSellersCount > 1 && (
            <div className="px-5 py-2.5 bg-[#F3F5F2] border-b border-[#E3E7E0] text-xs flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-[#0B0D0C]">
                <Truck className="w-4 h-4 text-[#4A7700] shrink-0" />
                <span>Dispatched in <strong>{uniqueSellersCount} seller parcels</strong></span>
              </div>
              <span className="text-[#5B635E] text-[11px] font-mono shrink-0">Rs. {PER_SELLER_SHIPPING_PKR}/parcel</span>
            </div>
          )}

          {/* Cart Item List Grouped by Vendor Parcel */}
          <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-6 bg-[#FFFFFF]">
            {cart.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-center p-6 space-y-4">
                <div className="w-16 h-16 rounded-full bg-[#F3F5F2] border border-[#E3E7E0] flex items-center justify-center text-[#5B635E]">
                  <ShoppingBag className="w-8 h-8" />
                </div>
                <div>
                  <h3 className="text-base font-semibold text-[#0B0D0C]">Your cart is empty</h3>
                  <p className="text-xs text-[#4E5550] mt-1 max-w-xs">
                    Browse our car accessories and equip your vehicle with verified parts.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setIsCartDrawerOpen(false);
                    setActiveTab('catalog');
                  }}
                  className="px-5 py-2.5 bg-[#75B900] hover:bg-[#66A300] text-[#0B0D0C] font-bold text-xs rounded-lg transition-colors cursor-pointer"
                >
                  Browse Catalog
                </button>
              </div>
            ) : (
              Object.entries(sellerGroups).map(([sId, group], groupIdx) => (
                <div key={sId} className="space-y-3">
                  {/* Parcel Header */}
                  <div className="flex items-center justify-between pb-1.5 border-b border-[#E3E7E0] text-xs">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="text-[#4A7700] font-mono font-semibold text-[11px] shrink-0">
                        Parcel {groupIdx + 1}
                      </span>
                      <span aria-hidden="true" className="text-[#C5CCC0]">·</span>
                      <span className="font-semibold text-[#0B0D0C] truncate">{group.sellerName}</span>
                    </div>
                    <span className="text-[#5B635E] text-[11px] shrink-0">
                      {group.city} (Rs. {PER_SELLER_SHIPPING_PKR})
                    </span>
                  </div>

                  {group.items.map((item) => {
                    const unitPrice = item.variation?.price ?? item.product.price;
                    const maxStock = item.variation ? item.variation.stock : item.product.stock;
                    const itemImg = item.variation?.image || item.product.image;
                    const varId = item.variation?.id;
                    const rowKey = `${item.product.id}::${varId || 'base'}`;

                    return (
                    <div
                      key={rowKey}
                      className="flex gap-3 p-3 bg-[#F3F5F2] rounded-xl border border-[#E3E7E0]"
                    >
                      <img
                        src={resolveImage(itemImg, item.product.id)}
                        alt={item.product.name}
                        onError={onImageErrorFallback}
                        className="w-16 h-16 rounded-lg object-cover bg-[#FFFFFF] border border-[#E3E7E0] shrink-0"
                        referrerPolicy="no-referrer"
                      />

                      <div className="flex-1 min-w-0 flex flex-col justify-between">
                        <div>
                          <div className="flex items-start justify-between gap-2">
                            <h4 className="text-xs font-semibold text-[#0B0D0C] line-clamp-1">
                              {item.product.name}
                            </h4>
                            <button
                              type="button"
                              onClick={() => removeFromCart(item.product.id, varId)}
                              className="text-[#5B635E] hover:text-rose-600 p-1 transition-colors cursor-pointer shrink-0"
                              aria-label={`Remove ${item.product.name}`}
                              title="Remove item"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                          {item.variation && (
                            <span className="text-[11px] text-[#4A7700] font-semibold block truncate">
                              {item.variation.name} · SKU {item.variation.sku}
                            </span>
                          )}
                          <span className="text-[11px] text-[#5B635E] font-mono tabular-nums">
                            ${unitPrice.toFixed(2)} each
                          </span>
                        </div>

                        <div className="flex items-center justify-between pt-2">
                          <div className="flex items-center bg-[#FFFFFF] border border-[#D7DDD3] rounded-md">
                            <button
                              type="button"
                              onClick={() => updateCartQuantity(item.product.id, item.quantity - 1, varId)}
                              className="p-1.5 text-[#373D39] hover:text-[#0B0D0C] cursor-pointer"
                              aria-label="Decrease quantity"
                            >
                              <Minus className="w-3 h-3" />
                            </button>
                            <span className="px-2.5 text-xs font-mono font-bold tabular-nums text-[#0B0D0C]">
                              {item.quantity}
                            </span>
                            <button
                              type="button"
                              onClick={() => updateCartQuantity(item.product.id, item.quantity + 1, varId)}
                              disabled={item.quantity >= maxStock}
                              className="p-1.5 text-[#373D39] hover:text-[#0B0D0C] disabled:opacity-30 cursor-pointer"
                              aria-label="Increase quantity"
                            >
                              <Plus className="w-3 h-3" />
                            </button>
                          </div>

                          <span className="text-xs font-bold font-mono text-[#0B0D0C] tabular-nums">
                            ${(unitPrice * item.quantity).toFixed(2)}
                          </span>
                        </div>
                      </div>
                    </div>
                  );
                  })}
                </div>
              ))
            )}
          </div>

          {/* Cart Footer */}
          {cart.length > 0 && (
            <div className="p-4 sm:p-5 border-t border-[#E3E7E0] bg-[#F3F5F2] space-y-3">
              {/* Promo code input */}
              <form onSubmit={handleApplyPromo} className="flex gap-2">
                <div className="relative flex-1">
                  <Tag className="w-3.5 h-3.5 text-[#5B635E] absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={promoCode}
                    onChange={(e) => setPromoCode(e.target.value)}
                    placeholder="Coupon: BUITEMS15 or MESAM10"
                    aria-label="Promo code"
                    className="w-full bg-[#FFFFFF] border border-[#D7DDD3] rounded-lg pl-8 pr-3 py-2 text-xs text-[#0B0D0C] uppercase placeholder-[#7D8680] focus:outline-none focus:border-[#75B900]"
                  />
                </div>
                <button
                  type="submit"
                  className="px-3.5 py-2 bg-[#0B0D0C] hover:bg-[#171A18] text-[#FFFFFF] text-xs font-semibold rounded-lg cursor-pointer"
                >
                  Apply
                </button>
              </form>

              {appliedPromo && (
                <div className="flex items-center justify-between text-xs text-[#0B0D0C] bg-[#FFFFFF] p-2.5 rounded-lg border border-[#75B900]">
                  <div className="flex items-center gap-1.5">
                    <Check className="w-3.5 h-3.5 text-[#4A7700]" />
                    <span>Coupon <strong>{appliedPromo.code}</strong> applied</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono font-semibold text-[#4A7700] tabular-nums">-${discountAmount.toFixed(2)}</span>
                    <button
                      type="button"
                      onClick={() => setAppliedPromo(null)}
                      className="text-[#5B635E] hover:text-[#0B0D0C] cursor-pointer"
                      aria-label="Remove coupon"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              )}

              {promoError && (
                <p className="text-[11px] text-rose-700 font-medium">{promoError}</p>
              )}

              {/* Price Calculations */}
              <div className="space-y-1.5 text-xs text-[#4E5550] pt-2 border-t border-[#E3E7E0]">
                <div className="flex justify-between">
                  <span>Items Subtotal</span>
                  <span className="font-mono text-[#0B0D0C] font-medium tabular-nums">${cartTotal.toFixed(2)}</span>
                </div>
                <div className="flex justify-between">
                  <span>Courier Delivery ({uniqueSellersCount} {uniqueSellersCount === 1 ? 'parcel' : 'parcels'})</span>
                  <span className="font-mono text-[#0B0D0C] font-medium tabular-nums">
                    ${totalShippingUSD.toFixed(2)} <span className="text-[#5B635E]">(Rs. {totalShippingPKR})</span>
                  </span>
                </div>
                {appliedPromo && (
                  <div className="flex justify-between text-[#4A7700] font-medium">
                    <span>Promo Discount</span>
                    <span className="font-mono tabular-nums">-${discountAmount.toFixed(2)}</span>
                  </div>
                )}
                <div className="flex justify-between text-sm font-bold text-[#0B0D0C] pt-2 border-t border-[#D7DDD3]">
                  <span>Estimated Total</span>
                  <span className="font-mono text-[#0B0D0C] text-base tabular-nums">${grandTotal.toFixed(2)}</span>
                </div>
              </div>

              <button
                type="button"
                onClick={handleCheckout}
                className="w-full py-3 bg-[#75B900] hover:bg-[#66A300] text-[#0B0D0C] font-bold text-sm rounded-lg transition-colors flex items-center justify-center gap-2 cursor-pointer"
              >
                <span>Proceed to Checkout</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
