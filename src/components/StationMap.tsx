import React, { useEffect, useRef } from 'react';
import L from 'leaflet';
import { Globe, Crosshair, ZoomIn, ZoomOut, Maximize2 } from 'lucide-react';
import { MonitoringLocation } from '../types';

interface StationMapProps {
  location: MonitoringLocation;
  userCoords: { latitude: number; longitude: number } | null;
  flowRateLpm: number | null;
}

export const StationMap: React.FC<StationMapProps> = ({
  location,
  userCoords,
  flowRateLpm,
}) => {
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const stationMarkerRef = useRef<L.Marker | null>(null);
  const userMarkerRef = useRef<L.Marker | null>(null);

  useEffect(() => {
    if (!mapContainerRef.current) return;

    // Check if map already initialized on this container
    if (!mapInstanceRef.current) {
      const map = L.map(mapContainerRef.current, {
        center: [location.latitude, location.longitude],
        zoom: 13,
        zoomControl: false, // We provide custom floating buttons
      });

      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
        maxZoom: 19,
      }).addTo(map);

      // Station Marker with custom SVG icon
      const stationIcon = L.divIcon({
        className: 'custom-station-pin',
        html: `
          <div style="background-color: #1d4ed8; color: white; width: 34px; height: 34px; border-radius: 8px; display: flex; align-items: center; justify-content: center; font-weight: bold; font-size: 14px; box-shadow: 0 4px 6px -1px rgba(0,0,0,0.3); border: 2px solid white;">
            <span>SF</span>
          </div>
        `,
        iconSize: [34, 34],
        iconAnchor: [17, 34],
        popupAnchor: [0, -32],
      });

      const marker = L.marker([location.latitude, location.longitude], {
        icon: stationIcon,
      }).addTo(map);

      marker.bindPopup(`
        <div style="font-family: sans-serif; font-size: 12px; min-width: 180px;">
          <div style="font-weight: bold; color: #1e3a8a; margin-bottom: 4px;">${location.name}</div>
          <div style="color: #64748b; font-size: 11px;">GPS: ${location.latitude.toFixed(5)}, ${location.longitude.toFixed(5)}</div>
          <div style="margin-top: 6px; padding: 4px 8px; background: #eff6ff; border-radius: 4px; color: #2563eb; font-weight: 600;">
            Flow: ${flowRateLpm !== null ? `${flowRateLpm.toFixed(2)} L/min` : 'NO DATA (Awaiting ESP32)'}
          </div>
        </div>
      `);

      stationMarkerRef.current = marker;
      mapInstanceRef.current = map;
    }

    // Invalidate size in case of flexbox layout rendering
    const timer = setTimeout(() => {
      mapInstanceRef.current?.invalidateSize();
    }, 250);

    return () => {
      clearTimeout(timer);
    };
  }, []);

  // Update map center and marker when location changes
  useEffect(() => {
    if (!mapInstanceRef.current || !stationMarkerRef.current) return;

    const latLng: [number, number] = [location.latitude, location.longitude];
    mapInstanceRef.current.setView(latLng, 13);
    stationMarkerRef.current.setLatLng(latLng);

    stationMarkerRef.current.setPopupContent(`
      <div style="font-family: sans-serif; font-size: 12px; min-width: 180px;">
        <div style="font-weight: bold; color: #1e3a8a; margin-bottom: 4px;">${location.name}</div>
        <div style="color: #64748b; font-size: 11px;">GPS: ${location.latitude.toFixed(5)}, ${location.longitude.toFixed(5)}</div>
        <div style="margin-top: 6px; padding: 4px 8px; background: #eff6ff; border-radius: 4px; color: #2563eb; font-weight: 600;">
          Flow: ${flowRateLpm !== null ? `${flowRateLpm.toFixed(2)} L/min` : 'NO DATA (Awaiting ESP32)'}
        </div>
      </div>
    `);
  }, [location, flowRateLpm]);

  // Update user GPS location marker if detected
  useEffect(() => {
    if (!mapInstanceRef.current || !userCoords) return;

    if (!userMarkerRef.current) {
      const userIcon = L.divIcon({
        className: 'custom-user-pin',
        html: `
          <div style="background-color: #059669; color: white; width: 24px; height: 24px; border-radius: 50%; display: flex; align-items: center; justify-content: center; font-size: 10px; box-shadow: 0 0 0 4px rgba(16, 185, 129, 0.3); border: 2px solid white;">
            <span>GPS</span>
          </div>
        `,
        iconSize: [24, 24],
        iconAnchor: [12, 12],
      });

      userMarkerRef.current = L.marker([userCoords.latitude, userCoords.longitude], {
        icon: userIcon,
      }).addTo(mapInstanceRef.current);

      userMarkerRef.current.bindPopup('Your Current Browser GPS Location');
    } else {
      userMarkerRef.current.setLatLng([userCoords.latitude, userCoords.longitude]);
    }
  }, [userCoords]);

  const handleZoomIn = () => mapInstanceRef.current?.zoomIn();
  const handleZoomOut = () => mapInstanceRef.current?.zoomOut();
  const handleRecenter = () => {
    if (mapInstanceRef.current) {
      mapInstanceRef.current.setView([location.latitude, location.longitude], 13);
    }
  };

  return (
    <div className="bg-white rounded-xl p-5 border border-gray-200/80 shadow-xs flex flex-col justify-between h-full">
      {/* Map Header */}
      <div className="flex items-center justify-between border-b border-gray-100 pb-3 mb-3">
        <div className="flex items-center gap-2">
          <Globe className="w-4 h-4 text-blue-600" />
          <div>
            <h3 className="text-xs font-bold text-gray-800 tracking-wider uppercase">
              STATION GEOGRAPHICAL MAP (OPENSTREETMAP &amp; LEAFLET)
            </h3>
            <p className="text-[11px] text-gray-500">
              Live monitoring site coordinates and current browser GPS pin
            </p>
          </div>
        </div>

        <span className="text-[11px] font-semibold text-blue-600 bg-blue-50 border border-blue-200 px-2.5 py-1 rounded-md">
          Interactive Leaflet
        </span>
      </div>

      {/* Map Container */}
      <div className="relative w-full h-[280px] lg:h-[300px] rounded-lg overflow-hidden border border-gray-200 bg-slate-100">
        <div ref={mapContainerRef} className="w-full h-full z-10" />

        {/* Floating Custom Map Controls */}
        <div className="absolute top-3 right-3 z-20 flex flex-col gap-1 bg-white/95 backdrop-blur-xs rounded-lg shadow-md border border-gray-200 p-1">
          <button
            onClick={handleRecenter}
            className="p-1.5 text-gray-700 hover:text-blue-600 hover:bg-gray-100 rounded-md transition-colors"
            title="Recenter to Active Monitoring Station"
          >
            <Crosshair className="w-4 h-4" />
          </button>
          <div className="h-px bg-gray-200 mx-1" />
          <button
            onClick={handleZoomIn}
            className="p-1.5 text-gray-700 hover:text-blue-600 hover:bg-gray-100 rounded-md transition-colors"
            title="Zoom In"
          >
            <ZoomIn className="w-4 h-4" />
          </button>
          <button
            onClick={handleZoomOut}
            className="p-1.5 text-gray-700 hover:text-blue-600 hover:bg-gray-100 rounded-md transition-colors"
            title="Zoom Out"
          >
            <ZoomOut className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};
