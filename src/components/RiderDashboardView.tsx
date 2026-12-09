import React, { useEffect, useRef, useState, useCallback } from 'react';
import {
  Navigation,
  MapPin,
  Phone,
  CheckCircle2,
  Play,
  Square,
  AlertTriangle,
  WifiOff,
  Radio,
  ShieldAlert,
  RefreshCw,
  LogIn,
  Package,
  Clock,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { DeliveryAssignment } from '../types';
import { djangoApi } from '../lib/djangoApi';
import { createManagedTrackingSocket, SocketConnectionState } from '../lib/trackingSocket';

export const RiderDashboardView: React.FC = () => {
  const { currentUser, signIn } = useStore();

  const [assignments, setAssignments] = useState<DeliveryAssignment[]>([]);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [statusNotice, setStatusNotice] = useState<string | null>(null);

  // Inline sign-in state when logged out
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [loginBusy, setLoginBusy] = useState(false);

  // GPS watch & WebSocket state
  const [sharingAssignmentId, setSharingAssignmentId] = useState<string | null>(null);
  const [gpsStatus, setGpsStatus] = useState<'idle' | 'requesting' | 'sharing' | 'denied' | 'weak_signal' | 'offline' | 'stopped'>('idle');
  const [gpsError, setGpsError] = useState<string | null>(null);
  const [latestAccuracy, setLatestAccuracy] = useState<number | null>(null);
  const [lastSentAt, setLastSentAt] = useState<string | null>(null);
  const [socketState, setSocketState] = useState<SocketConnectionState>('closed');
  const [isOnline, setIsOnline] = useState<boolean>(typeof navigator !== 'undefined' ? navigator.onLine : true);
  const [actionBusyId, setActionBusyId] = useState<string | null>(null);

  const watchIdRef = useRef<number | null>(null);
  const socketRef = useRef<ReturnType<typeof createManagedTrackingSocket> | null>(null);
  const sequenceRef = useRef<number>(1);
  const lastDispatchedMsRef = useRef<number>(0);
  const queuedLocationRef = useRef<{
    assignmentId: string;
    payload: {
      latitude: number;
      longitude: number;
      accuracyMeters: number | null;
      speedMps: number | null;
      headingDeg: number | null;
      clientTimestamp: string;
      sequence: number;
    };
  } | null>(null);

  const stopGpsWatch = useCallback((reason?: string) => {
    if (watchIdRef.current !== null && typeof navigator !== 'undefined' && navigator.geolocation) {
      navigator.geolocation.clearWatch(watchIdRef.current);
      watchIdRef.current = null;
    }
    if (socketRef.current) {
      socketRef.current.close();
      socketRef.current = null;
    }
    setSharingAssignmentId(null);
    setSocketState('closed');
    setGpsStatus(reason ? 'stopped' : 'idle');
    if (reason) {
      setStatusNotice(reason);
    }
  }, []);

  const fetchAssignments = useCallback(async () => {
    if (!currentUser || (!currentUser.isRider && !currentUser.isAdmin)) return;
    setLoading(true);
    setErrorMsg(null);
    const res = await djangoApi.getRiderAssignments();
    if (res.ok && res.data.assignments) {
      setAssignments(res.data.assignments);
      // If active GPS watch assignment is no longer active, stop sharing immediately
      if (sharingAssignmentId) {
        const stillActive = res.data.assignments.some(
          a => a.id === sharingAssignmentId && a.isActiveForRider
        );
        if (!stillActive) {
          stopGpsWatch('GPS sharing stopped because the delivery is no longer active or was reassigned.');
        }
      }
    } else if (res.status === 401 || res.status === 403) {
      stopGpsWatch('Session expired or rider authorization revoked. GPS sharing stopped.');
      setErrorMsg(res.data.error || 'Rider session expired. Please sign in again.');
    } else {
      setErrorMsg(res.data.error || 'Unable to load rider assignments.');
    }
    setLoading(false);
  }, [currentUser, sharingAssignmentId, stopGpsWatch]);

  useEffect(() => {
    fetchAssignments();
  }, [fetchAssignments]);

  // Monitor browser online/offline state and flush queued coordinates
  useEffect(() => {
    const handleOnline = async () => {
      setIsOnline(true);
      if (queuedLocationRef.current) {
        const queued = queuedLocationRef.current;
        queuedLocationRef.current = null;
        const sent = socketRef.current?.send(queued.payload);
        if (!sent) {
          await djangoApi.sendRiderLocation(queued.assignmentId, queued.payload);
        }
        setLastSentAt(new Date().toLocaleTimeString());
        setGpsStatus('sharing');
        setGpsError(null);
      }
    };
    const handleOffline = () => {
      setIsOnline(false);
      if (sharingAssignmentId) {
        setGpsStatus('offline');
        setGpsError('Device is offline. Latest GPS fix will be synced when connection returns.');
      }
    };
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, [sharingAssignmentId]);

  // Cleanup geolocation watch & WebSocket on unmount
  useEffect(() => {
    return () => {
      stopGpsWatch();
    };
  }, [stopGpsWatch]);

  const startWatchingPosition = useCallback((assignmentId: string) => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setGpsStatus('denied');
      setGpsError('Browser Geolocation API is not supported on this device.');
      return;
    }

    stopGpsWatch();
    setSharingAssignmentId(assignmentId);
    setGpsStatus('requesting');
    setGpsError(null);
    setStatusNotice(null);

    socketRef.current = createManagedTrackingSocket(`/ws/rider/delivery/${encodeURIComponent(assignmentId)}/`, {
      onStateChange: setSocketState,
      onMessage: (msg) => {
        if (msg?.type === 'tracking.stopped') {
          stopGpsWatch(msg.reason || 'Delivery closed or reassigned. GPS sharing stopped.');
          fetchAssignments();
        } else if (msg?.type === 'gps.rejected') {
          setGpsError(msg.error || 'GPS telemetry rejected by server.');
        } else if (msg?.type === 'gps.ack') {
          setLastSentAt(new Date().toLocaleTimeString());
        }
      },
    });

    watchIdRef.current = navigator.geolocation.watchPosition(
      async (pos) => {
        const nowMs = Date.now();
        // Throttle telemetry to at most once every 3 seconds
        if (nowMs - lastDispatchedMsRef.current < 3000) {
          return;
        }
        lastDispatchedMsRef.current = nowMs;

        const accuracy = pos.coords.accuracy ?? null;
        setLatestAccuracy(accuracy);

        if (accuracy !== null && accuracy > 100) {
          setGpsStatus('weak_signal');
          setGpsError(`Weak GPS signal accuracy (${Math.round(accuracy)}m). Move to an open area for clearer tracking.`);
        } else {
          setGpsStatus(navigator.onLine ? 'sharing' : 'offline');
          setGpsError(null);
        }

        const payload = {
          latitude: pos.coords.latitude,
          longitude: pos.coords.longitude,
          accuracyMeters: accuracy,
          speedMps: pos.coords.speed ?? null,
          headingDeg: pos.coords.heading ?? null,
          clientTimestamp: new Date(pos.timestamp || nowMs).toISOString(),
          sequence: sequenceRef.current++,
        };

        if (!navigator.onLine) {
          queuedLocationRef.current = { assignmentId, payload };
          setGpsStatus('offline');
          return;
        }

        const sentViaWs = socketRef.current?.send(payload) ?? false;
        if (sentViaWs) {
          setLastSentAt(new Date().toLocaleTimeString());
          return;
        }

        const restRes = await djangoApi.sendRiderLocation(assignmentId, payload);
        if (restRes.ok) {
          setLastSentAt(new Date().toLocaleTimeString());
        } else if (restRes.status === 401 || restRes.status === 403) {
          stopGpsWatch('Session expired while sharing location. Please sign in again.');
        } else if (restRes.status === 409) {
          stopGpsWatch(restRes.data.error || 'Delivery is no longer active. GPS sharing stopped.');
          fetchAssignments();
        }
      },
      (err) => {
        if (err.code === err.PERMISSION_DENIED) {
          stopGpsWatch();
          setGpsStatus('denied');
          setGpsError('Location permission denied. Enable GPS permission in your browser settings over HTTPS to share live location.');
        } else if (err.code === err.POSITION_UNAVAILABLE || err.code === err.TIMEOUT) {
          setGpsStatus('weak_signal');
          setGpsError('Unable to acquire strong GPS lock right now. Retrying automatically...');
        } else {
          setGpsStatus('weak_signal');
          setGpsError(err.message || 'GPS signal interrupted.');
        }
      },
      {
        enableHighAccuracy: true,
        maximumAge: 5000,
        timeout: 15000,
      }
    );
  }, [fetchAssignments, stopGpsWatch]);

  const handleStartDelivery = async (assignment: DeliveryAssignment) => {
    setActionBusyId(assignment.id);
    setErrorMsg(null);
    const res = await djangoApi.startRiderDelivery(assignment.id);
    setActionBusyId(null);
    if (!res.ok) {
      setErrorMsg(res.data.error || 'Could not start delivery.');
      return;
    }
    await fetchAssignments();
    startWatchingPosition(assignment.id);
  };

  const handleCompleteDelivery = async (assignment: DeliveryAssignment) => {
    setActionBusyId(assignment.id);
    setErrorMsg(null);
    stopGpsWatch('Delivery marked completed. Live GPS sharing stopped.');
    const res = await djangoApi.completeRiderDelivery(assignment.id, 'Delivered cleanly by Mesam Rider.');
    setActionBusyId(null);
    if (!res.ok) {
      setErrorMsg(res.data.error || 'Could not complete delivery.');
      return;
    }
    await fetchAssignments();
  };

  const handleRiderLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginBusy(true);
    setErrorMsg(null);
    const res = await signIn(loginEmail, loginPassword);
    setLoginBusy(false);
    if (!res.success) {
      setErrorMsg(res.error || 'Invalid rider credentials.');
    }
  };

  if (!currentUser) {
    return (
      <div className="max-w-md mx-auto px-4 py-14 space-y-6">
        <div className="bg-[#FFFFFF] border border-[#E3E7E0] rounded-2xl p-6 shadow-xs space-y-5">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl bg-[#0B0D0C] text-[#75B900] flex items-center justify-center shrink-0">
              <Navigation className="w-5 h-5" />
            </div>
            <div>
              <p className="text-[11px] font-mono font-bold uppercase text-[#4A7700]">Mesam Rider Dispatch</p>
              <h1 className="text-xl font-display font-bold text-[#0B0D0C]">Delivery Rider Sign In</h1>
            </div>
          </div>

          <p className="text-xs text-[#4E5550]">
            Sign in with your verified Mesam Enterprises rider account to view assigned deliveries and share real-time GPS updates.
          </p>

          {errorMsg && (
            <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-800">{errorMsg}</div>
          )}

          <form onSubmit={handleRiderLogin} className="space-y-3.5 text-xs">
            <div>
              <label htmlFor="rider-email" className="block font-medium text-[#373D39] mb-1">Rider Email</label>
              <input
                id="rider-email"
                type="email"
                required
                value={loginEmail}
                onChange={(e) => setLoginEmail(e.target.value)}
                placeholder="rider@mesamenterprises.pk"
                className="w-full bg-[#F3F5F2] border border-[#D7DDD3] rounded-lg px-3 py-2.5 text-[#0B0D0C] focus:outline-none focus:border-[#75B900]"
              />
            </div>
            <div>
              <label htmlFor="rider-password" className="block font-medium text-[#373D39] mb-1">Password</label>
              <input
                id="rider-password"
                type="password"
                required
                value={loginPassword}
                onChange={(e) => setLoginPassword(e.target.value)}
                className="w-full bg-[#F3F5F2] border border-[#D7DDD3] rounded-lg px-3 py-2.5 text-[#0B0D0C] focus:outline-none focus:border-[#75B900]"
              />
            </div>
            <button
              type="submit"
              disabled={loginBusy}
              className="w-full py-2.5 px-4 bg-[#75B900] hover:bg-[#66A300] text-[#0B0D0C] font-bold rounded-xl flex items-center justify-center gap-2 cursor-pointer"
            >
              <LogIn className="w-4 h-4" />
              <span>{loginBusy ? 'Signing In...' : 'Sign In to Rider Portal'}</span>
            </button>
          </form>
        </div>
      </div>
    );
  }

  if (!currentUser.isRider && !currentUser.isAdmin) {
    return (
      <div className="max-w-lg mx-auto px-4 py-14 text-center space-y-4">
        <div className="w-14 h-14 rounded-2xl bg-[#0B0D0C] text-[#75B900] flex items-center justify-center mx-auto">
          <ShieldAlert className="w-7 h-7" />
        </div>
        <h1 className="text-xl font-display font-bold text-[#0B0D0C]">Verified Rider Account Required</h1>
        <p className="text-xs text-[#4E5550] max-w-md mx-auto">
          Signed in as <strong className="font-mono text-[#0B0D0C]">{currentUser.email}</strong>. Only verified Mesam delivery riders or administrators can access dispatch assignments.
        </p>
      </div>
    );
  }

  const activeAssignments = assignments.filter(a => a.isActiveForRider);
  const closedAssignments = assignments.filter(a => !a.isActiveForRider);

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6 text-[#0B0D0C]">
      {/* Rider Top Banner */}
      <div className="bg-[#0B0D0C] text-[#FFFFFF] rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="px-2 py-0.5 rounded bg-[#75B900] text-[#0B0D0C] text-[10px] font-mono font-bold uppercase">
              Rider Portal
            </span>
            {currentUser.riderProfile && (
              <span className="text-xs font-mono text-[#C5CCC0]">
                {currentUser.riderProfile.vehicleType.toUpperCase()} · {currentUser.riderProfile.vehiclePlate || currentUser.riderProfile.city}
              </span>
            )}
          </div>
          <h1 className="text-xl font-display font-bold">
            {currentUser.name} — Live Delivery Console
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span
            className={`px-3 py-1.5 rounded-lg text-xs font-mono font-semibold flex items-center gap-1.5 ${
              gpsStatus === 'sharing'
                ? 'bg-[#75B900] text-[#0B0D0C]'
                : gpsStatus === 'weak_signal' || gpsStatus === 'offline'
                ? 'bg-amber-400 text-[#0B0D0C]'
                : gpsStatus === 'denied'
                ? 'bg-rose-600 text-white'
                : 'bg-[#171A18] text-[#D5DBD2] border border-[#2F3531]'
            }`}
          >
            <Radio className="w-3.5 h-3.5" />
            <span>
              {gpsStatus === 'sharing'
                ? `GPS Live (${socketState})`
                : gpsStatus === 'requesting'
                ? 'Requesting GPS...'
                : gpsStatus === 'weak_signal'
                ? `Weak GPS (${latestAccuracy ? Math.round(latestAccuracy) + 'm' : 'Low'})`
                : gpsStatus === 'offline'
                ? 'Offline (Queued)'
                : gpsStatus === 'denied'
                ? 'GPS Permission Denied'
                : 'GPS Idle'}
            </span>
          </span>

          <button
            type="button"
            onClick={fetchAssignments}
            disabled={loading}
            className="px-3 py-1.5 rounded-lg bg-[#171A18] hover:bg-[#242925] text-xs text-[#FFFFFF] border border-[#2F3531] flex items-center gap-1.5 cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 text-[#75B900] ${loading ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {/* Status & Warning Banners */}
      {!isOnline && (
        <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-300 text-xs text-amber-900 flex items-center gap-2">
          <WifiOff className="w-4 h-4 shrink-0" />
          <span>Your device appears offline. Latest GPS coordinates will sync automatically once internet connection returns.</span>
        </div>
      )}

      {gpsError && (
        <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-300 text-xs text-rose-800 flex items-start gap-2">
          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{gpsError}</span>
        </div>
      )}

      {errorMsg && (
        <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-300 text-xs text-rose-800 flex items-start gap-2">
          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{errorMsg}</span>
        </div>
      )}

      {statusNotice && (
        <div className="p-3.5 rounded-xl bg-[#F3F5F2] border border-[#75B900] text-xs text-[#0B0D0C] flex items-center justify-between gap-2">
          <span>{statusNotice}</span>
          {lastSentAt && <span className="font-mono text-[#4A7700]">Last sync: {lastSentAt}</span>}
        </div>
      )}

      {/* Active Assigned Deliveries */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-mono font-bold uppercase tracking-wider text-[#0B0D0C]">
            Active Assigned Deliveries ({activeAssignments.length})
          </h2>
          {lastSentAt && sharingAssignmentId && (
            <span className="text-xs font-mono text-[#4A7700]">Last GPS sent at {lastSentAt}</span>
          )}
        </div>

        {activeAssignments.length === 0 ? (
          <div className="bg-[#FFFFFF] border border-[#E3E7E0] rounded-2xl p-8 text-center space-y-2">
            <Package className="w-8 h-8 text-[#6E7771] mx-auto" />
            <p className="text-sm font-semibold text-[#0B0D0C]">No active deliveries assigned</p>
            <p className="text-xs text-[#4E5550]">
              When an administrator assigns an order to you, it will appear here with customer delivery instructions and GPS controls.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {activeAssignments.map((assignment) => {
              const isSharingThis = sharingAssignmentId === assignment.id;
              const isBusy = actionBusyId === assignment.id;

              return (
                <div
                  key={assignment.id}
                  className="bg-[#FFFFFF] border border-[#E3E7E0] rounded-2xl p-5 shadow-xs space-y-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#E3E7E0]">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-mono font-bold text-base text-[#0B0D0C]">{assignment.orderId}</span>
                        {assignment.sellerOrderId && (
                          <span className="text-xs font-mono text-[#4A7700]">({assignment.sellerOrderId})</span>
                        )}
                        <span className="px-2 py-0.5 rounded bg-[#0B0D0C] text-[#75B900] text-[11px] font-mono uppercase">
                          {assignment.status.replace('_', ' ')}
                        </span>
                      </div>
                      <p className="text-xs text-[#5B635E] font-mono mt-0.5">Assignment ID: {assignment.id}</p>
                    </div>

                    {isSharingThis && (
                      <span className="px-2.5 py-1 rounded bg-[#75B900]/15 border border-[#75B900] text-[#4A7700] text-xs font-mono font-semibold">
                        Sharing Live GPS
                      </span>
                    )}
                  </div>

                  {/* Customer Details (Only exposed on active assigned deliveries) */}
                  {assignment.customer && (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 bg-[#F3F5F2] rounded-xl p-4 border border-[#E3E7E0] text-xs">
                      <div className="space-y-1.5">
                        <p className="font-mono font-bold text-[#4A7700] uppercase text-[11px]">Customer & Address</p>
                        <p className="font-semibold text-[#0B0D0C] text-sm">{assignment.customer.fullName}</p>
                        <p className="text-[#373D39] flex items-start gap-1.5">
                          <MapPin className="w-3.5 h-3.5 text-[#4A7700] shrink-0 mt-0.5" />
                          <span>
                            {assignment.customer.address}, {assignment.customer.city}{' '}
                            {assignment.customer.postalCode}
                          </span>
                        </p>
                        <p className="text-[#0B0D0C] font-mono flex items-center gap-1.5">
                          <Phone className="w-3.5 h-3.5 text-[#4A7700]" />
                          <a href={`tel:${assignment.customer.phone}`} className="underline">
                            {assignment.customer.phone}
                          </a>
                        </p>
                        {assignment.customer.notes && (
                          <p className="text-[#4E5550] italic">Note: "{assignment.customer.notes}"</p>
                        )}
                      </div>

                      <div className="space-y-1.5">
                        <p className="font-mono font-bold text-[#4A7700] uppercase text-[11px]">Parcel & Collection</p>
                        <p className="text-[#373D39]">
                          Payment: <strong className="text-[#0B0D0C]">{assignment.customer.paymentMethod}</strong> ({assignment.customer.paymentStatus})
                        </p>
                        <p className="font-mono text-[#0B0D0C] font-bold">
                          Total Order Value: ${assignment.customer.totalAmount.toFixed(2)}
                        </p>
                        <ul className="text-[#4E5550] space-y-0.5 pt-1">
                          {assignment.customer.itemsSummary.map((item, idx) => (
                            <li key={idx}>• {item.quantity}x {item.productName}</li>
                          ))}
                        </ul>
                      </div>
                    </div>
                  )}

                  {/* Action Controls */}
                  <div className="flex flex-wrap items-center gap-3 pt-1">
                    {!isSharingThis ? (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleStartDelivery(assignment)}
                        className="px-4 py-2.5 bg-[#75B900] hover:bg-[#66A300] disabled:opacity-50 text-[#0B0D0C] font-bold text-xs rounded-xl flex items-center gap-2 cursor-pointer"
                      >
                        <Play className="w-4 h-4" />
                        <span>{assignment.status === 'assigned' ? 'Start Delivery & Share GPS' : 'Resume Live GPS Sharing'}</span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => stopGpsWatch('Live GPS paused by rider.')}
                        className="px-4 py-2.5 bg-[#171A18] hover:bg-[#252A26] text-[#FFFFFF] font-semibold text-xs rounded-xl flex items-center gap-2 cursor-pointer"
                      >
                        <Square className="w-4 h-4 text-amber-400" />
                        <span>Pause GPS Sharing</span>
                      </button>
                    )}

                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => handleCompleteDelivery(assignment)}
                      className="px-4 py-2.5 bg-[#0B0D0C] hover:bg-[#171A18] disabled:opacity-50 text-[#FFFFFF] font-bold text-xs rounded-xl flex items-center gap-2 cursor-pointer"
                    >
                      <CheckCircle2 className="w-4 h-4 text-[#75B900]" />
                      <span>Complete Delivery</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Closed Deliveries (Customer PII scrubbed) */}
      {closedAssignments.length > 0 && (
        <section className="space-y-3 pt-2">
          <h2 className="text-xs font-mono font-bold uppercase tracking-wider text-[#5B635E]">
            Completed / Reassigned History ({closedAssignments.length})
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {closedAssignments.map((a) => (
              <div key={a.id} className="bg-[#FFFFFF] border border-[#E3E7E0] rounded-xl p-4 text-xs flex items-center justify-between gap-3">
                <div>
                  <p className="font-mono font-bold text-[#0B0D0C]">{a.orderId}</p>
                  <p className="text-[#5B635E] flex items-center gap-1 mt-0.5">
                    <Clock className="w-3 h-3" />
                    <span>{new Date(a.updatedAt).toLocaleString()}</span>
                  </p>
                </div>
                <span className="px-2.5 py-1 rounded bg-[#F3F5F2] border border-[#D7DDD3] font-mono uppercase text-[11px] text-[#373D39]">
                  {a.status}
                </span>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
};
