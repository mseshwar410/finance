import React, { useState, useEffect, useRef } from 'react';
import { MapPin, Search, X, Loader2 } from 'lucide-react';
import { toast } from 'sonner';

const loadLeaflet = () => {
  return new Promise((resolve, reject) => {
    if (window.L) {
      resolve(window.L);
      return;
    }
    if (!document.getElementById('leaflet-css')) {
      const link = document.createElement('link');
      link.id = 'leaflet-css';
      link.rel = 'stylesheet';
      link.href = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css';
      document.head.appendChild(link);
    }

    const script = document.createElement('script');
    script.src = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js';
    script.onload = () => resolve(window.L);
    script.onerror = reject;
    document.body.appendChild(script);
  });
};

export default function MapModal({ isOpen, onClose, onConfirm, orgCode }) {
  const [searchQuery, setSearchQuery] = useState('');
  const [searching, setSearching] = useState(false);
  const [loading, setLoading] = useState(false);
  const [coords, setCoords] = useState({ lat: 13.0827, lng: 80.2707 });
  const [resolvedAddress, setResolvedAddress] = useState(null);
  const mapRef = useRef(null);
  const mapInstanceRef = useRef(null);
  const markerInstanceRef = useRef(null);

  useEffect(() => {
    if (!isOpen) return;

    let active = true;

    const initMap = async () => {
      try {
        setLoading(true);
        let initialLat = 13.0827;
        let initialLng = 80.2707;
        
        try {
          const position = await new Promise((resolve, reject) => {
            navigator.geolocation.getCurrentPosition(resolve, reject, {
              enableHighAccuracy: true,
              timeout: 5000
            });
          });
          initialLat = position.coords.latitude;
          initialLng = position.coords.longitude;
        } catch (geoErr) {
          console.warn('Geolocation failed, using default coords', geoErr);
        }

        if (!active) return;
        setCoords({ lat: initialLat, lng: initialLng });

        const L = await loadLeaflet();
        if (!active) return;

        if (mapInstanceRef.current) {
          mapInstanceRef.current.remove();
          mapInstanceRef.current = null;
          markerInstanceRef.current = null;
        }

        const map = L.map(mapRef.current).setView([initialLat, initialLng], 15);
        mapInstanceRef.current = map;

        L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
          attribution: '&copy; OpenStreetMap contributors'
        }).addTo(map);

        const customIcon = L.icon({
          iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
          shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
          iconSize: [25, 41],
          iconAnchor: [12, 41],
          popupAnchor: [1, -34],
          shadowSize: [41, 41]
        });

        const marker = L.marker([initialLat, initialLng], {
          draggable: true,
          icon: customIcon
        }).addTo(map);
        markerInstanceRef.current = marker;

        reverseGeocode(initialLat, initialLng);

        marker.on('dragend', () => {
          const position = marker.getLatLng();
          setCoords({ lat: position.lat, lng: position.lng });
          reverseGeocode(position.lat, position.lng);
        });

        map.on('click', (e) => {
          marker.setLatLng(e.latlng);
          setCoords({ lat: e.latlng.lat, lng: e.latlng.lng });
          reverseGeocode(e.latlng.lat, e.latlng.lng);
        });

      } catch (err) {
        console.error('Error loading Leaflet map:', err);
      } finally {
        setLoading(false);
      }
    };

    initMap();

    return () => {
      active = false;
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
        markerInstanceRef.current = null;
      }
    };
  }, [isOpen]);

  const reverseGeocode = async (lat, lng) => {
    try {
      const response = await fetch(
        `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}&addressdetails=1`,
        {
          headers: {
            'Accept-Language': 'en'
          }
        }
      );
      if (!response.ok) throw new Error('Geocoding error');
      const data = await response.json();
      setResolvedAddress(data);
    } catch (err) {
      console.error('Failed to reverse geocode:', err);
    }
  };

  const performSearch = async () => {
    if (!searchQuery.trim()) return;

    try {
      setSearching(true);
      const response = await fetch(
        `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(searchQuery)}&limit=1&addressdetails=1`,
        {
          headers: {
            'Accept-Language': 'en'
          }
        }
      );
      if (!response.ok) throw new Error('Search failed');
      const data = await response.json();
      if (data && data.length > 0) {
        const result = data[0];
        const lat = parseFloat(result.lat);
        const lng = parseFloat(result.lon);
        
        setCoords({ lat, lng });
        setResolvedAddress(result);

        if (mapInstanceRef.current && markerInstanceRef.current) {
          mapInstanceRef.current.setView([lat, lng], 15);
          markerInstanceRef.current.setLatLng([lat, lng]);
        }
      } else {
        toast.error('Location not found');
      }
    } catch (err) {
      console.error(err);
      toast.error('Search failed, please try again');
    } finally {
      setSearching(false);
    }
  };

  const locateUser = async (e) => {
    if (e) {
      e.preventDefault();
      e.stopPropagation();
    }
    
    if (!navigator.geolocation) {
      toast.error('Geolocation is not supported by your browser');
      return;
    }

    try {
      setLoading(true);
      const position = await new Promise((resolve, reject) => {
        navigator.geolocation.getCurrentPosition(resolve, reject, {
          enableHighAccuracy: true,
          timeout: 8000
        });
      });
      
      const lat = position.coords.latitude;
      const lng = position.coords.longitude;
      setCoords({ lat, lng });

      if (mapInstanceRef.current && markerInstanceRef.current) {
        mapInstanceRef.current.setView([lat, lng], 16);
        markerInstanceRef.current.setLatLng([lat, lng]);
      }
      
      await reverseGeocode(lat, lng);
      toast.success('Located your current position!');
    } catch (err) {
      console.error('Error fetching geolocation:', err);
      if (err.code === 1) {
        toast.error('Permission denied. Please enable location services in your browser settings.');
      } else {
        toast.error('Could not retrieve location. Please try again.');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleConfirm = () => {
    if (!resolvedAddress) {
      toast.error('No address selected yet');
      return;
    }
    onConfirm(resolvedAddress, coords);
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm transition-opacity duration-300">
      <div className="bg-white rounded-2xl w-full max-w-2xl overflow-hidden shadow-2xl flex flex-col max-h-[90vh]">
        <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50">
          <div className="flex items-center gap-2">
            <div className="p-1.5 bg-blue-100 text-blue-600 rounded-lg">
              <MapPin size={18} />
            </div>
            <div>
              <h3 className="font-semibold text-slate-800 text-base font-inter">Select GPS Location</h3>
              <p className="text-xs text-slate-500 font-inter">Drag pin or search to auto-fill address</p>
            </div>
          </div>
          <button 
            type="button"
            onClick={onClose} 
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors"
          >
            <X size={18} />
          </button>
        </div>

        <div className="px-5 py-3 border-b border-slate-100 flex gap-2">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-2.5 text-slate-400" size={16} />
            <input
              type="text"
              placeholder="Search address or landmark..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  e.stopPropagation();
                  performSearch();
                }
              }}
              className="w-full pl-9 pr-4 py-2 border border-slate-200 rounded-lg text-sm font-inter focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 transition-all"
            />
          </div>
          <button
            type="button"
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              performSearch();
            }}
            disabled={searching}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-semibold hover:bg-blue-700 transition-colors disabled:bg-blue-400 flex items-center gap-1.5 font-inter"
          >
            {searching ? <Loader2 size={15} className="animate-spin" /> : <Search size={15} />}
            Search
          </button>
        </div>

        <div className="relative flex-1 min-h-[300px] bg-slate-50">
          {loading && (
            <div className="absolute inset-0 z-10 flex flex-col items-center justify-center bg-white/80">
              <Loader2 className="animate-spin text-blue-600 mb-2" size={32} />
              <p className="text-sm font-medium text-slate-600 font-inter">Loading Map Resources...</p>
            </div>
          )}
          <div ref={mapRef} className="w-full h-full" style={{ minHeight: '300px' }} />
          
          <button
            type="button"
            onClick={locateUser}
            className="absolute bottom-4 right-4 z-[400] p-3 bg-white hover:bg-slate-50 text-slate-700 active:text-blue-600 rounded-full shadow-lg border border-slate-200 transition-all flex items-center justify-center hover:scale-105"
            title="Locate My Position"
          >
            <MapPin size={20} className="text-blue-600 animate-bounce" />
          </button>
        </div>

        <div className="px-5 py-4 border-t border-slate-100 bg-slate-50 space-y-4">
          {resolvedAddress ? (
            <div className="bg-white p-3 rounded-xl border border-slate-100 space-y-1 shadow-sm">
              <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider font-inter">Resolved Address</p>
              <p className="text-sm font-medium text-slate-700 line-clamp-2 font-inter">{resolvedAddress.display_name}</p>
              <p className="text-xs text-slate-500 font-mono mt-1">
                Lat: {coords.lat.toFixed(6)}, Lng: {coords.lng.toFixed(6)}
              </p>
            </div>
          ) : (
            <div className="bg-white p-3 rounded-xl border border-slate-100 text-center shadow-sm">
              <p className="text-sm text-slate-400 font-inter">Click map or drag marker to resolve address</p>
            </div>
          )}

          <div className="flex justify-end gap-2 text-sm font-semibold font-inter">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 border border-slate-200 text-slate-600 rounded-lg hover:bg-white transition-colors"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleConfirm}
              disabled={!resolvedAddress}
              className="px-5 py-2 bg-gradient-to-r from-blue-600 to-indigo-600 text-white rounded-lg hover:from-blue-700 hover:to-indigo-700 disabled:from-slate-300 disabled:to-slate-400 disabled:cursor-not-allowed transition-all shadow-md shadow-blue-500/10"
            >
              Confirm & Auto-fill
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
