import React from 'react';
import { Category, ProductVariation, VehicleCompatibilityRow } from '../types';
import { AVAILABLE_IMAGE_OPTIONS } from '../assets/images';
import { Plus, Trash2, Car, Layers } from 'lucide-react';

export interface ProductEditorFormState {
  sku: string;
  name: string;
  brand: string;
  category: string;
  subcategory: string;
  price: string;
  originalPrice: string;
  stock: string;
  image: string;
  galleryText: string;
  description: string;
  featuresText: string;
  vehicleCompatibilities: VehicleCompatibilityRow[];
  variations: ProductVariation[];
}

interface CatalogProductFormFieldsProps {
  form: ProductEditorFormState;
  setForm: React.Dispatch<React.SetStateAction<ProductEditorFormState>>;
  categories: Category[];
  allCategories: Category[];
}

export const CatalogProductFormFields: React.FC<CatalogProductFormFieldsProps> = ({
  form,
  setForm,
  categories,
  allCategories,
}) => {
  const childSubcategories = allCategories.filter(c => c.parentId === form.category);

  const handleAddCompat = () => {
    setForm(prev => ({
      ...prev,
      vehicleCompatibilities: [
        ...prev.vehicleCompatibilities,
        { make: '', model: '', yearFrom: null, yearTo: null, isUniversal: false },
      ],
    }));
  };

  const handleUpdateCompat = (idx: number, patch: Partial<VehicleCompatibilityRow>) => {
    setForm(prev => ({
      ...prev,
      vehicleCompatibilities: prev.vehicleCompatibilities.map((row, i) =>
        i === idx ? { ...row, ...patch } : row
      ),
    }));
  };

  const handleRemoveCompat = (idx: number) => {
    setForm(prev => ({
      ...prev,
      vehicleCompatibilities: prev.vehicleCompatibilities.filter((_, i) => i !== idx),
    }));
  };

  const handleAddVariation = () => {
    const idx = form.variations.length + 1;
    const baseSku = (form.sku || 'VAR').trim().toUpperCase();
    setForm(prev => ({
      ...prev,
      variations: [
        ...prev.variations,
        {
          id: '',
          sku: `${baseSku}-${idx}`,
          name: '',
          attributes: {},
          price: parseFloat(prev.price) || 19.99,
          originalPrice: prev.originalPrice ? parseFloat(prev.originalPrice) : null,
          stock: 10,
          image: '',
          isActive: true,
        },
      ],
    }));
  };

  const handleUpdateVariation = (idx: number, patch: Partial<ProductVariation>) => {
    setForm(prev => ({
      ...prev,
      variations: prev.variations.map((v, i) => (i === idx ? { ...v, ...patch } : v)),
    }));
  };

  const handleRemoveVariation = (idx: number) => {
    setForm(prev => ({
      ...prev,
      variations: prev.variations.filter((_, i) => i !== idx),
    }));
  };

  return (
    <div className="space-y-4 text-xs">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="sm:col-span-2">
          <label className="block text-[#4E5550] font-medium mb-1">Product Title *</label>
          <input
            type="text"
            required
            value={form.name}
            onChange={e => setForm(prev => ({ ...prev, name: e.target.value }))}
            placeholder="e.g. Executive Nappa Seat Covers"
            className="w-full bg-[#F3F5F2] border border-[#D7DDD3] rounded-lg px-3 py-2 text-[#0B0D0C] focus:outline-none focus:border-[#75B900] focus:bg-[#FFFFFF]"
          />
        </div>

        <div>
          <label className="block text-[#4E5550] font-medium mb-1">SKU (Unique Code)</label>
          <input
            type="text"
            value={form.sku}
            onChange={e => setForm(prev => ({ ...prev, sku: e.target.value }))}
            placeholder="e.g. ME-INT-001"
            className="w-full bg-[#F3F5F2] border border-[#D7DDD3] rounded-lg px-3 py-2 text-[#0B0D0C] font-mono focus:outline-none focus:border-[#75B900] focus:bg-[#FFFFFF]"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div>
          <label className="block text-[#4E5550] font-medium mb-1">Brand</label>
          <input
            type="text"
            value={form.brand}
            onChange={e => setForm(prev => ({ ...prev, brand: e.target.value }))}
            placeholder="e.g. Osram, Meguiar's, Mesam"
            className="w-full bg-[#F3F5F2] border border-[#D7DDD3] rounded-lg px-3 py-2 text-[#0B0D0C] focus:outline-none focus:border-[#75B900] focus:bg-[#FFFFFF]"
          />
        </div>

        <div>
          <label className="block text-[#4E5550] font-medium mb-1">Category *</label>
          <select
            value={form.category}
            onChange={e => setForm(prev => ({ ...prev, category: e.target.value, subcategory: '' }))}
            className="w-full bg-[#F3F5F2] border border-[#D7DDD3] rounded-lg px-3 py-2 text-[#0B0D0C] focus:outline-none focus:border-[#75B900] focus:bg-[#FFFFFF]"
          >
            {categories.map(c => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-[#4E5550] font-medium mb-1">Subcategory</label>
          <select
            value={form.subcategory}
            onChange={e => setForm(prev => ({ ...prev, subcategory: e.target.value }))}
            disabled={childSubcategories.length === 0}
            className="w-full bg-[#F3F5F2] border border-[#D7DDD3] rounded-lg px-3 py-2 text-[#0B0D0C] focus:outline-none focus:border-[#75B900] focus:bg-[#FFFFFF] disabled:opacity-50"
          >
            <option value="">
              {childSubcategories.length === 0 ? 'No subcategories' : 'Select subcategory (optional)'}
            </option>
            {childSubcategories.map(sc => (
              <option key={sc.id} value={sc.id}>
                {sc.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div>
          <label className="block text-[#4E5550] font-medium mb-1">Retail Price ($) *</label>
          <input
            type="number"
            step="0.01"
            min="0.01"
            required
            value={form.price}
            onChange={e => setForm(prev => ({ ...prev, price: e.target.value }))}
            className="w-full bg-[#F3F5F2] border border-[#D7DDD3] rounded-lg px-3 py-2 text-[#0B0D0C] font-mono focus:outline-none focus:border-[#75B900] focus:bg-[#FFFFFF]"
          />
        </div>

        <div>
          <label className="block text-[#4E5550] font-medium mb-1">Compare-At Price ($)</label>
          <input
            type="number"
            step="0.01"
            min="0"
            value={form.originalPrice}
            onChange={e => setForm(prev => ({ ...prev, originalPrice: e.target.value }))}
            className="w-full bg-[#F3F5F2] border border-[#D7DDD3] rounded-lg px-3 py-2 text-[#0B0D0C] font-mono focus:outline-none focus:border-[#75B900] focus:bg-[#FFFFFF]"
          />
        </div>

        <div>
          <label className="block text-[#4E5550] font-medium mb-1">
            Base Stock {form.variations.length > 0 ? '(auto-summed from variants)' : '*'}
          </label>
          <input
            type="number"
            required
            min={0}
            disabled={form.variations.length > 0}
            value={
              form.variations.length > 0
                ? String(form.variations.reduce((s, v) => s + Math.max(0, Number(v.stock) || 0), 0))
                : form.stock
            }
            onChange={e => setForm(prev => ({ ...prev, stock: e.target.value }))}
            className="w-full bg-[#F3F5F2] border border-[#D7DDD3] rounded-lg px-3 py-2 text-[#0B0D0C] font-mono focus:outline-none focus:border-[#75B900] focus:bg-[#FFFFFF] disabled:opacity-60"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label className="block text-[#4E5550] font-medium mb-1">Primary Image Asset</label>
          <select
            value={form.image}
            onChange={e => setForm(prev => ({ ...prev, image: e.target.value }))}
            className="w-full bg-[#F3F5F2] border border-[#D7DDD3] rounded-lg px-3 py-2 text-[#0B0D0C] focus:outline-none focus:border-[#75B900] focus:bg-[#FFFFFF]"
          >
            {AVAILABLE_IMAGE_OPTIONS.map(opt => (
              <option key={opt.value} value={opt.url}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-[#4E5550] font-medium mb-1">Additional Gallery URLs (comma/pipe separated)</label>
          <input
            type="text"
            value={form.galleryText}
            onChange={e => setForm(prev => ({ ...prev, galleryText: e.target.value }))}
            placeholder="/images/alt-1.jpg | /images/alt-2.jpg"
            className="w-full bg-[#F3F5F2] border border-[#D7DDD3] rounded-lg px-3 py-2 text-[#0B0D0C] focus:outline-none focus:border-[#75B900] focus:bg-[#FFFFFF]"
          />
        </div>
      </div>

      <div>
        <label className="block text-[#4E5550] font-medium mb-1">Description *</label>
        <textarea
          rows={2}
          required
          value={form.description}
          onChange={e => setForm(prev => ({ ...prev, description: e.target.value }))}
          className="w-full bg-[#F3F5F2] border border-[#D7DDD3] rounded-lg px-3 py-2 text-[#0B0D0C] focus:outline-none focus:border-[#75B900] focus:bg-[#FFFFFF]"
        />
      </div>

      <div>
        <label className="block text-[#4E5550] font-medium mb-1">Key Features (one per line)</label>
        <textarea
          rows={2}
          value={form.featuresText}
          onChange={e => setForm(prev => ({ ...prev, featuresText: e.target.value }))}
          placeholder="Waterproof automotive leatherette&#10;Side-airbag compatible stitching"
          className="w-full bg-[#F3F5F2] border border-[#D7DDD3] rounded-lg px-3 py-2 text-[#0B0D0C] focus:outline-none focus:border-[#75B900] focus:bg-[#FFFFFF]"
        />
      </div>

      {/* Vehicle Compatibility Builder */}
      <div className="p-3.5 rounded-xl bg-[#F3F5F2] border border-[#E3E7E0] space-y-2.5">
        <div className="flex items-center justify-between">
          <span className="font-mono font-semibold text-[#0B0D0C] uppercase flex items-center gap-1.5">
            <Car className="w-3.5 h-3.5 text-[#4A7700]" />
            <span>Vehicle Fitment (Make, Model &amp; Year)</span>
          </span>
          <button
            type="button"
            onClick={handleAddCompat}
            className="px-2.5 py-1 rounded bg-[#0B0D0C] text-[#75B900] text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer"
          >
            <Plus className="w-3 h-3" />
            <span>Add Fitment</span>
          </button>
        </div>

        {form.vehicleCompatibilities.length === 0 ? (
          <p className="text-[11px] text-[#5B635E]">No specific rows added — defaults to Universal fitment.</p>
        ) : (
          <div className="space-y-2">
            {form.vehicleCompatibilities.map((row, idx) => (
              <div key={idx} className="grid grid-cols-12 gap-2 items-center bg-[#FFFFFF] p-2 rounded-lg border border-[#D7DDD3]">
                <label className="col-span-12 sm:col-span-2 flex items-center gap-1 text-[11px] font-medium cursor-pointer">
                  <input
                    type="checkbox"
                    checked={Boolean(row.isUniversal)}
                    onChange={e => handleUpdateCompat(idx, { isUniversal: e.target.checked })}
                    className="accent-[#75B900]"
                  />
                  <span>Universal</span>
                </label>
                <input
                  type="text"
                  disabled={Boolean(row.isUniversal)}
                  placeholder="Make (e.g. Toyota)"
                  value={row.make}
                  onChange={e => handleUpdateCompat(idx, { make: e.target.value })}
                  className="col-span-6 sm:col-span-3 bg-[#F3F5F2] border border-[#D7DDD3] rounded px-2 py-1 text-[11px] disabled:opacity-40"
                />
                <input
                  type="text"
                  disabled={Boolean(row.isUniversal)}
                  placeholder="Model (e.g. Corolla)"
                  value={row.model}
                  onChange={e => handleUpdateCompat(idx, { model: e.target.value })}
                  className="col-span-6 sm:col-span-3 bg-[#F3F5F2] border border-[#D7DDD3] rounded px-2 py-1 text-[11px] disabled:opacity-40"
                />
                <input
                  type="number"
                  disabled={Boolean(row.isUniversal)}
                  placeholder="From"
                  value={row.yearFrom ?? ''}
                  onChange={e => handleUpdateCompat(idx, { yearFrom: e.target.value ? Number(e.target.value) : null })}
                  className="col-span-5 sm:col-span-1 bg-[#F3F5F2] border border-[#D7DDD3] rounded px-1.5 py-1 text-[11px] font-mono disabled:opacity-40"
                />
                <input
                  type="number"
                  disabled={Boolean(row.isUniversal)}
                  placeholder="To"
                  value={row.yearTo ?? ''}
                  onChange={e => handleUpdateCompat(idx, { yearTo: e.target.value ? Number(e.target.value) : null })}
                  className="col-span-5 sm:col-span-2 bg-[#F3F5F2] border border-[#D7DDD3] rounded px-1.5 py-1 text-[11px] font-mono disabled:opacity-40"
                />
                <button
                  type="button"
                  onClick={() => handleRemoveCompat(idx)}
                  className="col-span-2 sm:col-span-1 text-rose-600 hover:bg-rose-50 p-1 rounded flex items-center justify-center cursor-pointer"
                  aria-label="Remove fitment row"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Product Variations Builder */}
      <div className="p-3.5 rounded-xl bg-[#F3F5F2] border border-[#E3E7E0] space-y-2.5">
        <div className="flex items-center justify-between">
          <span className="font-mono font-semibold text-[#0B0D0C] uppercase flex items-center gap-1.5">
            <Layers className="w-3.5 h-3.5 text-[#4A7700]" />
            <span>Product Variations (Color / Size / Kelvin / Trim)</span>
          </span>
          <button
            type="button"
            onClick={handleAddVariation}
            className="px-2.5 py-1 rounded bg-[#0B0D0C] text-[#75B900] text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer"
          >
            <Plus className="w-3 h-3" />
            <span>Add Variant</span>
          </button>
        </div>

        {form.variations.length === 0 ? (
          <p className="text-[11px] text-[#5B635E]">No variations configured — sells as a single SKU.</p>
        ) : (
          <div className="space-y-2">
            {form.variations.map((v, idx) => (
              <div key={idx} className="grid grid-cols-12 gap-2 items-center bg-[#FFFFFF] p-2 rounded-lg border border-[#D7DDD3]">
                <input
                  type="text"
                  required
                  placeholder="Variant SKU"
                  value={v.sku}
                  onChange={e => handleUpdateVariation(idx, { sku: e.target.value })}
                  className="col-span-6 sm:col-span-3 bg-[#F3F5F2] border border-[#D7DDD3] rounded px-2 py-1 text-[11px] font-mono"
                />
                <input
                  type="text"
                  required
                  placeholder="Variant Label (e.g. Black 6000K)"
                  value={v.name}
                  onChange={e => handleUpdateVariation(idx, { name: e.target.value })}
                  className="col-span-6 sm:col-span-4 bg-[#F3F5F2] border border-[#D7DDD3] rounded px-2 py-1 text-[11px]"
                />
                <input
                  type="number"
                  required
                  step="0.01"
                  min="0.01"
                  placeholder="Price ($)"
                  value={v.price}
                  onChange={e => handleUpdateVariation(idx, { price: Number(e.target.value) })}
                  className="col-span-5 sm:col-span-2 bg-[#F3F5F2] border border-[#D7DDD3] rounded px-2 py-1 text-[11px] font-mono"
                />
                <input
                  type="number"
                  required
                  min={0}
                  placeholder="Stock"
                  value={v.stock}
                  onChange={e => handleUpdateVariation(idx, { stock: Number(e.target.value) })}
                  className="col-span-5 sm:col-span-2 bg-[#F3F5F2] border border-[#D7DDD3] rounded px-2 py-1 text-[11px] font-mono"
                />
                <button
                  type="button"
                  onClick={() => handleRemoveVariation(idx)}
                  className="col-span-2 sm:col-span-1 text-rose-600 hover:bg-rose-50 p-1 rounded flex items-center justify-center cursor-pointer"
                  aria-label="Remove variant"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
