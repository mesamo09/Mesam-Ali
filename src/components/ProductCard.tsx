import React, { useState } from 'react';
import { Product } from '../types';
import { useStore } from '../context/StoreContext';
import { resolveImage, FALLBACK_IMAGE, onImageErrorFallback } from '../assets/images';
import { ShoppingBag, Star, Eye, Check, AlertCircle } from 'lucide-react';

interface ProductCardProps {
  product: Product;
}

export const ProductCard: React.FC<ProductCardProps> = ({ product }) => {
  const { addToCart, setSelectedProductModal, selectedVehicle } = useStore();
  const [imageError, setImageError] = useState(false);
  const [addedFeedback, setAddedFeedback] = useState(false);

  const isOutOfStock = product.stock <= 0;

  // Compatibility check
  const isCompatibleWithSelectedVehicle = selectedVehicle 
    ? (product.compatibleVehicles?.includes('Universal') || 
       product.compatibleVehicles?.includes('All Vehicles') ||
       product.compatibleVehicles?.some(v => v.toLowerCase().includes(selectedVehicle.model.toLowerCase())))
    : null;

  const handleAddToCart = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (isOutOfStock) return;

    const res = addToCart(product, 1);
    if (res.success) {
      setAddedFeedback(true);
      setTimeout(() => setAddedFeedback(false), 1500);
    }
  };

  return (
    <div
      onClick={() => setSelectedProductModal(product)}
      className="group relative flex flex-col bg-neutral-900/80 hover:bg-neutral-900 border border-neutral-800 hover:border-neutral-700 rounded-xl overflow-hidden transition-all duration-200 hover:-translate-y-1 hover:shadow-xl cursor-pointer"
    >
      {/* Product Image Container */}
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-neutral-950 flex items-center justify-center">
        {!imageError ? (
          <img
            src={resolveImage(product.image)}
            alt={product.name}
            onError={(e) => {
              onImageErrorFallback(e);
              setImageError(true);
            }}
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover object-center transition-transform duration-500 group-hover:scale-105"
          />
        ) : (
          /* Styled Fallback Image Container */
          <img
            src={FALLBACK_IMAGE}
            alt={product.name}
            className="w-full h-full object-cover object-center opacity-80"
          />
        )}

        {/* Vehicle Compatibility Tag if vehicle selected */}
        {selectedVehicle && (
          <div className="absolute top-2.5 left-2.5">
            {isCompatibleWithSelectedVehicle ? (
              <span className="px-2 py-0.5 bg-emerald-950/90 border border-emerald-700/80 text-emerald-300 text-[11px] font-medium rounded backdrop-blur-sm">
                Fits {selectedVehicle.model}
              </span>
            ) : (
              <span className="px-2 py-0.5 bg-neutral-950/90 border border-neutral-700 text-neutral-400 text-[11px] font-medium rounded backdrop-blur-sm">
                Universal Spec
              </span>
            )}
          </div>
        )}

        {/* Stock Status Badge */}
        <div className="absolute top-2.5 right-2.5">
          {isOutOfStock ? (
            <span className="px-2 py-0.5 bg-rose-950/90 border border-rose-800 text-rose-300 text-[11px] font-medium rounded backdrop-blur-sm">
              Out of Stock
            </span>
          ) : product.stock <= 5 ? (
            <span className="px-2 py-0.5 bg-amber-950/90 border border-amber-700 text-amber-300 text-[11px] font-medium rounded backdrop-blur-sm tabular-nums">
              Only {product.stock} left
            </span>
          ) : null}
        </div>

        {/* Quick View Overlay Button */}
        <button
          onClick={(e) => {
            e.stopPropagation();
            setSelectedProductModal(product);
          }}
          className="absolute inset-0 m-auto w-10 h-10 rounded-full bg-neutral-950/80 border border-neutral-700 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity hover:scale-110"
          title="Quick preview"
        >
          <Eye className="w-4 h-4 text-cyan-400" />
        </button>
      </div>

      {/* Product Content Details */}
      <div className="p-4 flex-1 flex flex-col justify-between">
        <div>
          {/* Category & Rating */}
          <div className="flex items-center justify-between text-xs text-neutral-400 mb-1.5 font-mono">
            <span className="uppercase tracking-wider text-[11px]">
              {product.category.replace('-', ' ')}
            </span>
            <div className="flex items-center gap-1 text-neutral-300">
              <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
              <span className="font-semibold tabular-nums">{product.rating}</span>
              <span className="text-neutral-500">({product.reviewCount})</span>
            </div>
          </div>

          {/* Product Title */}
          <h3 className="text-sm font-semibold text-white line-clamp-2 leading-snug group-hover:text-cyan-300 transition-colors">
            {product.name}
          </h3>

          {/* Multi-Vendor Seller Attribution */}
          <div className="mt-1 flex items-center gap-1.5 text-[11px] text-neutral-400">
            <span className="text-neutral-300 truncate">Sold by {product.sellerName || 'Mesam Enterprises Direct'}</span>
            <span aria-hidden="true">·</span>
            <span className="text-neutral-500 shrink-0">{product.dispatchCity || 'Lahore'}</span>
          </div>
        </div>

        {/* Pricing and Action */}
        <div className="mt-4 pt-3 border-t border-neutral-800/80 flex items-center justify-between gap-2">
          <div>
            <div className="flex items-baseline gap-1.5">
              <span className="text-base font-bold text-white font-mono tabular-nums">
                ${product.price.toFixed(2)}
              </span>
              {product.originalPrice && product.originalPrice > product.price && (
                <span className="text-xs text-neutral-500 line-through font-mono tabular-nums">
                  ${product.originalPrice.toFixed(2)}
                </span>
              )}
            </div>
            <span className="text-[11px] text-neutral-400">
              {isOutOfStock ? 'Unavailable' : `${product.stock} in stock`}
            </span>
          </div>

          <button
            onClick={handleAddToCart}
            disabled={isOutOfStock}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer ${
              isOutOfStock
                ? 'bg-neutral-800 text-neutral-500 cursor-not-allowed border border-neutral-700'
                : addedFeedback
                ? 'bg-emerald-600 text-white'
                : 'bg-cyan-500 hover:bg-cyan-400 text-neutral-950 font-bold'
            }`}
          >
            {isOutOfStock ? (
              <span>Sold Out</span>
            ) : addedFeedback ? (
              <>
                <Check className="w-3.5 h-3.5" />
                <span>Added</span>
              </>
            ) : (
              <>
                <ShoppingBag className="w-3.5 h-3.5" />
                <span>Add</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};
