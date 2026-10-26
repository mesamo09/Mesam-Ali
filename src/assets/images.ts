import heroCockpitImg from './images/hero_automotive_cockpit_1791178237748.jpg';
import seatCoversImg from './images/product_seat_covers_1791178256017.jpg';
import ceramicKitImg from './images/product_ceramic_kit_1791178271288.jpg';
import smartDashcamImg from './images/product_smart_dashcam_1791178283738.jpg';

export {
  heroCockpitImg,
  seatCoversImg,
  ceramicKitImg,
  smartDashcamImg
};

export const FALLBACK_IMAGE = '/images/fallback.svg';

export const AVAILABLE_IMAGE_OPTIONS = [
  { label: 'Luxury Cockpit & Interior Ambient', value: 'hero_automotive_cockpit', url: heroCockpitImg },
  { label: 'Perforated Nappa Seat Covers', value: 'product_seat_covers', url: seatCoversImg },
  { label: '9H Ceramic Coating Detailing Kit', value: 'product_ceramic_kit', url: ceramicKitImg },
  { label: 'Smart 4K Night Vision Dashcam', value: 'product_smart_dashcam', url: smartDashcamImg },
];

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
export function resolveImage(path?: string): string {
  if (!path) return FALLBACK_IMAGE;

  // Handle keys or partial paths
  if (path.includes('seat_covers')) {
    return seatCoversImg;
  }
  if (path.includes('ceramic_kit')) {
    return ceramicKitImg;
  }
  if (path.includes('smart_dashcam') || path.includes('dashcam')) {
    return smartDashcamImg;
  }
  if (path.includes('hero_automotive_cockpit') || path.includes('cockpit')) {
    return heroCockpitImg;
  }

  // If already an absolute or data URL that isn't a broken /src/ path
  if (path.startsWith('http://') || path.startsWith('https://') || path.startsWith('data:') || path.startsWith('/images/')) {
    return path;
  }

  // Fallback
  return heroCockpitImg || FALLBACK_IMAGE;
}
