export interface ShopLocationInput {
  name: string;
  address?: {
    line1?: string;
    area?: string;
    city?: string;
    state?: string;
    pincode?: string;
  };
  geo?: {
    coordinates?: [number, number]; // [lng, lat]
  };
}

/**
 * Builds a Google Maps link for a hotel/shop using its full address or coordinates.
 */
export function getHotelMapUrl(shop: ShopLocationInput): string {
  const parts = [
    shop.name,
    shop.address?.line1,
    shop.address?.area,
    shop.address?.city,
    shop.address?.state,
    shop.address?.pincode,
  ].filter(Boolean);

  if (parts.length > 1) {
    return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(parts.join(', '))}`;
  }

  const coords = shop.geo?.coordinates;
  if (coords && coords.length === 2) {
    const [lng, lat] = coords;
    return `https://www.google.com/maps/search/?api=1&query=${lat},${lng}`;
  }

  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(shop.name)}`;
}
