import React from 'react';
import { MapPin } from 'lucide-react';

/**
 * Extracts GPS coordinates from an address string if present.
 */
export const extractGpsCoords = (address) => {
  if (!address) return null;
  const gpsRegex = /GPS:\s*\[?(-?\d+\.\d+),\s*(-?\d+\.\d+)\]?/i;
  const match = address.match(gpsRegex);
  if (match) {
    return { lat: match[1], lng: match[2] };
  }
  return null;
};

/**
 * Parses an address string and returns JSX with a clickable link if GPS coordinates are found.
 * Matches formats like: "GPS: 12.891172, 77.633128" or "GPS: [12.891172, 77.633128]"
 */
export const renderAddressWithGpsLink = (address) => {
  if (!address) return null;
  
  const gpsCoords = extractGpsCoords(address);
  
  if (gpsCoords) {
    const gpsRegex = /GPS:\s*\[?(-?\d+\.\d+),\s*(-?\d+\.\d+)\]?/i;
    const match = address.match(gpsRegex);
    const index = match.index;
    const matchText = match[0];
    
    const before = address.substring(0, index);
    const after = address.substring(index + matchText.length);
    const mapUrl = `https://www.google.com/maps/search/?api=1&query=${gpsCoords.lat},${gpsCoords.lng}`;
    
    return (
      <>
        {before}
        <a 
          href={mapUrl} 
          target="_blank" 
          rel="noopener noreferrer" 
          className="text-blue-600 hover:text-blue-800 hover:underline font-semibold inline-flex items-center gap-1 ml-1 bg-blue-50/80 px-1.5 py-0.5 rounded border border-blue-100"
          onClick={(e) => e.stopPropagation()}
        >
          {matchText}
        </a>
        {after}
      </>
    );
  }
  
  return address;
};
