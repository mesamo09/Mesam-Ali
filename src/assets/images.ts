import heroCockpitImg from './images/hero_automotive_cockpit_1791178237748.jpg';
import seatCoversImg from './images/product_seat_covers_1791178256017.jpg';
import ceramicKitImg from './images/product_ceramic_kit_1791178271288.jpg';
import smartDashcamImg from './images/product_smart_dashcam_1791178283738.jpg';
import jumpStarterImg from './images/product_jump_starter_1796713196055.jpg';
import ledHeadlightsImg from './images/product_led_headlights_1796713196414.jpg';
import wirelessMountImg from './images/product_wireless_mount_1796713197341.jpg';
import trunkOrganizerImg from './images/product_trunk_organizer_1796713197438.jpg';
import carCoverImg from './images/product_car_cover_1796713197182.jpg';
import ambientLightsImg from './images/product_ambient_lights_1796713198501.jpg';

export {
  heroCockpitImg,
  seatCoversImg,
  ceramicKitImg,
  smartDashcamImg,
  jumpStarterImg,
  ledHeadlightsImg,
  wirelessMountImg,
  trunkOrganizerImg,
  carCoverImg,
  ambientLightsImg
};

export const FALLBACK_IMAGE = '/images/fallback.svg';

export const AVAILABLE_IMAGE_OPTIONS = [
  { label: 'Luxury Cockpit & Interior Ambient', value: 'hero_automotive_cockpit', url: heroCockpitImg },
  { label: 'Perforated Nappa Seat Covers', value: 'product_seat_covers', url: seatCoversImg },
  { label: '9H Ceramic Coating Detailing Kit', value: 'product_ceramic_kit', url: ceramicKitImg },
  { label: 'Smart 4K Night Vision Dashcam', value: 'product_smart_dashcam', url: smartDashcamImg },
  { label: 'Jump Starter & Tire Inflator', value: 'product_jump_starter', url: jumpStarterImg },
  { label: 'Canbus LED Headlight Bulbs', value: 'product_led_headlights', url: ledHeadlightsImg },
  { label: 'Qi2 Magnetic Wireless Car Charger', value: 'product_wireless_mount', url: wirelessMountImg },
  { label: 'Collapsible Cargo Trunk Organizer', value: 'product_trunk_organizer', url: trunkOrganizerImg },
  { label: '7-Layer Weatherproof Car Cover', value: 'product_car_cover', url: carCoverImg },
  { label: '64-Color Interior Ambient Lights', value: 'product_ambient_lights', url: ambientLightsImg },
];

export const DEFAULT_PRODUCT_IMAGES: Record<string, string> = {
  'prod-001': seatCoversImg,
  'prod-002': ceramicKitImg,
  'prod-003': smartDashcamImg,
  'prod-004': carCoverImg,
  'prod-005': jumpStarterImg,
  'prod-006': wirelessMountImg,
  'prod-007': trunkOrganizerImg,
  'prod-008': ledHeadlightsImg,
  'prod-009': ambientLightsImg,
  'prod-010': ceramicKitImg,
  'prod-011': heroCockpitImg,
  'prod-012': smartDashcamImg,
};

/**
 * Global fallback handler for HTML <img> elements.
 * When any image fails to load, replaces it with the high-quality automotive SVG fallback.
 */
export function onImageErrorFallback(e: React.SyntheticEvent<HTMLImageElement, Event>) {
  const target = e.currentTarget;
  if (!target.src.includes('fallback.svg')) {
    target.onerror = null; // Prevent infinite loop
    target.src = FALLBACK_IMAGE;
  }
}

/**
 * Resolves any image path (including old dev paths, localStorage strings, or partial keys)
 * to a guaranteed Vite-bundled asset URL that works in both local development and production deployment.
 */
export function resolveImage(path?: string, productId?: string): string {
  if (!path) {
    return (productId && DEFAULT_PRODUCT_IMAGES[productId]) || FALLBACK_IMAGE;
  }

  // Upgrade legacy repeated placeholder assignments for default catalog products
  if (productId && DEFAULT_PRODUCT_IMAGES[productId]) {
    const isLegacyRepeatedPlaceholder =
      path.includes('hero_automotive_cockpit') ||
      path.includes('product_seat_covers') ||
      path.includes('product_smart_dashcam');
    if (isLegacyRepeatedPlaceholder && productId !== 'prod-001' && productId !== 'prod-003' && productId !== 'prod-011') {
      return DEFAULT_PRODUCT_IMAGES[productId];
    }
  }

  if (path.includes('jump_starter')) return jumpStarterImg;
  if (path.includes('led_headlights')) return ledHeadlightsImg;
  if (path.includes('wireless_mount')) return wirelessMountImg;
  if (path.includes('trunk_organizer')) return trunkOrganizerImg;
  if (path.includes('car_cover')) return carCoverImg;
  if (path.includes('ambient_lights')) return ambientLightsImg;
  if (path.includes('seat_covers')) return seatCoversImg;
  if (path.includes('ceramic_kit')) return ceramicKitImg;
  if (path.includes('smart_dashcam') || path.includes('dashcam')) return smartDashcamImg;
  if (path.includes('hero_automotive_cockpit') || path.includes('cockpit')) return heroCockpitImg;

  if (path.startsWith('http://') || path.startsWith('https://') || path.startsWith('data:') || path.startsWith('/images/')) {
    return path;
  }

  return (productId && DEFAULT_PRODUCT_IMAGES[productId]) || heroCockpitImg || FALLBACK_IMAGE;
}
