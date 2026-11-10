import React from 'react';
import { Shield, ChevronDown, Radio, Wifi, Bluetooth } from 'lucide-react';
import { Device, UserProfile } from '../types';

interface HeaderProps {
  devices: Device[];
  selectedDeviceId: string;
  onSelectDevice: (deviceId: string) => void;
  currentUser: UserProfile;
  onOpenAuth: () => void;
  isHardwareOnline: boolean;
  bluetoothConnected: boolean;
}

export const Header: React.FC<HeaderProps> = ({
  devices,
  selectedDeviceId,
  onSelectDevice,
  currentUser,
  onOpenAuth,
  isHardwareOnline,
  bluetoothConnected,
}) => {
  const currentDevice = devices.find((d) => d.deviceId === selectedDeviceId) || devices[0];
  const isOnline = isHardwareOnline || bluetoothConnected;

  return (
    <header className="bg-white border-b border-gray-200 sticky top-0 z-30 px-4 lg:px-6 py-2.5 flex items-center justify-between shadow-xs">
      {/* Left Branding */}
      <div className="flex items-center gap-3">
        <div className="w-9 h-9 rounded-md bg-[#0a1128] text-white flex items-center justify-center font-black tracking-tight text-sm shadow-xs shrink-0">
          SF
        </div>
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-base font-bold text-gray-900 tracking-tight uppercase">
              SMART FUEL MANAGEMENT
            </h1>
            <span className="text-[11px] font-semibold text-blue-600 border border-blue-400 bg-blue-50/70 px-2 py-0.5 rounded-full uppercase tracking-wider">
              GPS &amp; IoT FLOW
            </span>
          </div>
          <p className="text-xs text-gray-500 font-normal">
            Smart Fuel Track • ESP32-WROOM-32 + ZJ-S201 Water Flow Prototype
          </p>
        </div>
      </div>

      {/* Right Controls */}
      <div className="flex items-center gap-3 lg:gap-4">
        {/* Node Selector */}
        <div className="hidden md:flex items-center gap-2 border border-gray-200 rounded-lg px-3 py-1.5 bg-gray-50/50 text-xs text-gray-700">
          <span className="text-gray-500 font-medium">Node:</span>
          <div className="relative">
            <select
              value={selectedDeviceId}
              onChange={(e) => onSelectDevice(e.target.value)}
              aria-label="Select IoT Device Node"
              className="appearance-none bg-transparent pr-5 py-0.5 font-medium text-gray-800 cursor-pointer focus:outline-hidden text-xs"
            >
              {devices.map((device) => (
                <option key={device.deviceId} value={device.deviceId}>
                  {device.name} ({device.deviceId})
                </option>
              ))}
            </select>
            <ChevronDown className="w-3.5 h-3.5 text-gray-400 absolute right-0 top-1/2 -translate-y-1/2 pointer-events-none" />
          </div>

          <div className="h-3.5 w-px bg-gray-300 mx-1" />

          {/* Actual Online / Offline Hardware Status Indicator */}
          <span
            className={`inline-flex items-center gap-1 font-semibold text-[11px] uppercase ${
              isOnline ? 'text-emerald-600' : 'text-gray-500'
            }`}
          >
            <span
              className={`w-2 h-2 rounded-full ${
                isOnline ? 'bg-emerald-500 animate-pulse' : 'bg-gray-400'
              }`}
            />
            {bluetoothConnected ? 'BLUETOOTH' : isOnline ? 'ONLINE' : 'OFFLINE'}
          </span>
        </div>

        {/* Real Hardware Connectivity Indicator Pill */}
        <div className="hidden sm:flex items-center gap-1.5 text-[11px] font-mono px-2.5 py-1 rounded-md border border-gray-200 bg-gray-50 text-gray-600">
          {bluetoothConnected ? (
            <>
              <Bluetooth className="w-3.5 h-3.5 text-blue-600" />
              <span className="text-blue-700 font-medium">BLE Connected</span>
            </>
          ) : isHardwareOnline ? (
            <>
              <Wifi className="w-3.5 h-3.5 text-emerald-600" />
              <span className="text-emerald-700 font-medium">Wi-Fi Stream</span>
            </>
          ) : (
            <>
              <Wifi className="w-3.5 h-3.5 text-gray-400" />
              <span className="text-gray-500">Awaiting Hardware</span>
            </>
          )}
        </div>

        {/* User / Operator Info */}
        <div className="flex items-center gap-2 pl-1 border-l border-gray-200">
          <div className="text-right">
            <div className="text-xs font-semibold text-gray-900 leading-tight">
              {currentUser.name}
            </div>
            <div className="flex items-center justify-end gap-1 text-[10px] text-gray-500 uppercase font-semibold">
              <Shield className="w-2.5 h-2.5 text-blue-600" />
              <span>{currentUser.role}</span>
            </div>
          </div>

          <button
            onClick={onOpenAuth}
            className="px-2.5 py-1 text-xs font-medium text-gray-700 bg-gray-100 hover:bg-gray-200 border border-gray-200 rounded-md transition-colors"
          >
            {currentUser.role === 'admin' ? 'Admin Portal' : 'Read-Only'}
          </button>
        </div>
      </div>
    </header>
  );
};
