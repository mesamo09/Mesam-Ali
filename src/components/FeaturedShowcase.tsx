import React from 'react';
import { useStore } from '../context/StoreContext';
import { ProductCard } from './ProductCard';
import { ProductCatalog } from './ProductCatalog';
import { CategoryId } from '../types';
import {
  ArrowRight,
  Sparkles,
  Wrench,
  ShieldCheck,
  Cpu,
  Car,
  Sun,
  Layers,
  Droplet,
  CheckCircle2,
  Truck,
  CreditCard,
  Store,
  Package
} from 'lucide-react';

const CATEGORY_ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
  'interior': Car,
  'exterior': ShieldCheck,
  'cleaning': Droplet,
  'safety': Wrench,
  'electronics': Cpu,
  'storage': Layers,
  'lighting': Sun,
  'car-care': Sparkles,
};

export const FeaturedShowcase: React.FC = () => {
  const { products, categories, setSelectedCategory, scrollToSection, setIsSellerModalOpen } = useStore();

  const featuredProducts = products.filter(p => p.isFeatured).slice(0, 4);

  const handleCategoryClick = (catId: CategoryId) => {
    setSelectedCategory(catId);
    scrollToSection('catalog');
  };

  return (
    <div className="bg-[#FFFFFF] space-y-16 sm:space-y-20 py-14 sm:py-18">
      {/* Product Categories Section */}
      <section id="categories" aria-labelledby="categories-heading" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 scroll-mt-24">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div>
            <p className="text-xs font-mono font-semibold text-[#4A7700] tracking-wide mb-1.5 uppercase">
              Product Categories
            </p>
            <h2 id="categories-heading" className="font-display text-2xl sm:text-3xl font-bold text-[#0B0D0C] text-balance">
              Shop by Accessory Category
            </h2>
            <p className="text-sm text-[#4E5550] mt-1">
              Explore specialized gear tailored to outfit, protect, and maintain your vehicle.
            </p>
          </div>

          <a
            href="#catalog"
            onClick={(e) => {
              e.preventDefault();
              setSelectedCategory('all');
              scrollToSection('catalog');
            }}
            className="text-xs font-semibold text-[#4A7700] hover:text-[#0B0D0C] inline-flex items-center gap-1.5 cursor-pointer self-start sm:self-auto whitespace-nowrap transition-colors"
          >
            <span>Browse All Categories</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </a>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5 sm:gap-5">
          {categories.map(cat => {
            const Icon = CATEGORY_ICONS[cat.id] || Package;
            const count =
              typeof cat.itemCount === 'number'
                ? cat.itemCount
                : products.filter(p => p.category === cat.id || p.subcategory === cat.id).length;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => handleCategoryClick(cat.id)}
                className="group p-4 sm:p-5 rounded-xl bg-[#FFFFFF] border border-[#E3E7E0] hover:border-[#75B900] text-left transition-all duration-200 hover:-translate-y-0.5 shadow-xs hover:shadow-md cursor-pointer flex flex-col justify-between"
              >
                <div>
                  <div className="w-10 h-10 rounded-lg bg-[#F3F5F2] border border-[#E3E7E0] text-[#0B0D0C] group-hover:bg-[#75B900] group-hover:border-[#75B900] flex items-center justify-center mb-3.5 transition-colors">
                    <Icon className="w-5 h-5" />
                  </div>
                  <h3 className="text-sm font-semibold text-[#0B0D0C] group-hover:text-[#4A7700] transition-colors">
                    {cat.name}
                  </h3>
                  <p className="text-xs text-[#4E5550] mt-1 line-clamp-2 leading-relaxed">
                    {cat.description}
                  </p>
                </div>
                <p className="text-xs text-[#5B635E] font-mono mt-3 pt-2.5 border-t border-[#E9ECE7] tabular-nums">
                  {count} {count === 1 ? 'product' : 'products'}
                </p>
              </button>
            );
          })}
        </div>
      </section>

      {/* Featured Products Spotlight */}
      <section id="products" aria-labelledby="featured-heading" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 scroll-mt-24">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div>
            <p className="text-xs font-mono font-semibold text-[#4A7700] tracking-wide mb-1.5 uppercase">
              Featured Products
            </p>
            <h2 id="featured-heading" className="font-display text-2xl sm:text-3xl font-bold text-[#0B0D0C] text-balance">
              Featured Accessories
            </h2>
            <p className="text-sm text-[#4E5550] mt-1">
              Customer-favorite interior upgrades, detailing kits, and automotive electronics.
            </p>
          </div>

          <a
            href="#catalog"
            onClick={(e) => {
              e.preventDefault();
              setSelectedCategory('all');
              scrollToSection('catalog');
            }}
            className="px-4 py-2.5 bg-[#0B0D0C] hover:bg-[#171A18] text-[#FFFFFF] text-xs font-semibold rounded-lg transition-colors cursor-pointer inline-flex items-center gap-1.5 self-start sm:self-auto whitespace-nowrap"
          >
            <span>Filter Full Catalog</span>
            <ArrowRight className="w-3.5 h-3.5 text-[#75B900]" />
          </a>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {featuredProducts.map(product => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      </section>

      {/* Full Interactive Filterable Catalog directly on One-Page Storefront */}
      <ProductCatalog />

      {/* Why Choose Us Section */}
      <section id="why-choose-us" aria-labelledby="why-choose-heading" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 scroll-mt-24">
        <div className="rounded-2xl border border-[#E3E7E0] bg-[#F3F5F2] p-6 sm:p-10 lg:p-12">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
            <div className="lg:col-span-5 space-y-4">
              <p className="text-xs font-mono font-semibold text-[#4A7700] tracking-wide uppercase">
                Why Choose Us
              </p>
              <h2 id="why-choose-heading" className="font-display text-2xl sm:text-3xl font-bold text-[#0B0D0C] leading-snug text-balance">
                Built for Drivers Who Expect Exact Fitment & Reliable Quality.
              </h2>
              <p className="text-sm text-[#373D39] leading-relaxed">
                Sourcing car accessories shouldn’t mean guessing specifications or worrying about compatibility. Mesam Enterprises brings together vetted automotive accessory sellers in one transparent marketplace—complete with clear technical specs, vehicle fitment checks, and real-time order tracking.
              </p>
              <div className="pt-2 flex flex-wrap gap-3">
                <a
                  href="#catalog"
                  onClick={(e) => {
                    e.preventDefault();
                    setSelectedCategory('all');
                    scrollToSection('catalog');
                  }}
                  className="px-5 py-2.5 bg-[#75B900] hover:bg-[#66A300] text-[#0B0D0C] font-bold text-xs rounded-lg transition-colors cursor-pointer inline-flex items-center gap-1.5"
                >
                  <span>Shop Verified Parts</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </a>
                <button
                  type="button"
                  onClick={() => setIsSellerModalOpen(true)}
                  className="px-4 py-2.5 bg-[#FFFFFF] hover:bg-[#EAEFEA] border border-[#D7DDD3] text-[#0B0D0C] font-semibold text-xs rounded-lg transition-colors cursor-pointer inline-flex items-center gap-1.5"
                >
                  <Store className="w-3.5 h-3.5 text-[#4A7700]" />
                  <span>Sell on Mesam</span>
                </button>
              </div>
            </div>

            <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="p-5 rounded-xl bg-[#FFFFFF] border border-[#E3E7E0] shadow-xs space-y-2">
                <CheckCircle2 className="w-5 h-5 text-[#4A7700]" />
                <h3 className="text-sm font-semibold text-[#0B0D0C]">Guaranteed Vehicle Compatibility</h3>
                <p className="text-xs text-[#4E5550] leading-relaxed">
                  Filter accessories by make, model, and year before adding to your cart so every part fits right out of the box.
                </p>
              </div>

              <div className="p-5 rounded-xl bg-[#FFFFFF] border border-[#E3E7E0] shadow-xs space-y-2">
                <ShieldCheck className="w-5 h-5 text-[#4A7700]" />
                <h3 className="text-sm font-semibold text-[#0B0D0C]">CNIC & Bank-Verified Sellers</h3>
                <p className="text-xs text-[#4E5550] leading-relaxed">
                  Independent auto accessory stores undergo identity and bank verification before listing products on our storefront.
                </p>
              </div>

              <div className="p-5 rounded-xl bg-[#FFFFFF] border border-[#E3E7E0] shadow-xs space-y-2">
                <CreditCard className="w-5 h-5 text-[#4A7700]" />
                <h3 className="text-sm font-semibold text-[#0B0D0C]">Trusted Pakistan Payment Options</h3>
                <p className="text-xs text-[#4E5550] leading-relaxed">
                  Pay comfortably via Cash on Delivery, Meezan Bank transfer, JazzCash, or Easypaisa with transparent TRX verification.
                </p>
              </div>

              <div className="p-5 rounded-xl bg-[#FFFFFF] border border-[#E3E7E0] shadow-xs space-y-2">
                <Truck className="w-5 h-5 text-[#4A7700]" />
                <h3 className="text-sm font-semibold text-[#0B0D0C]">Direct Dispatch & Live Tracking</h3>
                <p className="text-xs text-[#4E5550] leading-relaxed">
                  Follow every parcel from seller dispatch in Lahore or Karachi to doorstep delivery with live courier tracking codes.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
