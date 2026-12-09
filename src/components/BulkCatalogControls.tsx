import React, { useRef, useState } from 'react';
import {
  Download,
  Upload,
  FileSpreadsheet,
  CheckCircle2,
  AlertTriangle,
  Loader2,
  X,
} from 'lucide-react';
import { BulkImportResponse, djangoApi } from '../lib/djangoApi';

interface BulkCatalogControlsProps {
  scopeLabel: string;
  sellerId?: string;
  onImportCommitted: () => Promise<unknown> | void;
}

export const BulkCatalogControls: React.FC<BulkCatalogControlsProps> = ({
  scopeLabel,
  sellerId,
  onImportCommitted,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [importMode, setImportMode] = useState<'upsert' | 'create_only'>('upsert');
  const [busyAction, setBusyAction] = useState<string | null>(null);
  const [exportError, setExportError] = useState<string | null>(null);
  const [importResult, setImportResult] = useState<BulkImportResponse | null>(null);

  const handleExport = async (format: 'csv' | 'xlsx', template: boolean) => {
    setExportError(null);
    setBusyAction(`${format}-${template ? 'tpl' : 'exp'}`);
    const res = await djangoApi.exportCatalog({ format, template, sellerId });
    if (!res.ok) {
      setExportError(res.error || 'Unable to export catalogue.');
    }
    setBusyAction(null);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0] || null;
    setSelectedFile(file);
    setImportResult(null);
    setExportError(null);
  };

  const runImport = async (validateOnly: boolean) => {
    if (!selectedFile) return;
    setExportError(null);
    setBusyAction(validateOnly ? 'validate' : 'commit');
    const res = await djangoApi.importCatalogFile(selectedFile, { validateOnly, mode: importMode });
    setImportResult(res.data);
    if (res.ok && !validateOnly && res.data.success) {
      await onImportCommitted();
      setSelectedFile(null);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
    setBusyAction(null);
  };

  return (
    <div className="bg-[#FFFFFF] border border-[#E3E7E0] rounded-2xl p-4 sm:p-5 space-y-4 shadow-xs">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div>
          <h4 className="text-xs font-mono font-semibold text-[#0B0D0C] uppercase tracking-wider flex items-center gap-2">
            <FileSpreadsheet className="w-4 h-4 text-[#4A7700]" />
            <span>Bulk CSV &amp; Excel Catalogue Operations ({scopeLabel})</span>
          </h4>
          <p className="text-xs text-[#4E5550] mt-0.5">
            Download existing products or empty spreadsheets, validate SKUs, categories, pricing &amp; Make/Model/Year fitment before committing.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <button
            type="button"
            disabled={busyAction !== null}
            onClick={() => handleExport('csv', false)}
            className="px-3 py-1.5 rounded-lg bg-[#F3F5F2] hover:bg-[#E7ECE4] border border-[#D7DDD3] text-[#0B0D0C] font-medium inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
          >
            <Download className="w-3.5 h-3.5 text-[#4A7700]" />
            <span>Export CSV</span>
          </button>

          <button
            type="button"
            disabled={busyAction !== null}
            onClick={() => handleExport('xlsx', false)}
            className="px-3 py-1.5 rounded-lg bg-[#F3F5F2] hover:bg-[#E7ECE4] border border-[#D7DDD3] text-[#0B0D0C] font-medium inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
          >
            <Download className="w-3.5 h-3.5 text-[#4A7700]" />
            <span>Export Excel (.xlsx)</span>
          </button>

          <button
            type="button"
            disabled={busyAction !== null}
            onClick={() => handleExport('csv', true)}
            className="px-3 py-1.5 rounded-lg bg-[#FFFFFF] hover:bg-[#F3F5F2] border border-[#D7DDD3] text-[#4E5550] font-medium inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
          >
            <span>CSV Template</span>
          </button>

          <button
            type="button"
            disabled={busyAction !== null}
            onClick={() => handleExport('xlsx', true)}
            className="px-3 py-1.5 rounded-lg bg-[#FFFFFF] hover:bg-[#F3F5F2] border border-[#D7DDD3] text-[#4E5550] font-medium inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
          >
            <span>Excel Template</span>
          </button>
        </div>
      </div>

      {exportError && (
        <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-800 flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 shrink-0" />
          <span>{exportError}</span>
        </div>
      )}

      <div className="pt-3 border-t border-[#E9ECE7] flex flex-col md:flex-row md:items-center justify-between gap-3 text-xs">
        <div className="flex flex-wrap items-center gap-2.5 flex-1">
          <input
            ref={fileInputRef}
            type="file"
            accept=".csv,.xlsx"
            onChange={handleFileChange}
            className="text-xs text-[#373D39] file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border file:border-[#D7DDD3] file:bg-[#F3F5F2] file:text-[#0B0D0C] file:font-semibold hover:file:bg-[#E7ECE4] cursor-pointer"
          />
          <select
            value={importMode}
            onChange={e => setImportMode(e.target.value as 'upsert' | 'create_only')}
            aria-label="Import mode"
            className="bg-[#F3F5F2] border border-[#D7DDD3] rounded-lg px-2.5 py-1.5 text-xs text-[#0B0D0C]"
          >
            <option value="upsert">Create new &amp; update matching ID/SKU</option>
            <option value="create_only">Create new items only</option>
          </select>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={!selectedFile || busyAction !== null}
            onClick={() => runImport(true)}
            className="px-3.5 py-2 rounded-lg bg-[#0B0D0C] hover:bg-[#171A18] text-[#FFFFFF] font-semibold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-40"
          >
            {busyAction === 'validate' ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <CheckCircle2 className="w-3.5 h-3.5 text-[#75B900]" />}
            <span>Validate File (Dry Run)</span>
          </button>

          <button
            type="button"
            disabled={!selectedFile || busyAction !== null}
            onClick={() => runImport(false)}
            className="px-4 py-2 rounded-lg bg-[#75B900] hover:bg-[#66A300] text-[#0B0D0C] font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-40"
          >
            {busyAction === 'commit' ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Upload className="w-3.5 h-3.5" />}
            <span>Import Products</span>
          </button>
        </div>
      </div>

      {importResult && (
        <div
          className={`p-3.5 rounded-xl border text-xs space-y-2 ${
            importResult.valid
              ? 'bg-[#F3F5F2] border-[#75B900] text-[#0B0D0C]'
              : 'bg-rose-50 border-rose-300 text-rose-900'
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <div className="font-semibold flex items-center gap-2">
              {importResult.valid ? (
                <>
                  <CheckCircle2 className="w-4 h-4 text-[#4A7700]" />
                  <span>
                    {importResult.validateOnly
                      ? `Validation Passed (${importResult.totalRows} rows): ${importResult.toCreate} new, ${importResult.toUpdate} updates ready.`
                      : `Import Complete (${importResult.totalRows} rows): ${importResult.createdCount} created, ${importResult.updatedCount} updated.`}
                  </span>
                </>
              ) : (
                <>
                  <AlertTriangle className="w-4 h-4 text-rose-700" />
                  <span>Validation found {importResult.errors?.length || 1} error(s) — zero database changes committed.</span>
                </>
              )}
            </div>
            <button
              type="button"
              onClick={() => setImportResult(null)}
              className="text-[#5B635E] hover:text-[#0B0D0C] cursor-pointer"
              aria-label="Dismiss import result"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {importResult.errors && importResult.errors.length > 0 && (
            <ul className="space-y-1 max-h-40 overflow-y-auto pl-1 font-mono text-[11px]">
              {importResult.errors.slice(0, 20).map((err, idx) => (
                <li key={idx}>
                  Row {err.row} ({err.field}): {err.message}
                </li>
              ))}
              {importResult.errors.length > 20 && (
                <li className="font-semibold">...and {importResult.errors.length - 20} more validation error(s).</li>
              )}
            </ul>
          )}

          {importResult.valid && importResult.validateOnly && importResult.preview && importResult.preview.length > 0 && (
            <div className="max-h-44 overflow-y-auto bg-[#FFFFFF] rounded-lg border border-[#D7DDD3]">
              <table className="w-full text-left text-[11px]">
                <thead className="bg-[#F3F5F2] border-b border-[#E3E7E0] text-[#4E5550]">
                  <tr>
                    <th className="py-1.5 px-2.5">Action</th>
                    <th className="py-1.5 px-2.5">SKU</th>
                    <th className="py-1.5 px-2.5">Name</th>
                    <th className="py-1.5 px-2.5">Category</th>
                    <th className="py-1.5 px-2.5">Price</th>
                    <th className="py-1.5 px-2.5">Stock</th>
                    <th className="py-1.5 px-2.5">Vars / Fitment</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E9ECE7]">
                  {importResult.preview.map((row, idx) => (
                    <tr key={idx}>
                      <td className="py-1.5 px-2.5 font-mono uppercase text-[#4A7700] font-semibold">{row.action}</td>
                      <td className="py-1.5 px-2.5 font-mono">{row.sku || '—'}</td>
                      <td className="py-1.5 px-2.5 font-medium truncate max-w-[180px]">{row.name}</td>
                      <td className="py-1.5 px-2.5">{row.category}{row.subcategory ? ` / ${row.subcategory}` : ''}</td>
                      <td className="py-1.5 px-2.5 font-mono">${row.price.toFixed(2)}</td>
                      <td className="py-1.5 px-2.5 font-mono">{row.stock}</td>
                      <td className="py-1.5 px-2.5 font-mono">{row.variationsCount} / {row.compatCount}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
