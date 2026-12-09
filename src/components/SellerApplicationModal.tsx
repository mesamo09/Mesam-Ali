import React, { useState, useEffect } from 'react';
import { useStore } from '../context/StoreContext';
import { X, Store, Building2, CreditCard, ShieldCheck } from 'lucide-react';

export const SellerApplicationModal: React.FC = () => {
  const { isSellerModalOpen, setIsSellerModalOpen, applyForSeller, currentUser } = useStore();

  const [storeName, setStoreName] = useState('');
  const [storePhone, setStorePhone] = useState(currentUser?.phone || '+92 3');
  const [supportEmail, setSupportEmail] = useState(currentUser?.email || '');
  const [city, setCity] = useState('Lahore');
  const [dispatchAddress, setDispatchAddress] = useState('');
  const [cnicNumber, setCnicNumber] = useState('');
  const [bankName, setBankName] = useState('Meezan Bank Limited');
  const [bankAccountTitle, setBankAccountTitle] = useState(currentUser?.name || '');
  const [bankIban, setBankIban] = useState('PK');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isSellerModalOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsSellerModalOpen(false);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isSellerModalOpen, setIsSellerModalOpen]);

  if (!isSellerModalOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!storeName.trim() || !storePhone.trim() || !dispatchAddress.trim() || !cnicNumber.trim() || !bankIban.trim()) {
      setError('Please complete all required fields.');
      return;
    }

    if (cnicNumber.replace(/[^0-9]/g, '').length !== 13) {
      setError('Please enter a valid 13-digit Pakistani CNIC number (e.g. 35201-1234567-1).');
      return;
    }

    if (!bankIban.startsWith('PK') || bankIban.replace(/\s/g, '').length < 20) {
      setError('Please enter a valid Pakistani IBAN starting with PK (24 alphanumeric characters).');
      return;
    }

    setLoading(true);
    try {
      const slug = storeName.toLowerCase().replace(/[^a-z0-9]/g, '-').replace(/-+/g, '-');
      const res = await applyForSeller({
        storeName: storeName.trim(),
        storeSlug: slug,
        storePhone: storePhone.trim(),
        supportEmail: supportEmail.trim(),
        city,
        dispatchAddress: dispatchAddress.trim(),
        cnicNumber: cnicNumber.trim(),
        bankName,
        bankAccountTitle: bankAccountTitle.trim(),
        bankIban: bankIban.replace(/\s/g, '').toUpperCase()
      });

      if (!res.success) {
        setError(res.message);
      }
    } catch (err: any) {
      setError(err?.message || 'Failed to submit application.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Register as an independent seller"
      onClick={() => setIsSellerModalOpen(false)}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#0B0D0C]/75 backdrop-blur-sm overflow-y-auto"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-2xl bg-[#FFFFFF] text-[#0B0D0C] border border-[#E3E7E0] rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]"
      >
        {/* Header */}
        <div className="flex items-center justify-between p-5 sm:p-6 bg-[#0B0D0C] text-[#FFFFFF]">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#171A18] border border-[#2F3531] flex items-center justify-center text-[#75B900]">
              <Store className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-display font-bold text-[#FFFFFF]">Register as an Independent Seller</h2>
              <p className="text-xs text-[#A3ACA6]">Mesam Enterprises Automotive Multi-Vendor Marketplace</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setIsSellerModalOpen(false)}
            className="text-[#D5DBD2] hover:text-[#FFFFFF] p-2 rounded-lg hover:bg-[#171A18] transition-colors cursor-pointer"
            aria-label="Close seller registration dialog"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content Form */}
        <form onSubmit={handleSubmit} className="p-6 overflow-y-auto space-y-6">
          {error && (
            <div className="p-3.5 rounded-lg bg-rose-50 border border-rose-300 text-rose-800 text-xs">
              {error}
            </div>
          )}

          {/* Section 1: Store & Identity */}
          <div className="space-y-4">
            <h3 className="text-xs font-semibold text-[#0B0D0C] uppercase tracking-wider flex items-center gap-2">
              <Building2 className="w-4 h-4 text-[#4A7700]" />
              <span>1. Store & Dispatch Information</span>
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-[#373D39] mb-1">Store / Business Trade Name *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Apex Auto Works PK"
                  value={storeName}
                  onChange={(e) => setStoreName(e.target.value)}
                  className="w-full bg-[#F3F5F2] border border-[#D7DDD3] rounded-lg px-3 py-2 text-xs text-[#0B0D0C] focus:outline-none focus:border-[#75B900] focus:bg-[#FFFFFF]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#373D39] mb-1">Dispatch City (Hub) *</label>
                <select
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  className="w-full bg-[#F3F5F2] border border-[#D7DDD3] rounded-lg px-3 py-2 text-xs text-[#0B0D0C] focus:outline-none focus:border-[#75B900] focus:bg-[#FFFFFF]"
                >
                  <option value="Lahore">Lahore (Montgomery Rd / Badami Bagh)</option>
                  <option value="Karachi">Karachi (Plaza / Tariq Road)</option>
                  <option value="Rawalpindi">Rawalpindi (Saddar / Babu Mohallah)</option>
                  <option value="Islamabad">Islamabad (G-9 / I-9 Industrial)</option>
                  <option value="Faisalabad">Faisalabad</option>
                  <option value="Peshawar">Peshawar</option>
                  <option value="Multan">Multan</option>
                  <option value="Quetta">Quetta</option>
                  <option value="Gujranwala">Gujranwala</option>
                  <option value="Sialkot">Sialkot</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#373D39] mb-1">Seller WhatsApp / Phone *</label>
                <input
                  type="text"
                  required
                  placeholder="+92 300 1234567"
                  value={storePhone}
                  onChange={(e) => setStorePhone(e.target.value)}
                  className="w-full bg-[#F3F5F2] border border-[#D7DDD3] rounded-lg px-3 py-2 text-xs text-[#0B0D0C] font-mono focus:outline-none focus:border-[#75B900] focus:bg-[#FFFFFF]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#373D39] mb-1">Support Email *</label>
                <input
                  type="email"
                  required
                  placeholder="seller@example.com"
                  value={supportEmail}
                  onChange={(e) => setSupportEmail(e.target.value)}
                  className="w-full bg-[#F3F5F2] border border-[#D7DDD3] rounded-lg px-3 py-2 text-xs text-[#0B0D0C] focus:outline-none focus:border-[#75B900] focus:bg-[#FFFFFF]"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-[#373D39] mb-1">Shop / Dispatch Warehouse Address *</label>
                <input
                  type="text"
                  required
                  placeholder="Shop number, market name, street, city..."
                  value={dispatchAddress}
                  onChange={(e) => setDispatchAddress(e.target.value)}
                  className="w-full bg-[#F3F5F2] border border-[#D7DDD3] rounded-lg px-3 py-2 text-xs text-[#0B0D0C] focus:outline-none focus:border-[#75B900] focus:bg-[#FFFFFF]"
                />
              </div>
            </div>
          </div>

          {/* Section 2: Owner Verification & Bank Account */}
          <div className="space-y-4 pt-4 border-t border-[#E3E7E0]">
            <h3 className="text-xs font-semibold text-[#0B0D0C] uppercase tracking-wider flex items-center gap-2">
              <CreditCard className="w-4 h-4 text-[#4A7700]" />
              <span>2. Identity (KYC) & Bank Payout Details</span>
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-[#373D39] mb-1">Owner CNIC Number *</label>
                <input
                  type="text"
                  required
                  placeholder="35201-1234567-1"
                  value={cnicNumber}
                  onChange={(e) => setCnicNumber(e.target.value)}
                  className="w-full bg-[#F3F5F2] border border-[#D7DDD3] rounded-lg px-3 py-2 text-xs text-[#0B0D0C] font-mono focus:outline-none focus:border-[#75B900] focus:bg-[#FFFFFF]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#373D39] mb-1">Bank Name *</label>
                <select
                  value={bankName}
                  onChange={(e) => setBankName(e.target.value)}
                  className="w-full bg-[#F3F5F2] border border-[#D7DDD3] rounded-lg px-3 py-2 text-xs text-[#0B0D0C] focus:outline-none focus:border-[#75B900] focus:bg-[#FFFFFF]"
                >
                  <option value="Meezan Bank Limited">Meezan Bank Limited</option>
                  <option value="Habib Bank Limited (HBL)">Habib Bank Limited (HBL)</option>
                  <option value="Bank Alfalah">Bank Alfalah</option>
                  <option value="MCB Bank">MCB Bank</option>
                  <option value="Allied Bank Limited">Allied Bank Limited</option>
                  <option value="Faysal Bank Limited">Faysal Bank Limited</option>
                  <option value="United Bank Limited (UBL)">United Bank Limited (UBL)</option>
                  <option value="Standard Chartered Pakistan">Standard Chartered Pakistan</option>
                  <option value="Askari Bank">Askari Bank</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#373D39] mb-1">Bank Account Title *</label>
                <input
                  type="text"
                  required
                  placeholder="Exact title as on bank statement"
                  value={bankAccountTitle}
                  onChange={(e) => setBankAccountTitle(e.target.value)}
                  className="w-full bg-[#F3F5F2] border border-[#D7DDD3] rounded-lg px-3 py-2 text-xs text-[#0B0D0C] focus:outline-none focus:border-[#75B900] focus:bg-[#FFFFFF]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#373D39] mb-1">Bank IBAN (24 Characters) *</label>
                <input
                  type="text"
                  required
                  placeholder="PK86MEZN0001090104819201"
                  value={bankIban}
                  onChange={(e) => setBankIban(e.target.value)}
                  className="w-full bg-[#F3F5F2] border border-[#D7DDD3] rounded-lg px-3 py-2 text-xs text-[#0B0D0C] font-mono tracking-wider focus:outline-none focus:border-[#75B900] focus:bg-[#FFFFFF]"
                />
              </div>
            </div>
          </div>

          {/* Terms acknowledgment */}
          <div className="p-4 rounded-xl bg-[#F3F5F2] border border-[#E3E7E0] text-xs text-[#4E5550] space-y-1.5">
            <div className="flex items-center gap-2 text-[#0B0D0C] font-semibold">
              <ShieldCheck className="w-4 h-4 text-[#4A7700]" />
              <span>Mesam Enterprises Marketplace Terms</span>
            </div>
            <p>
              By submitting this application, you agree that Mesam Enterprises deducts a <strong>5% platform commission</strong> on completed product sales. Sellers independently fulfill parcels and receive <strong>95% net earnings plus courier reimbursement</strong> after the 7-day customer inspection window.
            </p>
          </div>

          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => setIsSellerModalOpen(false)}
              className="px-4 py-2.5 rounded-lg bg-[#F3F5F2] hover:bg-[#E7ECE4] border border-[#D7DDD3] text-[#0B0D0C] text-xs font-semibold cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="px-6 py-2.5 rounded-lg bg-[#75B900] hover:bg-[#66A300] disabled:opacity-50 text-[#0B0D0C] text-xs font-bold transition-colors cursor-pointer"
            >
              {loading ? 'Submitting Application...' : 'Submit Seller Application'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
