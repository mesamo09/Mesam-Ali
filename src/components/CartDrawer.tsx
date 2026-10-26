import React, { useState } from 'react';
import { useStore } from '../context/StoreContext';
import { resolveImage, onImageErrorFallback } from '../assets/images';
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
    setIsCheckoutModalOpen,
    setActiveTab
  } = useStore();

  const [promoCode, setPromoCode] = useState('');
  const [appliedPromo, setAppliedPromo] = useState<{ code: string; discount: number } | null>(null);
  const [promoError, setPromoError] = useState('');

  if (!isCartDrawerOpen) return null;

  // Group items by vendor parcel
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
  // User Confirmed Decision: Per-seller shipping fee for each dispatched parcel (Rs. 250 per parcel)
  const perSellerShippingFee = 250;
  const totalShippingFee = cart.length === 0 ? 0 : uniqueSellersCount * perSellerShippingFee;
  const discountAmount = appliedPromo ? appliedPromo.discount : 0;
  const grandTotal = Math.max(0, cartTotal + totalShippingFee - discountAmount);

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
    } else {
      setPromoError('Invalid coupon code. Try BUITEMS15 or MESAM10.');
    }
  };

  const handleCheckout = () => {
    setIsCartDrawerOpen(false);
    setIsCheckoutModalOpen(true);
  };

  return (
    <div className="fixed inset-0 z-50 overflow-hidden">
      {/* Backdrop */}
      <div 
        onClick={() => setIsCartDrawerOpen(false)}
        className="absolute inset-0 bg-black/75 backdrop-blur-xs transition-opacity" 
      />

      <div className="fixed inset-y-0 right-0 max-w-full flex pl-10">
        <div className="w-screen max-w-md bg-neutral-900 border-l border-neutral-800 text-white flex flex-col shadow-2xl">
          
          {/* Header */}
          <div className="p-4 sm:p-5 border-b border-neutral-800 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <ShoppingBag className="w-5 h-5 text-cyan-400" />
              <h2 className="text-base font-semibold text-white">Your Shopping Cart</h2>
              <span className="text-xs text-neutral-400 font-mono">
                ({cart.reduce((sum, i) => sum + i.quantity, 0)} items · {uniqueSellersCount} {uniqueSellersCount === 1 ? 'parcel' : 'parcels'})
              </span>
            </div>
            <button
              onClick={() => setIsCartDrawerOpen(false)}
              className="p-1 text-neutral-400 hover:text-white rounded-lg hover:bg-neutral-800 transition-colors cursor-pointer"
              aria-label="Close cart"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Multi-Vendor Parcel Info Banner */}
          {uniqueSellersCount > 1 && (
            <div className="px-5 py-2.5 bg-neutral-950 border-b border-neutral-800 text-xs flex items-center justify-between">
              <div className="flex items-center gap-2 text-neutral-300">
                <Truck className="w-4 h-4 text-cyan-400 shrink-0" />
                <span>Multi-Vendor Order: Dispatched in <strong>{uniqueSellersCount} independent parcels</strong></span>
              </div>
              <span className="text-neutral-400 text-[11px] font-mono">Rs. {perSellerShippingFee}/parcel</span>
            </div>
          )}

          {/* Cart Item List Grouped by Vendor Parcel */}
          <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-6">
            {cart.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-center p-6 space-y-4">
                <div className="w-16 h-16 rounded-full bg-neutral-800/60 border border-neutral-700 flex items-center justify-center text-neutral-500">
                  <ShoppingBag className="w-8 h-8" />
                </div>
                <div>
                  <h3 className="text-base font-semibold text-white">Your cart is empty</h3>
                  <p className="text-xs text-neutral-400 mt-1 max-w-xs">
                    Browse our high performance car accessories and equip your vehicle today.
                  </p>
                </div>
                <button
                  onClick={() => {
                    setIsCartDrawerOpen(false);
                    setActiveTab('catalog');
                  }}
                  className="px-4 py-2 bg-cyan-500 hover:bg-cyan-400 text-neutral-950 font-bold text-xs rounded-lg transition-colors cursor-pointer"
                >
                  Start Shopping
                </button>
              </div>
            ) : (
              Object.entries(sellerGroups).map(([sId, group], groupIdx) => (
                <div key={sId} className="space-y-3">
                  {/* Parcel Header */}
                  <div className="flex items-center justify-between pb-1.5 border-b border-neutral-800 text-xs">
                    <div className="flex items-center gap-2">
                      <span className="px-1.5 py-0.5 rounded bg-cyan-950/80 border border-cyan-800 text-cyan-400 font-mono text-[10px]">
                        Parcel {groupIdx + 1}
                      </span>
                      <span className="font-semibold text-white">{group.sellerName}</span>
                    </div>
                    <span className="text-neutral-400 text-[11px]">
                      From {group.city} (Rs. {perSellerShippingFee})
                    </span>
                  </div>

                  {group.items.map((item) => (
                    <div 
                      key={item.product.id}
                      className="flex gap-3 p-3 bg-neutral-950/60 rounded-xl border border-neutral-800"
                    >
                      {/* Thumbnail */}
                      <img
                        src={resolveImage(item.product.image)}
                        alt={item.product.name}
                        onError={onImageErrorFallback}
                        className="w-16 h-16 rounded-lg object-cover bg-neutral-900 border border-neutral-800 shrink-0"
                        referrerPolicy="no-referrer"
                      />

                      {/* Details */}
                      <div className="flex-1 flex flex-col justify-between">
                        <div>
                          <div className="flex items-start justify-between gap-2">
                            <h4 className="text-xs font-semibold text-white line-clamp-1">
                              {item.product.name}
                            </h4>
                            <button
                              onClick={() => removeFromCart(item.product.id)}
                              className="text-neutral-500 hover:text-rose-400 p-1 transition-colors cursor-pointer"
                              title="Remove item"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                          <span className="text-[11px] text-neutral-400 font-mono">
                            ${item.product.price.toFixed(2)} each
                          </span>
                        </div>

                        <div className="flex items-center justify-between pt-1">
                          {/* Quantity stepper */}
                          <div className="flex items-center bg-neutral-900 border border-neutral-700 rounded-md">
                            <button
                              onClick={() => updateCartQuantity(item.product.id, item.quantity - 1)}
                              className="p-1 text-neutral-400 hover:text-white cursor-pointer"
                            >
                              <Minus className="w-3 h-3" />
                            </button>
                            <span className="px-2 text-xs font-mono font-bold tabular-nums">
                              {item.quantity}
                            </span>
                            <button
                              onClick={() => updateCartQuantity(item.product.id, item.quantity + 1)}
                              disabled={item.quantity >= item.product.stock}
                              className="p-1 text-neutral-400 hover:text-white disabled:opacity-30 cursor-pointer"
                            >
                              <Plus className="w-3 h-3" />
                            </button>
                          </div>

                          <span className="text-xs font-bold font-mono text-cyan-400 tabular-nums">
                            ${(item.product.price * item.quantity).toFixed(2)}
                          </span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              ))
            )}
          </div>

          {/* Cart Footer */}
          {cart.length > 0 && (
            <div className="p-4 sm:p-5 border-t border-neutral-800 bg-neutral-950 space-y-3">
              {/* Promo code input */}
              <form onSubmit={handleApplyPromo} className="flex gap-2">
                <div className="relative flex-1">
                  <Tag className="w-3.5 h-3.5 text-neutral-500 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={promoCode}
                    onChange={(e) => setPromoCode(e.target.value)}
                    placeholder="Coupon: BUITEMS15 or MESAM10"
                    className="w-full bg-neutral-900 border border-neutral-700 rounded-lg pl-8 pr-3 py-1.5 text-xs text-white uppercase placeholder-neutral-500 focus:outline-none focus:border-cyan-500"
                  />
                </div>
                <button
                  type="submit"
                  className="px-3 py-1.5 bg-neutral-800 hover:bg-neutral-700 text-white text-xs font-medium rounded-lg border border-neutral-700 cursor-pointer"
                >
                  Apply
                </button>
              </form>

              {appliedPromo && (
                <div className="flex items-center justify-between text-xs text-emerald-400 bg-emerald-950/40 p-2 rounded border border-emerald-800/40">
                  <div className="flex items-center gap-1.5">
                    <Check className="w-3.5 h-3.5" />
                    <span>Coupon <strong>{appliedPromo.code}</strong> applied!</span>
                  </div>
                  <span className="font-mono tabular-nums">-${appliedPromo.discount.toFixed(2)}</span>
                </div>
              )}

              {promoError && (
                <p className="text-[11px] text-rose-400">{promoError}</p>
              )}

              {/* Price Calculations */}
              <div className="space-y-1.5 text-xs text-neutral-400 pt-2 border-t border-neutral-850">
                <div className="flex justify-between">
                  <span>Subtotal</span>
                  <span className="font-mono text-white tabular-nums">${cartTotal.toFixed(2)}</span>
                </div>
                <div className="flex justify-between">
                  <span>Estimated Shipping ({uniqueSellersCount} {uniqueSellersCount === 1 ? 'parcel' : 'parcels'})</span>
                  <span className="font-mono text-white tabular-nums">
                    {totalShippingFee === 0 ? <span className="text-emerald-400">FREE</span> : `$${totalShippingFee.toFixed(2)}`}
                  </span>
                </div>
                {appliedPromo && (
                  <div className="flex justify-between text-emerald-400">
                    <span>Discount</span>
                    <span className="font-mono tabular-nums">-${discountAmount.toFixed(2)}</span>
                  </div>
                )}
                <div className="flex justify-between text-sm font-bold text-white pt-2 border-t border-neutral-800">
                  <span>Total Amount</span>
                  <span className="font-mono text-cyan-400 text-base tabular-nums">${grandTotal.toFixed(2)}</span>
                </div>
              </div>

              {/* Checkout Button */}
              <button
                onClick={handleCheckout}
                className="w-full py-3 bg-cyan-500 hover:bg-cyan-400 text-neutral-950 font-bold text-sm rounded-lg transition-all flex items-center justify-center gap-2 cursor-pointer shadow-lg shadow-cyan-950/40"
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
