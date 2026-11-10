import React, { useState } from 'react';
import { MapPin, Plus, CheckCircle2, Navigation, Trash2, Edit3, Compass } from 'lucide-react';
import { MonitoringLocation } from '../types';

interface MonitoringLocationsViewProps {
  locations: MonitoringLocation[];
  selectedLocationId: string;
  onSelectLocation: (locationId: string) => void;
  onAddLocation: (location: MonitoringLocation) => void;
  onDeleteLocation: (locationId: string) => void;
  userCoords: { latitude: number; longitude: number } | null;
}

export const MonitoringLocationsView: React.FC<MonitoringLocationsViewProps> = ({
  locations,
  selectedLocationId,
  onSelectLocation,
  onAddLocation,
  onDeleteLocation,
  userCoords,
}) => {
  const [showAddModal, setShowAddModal] = useState(false);
  const [newLoc, setNewLoc] = useState({
    name: '',
    latitude: userCoords ? userCoords.latitude : 17.38504,
    longitude: userCoords ? userCoords.longitude : 78.48667,
    city: '',
    district: '',
    state: '',
    address: '',
    notes: '',
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newLoc.name || !newLoc.city) return;

    const loc: MonitoringLocation = {
      locationId: `LOC-${Date.now().toString(36).toUpperCase()}`,
      name: newLoc.name,
      latitude: Number(newLoc.latitude),
      longitude: Number(newLoc.longitude),
      city: newLoc.city,
      district: newLoc.district || newLoc.city,
      state: newLoc.state || 'Telangana',
      country: 'India',
      address: newLoc.address,
      notes: newLoc.notes,
      active: false,
      createdAt: new Date().toISOString(),
    };

    onAddLocation(loc);
    setShowAddModal(false);
    setNewLoc({
      name: '',
      latitude: 17.38504,
      longitude: 78.48667,
      city: '',
      district: '',
      state: '',
      address: '',
      notes: '',
    });
  };

  const handleUseCurrentGps = () => {
    if (userCoords) {
      setNewLoc((prev) => ({
        ...prev,
        latitude: userCoords.latitude,
        longitude: userCoords.longitude,
      }));
    }
  };

  return (
    <div className="space-y-5">
      {/* View Header */}
      <div className="bg-white rounded-xl p-5 border border-gray-200/80 shadow-xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-base font-bold text-gray-900 uppercase tracking-tight flex items-center gap-2">
            <MapPin className="w-5 h-5 text-blue-600" />
            Monitoring Locations Management
          </h2>
          <p className="text-xs text-gray-500 mt-0.5">
            Configure geographic deployment sites, lab test benches, and dispensing reservoirs with verified GPS coordinates.
          </p>
        </div>

        <button
          onClick={() => setShowAddModal(true)}
          className="flex items-center gap-2 px-3.5 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-semibold shadow-xs transition-colors shrink-0"
        >
          <Plus className="w-4 h-4" />
          Add Monitoring Location
        </button>
      </div>

      {/* Locations Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {locations.map((loc) => {
          const isSelected = loc.locationId === selectedLocationId;

          return (
            <div
              key={loc.locationId}
              className={`bg-white rounded-xl p-5 border transition-all flex flex-col justify-between ${
                isSelected
                  ? 'border-blue-600 ring-2 ring-blue-500/20 shadow-sm'
                  : 'border-gray-200/80 shadow-xs hover:border-gray-300'
              }`}
            >
              <div>
                <div className="flex items-start justify-between gap-2 mb-2">
                  <div className="flex items-center gap-2">
                    <span
                      className={`w-2.5 h-2.5 rounded-full ${
                        isSelected ? 'bg-blue-600' : 'bg-gray-300'
                      }`}
                    />
                    <h3 className="font-bold text-gray-900 text-sm leading-tight">
                      {loc.name}
                    </h3>
                  </div>

                  {isSelected && (
                    <span className="text-[10px] font-bold text-blue-700 bg-blue-50 border border-blue-200 px-2 py-0.5 rounded-full uppercase">
                      Active Hub
                    </span>
                  )}
                </div>

                <div className="space-y-1.5 text-xs text-gray-600 mt-3">
                  <div className="flex items-center gap-1.5 font-mono text-[11px] text-gray-700">
                    <Compass className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                    <span>GPS: {loc.latitude.toFixed(5)}, {loc.longitude.toFixed(5)}</span>
                  </div>

                  <p className="text-gray-500 text-[11px]">
                    <span className="font-medium text-gray-700">{loc.city}</span>, {loc.district}, {loc.state}
                  </p>

                  {loc.address && (
                    <p className="text-gray-400 text-[11px] line-clamp-2">
                      {loc.address}
                    </p>
                  )}

                  {loc.notes && (
                    <p className="text-slate-600 bg-slate-50 border border-slate-100 rounded-md p-2 text-[11px] mt-2 italic">
                      &ldquo;{loc.notes}&rdquo;
                    </p>
                  )}
                </div>
              </div>

              {/* Action Buttons */}
              <div className="mt-5 pt-3 border-t border-gray-100 flex items-center justify-between gap-2">
                <button
                  onClick={() => onSelectLocation(loc.locationId)}
                  disabled={isSelected}
                  className={`flex-1 flex items-center justify-center gap-1.5 py-1.5 px-3 rounded-md text-xs font-semibold transition-colors ${
                    isSelected
                      ? 'bg-blue-50 text-blue-700 border border-blue-200 cursor-default'
                      : 'bg-gray-100 hover:bg-gray-200 text-gray-700 border border-gray-200'
                  }`}
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  {isSelected ? 'Currently Selected' : 'Set as Active'}
                </button>

                {locations.length > 1 && (
                  <button
                    onClick={() => onDeleteLocation(loc.locationId)}
                    className="p-1.5 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-md border border-transparent hover:border-red-200 transition-colors"
                    title="Delete location"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Add Location Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs">
          <div className="bg-white rounded-xl shadow-xl border border-gray-200 max-w-lg w-full p-6">
            <h3 className="text-sm font-bold text-gray-900 uppercase tracking-tight mb-4 flex items-center gap-2">
              <MapPin className="w-4 h-4 text-blue-600" />
              Add New Monitoring Location
            </h3>

            <form onSubmit={handleSubmit} className="space-y-3.5 text-xs">
              <div>
                <label className="block font-semibold text-gray-700 mb-1">
                  Station / Location Name *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Hyderabad Main Pipeline Lab"
                  value={newLoc.name}
                  onChange={(e) => setNewLoc({ ...newLoc, name: e.target.value })}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 text-xs focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-gray-700 mb-1">
                    Latitude (WGS84) *
                  </label>
                  <input
                    type="number"
                    step="0.00001"
                    required
                    value={newLoc.latitude}
                    onChange={(e) => setNewLoc({ ...newLoc, latitude: parseFloat(e.target.value) || 0 })}
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 text-xs font-mono focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-gray-700 mb-1">
                    Longitude (WGS84) *
                  </label>
                  <input
                    type="number"
                    step="0.00001"
                    required
                    value={newLoc.longitude}
                    onChange={(e) => setNewLoc({ ...newLoc, longitude: parseFloat(e.target.value) || 0 })}
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 text-xs font-mono focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
                  />
                </div>
              </div>

              {userCoords && (
                <button
                  type="button"
                  onClick={handleUseCurrentGps}
                  className="flex items-center gap-1.5 text-blue-600 hover:text-blue-800 text-[11px] font-semibold"
                >
                  <Navigation className="w-3 h-3" />
                  Auto-fill with current device GPS coordinates ({userCoords.latitude.toFixed(4)}, {userCoords.longitude.toFixed(4)})
                </button>
              )}

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block font-semibold text-gray-700 mb-1">
                    City *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Hyderabad"
                    value={newLoc.city}
                    onChange={(e) => setNewLoc({ ...newLoc, city: e.target.value })}
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 text-xs focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-gray-700 mb-1">
                    District
                  </label>
                  <input
                    type="text"
                    placeholder="Hyderabad"
                    value={newLoc.district}
                    onChange={(e) => setNewLoc({ ...newLoc, district: e.target.value })}
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 text-xs focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-gray-700 mb-1">
                    State
                  </label>
                  <input
                    type="text"
                    placeholder="Telangana"
                    value={newLoc.state}
                    onChange={(e) => setNewLoc({ ...newLoc, state: e.target.value })}
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 text-xs focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-gray-700 mb-1">
                  Full Address
                </label>
                <input
                  type="text"
                  placeholder="Street, area, postal code"
                  value={newLoc.address}
                  onChange={(e) => setNewLoc({ ...newLoc, address: e.target.value })}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 text-xs focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
                />
              </div>

              <div>
                <label className="block font-semibold text-gray-700 mb-1">
                  Operational Notes
                </label>
                <textarea
                  rows={2}
                  placeholder="Flow sensor calibration details, pipe diameter, etc."
                  value={newLoc.notes}
                  onChange={(e) => setNewLoc({ ...newLoc, notes: e.target.value })}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 text-xs focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-gray-100">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-4 py-2 border border-gray-200 text-gray-700 rounded-lg hover:bg-gray-100 text-xs font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 text-xs font-semibold"
                >
                  Save Location
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
