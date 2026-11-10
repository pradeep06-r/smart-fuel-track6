import React, { useState, useMemo, useEffect, useRef } from 'react';
import L from 'leaflet';
import {
  Fuel,
  Search,
  Navigation,
  MapPin,
  Clock,
  Phone,
  Compass,
  Filter,
  CheckCircle2,
  ExternalLink,
} from 'lucide-react';
import { PetrolStation, FuelBrand } from '../types';
import { calculateHaversineDistanceKm } from '../utils/geoUtils';

interface PetrolBunksViewProps {
  stations: PetrolStation[];
  userCoords: { latitude: number; longitude: number } | null;
  onDetectGps: () => void;
  gpsStatus: 'idle' | 'detecting' | 'active' | 'error';
}

const BRAND_COLORS: Record<FuelBrand, string> = {
  IndianOil: '#ea580c', // Orange
  BPCL: '#ca8a04', // Yellow/Gold
  HPCL: '#2563eb', // Blue
  Shell: '#dc2626', // Red
  Nayara: '#0d9488', // Teal
  'Jio-bp': '#16a34a', // Green
};

export const PetrolBunksView: React.FC<PetrolBunksViewProps> = ({
  stations,
  userCoords,
  onDetectGps,
  gpsStatus,
}) => {
  const [selectedState, setSelectedState] = useState<string>('All');
  const [selectedDistrict, setSelectedDistrict] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [pincodeQuery, setPincodeQuery] = useState<string>('');
  const [selectedBrand, setSelectedBrand] = useState<string>('All');
  const [sortByNearby, setSortByNearby] = useState<boolean>(false);
  const [selectedStation, setSelectedStation] = useState<PetrolStation | null>(null);

  const mapRef = useRef<L.Map | null>(null);
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const markersRef = useRef<L.Marker[]>([]);

  // Unique lists for dropdowns
  const availableStates = useMemo(() => {
    return ['All', ...Array.from(new Set(stations.map((s) => s.state)))].sort();
  }, [stations]);

  const availableDistricts = useMemo(() => {
    const filtered =
      selectedState === 'All'
        ? stations
        : stations.filter((s) => s.state === selectedState);
    return ['All', ...Array.from(new Set(filtered.map((s) => s.district)))].sort();
  }, [stations, selectedState]);

  // Compute distances if user GPS is available
  const stationsWithDistance = useMemo(() => {
    return stations.map((station) => {
      let distanceKm: number | undefined = undefined;
      if (userCoords) {
        distanceKm = calculateHaversineDistanceKm(
          userCoords.latitude,
          userCoords.longitude,
          station.latitude,
          station.longitude
        );
      }
      return { ...station, distanceKm };
    });
  }, [stations, userCoords]);

  // Filtered stations
  const filteredStations = useMemo(() => {
    return stationsWithDistance.filter((station) => {
      if (selectedState !== 'All' && station.state !== selectedState) return false;
      if (selectedDistrict !== 'All' && station.district !== selectedDistrict) return false;
      if (selectedBrand !== 'All' && station.brand !== selectedBrand) return false;
      if (pincodeQuery.trim() && !station.pincode.startsWith(pincodeQuery.trim())) {
        return false;
      }
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        const matchName = station.name.toLowerCase().includes(q);
        const matchCity = station.city.toLowerCase().includes(q);
        const matchLocality = station.locality.toLowerCase().includes(q);
        const matchAddress = station.address.toLowerCase().includes(q);
        if (!matchName && !matchCity && !matchLocality && !matchAddress) {
          return false;
        }
      }
      return true;
    }).sort((a, b) => {
      if (sortByNearby && a.distanceKm !== undefined && b.distanceKm !== undefined) {
        return a.distanceKm - b.distanceKm;
      }
      return a.name.localeCompare(b.name);
    });
  }, [stationsWithDistance, selectedState, selectedDistrict, selectedBrand, pincodeQuery, searchQuery, sortByNearby]);

  // Initialize and update Leaflet Map
  useEffect(() => {
    if (!mapContainerRef.current) return;

    if (!mapRef.current) {
      const defaultCenter: [number, number] = userCoords
        ? [userCoords.latitude, userCoords.longitude]
        : [17.38504, 78.48667]; // Hyderabad

      const map = L.map(mapContainerRef.current, {
        center: defaultCenter,
        zoom: 12,
        zoomControl: false,
      });

      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; OpenStreetMap contributors',
        maxZoom: 19,
      }).addTo(map);

      L.control.zoom({ position: 'topright' }).addTo(map);
      mapRef.current = map;
    }

    const map = mapRef.current;

    // Clear old markers
    markersRef.current.forEach((m) => m.remove());
    markersRef.current = [];

    // Add markers for filtered stations
    const bounds: L.LatLngTuple[] = [];

    filteredStations.forEach((station) => {
      const color = BRAND_COLORS[station.brand] || '#2563eb';
      const iconHtml = `
        <div style="background-color: ${color}; color: white; width: 28px; height: 28px; border-radius: 50%; display: flex; align-items: center; justify-content: center; font-size: 11px; font-weight: bold; box-shadow: 0 3px 6px rgba(0,0,0,0.3); border: 2px solid white;">
          <span>⛽</span>
        </div>
      `;

      const customIcon = L.divIcon({
        className: `custom-bunk-${station.brand}`,
        html: iconHtml,
        iconSize: [28, 28],
        iconAnchor: [14, 14],
        popupAnchor: [0, -14],
      });

      const marker = L.marker([station.latitude, station.longitude], {
        icon: customIcon,
      }).addTo(map);

      marker.bindPopup(`
        <div style="font-family: sans-serif; font-size: 12px; min-width: 200px;">
          <div style="font-weight: bold; color: ${color}; font-size: 13px;">${station.name}</div>
          <div style="color: #475569; font-size: 11px; margin-top: 2px;">${station.address}</div>
          <div style="margin-top: 4px; font-size: 11px; color: #64748b;">
            PIN: ${station.pincode} &bull; ${station.city}, ${station.state}
          </div>
          ${station.distanceKm !== undefined ? `<div style="font-weight: bold; color: #0284c7; margin-top: 4px;">Distance: ${station.distanceKm} km away</div>` : ''}
          <div style="margin-top: 6px; display: flex; gap: 4px; flex-wrap: wrap;">
            ${station.fuels.map((f) => `<span style="background: #f1f5f9; padding: 2px 6px; border-radius: 4px; font-size: 10px;">${f}</span>`).join('')}
          </div>
        </div>
      `);

      marker.on('click', () => {
        setSelectedStation(station);
      });

      markersRef.current.push(marker);
      bounds.push([station.latitude, station.longitude]);
    });

    // If user coordinates exist, add user location marker
    if (userCoords) {
      const userMarker = L.marker([userCoords.latitude, userCoords.longitude], {
        icon: L.divIcon({
          className: 'user-current-pin',
          html: `
            <div style="background-color: #059669; color: white; width: 22px; height: 22px; border-radius: 50%; display: flex; align-items: center; justify-content: center; font-size: 9px; font-weight: bold; box-shadow: 0 0 0 4px rgba(16, 185, 129, 0.4); border: 2px solid white;">
              YOU
            </div>
          `,
          iconSize: [22, 22],
          iconAnchor: [11, 11],
        }),
      }).addTo(map);

      userMarker.bindPopup('Your Current GPS Position');
      markersRef.current.push(userMarker);
      bounds.push([userCoords.latitude, userCoords.longitude]);
    }

    if (bounds.length > 0) {
      map.fitBounds(bounds, { padding: [40, 40], maxZoom: 14 });
    }

    setTimeout(() => {
      map.invalidateSize();
    }, 200);
  }, [filteredStations, userCoords]);

  const handleStationClick = (station: PetrolStation) => {
    setSelectedStation(station);
    if (mapRef.current) {
      mapRef.current.setView([station.latitude, station.longitude], 15);
    }
  };

  return (
    <div className="space-y-5">
      {/* View Header */}
      <div className="bg-white rounded-xl p-5 border border-gray-200/80 shadow-xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-base font-bold text-gray-900 uppercase tracking-tight flex items-center gap-2">
            <Fuel className="w-5 h-5 text-blue-600" />
            All-India Verified Petrol Station Locator
          </h2>
          <p className="text-xs text-gray-500 mt-0.5">
            Real GPS-verified fuel outlets across India. Search by State, District, City, or PIN code, or find stations closest to your location.
          </p>
        </div>

        <button
          onClick={() => {
            onDetectGps();
            setSortByNearby(true);
          }}
          className="flex items-center gap-2 px-3.5 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-semibold shadow-xs transition-colors shrink-0"
        >
          <Navigation className="w-4 h-4" />
          {gpsStatus === 'detecting' ? 'Locating...' : 'Find Nearby Stations (GPS)'}
        </button>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white rounded-xl p-4 border border-gray-200/80 shadow-xs space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-5 gap-3 text-xs">
          {/* State */}
          <div>
            <label className="block text-gray-500 font-medium mb-1">State</label>
            <select
              value={selectedState}
              onChange={(e) => {
                setSelectedState(e.target.value);
                setSelectedDistrict('All');
              }}
              className="w-full border border-gray-300 rounded-lg px-2.5 py-1.5 bg-white text-gray-800 font-medium focus:outline-hidden focus:ring-1 focus:ring-blue-500"
            >
              {availableStates.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>
          </div>

          {/* District */}
          <div>
            <label className="block text-gray-500 font-medium mb-1">District</label>
            <select
              value={selectedDistrict}
              onChange={(e) => setSelectedDistrict(e.target.value)}
              className="w-full border border-gray-300 rounded-lg px-2.5 py-1.5 bg-white text-gray-800 font-medium focus:outline-hidden focus:ring-1 focus:ring-blue-500"
            >
              {availableDistricts.map((dist) => (
                <option key={dist} value={dist}>
                  {dist}
                </option>
              ))}
            </select>
          </div>

          {/* Brand */}
          <div>
            <label className="block text-gray-500 font-medium mb-1">Brand</label>
            <select
              value={selectedBrand}
              onChange={(e) => setSelectedBrand(e.target.value)}
              className="w-full border border-gray-300 rounded-lg px-2.5 py-1.5 bg-white text-gray-800 font-medium focus:outline-hidden focus:ring-1 focus:ring-blue-500"
            >
              <option value="All">All Brands</option>
              <option value="IndianOil">IndianOil</option>
              <option value="BPCL">BPCL</option>
              <option value="HPCL">HPCL</option>
              <option value="Shell">Shell</option>
              <option value="Nayara">Nayara Energy</option>
              <option value="Jio-bp">Jio-bp</option>
            </select>
          </div>

          {/* PIN code */}
          <div>
            <label className="block text-gray-500 font-medium mb-1">PIN Code</label>
            <input
              type="text"
              placeholder="e.g. 500001"
              value={pincodeQuery}
              onChange={(e) => setPincodeQuery(e.target.value)}
              className="w-full border border-gray-300 rounded-lg px-2.5 py-1.5 font-mono text-gray-800 focus:outline-hidden focus:ring-1 focus:ring-blue-500"
            />
          </div>

          {/* Name / City Search */}
          <div>
            <label className="block text-gray-500 font-medium mb-1">Search Area / Name</label>
            <div className="relative">
              <input
                type="text"
                placeholder="Abids, Banjara, OMR..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full border border-gray-300 rounded-lg pl-8 pr-2.5 py-1.5 text-gray-800 focus:outline-hidden focus:ring-1 focus:ring-blue-500"
              />
              <Search className="w-3.5 h-3.5 text-gray-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
            </div>
          </div>
        </div>

        {/* Brand Filter Badges */}
        <div className="flex flex-wrap items-center gap-2 pt-1 border-t border-gray-100 text-[11px]">
          <span className="text-gray-500 font-medium flex items-center gap-1">
            <Filter className="w-3 h-3" /> Quick Filter:
          </span>
          {['All', 'IndianOil', 'BPCL', 'HPCL', 'Shell', 'Nayara', 'Jio-bp'].map((brand) => (
            <button
              key={brand}
              onClick={() => setSelectedBrand(brand)}
              className={`px-2.5 py-1 rounded-md font-semibold transition-all ${
                selectedBrand === brand
                  ? 'bg-blue-600 text-white shadow-xs'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              {brand}
            </button>
          ))}

          <div className="ml-auto flex items-center gap-2 text-gray-500">
            <span>Showing <strong className="text-gray-800">{filteredStations.length}</strong> verified stations</span>
          </div>
        </div>
      </div>

      {/* Main Content Grid: Map (Top/Left) + Station List (Right) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Map Panel */}
        <div className="lg:col-span-7 bg-white rounded-xl p-4 border border-gray-200/80 shadow-xs flex flex-col">
          <div className="flex items-center justify-between mb-3 text-xs">
            <div className="flex items-center gap-2">
              <Compass className="w-4 h-4 text-blue-600" />
              <span className="font-bold text-gray-800 uppercase tracking-wider">
                Geographical Station Map
              </span>
            </div>
            {userCoords && (
              <span className="text-[11px] text-emerald-600 font-semibold bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-200">
                GPS Position Active
              </span>
            )}
          </div>

          <div className="relative w-full h-[400px] lg:h-[500px] rounded-lg overflow-hidden border border-gray-200 bg-slate-100">
            <div ref={mapContainerRef} className="w-full h-full z-10" />
          </div>
        </div>

        {/* Station Cards List */}
        <div className="lg:col-span-5 space-y-3 overflow-y-auto max-h-[570px] pr-1">
          {filteredStations.length === 0 ? (
            <div className="bg-white rounded-xl p-8 border border-gray-200 text-center text-gray-500">
              <Fuel className="w-8 h-8 text-gray-400 mx-auto mb-2" />
              <p className="font-semibold text-sm text-gray-700">No petrol stations found</p>
              <p className="text-xs text-gray-500 mt-1">
                Try widening your state or city search query.
              </p>
            </div>
          ) : (
            filteredStations.map((station) => {
              const brandColor = BRAND_COLORS[station.brand] || '#2563eb';
              const isSelected = selectedStation?.id === station.id;

              return (
                <div
                  key={station.id}
                  onClick={() => handleStationClick(station)}
                  className={`bg-white rounded-xl p-4 border cursor-pointer transition-all ${
                    isSelected
                      ? 'border-blue-600 ring-2 ring-blue-500/20 shadow-sm'
                      : 'border-gray-200/80 shadow-xs hover:border-gray-300'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2">
                        <span
                          className="w-2.5 h-2.5 rounded-full shrink-0"
                          style={{ backgroundColor: brandColor }}
                        />
                        <h4 className="font-bold text-gray-900 text-xs sm:text-sm">
                          {station.name}
                        </h4>
                      </div>
                      <p className="text-[11px] text-gray-500 mt-1">
                        {station.address}
                      </p>
                    </div>

                    <span
                      className="text-[10px] font-bold px-2 py-0.5 rounded-md text-white uppercase shrink-0"
                      style={{ backgroundColor: brandColor }}
                    >
                      {station.brand}
                    </span>
                  </div>

                  {/* Badges and metadata */}
                  <div className="mt-3 pt-2 border-t border-gray-100 flex flex-wrap items-center justify-between gap-2 text-xs">
                    <div className="flex items-center gap-2 text-[11px] text-gray-600 font-mono">
                      <span>PIN: {station.pincode}</span>
                      <span>&bull;</span>
                      <span>{station.city}</span>
                    </div>

                    {station.distanceKm !== undefined && (
                      <span className="text-[11px] font-bold text-blue-700 bg-blue-50 px-2 py-0.5 rounded-full border border-blue-200">
                        {station.distanceKm} km away
                      </span>
                    )}
                  </div>

                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {station.fuels.map((fuel) => (
                      <span
                        key={fuel}
                        className="text-[10px] font-medium bg-gray-100 text-gray-700 px-2 py-0.5 rounded-sm"
                      >
                        {fuel}
                      </span>
                    ))}
                    {station.is24x7 && (
                      <span className="text-[10px] font-semibold bg-emerald-50 text-emerald-700 px-2 py-0.5 rounded-sm border border-emerald-200">
                        24/7 Open
                      </span>
                    )}
                  </div>

                  {/* Directions link */}
                  <div className="mt-2.5 flex items-center justify-between text-[11px]">
                    <span className="font-mono text-gray-400 text-[10px]">
                      GPS: {station.latitude.toFixed(4)}, {station.longitude.toFixed(4)}
                    </span>
                    <a
                      href={`https://www.google.com/maps/search/?api=1&query=${station.latitude},${station.longitude}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={(e) => e.stopPropagation()}
                      className="text-blue-600 hover:text-blue-800 font-semibold flex items-center gap-1"
                    >
                      Get Directions <ExternalLink className="w-3 h-3" />
                    </a>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};
