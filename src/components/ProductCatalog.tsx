import React, { useState, useEffect, useMemo } from 'react';
import { useStore } from '../context/StoreContext';
import { ProductCard } from './ProductCard';
import { Product } from '../types';
import { djangoApi } from '../lib/djangoApi';
import { resolveImage } from '../assets/images';
import { Search, X, AlertCircle, ChevronLeft, ChevronRight, SlidersHorizontal } from 'lucide-react';

type SortOption = 'featured' | 'price-asc' | 'price-desc' | 'rating' | 'newest' | 'name-asc';

export const ProductCatalog: React.FC = () => {
  const {
    products,
    categories,
    allCategories,
    totalProductsCount,
    catalogBrands,
    selectedCategory,
    setSelectedCategory,
    searchQuery,
    setSearchQuery,
    selectedVehicle,
    setSelectedVehicle,
    isDjangoConnected,
  } = useStore();

  const [selectedSubcategory, setSelectedSubcategory] = useState<string>('all');
  const [selectedBrand, setSelectedBrand] = useState<string>('all');
  const [minPrice, setMinPrice] = useState<string>('');
  const [maxPrice, setMaxPrice] = useState<string>('');
  const [inStockOnly, setInStockOnly] = useState(false);
  const [sortBy, setSortBy] = useState<SortOption>('featured');
  const [page, setPage] = useState<number>(1);
  const [pageSize, setPageSize] = useState<number>(12);
  const [showMoreFilters, setShowMoreFilters] = useState<boolean>(false);

  const [debouncedQuery, setDebouncedQuery] = useState<string>(searchQuery);
  const [serverItems, setServerItems] = useState<Product[] | null>(null);
  const [serverMeta, setServerMeta] = useState<{
    totalCount: number;
    totalPages: number;
    hasNext: boolean;
    hasPrevious: boolean;
    brands: string[];
    categoryCounts: Record<string, number>;
  } | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(false);

  // Debounce search query
  useEffect(() => {
    const t = setTimeout(() => setDebouncedQuery(searchQuery), 220);
    return () => clearTimeout(t);
  }, [searchQuery]);

  // Reset subcategory and page when top-level category changes
  useEffect(() => {
    setSelectedSubcategory('all');
    setPage(1);
  }, [selectedCategory]);

  // Reset to page 1 when filters change
  useEffect(() => {
    setPage(1);
  }, [debouncedQuery, selectedSubcategory, selectedBrand, minPrice, maxPrice, inStockOnly, sortBy, selectedVehicle, pageSize]);

  // Fetch paginated & indexed results from Django when connected
  useEffect(() => {
    if (!isDjangoConnected) {
      setServerItems(null);
      setServerMeta(null);
      return;
    }

    let cancelled = false;
    const fetchPage = async () => {
      setIsLoading(true);
      const res = await djangoApi.listProducts({
        q: debouncedQuery.trim() || undefined,
        category: selectedCategory !== 'all' ? selectedCategory : undefined,
        subcategory: selectedSubcategory !== 'all' ? selectedSubcategory : undefined,
        brand: selectedBrand !== 'all' ? selectedBrand : undefined,
        inStock: inStockOnly || undefined,
        minPrice: minPrice.trim() || undefined,
        maxPrice: maxPrice.trim() || undefined,
        make: selectedVehicle?.make || undefined,
        model: selectedVehicle?.model || undefined,
        year: selectedVehicle?.year || undefined,
        sort: sortBy,
        page,
        pageSize,
      });

      if (!cancelled) {
        setIsLoading(false);
        if (res.ok && res.data && Array.isArray(res.data.items)) {
          setServerItems(
            res.data.items.map(p => ({
              ...p,
              image: resolveImage(p.image, p.id),
            }))
          );
          setServerMeta({
            totalCount: res.data.totalCount,
            totalPages: res.data.totalPages,
            hasNext: res.data.hasNext,
            hasPrevious: res.data.hasPrevious,
            brands: res.data.facets?.brands || catalogBrands,
            categoryCounts: res.data.facets?.categoryCounts || {},
          });
        }
      }
    };

    fetchPage();
    return () => {
      cancelled = true;
    };
  }, [
    isDjangoConnected,
    debouncedQuery,
    selectedCategory,
    selectedSubcategory,
    selectedBrand,
    inStockOnly,
    minPrice,
    maxPrice,
    selectedVehicle,
    sortBy,
    page,
    pageSize,
    catalogBrands,
    products,
  ]);

  const activeCategoryObj = selectedCategory === 'all'
    ? null
    : categories.find(c => c.id === selectedCategory) || allCategories.find(c => c.id === selectedCategory) || null;

  const activeSubcategories = useMemo(() => {
    if (!activeCategoryObj) return [];
    if (activeCategoryObj.subcategories && activeCategoryObj.subcategories.length > 0) {
      return activeCategoryObj.subcategories;
    }
    return allCategories.filter(c => c.parentId === activeCategoryObj.id);
  }, [activeCategoryObj, allCategories]);

  // Offline / immediate fallback filtering when server hasn't responded yet
  const localFiltered = useMemo(() => {
    const minP = minPrice.trim() ? parseFloat(minPrice) : null;
    const maxP = maxPrice.trim() ? parseFloat(maxPrice) : null;
    const yr = selectedVehicle?.year ? parseInt(selectedVehicle.year, 10) : null;

    return products
      .filter(p => {
        if (selectedCategory !== 'all' && p.category !== selectedCategory && p.subcategory !== selectedCategory) {
          return false;
        }
        if (selectedSubcategory !== 'all' && p.subcategory !== selectedSubcategory && p.category !== selectedSubcategory) {
          return false;
        }
        if (selectedBrand !== 'all' && (p.brand || '').toLowerCase() !== selectedBrand.toLowerCase()) {
          return false;
        }
        if (minP !== null && !Number.isNaN(minP) && p.price < minP) return false;
        if (maxP !== null && !Number.isNaN(maxP) && p.price > maxP) return false;

        if (debouncedQuery.trim()) {
          const query = debouncedQuery.toLowerCase();
          const matchesName = p.name.toLowerCase().includes(query);
          const matchesSku = (p.sku || '').toLowerCase().includes(query) ||
            (p.variations || []).some(v => v.sku.toLowerCase().includes(query) || v.name.toLowerCase().includes(query));
          const matchesBrand = (p.brand || '').toLowerCase().includes(query);
          const matchesDesc = p.description.toLowerCase().includes(query);
          const matchesFeatures = p.features.some(f => f.toLowerCase().includes(query));
          const matchesSeller = p.sellerName?.toLowerCase().includes(query);
          if (!matchesName && !matchesSku && !matchesBrand && !matchesDesc && !matchesFeatures && !matchesSeller) {
            return false;
          }
        }

        if (inStockOnly && p.stock <= 0) {
          return false;
        }

        if (selectedVehicle) {
          if (p.vehicleCompatibilities && p.vehicleCompatibilities.length > 0) {
            const ok = p.vehicleCompatibilities.some(vc => {
              if (vc.isUniversal) return true;
              const mkOk = !selectedVehicle.make || !vc.make || vc.make.toLowerCase() === selectedVehicle.make.toLowerCase();
              const mdOk = !selectedVehicle.model || vc.model.toLowerCase().includes(selectedVehicle.model.toLowerCase());
              const yrOk = !yr || Number.isNaN(yr) ||
                ((!vc.yearFrom || vc.yearFrom <= yr) && (!vc.yearTo || vc.yearTo >= yr));
              return mkOk && mdOk && yrOk;
            });
            if (!ok) return false;
          } else {
            const isUniversal = p.compatibleVehicles?.includes('Universal') || p.compatibleVehicles?.includes('All Vehicles');
            const matchesModel = p.compatibleVehicles?.some(v =>
              v.toLowerCase().includes(selectedVehicle.model.toLowerCase())
            );
            if (!isUniversal && !matchesModel) return false;
          }
        }

        return true;
      })
      .sort((a, b) => {
        if (sortBy === 'price-asc') return a.price - b.price;
        if (sortBy === 'price-desc') return b.price - a.price;
        if (sortBy === 'rating') return b.rating - a.rating;
        if (sortBy === 'name-asc') return a.name.localeCompare(b.name);
        if (a.isFeatured && !b.isFeatured) return -1;
        if (!a.isFeatured && b.isFeatured) return 1;
        return 0;
      });
  }, [
    products,
    selectedCategory,
    selectedSubcategory,
    selectedBrand,
    minPrice,
    maxPrice,
    debouncedQuery,
    inStockOnly,
    selectedVehicle,
    sortBy,
  ]);

  const displayedProducts = serverItems ?? localFiltered.slice((page - 1) * pageSize, page * pageSize);
  const totalMatching = serverMeta ? serverMeta.totalCount : localFiltered.length;
  const totalPages = serverMeta ? serverMeta.totalPages : Math.max(1, Math.ceil(localFiltered.length / pageSize));
  const availableBrands = useMemo(() => {
    if (serverMeta?.brands && serverMeta.brands.length > 0) return serverMeta.brands;
    if (catalogBrands.length > 0) return catalogBrands;
    return Array.from(new Set(products.map(p => p.brand).filter((b): b is string => Boolean(b && b.trim())))).sort();
  }, [serverMeta, catalogBrands, products]);

  const handleResetFilters = () => {
    setSelectedCategory('all');
    setSelectedSubcategory('all');
    setSelectedBrand('all');
    setMinPrice('');
    setMaxPrice('');
    setSearchQuery('');
    setInStockOnly(false);
    setSelectedVehicle(null);
    setSortBy('featured');
    setPage(1);
  };

  return (
    <section id="catalog" aria-labelledby="catalog-heading" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-10 scroll-mt-24">
      {/* Section Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-6">
        <div>
          <p className="text-xs font-mono font-semibold text-[#4A7700] tracking-wide uppercase mb-1">
            Mesam Enterprises Catalog
          </p>
          <h2 id="catalog-heading" className="font-display text-2xl sm:text-3xl font-bold text-[#0B0D0C] text-balance">
            {activeCategoryObj ? activeCategoryObj.name : 'All Automotive Accessories'}
          </h2>
          <p className="text-sm text-[#4E5550] mt-1">
            {activeCategoryObj
              ? activeCategoryObj.description
              : 'Tested for durability, verified for fitment, and ready for nationwide dispatch.'}
          </p>
        </div>

        {/* Search Bar */}
        <div className="relative w-full md:w-88">
          <label htmlFor="catalog-search" className="sr-only">Search car accessories by name, SKU, brand, or vehicle</label>
          <Search className="w-4 h-4 text-[#5B635E] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            id="catalog-search"
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search name, SKU, brand, vehicle..."
            className="w-full bg-[#F3F5F2] border border-[#D7DDD3] rounded-lg pl-10 pr-9 py-2.5 text-sm text-[#0B0D0C] placeholder-[#6E7771] focus:outline-none focus:border-[#75B900] focus:bg-[#FFFFFF] transition-colors"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              aria-label="Clear search query"
              className="absolute right-3 top-1/2 -translate-y-1/2 text-[#5B635E] hover:text-[#0B0D0C] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Category Filter Tabs */}
      <div role="tablist" aria-label="Product categories" className="flex items-center gap-2 overflow-x-auto pb-3 mb-4 no-scrollbar border-b border-[#E3E7E0]">
        <button
          role="tab"
          aria-selected={selectedCategory === 'all'}
          onClick={() => setSelectedCategory('all')}
          className={`px-3.5 py-2 rounded-lg text-xs whitespace-nowrap transition-colors cursor-pointer shrink-0 ${
            selectedCategory === 'all'
              ? 'bg-[#75B900] text-[#0B0D0C] font-bold'
              : 'bg-[#F3F5F2] text-[#373D39] hover:text-[#0B0D0C] hover:bg-[#E7ECE4] border border-[#E3E7E0] font-medium'
          }`}
        >
          All Accessories ({totalProductsCount || products.length})
        </button>

        {categories.map(cat => {
          const count =
            typeof cat.itemCount === 'number'
              ? cat.itemCount
              : products.filter(p => p.category === cat.id || p.subcategory === cat.id).length;
          const isSelected = selectedCategory === cat.id;
          return (
            <button
              key={cat.id}
              role="tab"
              aria-selected={isSelected}
              onClick={() => setSelectedCategory(cat.id)}
              className={`px-3.5 py-2 rounded-lg text-xs whitespace-nowrap transition-colors cursor-pointer shrink-0 ${
                isSelected
                  ? 'bg-[#75B900] text-[#0B0D0C] font-bold'
                  : 'bg-[#F3F5F2] text-[#373D39] hover:text-[#0B0D0C] hover:bg-[#E7ECE4] border border-[#E3E7E0] font-medium'
              }`}
            >
              {cat.name} ({count})
            </button>
          );
        })}
      </div>

      {/* Subcategory Pills (visible when active category has child subcategories) */}
      {activeSubcategories.length > 0 && (
        <div className="flex items-center gap-2 overflow-x-auto pb-3 mb-4 no-scrollbar">
          <span className="text-[11px] font-mono uppercase text-[#5B635E] shrink-0">Subcategories:</span>
          <button
            type="button"
            onClick={() => setSelectedSubcategory('all')}
            className={`px-3 py-1 rounded-md text-xs whitespace-nowrap cursor-pointer ${
              selectedSubcategory === 'all'
                ? 'bg-[#0B0D0C] text-[#75B900] font-semibold'
                : 'bg-[#F3F5F2] text-[#373D39] border border-[#E3E7E0] hover:text-[#0B0D0C]'
            }`}
          >
            All {activeCategoryObj?.name}
          </button>
          {activeSubcategories.map(sub => {
            const subCount = serverMeta?.categoryCounts?.[sub.id] ?? sub.itemCount;
            return (
              <button
                key={sub.id}
                type="button"
                onClick={() => setSelectedSubcategory(sub.id)}
                className={`px-3 py-1 rounded-md text-xs whitespace-nowrap cursor-pointer ${
                  selectedSubcategory === sub.id
                    ? 'bg-[#0B0D0C] text-[#75B900] font-semibold'
                    : 'bg-[#F3F5F2] text-[#373D39] border border-[#E3E7E0] hover:text-[#0B0D0C]'
                }`}
              >
                {sub.name}{typeof subCount === 'number' ? ` (${subCount})` : ''}
              </button>
            );
          })}
        </div>
      )}

      {/* Filter and Sort Toolbar */}
      <div className="space-y-3 mb-6 text-xs text-[#373D39]">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3 sm:gap-4">
            <span className="font-mono text-[#5B635E] tabular-nums">
              {isLoading ? 'Updating catalogue...' : (
                <>
                  Showing <strong className="text-[#0B0D0C]">{displayedProducts.length}</strong> of{' '}
                  <strong className="text-[#0B0D0C]">{totalMatching}</strong> items
                </>
              )}
            </span>

            <label className="flex items-center gap-2 cursor-pointer select-none py-1">
              <input
                type="checkbox"
                checked={inStockOnly}
                onChange={(e) => setInStockOnly(e.target.checked)}
                className="rounded border-[#C5CCC0] accent-[#75B900] w-4 h-4"
              />
              <span className="font-medium text-[#0B0D0C]">In-stock only</span>
            </label>

            <button
              type="button"
              onClick={() => setShowMoreFilters(!showMoreFilters)}
              className={`px-2.5 py-1.5 rounded-lg border text-xs inline-flex items-center gap-1.5 cursor-pointer ${
                showMoreFilters || selectedBrand !== 'all' || minPrice || maxPrice
                  ? 'bg-[#0B0D0C] text-[#75B900] border-[#0B0D0C] font-semibold'
                  : 'bg-[#F3F5F2] text-[#0B0D0C] border-[#D7DDD3]'
              }`}
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              <span>Filters</span>
            </button>

            {selectedVehicle && (
              <div className="flex items-center gap-1.5 text-[#0B0D0C] bg-[#F3F5F2] px-2.5 py-1 rounded-md border border-[#75B900] font-medium">
                <span>
                  {selectedVehicle.year ? `${selectedVehicle.year} ` : ''}
                  {selectedVehicle.make} {selectedVehicle.model}
                </span>
                <button
                  type="button"
                  onClick={() => setSelectedVehicle(null)}
                  className="text-[#4E5550] hover:text-[#0B0D0C] cursor-pointer"
                  aria-label="Remove vehicle filter"
                  title="Remove vehicle filter"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            )}
          </div>

          {/* Sort & Page Size selectors */}
          <div className="flex items-center gap-3 flex-wrap">
            <div className="flex items-center gap-1.5">
              <label htmlFor="catalog-sort" className="text-[#5B635E] font-medium">Sort:</label>
              <select
                id="catalog-sort"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as SortOption)}
                className="bg-[#F3F5F2] border border-[#D7DDD3] rounded-lg px-3 py-1.5 text-xs text-[#0B0D0C] font-medium focus:outline-none focus:border-[#75B900]"
              >
                <option value="featured">Featured First</option>
                <option value="newest">Newest Arrivals</option>
                <option value="price-asc">Price: Low to High</option>
                <option value="price-desc">Price: High to Low</option>
                <option value="rating">Highest Rated</option>
                <option value="name-asc">Name: A to Z</option>
              </select>
            </div>

            <div className="flex items-center gap-1.5">
              <label htmlFor="catalog-page-size" className="text-[#5B635E] font-medium">Per page:</label>
              <select
                id="catalog-page-size"
                value={pageSize}
                onChange={(e) => setPageSize(Number(e.target.value))}
                className="bg-[#F3F5F2] border border-[#D7DDD3] rounded-lg px-2.5 py-1.5 text-xs text-[#0B0D0C] font-mono focus:outline-none focus:border-[#75B900]"
              >
                <option value={12}>12</option>
                <option value={24}>24</option>
                <option value={48}>48</option>
              </select>
            </div>
          </div>
        </div>

        {/* Collapsible Brand & Price Filter Bar */}
        {showMoreFilters && (
          <div className="p-3.5 rounded-xl bg-[#F3F5F2] border border-[#E3E7E0] flex flex-wrap items-end gap-3">
            <div>
              <label htmlFor="catalog-brand" className="block text-[11px] font-mono text-[#4E5550] mb-1">Brand</label>
              <select
                id="catalog-brand"
                value={selectedBrand}
                onChange={(e) => setSelectedBrand(e.target.value)}
                className="bg-[#FFFFFF] border border-[#D7DDD3] rounded-lg px-2.5 py-1.5 text-xs text-[#0B0D0C] min-w-[140px]"
              >
                <option value="all">All Brands</option>
                {availableBrands.map(b => (
                  <option key={b} value={b}>{b}</option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="catalog-min-price" className="block text-[11px] font-mono text-[#4E5550] mb-1">Min Price ($)</label>
              <input
                id="catalog-min-price"
                type="number"
                min="0"
                step="1"
                value={minPrice}
                onChange={(e) => setMinPrice(e.target.value)}
                placeholder="0"
                className="w-24 bg-[#FFFFFF] border border-[#D7DDD3] rounded-lg px-2.5 py-1.5 text-xs font-mono text-[#0B0D0C]"
              />
            </div>

            <div>
              <label htmlFor="catalog-max-price" className="block text-[11px] font-mono text-[#4E5550] mb-1">Max Price ($)</label>
              <input
                id="catalog-max-price"
                type="number"
                min="0"
                step="1"
                value={maxPrice}
                onChange={(e) => setMaxPrice(e.target.value)}
                placeholder="Any"
                className="w-24 bg-[#FFFFFF] border border-[#D7DDD3] rounded-lg px-2.5 py-1.5 text-xs font-mono text-[#0B0D0C]"
              />
            </div>

            <button
              type="button"
              onClick={handleResetFilters}
              className="px-3 py-1.5 rounded-lg bg-[#FFFFFF] border border-[#D7DDD3] text-[#4E5550] hover:text-[#0B0D0C] font-medium cursor-pointer"
            >
              Clear Filters
            </button>
          </div>
        )}
      </div>

      {/* Products Grid */}
      {displayedProducts.length > 0 ? (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {displayedProducts.map(product => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>

          {/* Pagination Controls */}
          {totalPages > 1 && (
            <nav aria-label="Catalog pagination" className="mt-8 pt-6 border-t border-[#E3E7E0] flex items-center justify-between gap-4 text-xs">
              <span className="font-mono text-[#5B635E] tabular-nums">
                Page <strong className="text-[#0B0D0C]">{page}</strong> of <strong className="text-[#0B0D0C]">{totalPages}</strong>
              </span>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={page <= 1}
                  onClick={() => setPage(p => Math.max(1, p - 1))}
                  className="px-3 py-1.5 rounded-lg bg-[#F3F5F2] border border-[#D7DDD3] text-[#0B0D0C] font-medium inline-flex items-center gap-1 cursor-pointer disabled:opacity-40"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                  <span>Previous</span>
                </button>
                <button
                  type="button"
                  disabled={page >= totalPages}
                  onClick={() => setPage(p => Math.min(totalPages, p + 1))}
                  className="px-3 py-1.5 rounded-lg bg-[#0B0D0C] text-[#75B900] font-semibold inline-flex items-center gap-1 cursor-pointer disabled:opacity-40"
                >
                  <span>Next</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </nav>
          )}
        </>
      ) : (
        <div className="p-10 sm:p-12 text-center rounded-2xl bg-[#F3F5F2] border border-[#E3E7E0] my-8">
          <AlertCircle className="w-10 h-10 text-[#5B635E] mx-auto mb-3" />
          <h2 className="text-base font-semibold text-[#0B0D0C] mb-1">
            No matching car accessories found
          </h2>
          <p className="text-xs text-[#4E5550] max-w-md mx-auto mb-5">
            Try adjusting your search keywords, clearing vehicle filters, or viewing all categories.
          </p>
          <button
            type="button"
            onClick={handleResetFilters}
            className="px-4 py-2.5 bg-[#75B900] hover:bg-[#66A300] text-[#0B0D0C] font-bold text-xs rounded-lg transition-colors cursor-pointer"
          >
            Reset All Filters
          </button>
        </div>
      )}
    </section>
  );
};
