import React, { useState } from 'react';
import { useStore } from '../context/StoreContext';
import { resolveImage, FALLBACK_IMAGE, onImageErrorFallback } from '../assets/images';
import { 
  X, 
  ShoppingBag, 
  Star, 
  Check, 
  Truck, 
  ShieldCheck, 
  RotateCcw, 
  Car,
  AlertCircle,
  Plus,
  Minus
} from 'lucide-react';

export const ProductDetailModal: React.FC = () => {
  const { 
    selectedProductModal, 
    setSelectedProductModal, 
    addToCart, 
    setIsCheckoutModalOpen,
    selectedVehicle
  } = useStore();

  const [quantity, setQuantity] = useState(1);
  const [addedNotice, setAddedNotice] = useState(false);
  const [imageError, setImageError] = useState(false);

  if (!selectedProductModal) return null;

  const product = selectedProductModal;
  const isOutOfStock = product.stock <= 0;

  const handleIncrement = () => {
    if (quantity < product.stock) {
      setQuantity(q => q + 1);
    }
  };

  const handleDecrement = () => {
    if (quantity > 1) {
      setQuantity(q => q - 1);
    }
  };

  const handleAddToCart = () => {
    if (isOutOfStock) return;
    const res = addToCart(product, quantity);
    if (res.success) {
      setAddedNotice(true);
      setTimeout(() => setAddedNotice(false), 2000);
    }
  };

  const handleBuyNow = () => {
    if (isOutOfStock) return;
    const res = addToCart(product, quantity);
    if (res.success) {
      setSelectedProductModal(null);
      setIsCheckoutModalOpen(true);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-black/80 backdrop-blur-sm overflow-y-auto">
      <div 
        className="relative w-full max-w-4xl bg-neutral-900 border border-neutral-800 rounded-2xl overflow-hidden shadow-2xl my-8"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Close Button */}
        <button
          onClick={() => setSelectedProductModal(null)}
          className="absolute top-4 right-4 z-10 w-9 h-9 rounded-full bg-neutral-950/80 hover:bg-neutral-800 border border-neutral-700 text-neutral-300 hover:text-white flex items-center justify-center transition-colors cursor-pointer"
          aria-label="Close product preview"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-0">
          
          {/* Left Column: Visual Asset Gallery */}
          <div className="md:col-span-6 bg-neutral-950 flex flex-col justify-between p-6 border-b md:border-b-0 md:border-r border-neutral-800">
            <div className="relative aspect-[4/3] rounded-xl overflow-hidden bg-neutral-900 flex items-center justify-center border border-neutral-800/80">
              {!imageError ? (
                <img
                  src={resolveImage(product.image)}
                  alt={product.name}
                  onError={(e) => {
                    onImageErrorFallback(e);
                    setImageError(true);
                  }}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              ) : (
                <img
                  src={FALLBACK_IMAGE}
                  alt={product.name}
                  className="w-full h-full object-cover opacity-80"
                />
              )}

              {/* Status overlay */}
              <div className="absolute top-3 left-3 flex flex-col gap-1.5">
                <span className="px-2.5 py-1 bg-neutral-950/80 border border-neutral-700 text-neutral-300 text-xs font-mono rounded backdrop-blur-sm uppercase">
                  {product.category.replace('-', ' ')}
                </span>
                {isOutOfStock ? (
                  <span className="px-2.5 py-1 bg-rose-950/90 border border-rose-800 text-rose-300 text-xs font-semibold rounded">
                    Currently Out of Stock
                  </span>
                ) : (
                  <span className="px-2.5 py-1 bg-emerald-950/90 border border-emerald-800 text-emerald-300 text-xs font-semibold rounded">
                    {product.stock} Units Available
                  </span>
                )}
              </div>
            </div>

            {/* Quick Guarantees Bar */}
            <div className="grid grid-cols-3 gap-2 mt-4 pt-4 border-t border-neutral-800/80 text-[11px] text-neutral-400">
              <div className="flex flex-col items-center text-center p-2 rounded bg-neutral-900/60 border border-neutral-800">
                <ShieldCheck className="w-4 h-4 text-cyan-400 mb-1" />
                <span>Genuine Quality</span>
              </div>
              <div className="flex flex-col items-center text-center p-2 rounded bg-neutral-900/60 border border-neutral-800">
                <Truck className="w-4 h-4 text-cyan-400 mb-1" />
                <span>Nationwide Shipping</span>
              </div>
              <div className="flex flex-col items-center text-center p-2 rounded bg-neutral-900/60 border border-neutral-800">
                <RotateCcw className="w-4 h-4 text-cyan-400 mb-1" />
                <span>7-Day Return Policy</span>
              </div>
            </div>
          </div>

          {/* Right Column: Contiguous Purchase Module & Details */}
          <div className="md:col-span-6 p-6 sm:p-8 flex flex-col justify-between">
            <div className="space-y-4">
              {/* Rating & Review */}
              <div className="flex items-center gap-2">
                <div className="flex items-center text-amber-400">
                  {[...Array(5)].map((_, i) => (
                    <Star
                      key={i}
                      className={`w-4 h-4 ${
                        i < Math.floor(product.rating)
                          ? 'fill-amber-400'
                          : 'fill-transparent text-neutral-600'
                      }`}
                    />
                  ))}
                </div>
                <span className="text-xs text-neutral-300 font-mono tabular-nums font-semibold">
                  {product.rating}
                </span>
                <span className="text-xs text-neutral-500">
                  ({product.reviewCount} customer reviews)
                </span>
              </div>

              {/* Title */}
              <h2 className="text-xl sm:text-2xl font-bold text-white leading-tight">
                {product.name}
              </h2>

              {/* Pricing */}
              <div className="flex items-baseline gap-2 py-1">
                <span className="text-2xl font-extrabold text-cyan-400 font-mono tabular-nums">
                  ${product.price.toFixed(2)}
                </span>
                {product.originalPrice && product.originalPrice > product.price && (
                  <span className="text-sm text-neutral-500 line-through font-mono tabular-nums">
                    ${product.originalPrice.toFixed(2)}
                  </span>
                )}
                {product.originalPrice && (
                  <span className="text-xs text-emerald-400 font-medium">
                    Save ${(product.originalPrice - product.price).toFixed(2)}
                  </span>
                )}
              </div>

              {/* Description */}
              <p className="text-xs sm:text-sm text-neutral-300 leading-relaxed">
                {product.description}
              </p>

              {/* Multi-Vendor Seller Attribution */}
              <div className="p-3 rounded-lg bg-neutral-950 border border-neutral-800 flex items-center justify-between text-xs">
                <div>
                  <span className="text-neutral-400">Sold & Dispatched by:</span>{' '}
                  <span className="font-semibold text-white">{product.sellerName || 'Mesam Enterprises Direct'}</span>
                  <span className="text-neutral-500 text-[11px] block mt-0.5">Dispatches from {product.dispatchCity || 'Lahore'} · 7-Day Inspection Guarantee</span>
                </div>
                <span className="text-[10px] px-2 py-0.5 rounded bg-cyan-950/80 border border-cyan-800 text-cyan-300 font-medium shrink-0">
                  Verified Vendor
                </span>
              </div>

              {/* Vehicle Compatibility Banner */}
              <div className="p-3 rounded-lg bg-neutral-950 border border-neutral-800 flex items-start gap-2.5 text-xs">
                <Car className="w-4 h-4 text-cyan-400 shrink-0 mt-0.5" />
                <div>
                  <span className="font-semibold text-white">Vehicle Compatibility: </span>
                  <span className="text-neutral-400">
                    {product.compatibleVehicles?.join(', ') || 'Universal spec for all vehicles'}
                  </span>
                </div>
              </div>

              {/* Key Features Bullet List */}
              <div className="space-y-1.5 pt-1">
                <h4 className="text-xs font-semibold text-neutral-300 uppercase tracking-wider font-mono">
                  Engineered Features
                </h4>
                <ul className="space-y-1 text-xs text-neutral-400">
                  {product.features.map((feature, idx) => (
                    <li key={idx} className="flex items-center gap-2">
                      <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 shrink-0" />
                      <span>{feature}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Specifications Table */}
              {product.specifications && (
                <div className="space-y-1.5 pt-2">
                  <h4 className="text-xs font-semibold text-neutral-300 uppercase tracking-wider font-mono">
                    Specifications
                  </h4>
                  <div className="grid grid-cols-2 gap-2 text-xs">
                    {Object.entries(product.specifications).map(([key, val]) => (
                      <div key={key} className="bg-neutral-950 p-2 rounded border border-neutral-850">
                        <span className="text-neutral-500 block text-[10px] uppercase font-mono">{key}</span>
                        <span className="text-neutral-200 font-medium">{val}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Purchase Action Box */}
            <div className="mt-6 pt-5 border-t border-neutral-800 space-y-3">
              {isOutOfStock ? (
                <div className="p-3 rounded-lg bg-rose-950/40 border border-rose-900/60 text-xs text-rose-300 flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>This item is currently sold out. Please check back soon or browse alternatives.</span>
                </div>
              ) : (
                <div className="flex items-center gap-3">
                  {/* Quantity Stepper */}
                  <div className="flex items-center bg-neutral-950 border border-neutral-700 rounded-lg p-1">
                    <button
                      onClick={handleDecrement}
                      disabled={quantity <= 1}
                      className="w-8 h-8 flex items-center justify-center text-neutral-300 hover:text-white disabled:opacity-30 cursor-pointer"
                      aria-label="Decrease quantity"
                    >
                      <Minus className="w-3.5 h-3.5" />
                    </button>
                    <span className="w-8 text-center text-xs font-mono font-bold text-white tabular-nums">
                      {quantity}
                    </span>
                    <button
                      onClick={handleIncrement}
                      disabled={quantity >= product.stock}
                      className="w-8 h-8 flex items-center justify-center text-neutral-300 hover:text-white disabled:opacity-30 cursor-pointer"
                      aria-label="Increase quantity"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  {/* Add to Cart button */}
                  <button
                    onClick={handleAddToCart}
                    className="flex-1 py-2.5 px-4 bg-cyan-500 hover:bg-cyan-400 text-neutral-950 font-bold text-xs rounded-lg transition-colors flex items-center justify-center gap-2 cursor-pointer shadow-md"
                  >
                    {addedNotice ? (
                      <>
                        <Check className="w-4 h-4" />
                        <span>Added to Cart!</span>
                      </>
                    ) : (
                      <>
                        <ShoppingBag className="w-4 h-4" />
                        <span>Add to Cart — ${(product.price * quantity).toFixed(2)}</span>
                      </>
                    )}
                  </button>
                </div>
              )}

              {!isOutOfStock && (
                <button
                  onClick={handleBuyNow}
                  className="w-full py-2.5 px-4 bg-neutral-800 hover:bg-neutral-700 text-white font-semibold text-xs rounded-lg transition-colors border border-neutral-700 cursor-pointer"
                >
                  Buy Now with Express Checkout
                </button>
              )}
            </div>

          </div>

        </div>
      </div>
    </div>
  );
};
