import React, { useState, useEffect, useMemo } from 'react';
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
    setIsCheckoutModalOpen
  } = useStore();

  const [quantity, setQuantity] = useState(1);
  const [selectedVariationId, setSelectedVariationId] = useState<string | null>(null);
  const [selectedImage, setSelectedImage] = useState<string>('');
  const [addedNotice, setAddedNotice] = useState(false);
  const [imageError, setImageError] = useState(false);

  const activeVariations = useMemo(
    () => (selectedProductModal?.variations || []).filter(v => v.isActive !== false),
    [selectedProductModal]
  );

  useEffect(() => {
    setQuantity(1);
    setAddedNotice(false);
    setImageError(false);
    if (selectedProductModal) {
      const firstAvail =
        activeVariations.find(v => v.stock > 0) || activeVariations[0] || null;
      setSelectedVariationId(firstAvail?.id || null);
      setSelectedImage(firstAvail?.image || selectedProductModal.image);
    } else {
      setSelectedVariationId(null);
      setSelectedImage('');
    }
  }, [selectedProductModal?.id, activeVariations]);

  useEffect(() => {
    if (!selectedProductModal) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSelectedProductModal(null);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [selectedProductModal, setSelectedProductModal]);

  if (!selectedProductModal) return null;

  const product = selectedProductModal;
  const activeVariation = activeVariations.find(v => v.id === selectedVariationId) || undefined;
  const displayPrice = activeVariation ? activeVariation.price : product.price;
  const displayOriginalPrice = activeVariation?.originalPrice ?? product.originalPrice ?? null;
  const effectiveStock = activeVariation ? activeVariation.stock : product.stock;
  const displaySku = activeVariation?.sku || product.sku || product.id;
  const isOutOfStock = effectiveStock <= 0;

  const galleryImages = Array.from(
    new Set(
      [
        activeVariation?.image,
        product.image,
        ...(product.images || []),
      ].filter((img): img is string => Boolean(img && img.trim()))
    )
  );
  const mainImageSrc = selectedImage || galleryImages[0] || product.image;

  const fitmentText = product.vehicleCompatibilities && product.vehicleCompatibilities.length > 0
    ? product.vehicleCompatibilities
        .map(vc => {
          if (vc.isUniversal) return 'Universal Fit';
          const lbl = `${vc.make} ${vc.model}`.trim();
          if (vc.yearFrom && vc.yearTo && vc.yearFrom !== vc.yearTo) return `${lbl} (${vc.yearFrom}–${vc.yearTo})`;
          if (vc.yearFrom) return `${lbl} (${vc.yearFrom})`;
          return lbl;
        })
        .join(', ')
    : product.compatibleVehicles?.join(', ') || 'Universal spec for all vehicles';

  const handleIncrement = () => {
    if (quantity < effectiveStock) {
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
    const res = addToCart(product, quantity, activeVariation);
    if (res.success) {
      setAddedNotice(true);
      setTimeout(() => setAddedNotice(false), 2000);
    }
  };

  const handleBuyNow = () => {
    if (isOutOfStock) return;
    const res = addToCart(product, quantity, activeVariation);
    if (res.success) {
      setSelectedProductModal(null);
      setIsCheckoutModalOpen(true);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="pdp-modal-title"
      onClick={() => setSelectedProductModal(null)}
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-[#0B0D0C]/75 backdrop-blur-sm overflow-y-auto"
    >
      <div
        className="relative w-full max-w-4xl bg-[#FFFFFF] text-[#0B0D0C] border border-[#E3E7E0] rounded-2xl overflow-hidden shadow-2xl max-h-[92vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Close Button */}
        <button
          type="button"
          onClick={() => setSelectedProductModal(null)}
          className="sticky sm:absolute top-3 right-3 float-right sm:float-none z-10 w-10 h-10 rounded-full bg-[#FFFFFF] hover:bg-[#F3F5F2] border border-[#D7DDD3] text-[#0B0D0C] flex items-center justify-center transition-colors cursor-pointer m-2 sm:m-0 shadow-xs"
          aria-label="Close product details"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-0">
          {/* Left Column: Visual Asset Gallery */}
          <div className="md:col-span-6 bg-[#F3F5F2] flex flex-col justify-between p-5 sm:p-6 border-b md:border-b-0 md:border-r border-[#E3E7E0]">
            <div>
              <div className="relative aspect-[4/3] rounded-xl overflow-hidden bg-[#FFFFFF] flex items-center justify-center border border-[#E3E7E0]">
                {!imageError ? (
                  <img
                    src={resolveImage(mainImageSrc, product.id)}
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
                    className="w-full h-full object-cover opacity-85"
                  />
                )}

                <div className="absolute top-3 left-3">
                  {isOutOfStock ? (
                    <span className="px-2.5 py-1 bg-[#0B0D0C] text-[#FFFFFF] text-xs font-semibold rounded">
                      Out of Stock
                    </span>
                  ) : (
                    <span className="px-2.5 py-1 bg-[#75B900] text-[#0B0D0C] text-xs font-bold rounded tabular-nums">
                      {effectiveStock} in stock
                    </span>
                  )}
                </div>
              </div>

              {galleryImages.length > 1 && (
                <div className="flex items-center gap-2 mt-3 overflow-x-auto pb-1">
                  {galleryImages.map((imgUrl, idx) => (
                    <button
                      key={`${imgUrl}-${idx}`}
                      type="button"
                      onClick={() => {
                        setImageError(false);
                        setSelectedImage(imgUrl);
                      }}
                      className={`w-14 h-14 rounded-lg overflow-hidden border-2 shrink-0 cursor-pointer bg-[#FFFFFF] ${
                        mainImageSrc === imgUrl ? 'border-[#75B900]' : 'border-[#E3E7E0] hover:border-[#0B0D0C]'
                      }`}
                    >
                      <img
                        src={resolveImage(imgUrl, product.id)}
                        alt={`${product.name} view ${idx + 1}`}
                        onError={onImageErrorFallback}
                        className="w-full h-full object-cover"
                      />
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Guarantees Strip */}
            <div className="grid grid-cols-3 gap-2 mt-4 pt-4 border-t border-[#E3E7E0] text-[11px] text-[#373D39]">
              <div className="flex flex-col items-center text-center p-2.5 rounded-lg bg-[#FFFFFF] border border-[#E3E7E0]">
                <ShieldCheck className="w-4 h-4 text-[#4A7700] mb-1" />
                <span className="font-medium">Verified Quality</span>
              </div>
              <div className="flex flex-col items-center text-center p-2.5 rounded-lg bg-[#FFFFFF] border border-[#E3E7E0]">
                <Truck className="w-4 h-4 text-[#4A7700] mb-1" />
                <span className="font-medium">Direct Dispatch</span>
              </div>
              <div className="flex flex-col items-center text-center p-2.5 rounded-lg bg-[#FFFFFF] border border-[#E3E7E0]">
                <RotateCcw className="w-4 h-4 text-[#4A7700] mb-1" />
                <span className="font-medium">7-Day Window</span>
              </div>
            </div>
          </div>

          {/* Right Column: Contiguous Purchase Module & Details */}
          <div className="md:col-span-6 p-5 sm:p-7 flex flex-col justify-between bg-[#FFFFFF]">
            <div className="space-y-4">
              {/* Category, Brand, SKU & Rating */}
              <div className="flex flex-wrap items-center gap-2 text-xs text-[#5B635E]">
                <span className="uppercase font-mono font-semibold text-[#4A7700]">
                  {product.categoryName || product.category.replace('-', ' ')}
                  {product.subcategoryName ? ` / ${product.subcategoryName}` : ''}
                </span>
                {product.brand && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="font-semibold text-[#0B0D0C]">{product.brand}</span>
                  </>
                )}
                <span aria-hidden="true">·</span>
                <div className="flex items-center gap-1">
                  <Star className="w-3.5 h-3.5 fill-[#75B900] text-[#75B900]" />
                  <span className="font-mono tabular-nums font-semibold text-[#0B0D0C]">{product.rating}</span>
                  <span className="text-[#6E7771]">({product.reviewCount} reviews)</span>
                </div>
              </div>

              {/* Title + SKU */}
              <div>
                <h2 id="pdp-modal-title" className="text-xl sm:text-2xl font-display font-bold text-[#0B0D0C] leading-tight text-balance">
                  {product.name}
                </h2>
                <p className="text-[11px] font-mono text-[#5B635E] mt-1">SKU: {displaySku}</p>
              </div>

              {/* Pricing */}
              <div className="flex items-baseline gap-2.5 py-1">
                <span className="text-2xl font-extrabold text-[#0B0D0C] font-mono tabular-nums">
                  ${displayPrice.toFixed(2)}
                </span>
                {displayOriginalPrice && displayOriginalPrice > displayPrice && (
                  <span className="text-sm text-[#7D8680] line-through font-mono tabular-nums">
                    ${displayOriginalPrice.toFixed(2)}
                  </span>
                )}
                {displayOriginalPrice && displayOriginalPrice > displayPrice && (
                  <span className="text-xs text-[#4A7700] font-semibold tabular-nums">
                    Save ${(displayOriginalPrice - displayPrice).toFixed(2)}
                  </span>
                )}
              </div>

              {/* Variations Selector */}
              {activeVariations.length > 0 && (
                <div className="space-y-2 pt-1">
                  <label className="text-xs font-semibold text-[#0B0D0C] uppercase tracking-wider font-mono block">
                    Select Variant / Option
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {activeVariations.map(v => {
                      const isSel = v.id === activeVariation?.id;
                      const soldOut = v.stock <= 0;
                      return (
                        <button
                          key={v.id}
                          type="button"
                          onClick={() => {
                            setSelectedVariationId(v.id);
                            setQuantity(1);
                            if (v.image) {
                              setImageError(false);
                              setSelectedImage(v.image);
                            }
                          }}
                          className={`px-3 py-2 rounded-lg border text-xs text-left cursor-pointer transition-colors ${
                            isSel
                              ? 'bg-[#0B0D0C] text-[#75B900] border-[#0B0D0C] font-bold'
                              : soldOut
                              ? 'bg-[#F3F5F2] text-[#8B948D] border-[#E3E7E0] line-through'
                              : 'bg-[#F3F5F2] text-[#0B0D0C] border-[#D7DDD3] hover:border-[#75B900]'
                          }`}
                        >
                          <span className="block">{v.name}</span>
                          <span className={`text-[10px] font-mono ${isSel ? 'text-[#FFFFFF]' : 'text-[#5B635E]'}`}>
                            ${v.price.toFixed(2)} · {soldOut ? 'Sold out' : `${v.stock} left`}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Description */}
              <p className="text-xs sm:text-sm text-[#373D39] leading-relaxed">
                {product.description}
              </p>

              {/* Multi-Vendor Seller Attribution */}
              <div className="p-3 rounded-lg bg-[#F3F5F2] border border-[#E3E7E0] flex items-center justify-between gap-3 text-xs">
                <div>
                  <span className="text-[#5B635E]">Sold &amp; Dispatched by:</span>{' '}
                  <span className="font-semibold text-[#0B0D0C]">{product.sellerName || 'Mesam Enterprises Direct'}</span>
                  <span className="text-[#5B635E] text-[11px] block mt-0.5">
                    Dispatches from {product.dispatchCity || 'Lahore'} · 7-Day Inspection Window
                  </span>
                </div>
                <span className="text-[11px] text-[#4A7700] font-semibold shrink-0">
                  Verified Seller
                </span>
              </div>

              {/* Vehicle Compatibility */}
              <div className="p-3 rounded-lg bg-[#F3F5F2] border border-[#E3E7E0] flex items-start gap-2.5 text-xs">
                <Car className="w-4 h-4 text-[#4A7700] shrink-0 mt-0.5" />
                <div>
                  <span className="font-semibold text-[#0B0D0C]">Vehicle Compatibility: </span>
                  <span className="text-[#373D39]">{fitmentText}</span>
                </div>
              </div>

              {/* Key Features */}
              {product.features && product.features.length > 0 && (
                <div className="space-y-1.5 pt-1">
                  <h3 className="text-xs font-semibold text-[#0B0D0C] uppercase tracking-wider font-mono">
                    Key Features
                  </h3>
                  <ul className="space-y-1 text-xs text-[#373D39]">
                    {product.features.map((feature, idx) => (
                      <li key={idx} className="flex items-start gap-2">
                        <span className="w-1.5 h-1.5 rounded-full bg-[#75B900] shrink-0 mt-1.5" />
                        <span>{feature}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Specifications */}
              {product.specifications && Object.keys(product.specifications).length > 0 && (
                <div className="space-y-1.5 pt-1">
                  <h3 className="text-xs font-semibold text-[#0B0D0C] uppercase tracking-wider font-mono">
                    Specifications
                  </h3>
                  <div className="grid grid-cols-2 gap-2 text-xs">
                    {Object.entries(product.specifications).map(([key, val]) => (
                      <div key={key} className="bg-[#F3F5F2] p-2.5 rounded-lg border border-[#E3E7E0]">
                        <span className="text-[#5B635E] block text-[10px] uppercase font-mono">{key}</span>
                        <span className="text-[#0B0D0C] font-medium">{val}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Purchase Action Box */}
            <div className="mt-6 pt-5 border-t border-[#E3E7E0] space-y-3">
              {isOutOfStock ? (
                <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-800 flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>This item is currently sold out. Please check back soon or select another option.</span>
                </div>
              ) : (
                <div className="flex items-center gap-3">
                  {/* Quantity Stepper */}
                  <div className="flex items-center bg-[#F3F5F2] border border-[#D7DDD3] rounded-lg p-1">
                    <button
                      type="button"
                      onClick={handleDecrement}
                      disabled={quantity <= 1}
                      className="w-9 h-9 flex items-center justify-center text-[#0B0D0C] hover:bg-[#FFFFFF] rounded disabled:opacity-30 cursor-pointer"
                      aria-label="Decrease quantity"
                    >
                      <Minus className="w-3.5 h-3.5" />
                    </button>
                    <span className="w-8 text-center text-xs font-mono font-bold text-[#0B0D0C] tabular-nums">
                      {quantity}
                    </span>
                    <button
                      type="button"
                      onClick={handleIncrement}
                      disabled={quantity >= effectiveStock}
                      className="w-9 h-9 flex items-center justify-center text-[#0B0D0C] hover:bg-[#FFFFFF] rounded disabled:opacity-30 cursor-pointer"
                      aria-label="Increase quantity"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={handleAddToCart}
                    className="flex-1 py-3 px-4 bg-[#75B900] hover:bg-[#66A300] text-[#0B0D0C] font-bold text-xs rounded-lg transition-colors flex items-center justify-center gap-2 cursor-pointer"
                  >
                    {addedNotice ? (
                      <>
                        <Check className="w-4 h-4" />
                        <span>Added to Cart</span>
                      </>
                    ) : (
                      <>
                        <ShoppingBag className="w-4 h-4" />
                        <span>Add to Cart — ${(displayPrice * quantity).toFixed(2)}</span>
                      </>
                    )}
                  </button>
                </div>
              )}

              {!isOutOfStock && (
                <button
                  type="button"
                  onClick={handleBuyNow}
                  className="w-full py-2.5 px-4 bg-[#0B0D0C] hover:bg-[#171A18] text-[#FFFFFF] font-semibold text-xs rounded-lg transition-colors cursor-pointer"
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
