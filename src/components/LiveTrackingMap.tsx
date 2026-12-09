import React, { useEffect, useRef, useState } from 'react';
import {
  APIProvider,
  Map as GoogleMap,
  AdvancedMarker,
  Pin,
  InfoWindow,
  useMap,
  useMapsLibrary,
} from '@vis.gl/react-google-maps';
import { MapPin, Navigation, AlertCircle, Clock } from 'lucide-react';
import { DeliveryAssignment } from '../types';

interface RouteMetrics {
  distanceText: string;
  durationText: string;
}

interface RouteOverlayProps {
  originLat: number;
  originLng: number;
  destLat: number;
  destLng: number;
  onMetrics: (metrics: RouteMetrics | null) => void;
}

interface MapPolyline {
  setMap: (map: unknown) => void;
}

const RoutePolylineOverlay: React.FC<RouteOverlayProps> = ({
  originLat,
  originLng,
  destLat,
  destLng,
  onMetrics,
}) => {
  const map = useMap();
  const routesLib = useMapsLibrary('routes');
  const polylinesRef = useRef<MapPolyline[]>([]);
  const lastFetchedKeyRef = useRef<string | null>(null);
  const inFlightRef = useRef<boolean>(false);

  useEffect(() => {
    const clearPolylines = () => {
      polylinesRef.current.forEach((p) => p.setMap(null));
      polylinesRef.current = [];
    };

    if (!map || !routesLib || !(routesLib as any).Route?.computeRoutes) {
      return clearPolylines;
    }

    const requestKey = `${originLat.toFixed(4)},${originLng.toFixed(4)}->${destLat.toFixed(4)},${destLng.toFixed(4)}`;
    if (lastFetchedKeyRef.current === requestKey || inFlightRef.current) {
      return;
    }

    lastFetchedKeyRef.current = requestKey;
    inFlightRef.current = true;
    let cancelled = false;

    const RouteCls = (routesLib as any).Route;
    RouteCls.computeRoutes({
      origin: { lat: originLat, lng: originLng },
      destination: { lat: destLat, lng: destLng },
      travelMode: 'DRIVING',
      fields: ['path', 'distanceMeters', 'durationMillis', 'viewport'],
    })
      .then((response: any) => {
        if (cancelled) return;
        const routes = response?.routes;
        if (!Array.isArray(routes) || routes.length === 0) {
          onMetrics(null);
          return;
        }
        clearPolylines();
        const route = routes[0];
        if (typeof route.createPolylines === 'function') {
          const created = route.createPolylines({
            polylineOptions: {
              strokeColor: '#75B900',
              strokeOpacity: 0.92,
              strokeWeight: 5,
            },
          });
          polylinesRef.current = created;
          created.forEach((p: MapPolyline) => p.setMap(map));
        }

        if (route.viewport) {
          map.fitBounds(route.viewport, 48);
        }

        const meters = typeof route.distanceMeters === 'number' ? route.distanceMeters : null;
        const millis = typeof route.durationMillis === 'number' ? route.durationMillis : null;
        if (meters !== null && millis !== null) {
          const km = (meters / 1000).toFixed(1);
          const mins = Math.max(1, Math.round(millis / 60000));
          onMetrics({
            distanceText: `${km} km`,
            durationText: mins >= 60 ? `${Math.floor(mins / 60)}h ${mins % 60}m` : `${mins} mins`,
          });
        } else {
          onMetrics(null);
        }
      })
      .catch(() => {
        // Do not retry repeatedly on API errors
        if (!cancelled) onMetrics(null);
      })
      .finally(() => {
        inFlightRef.current = false;
      });

    return () => {
      cancelled = true;
      clearPolylines();
    };
  }, [map, routesLib, originLat, originLng, destLat, destLng, onMetrics]);

  return null;
};

interface LiveTrackingMapProps {
  assignment: DeliveryAssignment;
}

