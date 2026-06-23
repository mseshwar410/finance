import React from 'react';
import { MapPin } from 'lucide-react';
import { extractGpsCoords } from '~/utils/mapUtils';

/**
 * A reusable React component that renders a MapPin icon.
 * If GPS coordinates are found, the MapPin is wrapped in a red clickable link opening Google Maps.
 * Otherwise, it renders as a disabled gray MapPin.
 */
export const AddressMapPin = ({ address, size = 14, className = "" }) => {
  if (!address) return <MapPin size={size} className={`text-slate-400 ${className}`} />;

  const coords = extractGpsCoords(address);
  if (coords) {
    const mapUrl = `https://www.google.com/maps/search/?api=1&query=${coords.lat},${coords.lng}`;
    return (
      <a 
        href={mapUrl} 
        target="_blank" 
        rel="noopener noreferrer" 
        className={`text-red-500 hover:text-red-700 flex items-center shrink-0 ${className}`}
        title="Open in Google Maps"
        onClick={(e) => e.stopPropagation()}
      >
        <MapPin size={size} />
      </a>
    );
  }

  return <MapPin size={size} className={`text-slate-400 shrink-0 ${className}`} />;
};

export default AddressMapPin;
