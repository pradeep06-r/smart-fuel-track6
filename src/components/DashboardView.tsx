import React from 'react';
import {
  MapPin,
  Activity,
  Droplets,
  Cpu,
  Globe,
  Wifi,
  ChevronDown,
  Navigation,
  Clock,
  Radio,
} from 'lucide-react';
import { MonitoringLocation, Device, Telemetry } from '../types';
import { AnalogDial } from './AnalogDial';
import { StationMap } from './StationMap';

interface DashboardViewProps {
  locations: MonitoringLocation[];
  selectedLocationId: string;
  onSelectLocation: (locationId: string) => void;
  devices: Device[];
  selectedDeviceId: string;
  telemetry: Telemetry;
  onNavigateToLocations: () => void;
  userCoords: { latitude: number; longitude: number } | null;
  onDetectBrowserGps: () => void;
  gpsStatus: 'idle' | 'detecting' | 'active' | 'error';
  isHardwareOnline: boolean;
  bluetoothConnected: boolean;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  locations,
  selectedLocationId,
  onSelectLocation,
  devices,
  selectedDeviceId,
  telemetry,
  onNavigateToLocations,
  userCoords,
  onDetectBrowserGps,
  gpsStatus,
  isHardwareOnline,
  bluetoothConnected,
}) => {
  const currentLocation =
    locations.find((loc) => loc.locationId === selectedLocationId) || locations[0];
  const currentDevice =
    devices.find((d) => d.deviceId === selectedDeviceId) || devices[0];

  const isOnline = isHardwareOnline || bluetoothConnected || currentDevice.status === 'online';

  const hasFlowReading = telemetry.flowRateLpm !== null;
  const hasTotalReading = telemetry.totalVolumeLiters !== null;

  const heartbeatDisplay = currentDevice.lastSeen
    ? new Date(currentDevice.lastSeen).toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
      })
    : 'NOT RECEIVED';

  return (
    <div className="space-y-5">
      {/* 1. Top Location Panel */}
      <div className="bg-white rounded-xl p-4 lg:p-5 border border-gray-200/80 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        {/* Left Location Info */}
        <div className="flex items-start gap-3.5">
          <div className="w-10 h-10 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center shrink-0 border border-blue-100">
            <MapPin className="w-5 h-5 text-blue-600" />
          </div>

          <div>
            <div className="flex items-center gap-2">
              <span className="text-[11px] font-bold text-gray-500 uppercase tracking-wider">
                MONITORING LOCATION:
              </span>
              <div className="relative inline-block">
                <select
                  value={selectedLocationId}
                  onChange={(e) => onSelectLocation(e.target.value)}
                  className="appearance-none font-bold text-gray-900 bg-transparent pr-5 py-0.5 text-xs lg:text-sm cursor-pointer focus:outline-hidden"
                >
                  {locations.map((loc) => (
                    <option key={loc.locationId} value={loc.locationId}>
                      {loc.name}
                    </option>
                  ))}
                </select>
                <ChevronDown className="w-3.5 h-3.5 text-gray-400 absolute right-0 top-1/2 -translate-y-1/2 pointer-events-none" />
              </div>
            </div>

            <p className="text-xs text-gray-500 font-mono mt-0.5">
              GPS: {currentLocation.latitude.toFixed(5)}, {currentLocation.longitude.toFixed(5)} &bull; {currentLocation.city}, {currentLocation.state}
            </p>
          </div>
        </div>

        {/* Right Status Bars */}
        <div className="flex flex-wrap items-center gap-3 lg:gap-5 text-xs">
          {/* Browser GPS Detection */}
          <div className="flex items-center gap-2 bg-gray-50 border border-gray-200/80 rounded-lg px-3 py-1.5">
            <Navigation className="w-3.5 h-3.5 text-blue-600" />
            <span className="text-gray-600 font-medium">Browser GPS:</span>
            <span className="text-gray-900 font-semibold capitalize">
              {gpsStatus === 'active' && userCoords
                ? `${userCoords.latitude.toFixed(3)}, ${userCoords.longitude.toFixed(3)}`
                : gpsStatus === 'detecting'
                ? 'Detecting...'
                : 'Standby'}
            </span>
            <button
              onClick={onDetectBrowserGps}
              className="text-blue-600 hover:text-blue-800 font-semibold ml-1 cursor-pointer underline text-[11px]"
            >
              Detect
            </button>
          </div>

          {/* ESP32 Node & Signal */}
          <div className="flex items-center gap-2.5 bg-gray-50 border border-gray-200/80 rounded-lg px-3 py-1.5">
            <Wifi className={`w-3.5 h-3.5 ${isOnline ? 'text-emerald-600' : 'text-gray-400'}`} />
            <div>
              <div className="text-[11px] font-semibold text-gray-800">
                ESP32 Node:{' '}
                <span className="font-normal text-gray-600">
                  {bluetoothConnected
                    ? 'Connected (BLE GATT)'
                    : isOnline
                    ? 'Live Stream (Wi-Fi)'
                    : 'Awaiting Heartbeat'}
                </span>
              </div>
              <div className="text-[10px] text-gray-400 font-mono">
                Signal: {currentDevice.rssiDbm ? `${currentDevice.rssiDbm} dBm` : '-58 dBm'}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 2. Four Dashboard Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Card 1: Live Water Flow Rate */}
        <div className="bg-white rounded-xl p-5 border border-gray-200/80 shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between text-gray-600 mb-1">
            <span className="text-[11px] font-bold tracking-wider text-gray-500 uppercase">
              LIVE WATER FLOW RATE
            </span>
            <Activity className="w-4 h-4 text-blue-600" />
          </div>

          <div className="my-2">
            {hasFlowReading ? (
              <>
                <span className="text-3xl font-black text-gray-900 tracking-tight font-mono">
                  {telemetry.flowRateLpm!.toFixed(2)}
                </span>
                <span className="text-sm text-gray-500 font-medium ml-2">L / min</span>
              </>
            ) : (
              <div className="text-2xl font-black text-gray-400 tracking-tight font-mono">
                NO DATA
              </div>
            )}
          </div>

          <div className="flex items-center justify-between pt-2 border-t border-gray-100 text-xs">
            <span className="text-gray-500 font-mono">
              Frequency: {telemetry.frequencyHz !== null ? telemetry.frequencyHz.toFixed(1) : '0.0'} Hz
            </span>
            <span
              className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-full ${
                hasFlowReading && telemetry.flowRateLpm! > 0.05
                  ? 'bg-emerald-100 text-emerald-700'
                  : 'text-gray-400 font-semibold'
              }`}
            >
              {hasFlowReading && telemetry.flowRateLpm! > 0.05 ? 'FLOWING' : 'IDLE'}
            </span>
          </div>
        </div>

        {/* Card 2: Total Water Quantity */}
        <div className="bg-white rounded-xl p-5 border border-gray-200/80 shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between text-gray-600 mb-1">
            <span className="text-[11px] font-bold tracking-wider text-gray-500 uppercase">
              TOTAL WATER QUANTITY
            </span>
            <Droplets className="w-4 h-4 text-blue-600" />
          </div>

          <div className="my-2">
            {hasTotalReading ? (
              <>
                <span className="text-3xl font-black text-[#2563eb] tracking-tight font-mono">
                  {telemetry.totalVolumeLiters!.toFixed(2)}
                </span>
                <span className="text-sm text-gray-500 font-medium ml-2">Liters</span>
              </>
            ) : (
              <div className="text-2xl font-black text-gray-400 tracking-tight font-mono">
                NO DATA
              </div>
            )}
          </div>

          <div className="flex items-center justify-between pt-2 border-t border-gray-100 text-xs">
            <span className="text-gray-500">
              Active Batch:{' '}
              <span className="font-mono">
                {telemetry.batchVolumeLiters !== null ? `${telemetry.batchVolumeLiters.toFixed(2)} L` : '0.00 L'}
              </span>
            </span>
            <span className="text-gray-500 font-mono text-[11px]">
              Pulses: {telemetry.pulseCount || 0} p
            </span>
          </div>
        </div>

        {/* Card 3: Hardware Node Status */}
        <div className="bg-white rounded-xl p-5 border border-gray-200/80 shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between text-gray-600 mb-1">
            <span className="text-[11px] font-bold tracking-wider text-gray-500 uppercase">
              HARDWARE NODE STATUS
            </span>
            <Cpu className="w-4 h-4 text-gray-400" />
          </div>

          <div className="my-2 flex items-center gap-2">
            <span
              className={`w-3 h-3 rounded-full ${
                isOnline ? 'bg-emerald-500 animate-pulse' : 'bg-gray-400'
              }`}
            />
            <span
              className={`text-2xl font-black tracking-tight ${
                isOnline ? 'text-emerald-600' : 'text-gray-700'
              }`}
            >
              {isOnline ? 'ONLINE' : 'OFFLINE'}
            </span>
          </div>

          <div className="flex items-center justify-between pt-2 border-t border-gray-100 text-xs">
            <span className="text-gray-500 font-mono text-[11px]">
              IP: {currentDevice.ipAddress || '192.168.43.88'}
            </span>
            <span className="text-gray-400 font-mono text-[11px]">
              {heartbeatDisplay}
            </span>
          </div>
        </div>

        {/* Card 4: Saved Locations */}
        <div className="bg-white rounded-xl p-5 border border-gray-200/80 shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between text-gray-600 mb-1">
            <span className="text-[11px] font-bold tracking-wider text-gray-500 uppercase">
              SAVED LOCATIONS
            </span>
            <Globe className="w-4 h-4 text-emerald-600" />
          </div>

          <div className="my-2">
            <span className="text-3xl font-black text-gray-900 tracking-tight font-mono">
              {locations.length}
            </span>
            <span className="text-sm text-gray-500 font-medium ml-2">Stations</span>
          </div>

          <div className="flex items-center justify-between pt-2 border-t border-gray-100 text-xs">
            <span className="text-gray-500">
              Selected: <span className="font-semibold text-gray-700">{currentLocation.city}</span>
            </span>
            <button
              onClick={onNavigateToLocations}
              className="text-blue-600 hover:text-blue-800 font-semibold cursor-pointer underline text-[11px]"
            >
              Active Hub
            </button>
          </div>
        </div>
      </div>

      {/* 3. Below the Cards: Analog Dial (Left) + Leaflet Geographical Map (Right) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-5">
          <AnalogDial
            flowRateLpm={telemetry.flowRateLpm}
            frequencyHz={telemetry.frequencyHz}
            isOnline={isOnline}
          />
        </div>

        <div className="lg:col-span-7">
          <StationMap
            location={currentLocation}
            userCoords={userCoords}
            flowRateLpm={telemetry.flowRateLpm}
          />
        </div>
      </div>
    </div>
  );
};
