// Parses "GPS: 12.9011, 77.6331" or "GPS: [12.9011, 77.6331]" or Google Maps URLs from address string
export const extractGpsCoords = (address) => {
  if (!address || typeof address !== 'string') return null;

  // 1. Match "GPS: [lat, lng]" or "GPS: lat, lng" or "GPS lat lng" or "GPS: lat lng"
  const gpsMatch = address.match(/GPS:?\s*\[?\s*(-?\d+(?:\.\d+)?)\s*[\s,]\s*(-?\d+(?:\.\d+)?)\s*\]?/i);
  if (gpsMatch) {
    const lat = parseFloat(gpsMatch[1]);
    const lng = parseFloat(gpsMatch[2]);
    if (!isNaN(lat) && !isNaN(lng)) return { lat, lng };
  }

  // 2. Match Google Maps URL pattern "q=lat,lng" or "@lat,lng"
  const urlMatch = address.match(/(?:q=|@)(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)/i);
  if (urlMatch) {
    const lat = parseFloat(urlMatch[1]);
    const lng = parseFloat(urlMatch[2]);
    if (!isNaN(lat) && !isNaN(lng)) return { lat, lng };
  }

  // 3. Fallback: match standalone "lat, lng" coordinates pattern (4+ decimal places)
  const standaloneMatch = address.match(/(-?\d{1,2}\.\d{4,}),\s*(-?\d{1,3}\.\d{4,})/);
  if (standaloneMatch) {
    const lat = parseFloat(standaloneMatch[1]);
    const lng = parseFloat(standaloneMatch[2]);
    if (!isNaN(lat) && !isNaN(lng)) return { lat, lng };
  }

  return null;
};

// Haversine formula — returns distance in meters between two GPS points
export const getHaversineDistance = (lat1, lon1, lat2, lon2) => {
  const R = 6371000;
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLon = (lon2 - lon1) * Math.PI / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
    Math.sin(dLon / 2) * Math.sin(dLon / 2);
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
};

// Extracts valid { lat, lng } object from customer object
export const getCustomerCoords = (cust) => {
  if (!cust) return null;

  // Direct lat/lng properties
  if (cust.latitude && cust.longitude) {
    const lat = parseFloat(cust.latitude);
    const lng = parseFloat(cust.longitude);
    if (!isNaN(lat) && !isNaN(lng) && (lat !== 0 || lng !== 0)) return { lat, lng };
  }
  if (cust.lat && cust.lng) {
    const lat = parseFloat(cust.lat);
    const lng = parseFloat(cust.lng);
    if (!isNaN(lat) && !isNaN(lng) && (lat !== 0 || lng !== 0)) return { lat, lng };
  }

  // Parse address fields
  return (
    extractGpsCoords(cust.areaName) ||
    extractGpsCoords(cust.address) ||
    extractGpsCoords(cust.customer?.address) ||
    extractGpsCoords(cust.customer?.areaName) ||
    extractGpsCoords(cust.gpsCoords) ||
    extractGpsCoords(cust.location)
  );
};