export const LiveTrackingMap: React.FC<LiveTrackingMapProps> = ({ assignment }) => {
  const apiKey = (import.meta.env.VITE_GOOGLE_MAPS_API_KEY || '').trim();
  const mapId = (import.meta.env.VITE_GOOGLE_MAPS_MAP_ID || 'DEMO_MAP_ID').trim();

  const [selectedMarker, setSelectedMarker] = useState<'origin' | 'destination' | null>(null);
  const [routeMetrics, setRouteMetrics] = useState<RouteMetrics | null>(null);

  const isOwnRider = assignment.deliveryMode === 'own_rider';
  const riderLoc = isOwnRider ? assignment.currentLocation : null;
  const courierLoc =
    !isOwnRider &&
    assignment.courierTracking?.coordinatesVerified &&
    assignment.courierTracking.verifiedLat !== null &&
    assignment.courierTracking.verifiedLng !== null
      ? {
          lat: assignment.courierTracking.verifiedLat,
          lng: assignment.courierTracking.verifiedLng,
        }
      : null;

  const liveOrigin = riderLoc
    ? { lat: riderLoc.latitude, lng: riderLoc.longitude }
    : courierLoc;

  const destination =
    assignment.destination.lat !== null && assignment.destination.lng !== null
      ? { lat: assignment.destination.lat, lng: assignment.destination.lng }
      : null;

  const hasAnyVerifiedCoordinate = Boolean(liveOrigin || destination);
  const center = liveOrigin || destination;

  // Compute location freshness honestly without claiming live telemetry when stale
  const updatedIso =
    riderLoc?.updatedAt ||
    assignment.courierTracking?.lastSyncedAt ||
    null;
  const isStale = updatedIso
    ? Date.now() - new Date(updatedIso).getTime() > 120000
    : false;

  if (!hasAnyVerifiedCoordinate) {
    return (
      <div className="rounded-xl bg-[#171A18] border border-[#2F3531] p-6 text-center space-y-2.5">
        <div className="w-10 h-10 rounded-full bg-[#0B0D0C] border border-[#2F3531] flex items-center justify-center mx-auto text-[#75B900]">
          <AlertCircle className="w-5 h-5" />
        </div>
        <p className="text-sm font-semibold text-[#FFFFFF]">
          {isOwnRider
            ? assignment.status === 'delivered'
              ? 'Live GPS sharing stopped upon delivery completion'
              : 'Live rider GPS coordinates are currently unavailable'
            : 'Third-party courier GPS coordinates unavailable'}
        </p>
        <p className="text-xs text-[#A3ACA6] max-w-md mx-auto leading-relaxed">
          {isOwnRider
            ? 'Map coordinates will appear automatically once the assigned Mesam rider enables live GPS location sharing.'
            : 'This courier provides checkpoint status updates and an external tracking portal rather than verified live GPS coordinates.'}
        </p>
      </div>
    );
  }

  if (!apiKey) {
    return (
      <div className="rounded-xl bg-[#171A18] border border-[#2F3531] p-5 space-y-3 text-xs">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-[#FFFFFF] font-semibold">
            <Navigation className="w-4 h-4 text-[#75B900]" />
            <span>Verified Telemetry Coordinates Ready</span>
          </div>
          {updatedIso && (
            <span className="font-mono text-[#A3ACA6] flex items-center gap-1">
              <Clock className="w-3.5 h-3.5 text-[#75B900]" />
              Updated {new Date(updatedIso).toLocaleTimeString()}
            </span>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 font-mono">
          {liveOrigin && (
            <div className="p-3 rounded-lg bg-[#0B0D0C] border border-[#2F3531]">
              <span className="text-[10px] uppercase text-[#75B900] block">Verified Live Position</span>
              <span className="text-[#FFFFFF]">{liveOrigin.lat.toFixed(5)}, {liveOrigin.lng.toFixed(5)}</span>
            </div>
          )}
          {destination && (
            <div className="p-3 rounded-lg bg-[#0B0D0C] border border-[#2F3531]">
              <span className="text-[10px] uppercase text-[#A3ACA6] block">Delivery Destination</span>
              <span className="text-[#FFFFFF]">{destination.lat.toFixed(5)}, {destination.lng.toFixed(5)}</span>
            </div>
          )}
        </div>

        <p className="text-[11px] text-[#A3ACA6]">
          Interactive Google Map canvas requires <code className="text-[#FFFFFF]">VITE_GOOGLE_MAPS_API_KEY</code> to be configured in the environment.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-2">
          {updatedIso && (
            <span className="font-mono text-[#D5DBD2] flex items-center gap-1">
              <Clock className="w-3.5 h-3.5 text-[#75B900]" />
              Last update: {new Date(updatedIso).toLocaleString()}
            </span>
          )}
          {isStale && liveOrigin && (
            <span className="px-2 py-0.5 rounded bg-amber-500/20 border border-amber-400 text-amber-200 font-mono text-[11px]">
              Location update may be outdated
            </span>
          )}
        </div>

        {routeMetrics && (
          <div className="px-2.5 py-1 rounded bg-[#75B900] text-[#0B0D0C] font-mono font-bold text-[11px]">
            Route ETA: {routeMetrics.durationText} · {routeMetrics.distanceText}
          </div>
        )}
      </div>

      <div className="h-[360px] w-full rounded-xl overflow-hidden border border-[#2F3531] bg-[#171A18]">
        <APIProvider apiKey={apiKey}>
          <GoogleMap
            defaultCenter={center!}
            defaultZoom={liveOrigin && destination ? 12 : 14}
            mapId={mapId}
            internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
            gestureHandling="greedy"
            className="w-full h-full"
          >
            {liveOrigin && (
              <AdvancedMarker
                position={liveOrigin}
                title={isOwnRider ? 'Mesam Delivery Rider' : assignment.courierTracking?.courierName || 'Courier'}
                onClick={() => setSelectedMarker('origin')}
              >
                <Pin background="#75B900" borderColor="#0B0D0C" glyphColor="#0B0D0C" />
              </AdvancedMarker>
            )}

            {destination && (
              <AdvancedMarker
                position={destination}
                title="Customer Delivery Destination"
                onClick={() => setSelectedMarker('destination')}
              >
                <Pin background="#0B0D0C" borderColor="#75B900" glyphColor="#FFFFFF" />
              </AdvancedMarker>
            )}

            {liveOrigin && destination && (
              <RoutePolylineOverlay
                originLat={liveOrigin.lat}
                originLng={liveOrigin.lng}
                destLat={destination.lat}
                destLng={destination.lng}
                onMetrics={setRouteMetrics}
              />
            )}

            {selectedMarker === 'origin' && liveOrigin && (
              <InfoWindow position={liveOrigin} onCloseClick={() => setSelectedMarker(null)}>
                <div className="text-xs text-[#0B0D0C] p-1 space-y-1">
                  <p className="font-bold">
                    {isOwnRider ? assignment.rider?.name || 'Mesam Rider' : assignment.courierTracking?.courierName}
                  </p>
                  {riderLoc?.accuracyMeters !== null && riderLoc?.accuracyMeters !== undefined && (
                    <p className="text-[#4E5550]">Accuracy: ±{Math.round(riderLoc.accuracyMeters)}m</p>
                  )}
                  {updatedIso && <p className="text-[#5B635E]">{new Date(updatedIso).toLocaleTimeString()}</p>}
                </div>
              </InfoWindow>
            )}

            {selectedMarker === 'destination' && destination && (
              <InfoWindow position={destination} onCloseClick={() => setSelectedMarker(null)}>
                <div className="text-xs text-[#0B0D0C] p-1 space-y-1">
                  <p className="font-bold flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5 text-[#4A7700]" />
                    <span>Delivery Destination</span>
                  </p>
                  <p className="text-[#4E5550]">{assignment.destination.label}</p>
                </div>
              </InfoWindow>
            )}
          </GoogleMap>
        </APIProvider>
      </div>
    </div>
  );
};
