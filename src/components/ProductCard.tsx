import React, { useState } from 'react';
import { Product } from '../types';
import { useStore } from '../context/StoreContext';
import { resolveImage, FALLBACK_IMAGE, onImageErrorFallback } from '../assets/images';
import { ShoppingBag, Star, Check, Layers } from 'lucide-react';

interface ProductCardProps {
  product: Product;
}

export const ProductCard: React.FC<ProductCardProps> = ({ product }) => {
  const { addToCart, setSelectedProductModal, selectedVehicle } = useStore();
  const [imageError, setImageError] = useState(false);
  const [addedFeedback, setAddedFeedback] = useState(false);

  const activeVariations = (product.variations || []).filter(v => v.isActive !== false);
  const hasMultipleVariations = activeVariations.length > 0;
  const effectiveStock = hasMultipleVariations
    ? activeVariations.reduce((sum, v) => sum + Math.max(0, v.stock), 0)
    : product.stock;
  const isOutOfStock = effectiveStock <= 0;

  const isCompatibleWithSelectedVehicle = selectedVehicle
    ? product.vehicleCompatibilities && product.vehicleCompatibilities.length > 0
      ? product.vehicleCompatibilities.some(vc => {
          if (vc.isUniversal) return true;
          const yr = selectedVehicle.year ? parseInt(selectedVehicle.year, 10) : null;
          const mkOk = !selectedVehicle.make || !vc.make || vc.make.toLowerCase() === selectedVehicle.make.toLowerCase();
          const mdOk = !selectedVehicle.model || vc.model.toLowerCase().includes(selectedVehicle.model.toLowerCase());
          const yrOk = !yr || Number.isNaN(yr) || ((!vc.yearFrom || vc.yearFrom <= yr) && (!vc.yearTo || vc.yearTo >= yr));
          return mkOk && mdOk && yrOk;
        })
      : (product.compatibleVehicles?.includes('Universal') ||
         product.compatibleVehicles?.includes('All Vehicles') ||
         product.compatibleVehicles?.some(v => v.toLowerCase().includes(selectedVehicle.model.toLowerCase())))
    : null;

  const handleAddToCart = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (isOutOfStock) return;
    if (hasMultipleVariations) {
      setSelectedProductModal(product);
      return;
    }

    const res = addToCart(product, 1);
    if (res.success) {
      setAddedFeedback(true);
      setTimeout(() => setAddedFeedback(false), 1500);
    }
  };

  const statusTag = isOutOfStock
    ? { label: 'Out of Stock', cls: 'bg-[#0B0D0C]/90 text-[#FFFFFF] border-[#2E3430]' }
    : selectedVehicle && isCompatibleWithSelectedVehicle
    ? { label: `Fits ${selectedVehicle.model}`, cls: 'bg-[#75B900] text-[#0B0D0C] border-[#75B900] font-bold' }
    : effectiveStock <= 5
    ? { label: `Only ${effectiveStock} left`, cls: 'bg-[#FFFFFF]/95 text-[#0B0D0C] border-[#D7DDD3] font-semibold' }
    : null;

  return (
    <article className="group flex flex-col bg-[#FFFFFF] border border-[#E3E7E0] hover:border-[#75B900] rounded-xl overflow-hidden transition-all duration-200 hover:-translate-y-0.5 shadow-xs hover:shadow-md">
      {/* Clickable Product Image */}
      <button
        type="button"
        onClick={() => setSelectedProductModal(product)}
        className="relative aspect-[4/3] w-full overflow-hidden bg-[#F3F5F2] flex items-center justify-center cursor-pointer text-left focus-visible:outline-none"
        aria-label={`View details for ${product.name}`}
      >
        {!imageError ? (
          <img
            src={resolveImage(product.image, product.id)}
            alt={product.name}
            loading="lazy"
            decoding="async"
            onError={(e) => {
              onImageErrorFallback(e);
              setImageError(true);
            }}
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover object-center transition-transform duration-300 group-hover:scale-[1.03]"
          />
        ) : (
          <img
            src={FALLBACK_IMAGE}
            alt={product.name}
            loading="lazy"
            className="w-full h-full object-cover object-center opacity-85"
          />
        )}

        {statusTag && (
          <span
            className={`absolute top-2.5 right-2.5 px-2.5 py-0.5 border text-[11px] rounded shadow-xs tabular-nums ${statusTag.cls}`}
          >
            {statusTag.label}
          </span>
        )}
      </button>

      {/* Product Details */}
      <div className="p-4 flex-1 flex flex-col justify-between">
        <div>
          <div className="flex items-center justify-between gap-2 text-xs text-[#5B635E] mb-1.5">
            <span className="uppercase tracking-wider text-[11px] font-mono font-medium text-[#4A7700] truncate">
              {product.subcategoryName || product.categoryName || product.category.replace('-', ' ')}
            </span>
            <div className="flex items-center gap-1 text-[#0B0D0C] shrink-0">
              <Star className="w-3.5 h-3.5 fill-[#75B900] text-[#75B900]" aria-hidden="true" />
              <span className="font-semibold tabular-nums font-mono">{product.rating}</span>
              <span className="text-[#6E7771] tabular-nums">({product.reviewCount})</span>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setSelectedProductModal(product)}
            className="text-left cursor-pointer w-full"
          >
            <h3 className="text-sm sm:text-[15px] font-semibold text-[#0B0D0C] line-clamp-2 leading-snug group-hover:text-[#4A7700] transition-colors">
              {product.name}
            </h3>
          </button>

          <div className="mt-1.5 flex items-center gap-1.5 text-xs text-[#5B635E]">
            {product.brand && (
              <>
                <span className="font-medium text-[#373D39] shrink-0">{product.brand}</span>
                <span aria-hidden="true" className="text-[#C5CCC0]">·</span>
              </>
            )}
            <span className="truncate">{product.sellerName || 'Mesam Enterprises Direct'}</span>
            <span aria-hidden="true" className="text-[#C5CCC0]">·</span>
            <span className="text-[#6E7771] shrink-0">{product.dispatchCity || 'Lahore'}</span>
          </div>
        </div>

        {/* Pricing & Add Action */}
        <div className="mt-4 pt-3 border-t border-[#E9ECE7] flex items-center justify-between gap-3">
          <div>
            <div className="flex items-baseline gap-1.5">
              <span className="text-base font-bold text-[#0B0D0C] font-mono tabular-nums">
                ${product.price.toFixed(2)}
              </span>
              {product.originalPrice && product.originalPrice > product.price && (
                <span className="text-xs text-[#7D8680] line-through font-mono tabular-nums">
                  ${product.originalPrice.toFixed(2)}
                </span>
              )}
            </div>
            <span className="text-[11px] text-[#5B635E] tabular-nums">
              {isOutOfStock
                ? 'Unavailable'
                : hasMultipleVariations
                ? `${activeVariations.length} options · ${effectiveStock} in stock`
                : `${effectiveStock} in stock`}
            </span>
          </div>

          <button
            type="button"
            onClick={handleAddToCart}
            disabled={isOutOfStock}
            className={`px-3.5 py-2 min-h-[40px] rounded-lg text-xs font-bold inline-flex items-center gap-1.5 transition-colors shrink-0 whitespace-nowrap ${
              isOutOfStock
                ? 'bg-[#F3F5F2] text-[#8B948D] cursor-not-allowed border border-[#E3E7E0]'
                : addedFeedback
                ? 'bg-[#0B0D0C] text-[#75B900] cursor-pointer'
                : 'bg-[#75B900] hover:bg-[#66A300] text-[#0B0D0C] cursor-pointer'
            }`}
          >
            {isOutOfStock ? (
              <span>Sold Out</span>
            ) : addedFeedback ? (
              <>
                <Check className="w-3.5 h-3.5" />
                <span>Added</span>
              </>
            ) : hasMultipleVariations ? (
              <>
                <Layers className="w-3.5 h-3.5" />
                <span>Options</span>
              </>
            ) : (
              <>
                <ShoppingBag className="w-3.5 h-3.5" />
                <span>Add to Cart</span>
              </>
            )}
          </button>
        </div>
      </div>
    </article>
  );
};
