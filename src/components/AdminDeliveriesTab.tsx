import React, { useEffect, useState, useCallback } from 'react';
import {
  Truck,
  UserPlus,
  Navigation,
  RefreshCw,
  CheckCircle2,
  XCircle,
  Radio,
  Webhook,
  Send,
  ShieldCheck,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import {
  CourierProviderSlug,
  CourierWebhookEventLog,
  DeliveryAssignment,
  DeliveryMode,
  RiderProfile,
} from '../types';
import { djangoApi } from '../lib/djangoApi';

export const AdminDeliveriesTab: React.FC = () => {
  const { orders } = useStore();

  const [assignments, setAssignments] = useState<DeliveryAssignment[]>([]);
  const [riders, setRiders] = useState<RiderProfile[]>([]);
  const [webhooks, setWebhooks] = useState<CourierWebhookEventLog[]>([]);
  const [loading, setLoading] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  // Create rider state
  const [riderName, setRiderName] = useState('');
  const [riderEmail, setRiderEmail] = useState('');
  const [riderPassword, setRiderPassword] = useState('');
  const [riderPhone, setRiderPhone] = useState('');
  const [riderVehicle, setRiderVehicle] = useState<'bike' | 'car' | 'van'>('bike');
  const [riderPlate, setRiderPlate] = useState('');
  const [riderCity, setRiderCity] = useState('Lahore');
  const [creatingRider, setCreatingRider] = useState(false);

  // Dispatch assignment state
  const [selectedOrderId, setSelectedOrderId] = useState<string>(orders[0]?.id || 'ME-8492');
  const [selectedSellerOrderId, setSelectedSellerOrderId] = useState<string>('');
  const [deliveryMode, setDeliveryMode] = useState<DeliveryMode>('own_rider');
  const [selectedRiderId, setSelectedRiderId] = useState<string>('');
  const [providerSlug, setProviderSlug] = useState<CourierProviderSlug>('tcs');
  const [courierName, setCourierName] = useState('');
  const [trackingNumber, setTrackingNumber] = useState('');
  const [destLat, setDestLat] = useState('');
  const [destLng, setDestLng] = useState('');
  const [dispatchNote, setDispatchNote] = useState('');
  const [assigning, setAssigning] = useState(false);
  const [syncingId, setSyncingId] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    const res = await djangoApi.adminListDeliveries();
    if (res.ok) {
      setAssignments(res.data.assignments || []);
      const fetchedRiders = res.data.riders || [];
      setRiders(fetchedRiders);
      setWebhooks(res.data.webhookEvents || []);
      if (!selectedRiderId && fetchedRiders.length > 0) {
        setSelectedRiderId(fetchedRiders[0].id);
      }
    }
    setLoading(false);
  }, [selectedRiderId]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const selectedOrderObj = orders.find(o => o.id === selectedOrderId);

  const handleCreateRider = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreatingRider(true);
    setFeedback(null);
    const res = await djangoApi.adminCreateRider({
      name: riderName,
      email: riderEmail,
      password: riderPassword || undefined,
      phone: riderPhone,
      vehicleType: riderVehicle,
      vehiclePlate: riderPlate,
      city: riderCity,
      isVerified: true,
      isAvailable: true,
    });
    setCreatingRider(false);
    if (res.ok && res.data.rider) {
      setFeedback({ type: 'ok', text: `Rider "${res.data.rider.name}" created and verified.` });
      setRiderName('');
      setRiderEmail('');
      setRiderPassword('');
      setRiderPhone('');
      setRiderPlate('');
      setSelectedRiderId(res.data.rider.id);
      await loadData();
    } else {
      setFeedback({ type: 'err', text: res.data.error || 'Could not create rider profile.' });
    }
  };

  const handleToggleRiderVerified = async (rider: RiderProfile) => {
    const res = await djangoApi.adminUpdateRider(rider.id, { isVerified: !rider.isVerified });
    if (res.ok) {
      await loadData();
    }
  };

  const handleAssignDelivery = async (e: React.FormEvent) => {
    e.preventDefault();
    setAssigning(true);
    setFeedback(null);

    const parsedLat = destLat.trim() ? Number(destLat.trim()) : null;
    const parsedLng = destLng.trim() ? Number(destLng.trim()) : null;

    const res = await djangoApi.adminAssignDelivery({
      orderId: selectedOrderId,
      sellerOrderId: selectedSellerOrderId || null,
      deliveryMode,
      riderId: deliveryMode === 'own_rider' ? selectedRiderId : undefined,
      providerSlug: deliveryMode === 'third_party_courier' ? providerSlug : undefined,
      courierName: deliveryMode === 'third_party_courier' ? courierName : undefined,
      trackingNumber: deliveryMode === 'third_party_courier' ? trackingNumber : undefined,
      destinationLat: parsedLat,
      destinationLng: parsedLng,
      note: dispatchNote || undefined,
    });

    setAssigning(false);
    if (res.ok && res.data.assignment) {
      setFeedback({
        type: 'ok',
        text: `Dispatch assignment ${res.data.assignment.id} saved for order ${selectedOrderId}.`,
      });
      setTrackingNumber('');
      setDispatchNote('');
      await loadData();
    } else {
      setFeedback({ type: 'err', text: res.data.error || 'Failed to assign delivery.' });
    }
  };

  const handleSyncCourier = async (assignmentId: string) => {
    setSyncingId(assignmentId);
    const res = await djangoApi.adminSyncCourier(assignmentId);
    setSyncingId(null);
    if (res.ok) {
      setFeedback({ type: 'ok', text: `Courier checkpoint synced for ${assignmentId}.` });
      await loadData();
    } else {
      setFeedback({ type: 'err', text: res.data.error || 'Courier sync failed.' });
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-bold text-[#0B0D0C]">Hybrid Delivery Dispatch & Rider Fleet</h2>
          <p className="text-xs text-[#4E5550]">
            Assign Mesam in-house delivery riders (live GPS) or third-party Pakistan couriers (TCS, Leopards, Trax, PostEx).
          </p>
        </div>
        <button
          type="button"
          onClick={loadData}
          disabled={loading}
          className="px-3.5 py-2 bg-[#FFFFFF] border border-[#D7DDD3] hover:border-[#75B900] text-[#0B0D0C] rounded-lg text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
        >
          <RefreshCw className={`w-3.5 h-3.5 text-[#4A7700] ${loading ? 'animate-spin' : ''}`} />
          <span>Refresh Dispatch Data</span>
        </button>
      </div>

      {feedback && (
        <div
          className={`p-3 rounded-xl border text-xs flex items-center gap-2 ${
            feedback.type === 'ok'
              ? 'bg-[#F3F5F2] border-[#75B900] text-[#0B0D0C]'
              : 'bg-rose-50 border-rose-300 text-rose-800'
          }`}
        >
          {feedback.type === 'ok' ? (
            <CheckCircle2 className="w-4 h-4 text-[#4A7700] shrink-0" />
          ) : (
            <XCircle className="w-4 h-4 text-rose-600 shrink-0" />
          )}
          <span>{feedback.text}</span>
        </div>
      )}

      {/* Row 1: Assign / Reassign Delivery + Register Rider */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <form
          onSubmit={handleAssignDelivery}
          className="lg:col-span-7 bg-[#FFFFFF] border border-[#E3E7E0] rounded-2xl p-5 space-y-4 shadow-xs text-xs"
        >
          <div className="flex items-center gap-2 pb-2 border-b border-[#E3E7E0]">
            <Send className="w-4 h-4 text-[#4A7700]" />
            <h3 className="font-bold text-sm text-[#0B0D0C]">Assign or Reassign Order Delivery</h3>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[#4E5550] mb-1">Order</label>
              <select
                value={selectedOrderId}
                onChange={(e) => {
                  setSelectedOrderId(e.target.value);
                  setSelectedSellerOrderId('');
                }}
                className="w-full bg-[#F3F5F2] border border-[#D7DDD3] rounded-lg p-2 text-[#0B0D0C] font-mono focus:outline-none focus:border-[#75B900]"
              >
                {orders.map(o => (
                  <option key={o.id} value={o.id}>
                    {o.id} — {o.shippingAddress.city} ({o.status})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[#4E5550] mb-1">Seller Parcel (Optional)</label>
              <select
                value={selectedSellerOrderId}
                onChange={(e) => setSelectedSellerOrderId(e.target.value)}
                className="w-full bg-[#F3F5F2] border border-[#D7DDD3] rounded-lg p-2 text-[#0B0D0C] font-mono focus:outline-none focus:border-[#75B900]"
              >
                <option value="">Entire Order</option>
                {(selectedOrderObj?.sellerOrders || []).map(so => (
                  <option key={so.id} value={so.id}>
                    {so.id} — {so.sellerStoreName}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setDeliveryMode('own_rider')}
              className={`py-2 px-3 rounded-lg font-semibold border flex items-center justify-center gap-1.5 cursor-pointer ${
                deliveryMode === 'own_rider'
                  ? 'bg-[#0B0D0C] text-[#75B900] border-[#0B0D0C]'
                  : 'bg-[#F3F5F2] text-[#4E5550] border-[#D7DDD3]'
              }`}
            >
              <Navigation className="w-3.5 h-3.5" />
              <span>Mesam Own Rider (Live GPS)</span>
            </button>
            <button
              type="button"
              onClick={() => setDeliveryMode('third_party_courier')}
              className={`py-2 px-3 rounded-lg font-semibold border flex items-center justify-center gap-1.5 cursor-pointer ${
                deliveryMode === 'third_party_courier'
                  ? 'bg-[#0B0D0C] text-[#75B900] border-[#0B0D0C]'
                  : 'bg-[#F3F5F2] text-[#4E5550] border-[#D7DDD3]'
              }`}
            >
              <Truck className="w-3.5 h-3.5" />
              <span>Third-Party Courier</span>
            </button>
          </div>

          {deliveryMode === 'own_rider' ? (
            <div>
              <label className="block text-[#4E5550] mb-1">Select Verified Rider</label>
              <select
                required
                value={selectedRiderId}
                onChange={(e) => setSelectedRiderId(e.target.value)}
                className="w-full bg-[#F3F5F2] border border-[#D7DDD3] rounded-lg p-2 text-[#0B0D0C] focus:outline-none focus:border-[#75B900]"
              >
                <option value="">-- Choose Verified Rider --</option>
                {riders.filter(r => r.isVerified).map(r => (
                  <option key={r.id} value={r.id}>
                    {r.name} ({r.vehicleType.toUpperCase()} · {r.city})
                  </option>
                ))}
              </select>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-[#4E5550] mb-1">Courier Provider</label>
                <select
                  value={providerSlug}
                  onChange={(e) => setProviderSlug(e.target.value as CourierProviderSlug)}
                  className="w-full bg-[#F3F5F2] border border-[#D7DDD3] rounded-lg p-2 text-[#0B0D0C]"
                >
                  <option value="tcs">TCS Express</option>
                  <option value="leopards">Leopards Courier</option>
                  <option value="trax">Trax Logistics</option>
                  <option value="postex">PostEx</option>
                  <option value="manual">Manual Courier</option>
                </select>
              </div>
              <div>
                <label className="block text-[#4E5550] mb-1">Tracking / CN Number</label>
                <input
                  type="text"
                  required
                  value={trackingNumber}
                  onChange={(e) => setTrackingNumber(e.target.value)}
                  placeholder="e.g. TCS-9928172PK"
                  className="w-full bg-[#F3F5F2] border border-[#D7DDD3] rounded-lg p-2 text-[#0B0D0C] font-mono"
                />
              </div>
              <div>
                <label className="block text-[#4E5550] mb-1">Courier Display Name (Optional)</label>
                <input
                  type="text"
                  value={courierName}
                  onChange={(e) => setCourierName(e.target.value)}
                  placeholder="Auto from provider"
                  className="w-full bg-[#F3F5F2] border border-[#D7DDD3] rounded-lg p-2 text-[#0B0D0C]"
                />
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-[#4E5550] mb-1">Dest Lat (Optional)</label>
              <input
                type="number"
                step="any"
                value={destLat}
                onChange={(e) => setDestLat(e.target.value)}
                placeholder="e.g. 31.5204"
                className="w-full bg-[#F3F5F2] border border-[#D7DDD3] rounded-lg p-2 text-[#0B0D0C] font-mono"
              />
            </div>
            <div>
              <label className="block text-[#4E5550] mb-1">Dest Lng (Optional)</label>
              <input
                type="number"
                step="any"
                value={destLng}
                onChange={(e) => setDestLng(e.target.value)}
                placeholder="e.g. 74.3587"
                className="w-full bg-[#F3F5F2] border border-[#D7DDD3] rounded-lg p-2 text-[#0B0D0C] font-mono"
              />
            </div>
            <div>
              <label className="block text-[#4E5550] mb-1">Dispatch Note</label>
              <input
                type="text"
                value={dispatchNote}
                onChange={(e) => setDispatchNote(e.target.value)}
                placeholder="Optional note"
                className="w-full bg-[#F3F5F2] border border-[#D7DDD3] rounded-lg p-2 text-[#0B0D0C]"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={assigning}
            className="px-5 py-2.5 bg-[#75B900] hover:bg-[#66A300] disabled:opacity-50 text-[#0B0D0C] font-bold rounded-xl cursor-pointer"
          >
            {assigning ? 'Dispatching...' : 'Save Delivery Assignment'}
          </button>
        </form>

        {/* Register Rider Card */}
        <form
          onSubmit={handleCreateRider}
          className="lg:col-span-5 bg-[#FFFFFF] border border-[#E3E7E0] rounded-2xl p-5 space-y-3 shadow-xs text-xs"
        >
          <div className="flex items-center gap-2 pb-2 border-b border-[#E3E7E0]">
            <UserPlus className="w-4 h-4 text-[#4A7700]" />
            <h3 className="font-bold text-sm text-[#0B0D0C]">Add Delivery Rider Account</h3>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <input
              type="text"
              required
              value={riderName}
              onChange={(e) => setRiderName(e.target.value)}
              placeholder="Full Name"
              className="bg-[#F3F5F2] border border-[#D7DDD3] rounded-lg p-2 text-[#0B0D0C]"
            />
            <input
              type="email"
              required
              value={riderEmail}
              onChange={(e) => setRiderEmail(e.target.value)}
              placeholder="Rider Email"
              className="bg-[#F3F5F2] border border-[#D7DDD3] rounded-lg p-2 text-[#0B0D0C]"
            />
            <input
              type="password"
              value={riderPassword}
              onChange={(e) => setRiderPassword(e.target.value)}
              placeholder="Password (min 6 chars)"
              className="bg-[#F3F5F2] border border-[#D7DDD3] rounded-lg p-2 text-[#0B0D0C]"
            />
            <input
              type="text"
              value={riderPhone}
              onChange={(e) => setRiderPhone(e.target.value)}
              placeholder="Phone (+92 ...)"
              className="bg-[#F3F5F2] border border-[#D7DDD3] rounded-lg p-2 text-[#0B0D0C]"
            />
            <select
              value={riderVehicle}
              onChange={(e) => setRiderVehicle(e.target.value as 'bike' | 'car' | 'van')}
              className="bg-[#F3F5F2] border border-[#D7DDD3] rounded-lg p-2 text-[#0B0D0C]"
            >
              <option value="bike">Motorcycle</option>
              <option value="car">Sedan / Car</option>
              <option value="van">Delivery Van</option>
            </select>
            <input
              type="text"
              value={riderPlate}
              onChange={(e) => setRiderPlate(e.target.value)}
              placeholder="Plate (e.g. LEA-4920)"
              className="bg-[#F3F5F2] border border-[#D7DDD3] rounded-lg p-2 text-[#0B0D0C] font-mono uppercase"
            />
          </div>

          <input
            type="text"
            required
            value={riderCity}
            onChange={(e) => setRiderCity(e.target.value)}
            placeholder="Operating City"
            className="w-full bg-[#F3F5F2] border border-[#D7DDD3] rounded-lg p-2 text-[#0B0D0C]"
          />

          <button
            type="submit"
            disabled={creatingRider}
            className="w-full py-2.5 bg-[#0B0D0C] hover:bg-[#171A18] text-[#FFFFFF] font-bold rounded-xl cursor-pointer"
          >
            {creatingRider ? 'Creating Rider...' : 'Create & Verify Rider'}
          </button>
        </form>
      </div>

      {/* Verified Rider Fleet List */}
      <div className="bg-[#FFFFFF] border border-[#E3E7E0] rounded-2xl p-5 space-y-3 shadow-xs">
        <h3 className="text-xs font-mono font-bold uppercase text-[#0B0D0C]">
          Registered Riders ({riders.length})
        </h3>
        {riders.length === 0 ? (
          <p className="text-xs text-[#5B635E]">No riders registered yet. Create a rider above to dispatch in-house orders.</p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {riders.map(r => (
              <div key={r.id} className="p-3.5 rounded-xl bg-[#F3F5F2] border border-[#E3E7E0] text-xs space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold text-[#0B0D0C]">{r.name}</span>
                  <button
                    type="button"
                    onClick={() => handleToggleRiderVerified(r)}
                    className={`px-2 py-0.5 rounded font-mono text-[10px] cursor-pointer ${
                      r.isVerified ? 'bg-[#75B900] text-[#0B0D0C] font-bold' : 'bg-rose-100 text-rose-800'
                    }`}
                  >
                    {r.isVerified ? 'Verified' : 'Suspended'}
                  </button>
                </div>
                <p className="text-[#4E5550] font-mono">{r.vehicleType.toUpperCase()} · {r.vehiclePlate || 'No Plate'} · {r.city}</p>
                <p className="text-[#5B635E]">{r.email} · {r.phone || 'No phone'}</p>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Active & Recent Assignments */}
      <div className="bg-[#FFFFFF] border border-[#E3E7E0] rounded-2xl p-5 space-y-3 shadow-xs">
        <h3 className="text-xs font-mono font-bold uppercase text-[#0B0D0C]">
          Delivery Assignments ({assignments.length})
        </h3>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-[#E3E7E0] text-[#5B635E] font-mono">
              <tr>
                <th className="py-2 pr-3">Order</th>
                <th className="py-2 pr-3">Mode</th>
                <th className="py-2 pr-3">Rider / Courier</th>
                <th className="py-2 pr-3">Status</th>
                <th className="py-2 pr-3">GPS / Coordinates</th>
                <th className="py-2">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E9ECE7]">
              {assignments.map(a => (
                <tr key={a.id}>
                  <td className="py-2.5 pr-3 font-mono font-bold text-[#0B0D0C]">
                    {a.orderId}
                    {a.sellerOrderId && <span className="block text-[10px] text-[#5B635E]">{a.sellerOrderId}</span>}
                  </td>
                  <td className="py-2.5 pr-3">
                    <span className="px-2 py-0.5 rounded bg-[#F3F5F2] border border-[#D7DDD3] font-mono text-[11px]">
                      {a.deliveryMode === 'own_rider' ? 'Own Rider' : 'Courier'}
                    </span>
                  </td>
                  <td className="py-2.5 pr-3">
                    {a.deliveryMode === 'own_rider' ? (
                      <span>{a.rider?.name || 'Unassigned'}</span>
                    ) : (
                      <span>
                        {a.courierTracking?.courierName} ·{' '}
                        <code className="font-mono">{a.courierTracking?.trackingNumber}</code>
                      </span>
                    )}
                  </td>
                  <td className="py-2.5 pr-3 font-mono uppercase text-[11px]">{a.status}</td>
                  <td className="py-2.5 pr-3">
                    {a.gpsSharingActive && a.currentLocation ? (
                      <span className="inline-flex items-center gap-1 text-[#4A7700] font-mono">
                        <Radio className="w-3.5 h-3.5" />
                        {a.currentLocation.latitude.toFixed(4)}, {a.currentLocation.longitude.toFixed(4)}
                      </span>
                    ) : a.courierTracking?.coordinatesVerified ? (
                      <span className="inline-flex items-center gap-1 text-[#4A7700] font-mono">
                        <ShieldCheck className="w-3.5 h-3.5" />
                        Verified Courier Pin
                      </span>
                    ) : (
                      <span className="text-[#6E7771]">Unavailable</span>
                    )}
                  </td>
                  <td className="py-2.5">
                    {a.deliveryMode === 'third_party_courier' && (
                      <button
                        type="button"
                        disabled={syncingId === a.id}
                        onClick={() => handleSyncCourier(a.id)}
                        className="px-2.5 py-1 bg-[#0B0D0C] hover:bg-[#171A18] text-[#FFFFFF] rounded text-[11px] font-medium cursor-pointer"
                      >
                        {syncingId === a.id ? 'Syncing...' : 'Sync Courier'}
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Webhook Audit Log */}
      <div className="bg-[#FFFFFF] border border-[#E3E7E0] rounded-2xl p-5 space-y-3 shadow-xs">
        <div className="flex items-center gap-2">
          <Webhook className="w-4 h-4 text-[#4A7700]" />
          <h3 className="text-xs font-mono font-bold uppercase text-[#0B0D0C]">
            Courier Webhook Audit Log ({webhooks.length})
          </h3>
        </div>
        {webhooks.length === 0 ? (
          <p className="text-xs text-[#5B635E]">No webhook callbacks received yet.</p>
        ) : (
          <div className="space-y-2 text-xs font-mono">
            {webhooks.slice(0, 10).map(w => (
              <div key={w.id} className="p-2.5 rounded-lg bg-[#F3F5F2] border border-[#E3E7E0] flex flex-wrap items-center justify-between gap-2">
                <span>
                  [{w.providerSlug.toUpperCase()}] {w.trackingNumber || 'N/A'} · event {w.externalEventId}
                </span>
                <span className={w.signatureValid ? 'text-[#4A7700] font-bold' : 'text-rose-700 font-bold'}>
                  {w.processingStatus}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
