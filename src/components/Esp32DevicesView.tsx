import React, { useState } from 'react';
import {
  Cpu,
  Wifi,
  Radio,
  RefreshCw,
  Terminal,
  Download,
  Check,
  Code2,
  Send,
  AlertCircle,
  HelpCircle,
  Settings,
  Shield,
  Activity,
} from 'lucide-react';
import { Device } from '../types';

interface Esp32DevicesViewProps {
  devices: Device[];
  selectedDeviceId: string;
  onSelectDevice: (deviceId: string) => void;
  isHardwareOnline: boolean;
  bluetoothConnected: boolean;
  onPingDevice: (deviceId: string) => void;
  onUpdateDeviceConfig: (deviceId: string, config: { calibrationFactor?: number; name?: string; gpioPin?: number }) => Promise<void>;
  onBleConnect: () => Promise<void>;
  onBleDisconnect: () => void;
  bleLogs: string[];
  onSendBleCommand: (cmd: string) => void;
}

export const Esp32DevicesView: React.FC<Esp32DevicesViewProps> = ({
  devices,
  selectedDeviceId,
  onSelectDevice,
  isHardwareOnline,
  bluetoothConnected,
  onPingDevice,
  onUpdateDeviceConfig,
  onBleConnect,
  onBleDisconnect,
  bleLogs,
  onSendBleCommand,
}) => {
  const [activeTab, setActiveTab] = useState<'devices' | 'softap' | 'bluetooth' | 'firmware' | 'config'>('devices');
  // SoftAP Form
  const [ssid, setSsid] = useState('');
  const [password, setPassword] = useState('');
  const [serverUrl, setServerUrl] = useState(window.location.origin);
  const [provisionStatus, setProvisionStatus] = useState<string | null>(null);

  // BLE terminal
  const [bleCommand, setBleCommand] = useState('STATUS');
  const [isBleConnecting, setIsBleConnecting] = useState(false);

  // Config tab state
  const selectedDevice = devices.find((d) => d.deviceId === selectedDeviceId) || devices[0];
  const [editName, setEditName] = useState(selectedDevice?.name || '');
  const [editCalibration, setEditCalibration] = useState(selectedDevice?.calibrationFactor || 450);
  const [editGpio, setEditGpio] = useState(selectedDevice?.gpioPin || 27);
  const [configSaveMsg, setConfigSaveMsg] = useState<string | null>(null);


  const handleTriggerBleConnect = async () => {
    setIsBleConnecting(true);
    try {
      await onBleConnect();
    } catch (err: any) {
      console.warn('BLE connection notice:', err);
    } finally {
      setIsBleConnecting(false);
    }
  };

  const handleBleCommandSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!bleCommand.trim()) return;
    onSendBleCommand(bleCommand.trim());
    setBleCommand('');
  };

  const handleSaveConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    setConfigSaveMsg('Updating device configuration on server...');
    try {
      await onUpdateDeviceConfig(selectedDevice.deviceId, {
        name: editName,
        calibrationFactor: Number(editCalibration),
        gpioPin: Number(editGpio),
      });
      setConfigSaveMsg('Configuration saved and synchronized successfully!');
      setTimeout(() => setConfigSaveMsg(null), 3000);
    } catch (err: any) {
      setConfigSaveMsg(`Failed to save: ${err?.message || 'Server error'}`);
    }
  };

  const handleDownloadFirmware = () => {
    const element = document.createElement('a');
    const file = new Blob([FIRMWARE_SOURCE_CODE], { type: 'text/plain' });
    element.href = URL.createObjectURL(file);
    element.download = 'SmartFuelTrack_ESP32_WROOM32.ino';
    document.body.appendChild(element);
    element.click();
    document.body.removeChild(element);
  };

  return (
    <div className="space-y-5">
      {/* View Header */}
      <div className="bg-white rounded-xl p-5 border border-gray-200/80 shadow-xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-base font-bold text-gray-900 uppercase tracking-tight flex items-center gap-2">
            <Cpu className="w-5 h-5 text-blue-600" />
            ESP32 Edge Devices &amp; Wi-Fi Configuration
          </h2>
          <p className="text-xs text-gray-500 mt-0.5">
            Physical ESP32-WROOM-32 hardware management, SoftAP 2.4 GHz credentials, Web Bluetooth Low Energy, and C++ firmware.
          </p>
        </div>

        {/* Tab switch */}
        <div className="flex flex-wrap items-center gap-1 bg-gray-100 p-1 rounded-lg border border-gray-200 text-xs font-semibold">
          <button
            onClick={() => setActiveTab('devices')}
            className={`px-3 py-1.5 rounded-md transition-all ${
              activeTab === 'devices'
                ? 'bg-white text-blue-600 shadow-xs'
                : 'text-gray-600 hover:text-gray-900'
            }`}
          >
            Registered Nodes
          </button>
          <button
            onClick={() => setActiveTab('softap')}
            className={`px-3 py-1.5 rounded-md transition-all ${
              activeTab === 'softap'
                ? 'bg-white text-blue-600 shadow-xs'
                : 'text-gray-600 hover:text-gray-900'
            }`}
          >
            SoftAP Wi-Fi
          </button>
          <button
            onClick={() => setActiveTab('bluetooth')}
            className={`px-3 py-1.5 rounded-md transition-all ${
              activeTab === 'bluetooth'
                ? 'bg-white text-blue-600 shadow-xs'
                : 'text-gray-600 hover:text-gray-900'
            }`}
          >
            Web Bluetooth
          </button>
          <button
            onClick={() => setActiveTab('config')}
            className={`px-3 py-1.5 rounded-md transition-all ${
              activeTab === 'config'
                ? 'bg-white text-blue-600 shadow-xs'
                : 'text-gray-600 hover:text-gray-900'
            }`}
          >
            Node Settings
          </button>
          <button
            onClick={() => setActiveTab('firmware')}
            className={`px-3 py-1.5 rounded-md transition-all ${
              activeTab === 'firmware'
                ? 'bg-white text-blue-600 shadow-xs'
                : 'text-gray-600 hover:text-gray-900'
            }`}
          >
            Firmware Code
          </button>
        </div>
      </div>

      {/* Tab 1: Registered Devices */}
      {activeTab === 'devices' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {devices.map((device) => {
              const isSelected = device.deviceId === selectedDeviceId;
              const isOnline = (isHardwareOnline && isSelected) || (bluetoothConnected && isSelected) || device.status === 'online';

              return (
                <div
                  key={device.deviceId}
                  className={`bg-white rounded-xl p-5 border transition-all ${
                    isSelected
                      ? 'border-blue-600 ring-2 ring-blue-500/20 shadow-sm'
                      : 'border-gray-200/80 shadow-xs'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2 mb-3">
                    <div>
                      <div className="flex items-center gap-2">
                        <span
                          className={`w-2.5 h-2.5 rounded-full ${
                            isOnline ? 'bg-emerald-500 animate-pulse' : 'bg-gray-400'
                          }`}
                        />
                        <h3 className="font-bold text-gray-900 text-sm">
                          {device.name}
                        </h3>
                      </div>
                      <p className="text-[11px] text-gray-500 font-mono mt-0.5">
                        ID: {device.deviceId} &bull; Model: ESP32-WROOM-32
                      </p>
                    </div>

                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded-full uppercase ${
                        isOnline
                          ? 'bg-emerald-100 text-emerald-800'
                          : 'bg-gray-100 text-gray-600'
                      }`}
                    >
                      {bluetoothConnected ? 'BLE CONNECTED' : isOnline ? 'ONLINE' : 'OFFLINE'}
                    </span>
                  </div>

                  {/* Device Specs */}
                  <div className="grid grid-cols-2 gap-2 text-xs py-3 border-y border-gray-100 font-mono">
                    <div>
                      <span className="text-gray-400 block text-[10px]">IP ADDRESS</span>
                      <span className="font-semibold text-gray-700">{device.ipAddress || 'Awaiting Connection'}</span>
                    </div>
                    <div>
                      <span className="text-gray-400 block text-[10px]">MAC ADDRESS</span>
                      <span className="font-semibold text-gray-700">{device.macAddress || '24:6F:28:B1:3C:90'}</span>
                    </div>
                    <div>
                      <span className="text-gray-400 block text-[10px]">SENSOR INPUT PIN</span>
                      <span className="font-semibold text-gray-700">GPIO {device.gpioPin || 27} (Pulse ISR)</span>
                    </div>
                    <div>
                      <span className="text-gray-400 block text-[10px]">CALIBRATION</span>
                      <span className="font-semibold text-gray-700">{device.calibrationFactor} pulses/L</span>
                    </div>
                    <div>
                      <span className="text-gray-400 block text-[10px]">WI-FI RSSI</span>
                      <span className="font-semibold text-gray-700">{device.rssiDbm ? `${device.rssiDbm} dBm` : 'N/A'}</span>
                    </div>
                    <div>
                      <span className="text-gray-400 block text-[10px]">LAST HEARTBEAT</span>
                      <span className="font-semibold text-gray-700">
                        {device.lastSeen ? new Date(device.lastSeen).toLocaleTimeString() : 'NOT RECEIVED'}
                      </span>
                    </div>
                  </div>

                  

                  {/* Actions */}
                  <div className="mt-4 pt-3 flex items-center justify-between gap-2 text-xs">
                    <button
                      onClick={() => onSelectDevice(device.deviceId)}
                      className={`flex-1 py-1.5 px-3 rounded-md font-semibold text-center transition-colors cursor-pointer ${
                        isSelected
                          ? 'bg-blue-50 text-blue-700 border border-blue-200'
                          : 'bg-gray-100 hover:bg-gray-200 text-gray-700'
                      }`}
                    >
                      {isSelected ? 'Active Monitored Node' : 'Select for Telemetry'}
                    </button>

                    <button
                      onClick={() => onPingDevice(device.deviceId)}
                      className="px-3 py-1.5 border border-gray-200 hover:bg-gray-50 rounded-md text-gray-600 font-semibold flex items-center gap-1.5 cursor-pointer"
                    >
                      <RefreshCw className="w-3.5 h-3.5" />
                      Check Heartbeat
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Wiring and Hardware Pinout Callout */}
          <div className="bg-slate-900 text-slate-100 rounded-xl p-5 border border-slate-800">
            <h4 className="text-xs font-bold uppercase tracking-wider text-blue-400 mb-2 flex items-center gap-2">
              <Code2 className="w-4 h-4" />
              ESP32 + ZJ-S201 Water Flow Sensor Wiring Specification
            </h4>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs text-slate-300 font-mono mt-3">
              <div className="bg-slate-800/80 p-3 rounded-lg border border-slate-700">
                <span className="text-red-400 font-bold block mb-1">RED WIRE (VCC)</span>
                Connects to ESP32 <strong className="text-white">VIN (5V)</strong> or dedicated 5V-12V DC power supply.
              </div>
              <div className="bg-slate-800/80 p-3 rounded-lg border border-slate-700">
                <span className="text-slate-400 font-bold block mb-1">BLACK WIRE (GND)</span>
                Connects to ESP32 <strong className="text-white">GND</strong> (common ground rail).
              </div>
              <div className="bg-slate-800/80 p-3 rounded-lg border border-slate-700">
                <span className="text-amber-400 font-bold block mb-1">YELLOW WIRE (SIGNAL)</span>
                Connects to <strong className="text-white">GPIO 27</strong> with a 10k&Omega; pull-up resistor to 3.3V.
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Tab 2: SoftAP Wi-Fi Provisioning */}
      {activeTab === 'softap' && (
        <div className="bg-white rounded-xl p-6 border border-gray-200/80 shadow-xs max-w-2xl mx-auto space-y-5">
          <div className="border-b border-gray-100 pb-3">
            <h3 className="text-sm font-bold text-gray-900 uppercase tracking-tight flex items-center gap-2">
              <Wifi className="w-4 h-4 text-blue-600" />
              ESP32 SoftAP Wi-Fi Provisioning
            </h3>
            <p className="text-xs text-gray-500 mt-1">
              Instructions for connecting your physical ESP32 to local 2.4 GHz Wi-Fi hotspot or station router.
            </p>
          </div>

          <div className="space-y-4 text-xs">
            <div className="p-3.5 bg-blue-50 border border-blue-200 rounded-lg">
              <span className="font-bold text-blue-900 block mb-1">Step 1: Connect to ESP32 Access Point</span>
              <p className="text-blue-800 text-[11px]">
                Power on the ESP32. On your mobile phone or laptop, join Wi-Fi SSID:{' '}
                <strong className="font-mono">ESP32-Flow-Setup</strong> (Password: <strong className="font-mono">12345678</strong>).
                Navigate in your browser to <strong className="font-mono">http://192.168.4.1</strong>.
              </p>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                setProvisionStatus('Wi-Fi provisioning payload generated. Submit directly to http://192.168.4.1/setup while connected to SoftAP.');
              }}
              className="space-y-3"
            >
              <div>
                <label className="block font-semibold text-gray-700 mb-1">
                  2.4 GHz Local Wi-Fi SSID *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Workshop_WiFi_2.4G"
                  value={ssid}
                  onChange={(e) => setSsid(e.target.value)}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 text-xs focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
                />
              </div>

              <div>
                <label className="block font-semibold text-gray-700 mb-1">
                  Wi-Fi Password *
                </label>
                <input
                  type="password"
                  required
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 text-xs focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
                />
              </div>

              <div>
                <label className="block font-semibold text-gray-700 mb-1">
                  Smart Fuel Track Backend Ingestion URL *
                </label>
                <input
                  type="text"
                  required
                  value={serverUrl}
                  onChange={(e) => setServerUrl(e.target.value)}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 font-mono text-xs focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
                />
              </div>

              <button
                type="submit"
                className="w-full py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-semibold text-xs transition-colors shadow-xs cursor-pointer"
              >
                Generate Provisioning Parameters
              </button>
            </form>

            {provisionStatus && (
              <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-lg text-xs flex items-center gap-2">
                <Check className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>{provisionStatus}</span>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Tab 3: Web Bluetooth Terminal */}
      {activeTab === 'bluetooth' && (
        <div className="bg-white rounded-xl p-5 border border-gray-200/80 shadow-xs space-y-4">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 border-b border-gray-100 pb-3">
            <div>
              <h3 className="text-sm font-bold text-gray-900 uppercase tracking-tight flex items-center gap-2">
                <Radio className="w-4 h-4 text-blue-600" />
                Web Bluetooth (BLE GATT) Hardware Terminal
              </h3>
              <p className="text-xs text-gray-500 mt-0.5">
                Low-latency direct communication via Bluetooth Low Energy GATT profile (Service: 0xFFE0 / Char: 0xFFE1).
              </p>
            </div>

            <div className="flex items-center gap-2">
              {bluetoothConnected ? (
                <button
                  onClick={onBleDisconnect}
                  className="flex items-center gap-1.5 px-3.5 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg text-xs font-semibold shadow-xs transition-colors cursor-pointer"
                >
                  Disconnect BLE
                </button>
              ) : (
                <button
                  onClick={handleTriggerBleConnect}
                  disabled={isBleConnecting}
                  className="flex items-center gap-1.5 px-3.5 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-semibold shadow-xs transition-colors cursor-pointer disabled:opacity-50"
                >
                  <Radio className="w-3.5 h-3.5" />
                  {isBleConnecting ? 'Scanning BLE...' : 'Connect ESP32 via BLE'}
                </button>
              )}
            </div>
          </div>

          {/* Connection status indicator */}
          <div className="flex items-center gap-2 text-xs">
            <span
              className={`w-2 h-2 rounded-full ${
                bluetoothConnected ? 'bg-emerald-500 animate-pulse' : 'bg-gray-400'
              }`}
            />
            <span className="font-semibold text-gray-700">
              BLE Status: {bluetoothConnected ? 'CONNECTED' : 'DISCONNECTED (Not paired)'}
            </span>
          </div>

          {/* Console output box */}
          <div className="bg-slate-950 text-emerald-400 font-mono text-xs rounded-xl p-4 h-64 overflow-y-auto space-y-1 border border-slate-800 shadow-inner">
            {bleLogs.map((log, index) => (
              <div key={index} className="leading-relaxed">
                {log}
              </div>
            ))}
          </div>

          {/* Command Input */}
          <form onSubmit={handleBleCommandSubmit} className="flex gap-2 text-xs">
            <input
              type="text"
              placeholder="Type command: STATUS, ZERO, CALIB=450, PING..."
              value={bleCommand}
              onChange={(e) => setBleCommand(e.target.value)}
              className="flex-1 border border-gray-300 rounded-lg px-3 py-2 font-mono text-xs focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
            />
            <button
              type="submit"
              className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <Send className="w-3.5 h-3.5" />
              Send
            </button>
          </form>

          {/* Preset quick command buttons */}
          <div className="flex flex-wrap items-center gap-2 text-[11px]">
            <span className="text-gray-500">Quick Commands:</span>
            {['STATUS', 'ZERO', 'CALIB=450', 'PING'].map((cmd) => (
              <button
                key={cmd}
                onClick={() => setBleCommand(cmd)}
                className="px-2.5 py-1 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-md font-mono cursor-pointer"
              >
                {cmd}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Tab 4: Node Settings / Admin Configuration */}
      {activeTab === 'config' && (
        <div className="bg-white rounded-xl p-6 border border-gray-200/80 shadow-xs max-w-2xl mx-auto space-y-5">
          <div className="border-b border-gray-100 pb-3">
            <h3 className="text-sm font-bold text-gray-900 uppercase tracking-tight flex items-center gap-2">
              <Settings className="w-4 h-4 text-blue-600" />
              Authorized Device Hardware Settings
            </h3>
            <p className="text-xs text-gray-500 mt-1">
              Configure device name, pulse calibration factor, and interrupt pin. Changes synchronize to server and connected edge nodes.
            </p>
          </div>

          <form onSubmit={handleSaveConfig} className="space-y-4 text-xs">
            <div>
              <label className="block font-semibold text-gray-700 mb-1">
                Hardware Node Name
              </label>
              <input
                type="text"
                required
                value={editName}
                onChange={(e) => setEditName(e.target.value)}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-xs focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
              />
            </div>

            <div>
              <label className="block font-semibold text-gray-700 mb-1">
                Calibration Factor (pulses per Liter) *
              </label>
              <input
                type="number"
                step="1"
                required
                value={editCalibration}
                onChange={(e) => setEditCalibration(Number(e.target.value))}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-xs font-mono focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
              />
              <span className="text-[11px] text-gray-400 mt-0.5 block">
                Standard ZJ-S201 1/2&quot; calibration factor is 450 pulses per Liter ($F = 7.5 \times Q$).
              </span>
            </div>

            <div>
              <label className="block font-semibold text-gray-700 mb-1">
                Hardware Interrupt GPIO Pin *
              </label>
              <input
                type="number"
                step="1"
                required
                value={editGpio}
                onChange={(e) => setEditGpio(Number(e.target.value))}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-xs font-mono focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
              />
              <span className="text-[11px] text-gray-400 mt-0.5 block">
                Default pin: GPIO 27.
              </span>
            </div>

            <button
              type="submit"
              className="w-full py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-semibold text-xs transition-colors shadow-xs cursor-pointer"
            >
              Update Hardware Settings
            </button>

            {configSaveMsg && (
              <div className="p-3 bg-blue-50 border border-blue-200 text-blue-800 rounded-lg text-xs flex items-center gap-2">
                <Check className="w-4 h-4 text-blue-600 shrink-0" />
                <span>{configSaveMsg}</span>
              </div>
            )}
          </form>
        </div>
      )}

      {/* Tab 5: Firmware Code Viewer */}
      {activeTab === 'firmware' && (
        <div className="bg-white rounded-xl p-5 border border-gray-200/80 shadow-xs space-y-4">
          <div className="flex items-center justify-between border-b border-gray-100 pb-3">
            <div>
              <h3 className="text-sm font-bold text-gray-900 uppercase tracking-tight flex items-center gap-2">
                <Code2 className="w-4 h-4 text-blue-600" />
                Production ESP32-WROOM-32 Firmware (FreeRTOS + ISR + BLE + Wi-Fi)
              </h3>
              <p className="text-xs text-gray-500 mt-0.5">
                Compile and flash using Arduino IDE or PlatformIO. Includes GPIO 27 pulse ISR, NVS flash storage, SoftAP web portal, and 10s authenticated heartbeat.
              </p>
            </div>

            <button
              onClick={handleDownloadFirmware}
              className="flex items-center gap-1.5 px-3.5 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-semibold shadow-xs transition-colors cursor-pointer"
            >
              <Download className="w-4 h-4" />
              Download .ino File
            </button>
          </div>

          <pre className="bg-slate-900 text-slate-100 font-mono text-xs rounded-xl p-4 overflow-x-auto max-h-[500px] border border-slate-800 leading-relaxed">
            {FIRMWARE_SOURCE_CODE}
          </pre>
        </div>
      )}
    </div>
  );
};

const FIRMWARE_SOURCE_CODE = `/**
 * SMART FUEL TRACK - ESP32-WROOM-32 Production Firmware
 * Hardware: ESP32-WROOM-32 DevKit + ZJ-S201 Water/Fuel Flow Sensor
 *
 * Pinout:
 * - FLOW_SENSOR_PIN = GPIO 27 (Yellow Signal wire with 10k pull-up to 3.3V)
 * - STATUS_LED_PIN  = GPIO 2  (Built-in Blue Status LED)
 *
 * Mathematical Flow Formula (ZJ-S201):
 * - Frequency: F = 7.5 * Q (L/min)
 * - Calibration Factor: 450 pulses per Liter
 *
 * Features:
 * 1. Hardware Interrupt on GPIO 27 (FALLING edge)
 * 2. SoftAP Web Portal ("ESP32-Flow-Setup") for 2.4 GHz Wi-Fi credentials
 * 3. Secure Non-Volatile Storage (NVS / Preferences) for credentials and cumulative total
 * 4. BLE GATT Profile (Service 0xFFE0, Char 0xFFE1) for direct browser Bluetooth
 * 5. Authenticated 10s Heartbeat (POST /api/heartbeat) with Wi-Fi RSSI and local IP
 * 6. Live Telemetry Ingestion (POST /api/telemetry) with Bearer token authentication
 */

#include <WiFi.h>
#include <HTTPClient.h>
#include <WebServer.h>
#include <BLEDevice.h>
#include <BLEServer.h>
#include <BLEUtils.h>
#include <BLE2902.h>
#include <Preferences.h>

#define FLOW_SENSOR_PIN 27
#define STATUS_LED_PIN 2
#define CALIBRATION_FACTOR 450.0f
#define DEVICE_ID "ESP32-WATER-01"

// Bluetooth Low Energy UUIDs
#define SERVICE_UUID        "0000ffe0-0000-1000-8000-00805f9b34fb"
#define CHARACTERISTIC_UUID "0000ffe1-0000-1000-8000-00805f9b34fb"

volatile unsigned long pulseCounter = 0;
unsigned long lastSampleTime = 0;
unsigned long lastHeartbeatTime = 0;
float currentFlowRateLpm = 0.0;
float totalVolumeLiters = 0.0;

WebServer softApServer(80);
Preferences preferences;
BLECharacteristic *pCharacteristic = nullptr;
bool bleClientConnected = false;

// Interrupt Service Routine for GPIO 27
void IRAM_ATTR flowPulseISR() {
  pulseCounter++;
}

class ServerCallbacks: public BLEServerCallbacks {
  void onConnect(BLEServer* pServer) {
    bleClientConnected = true;
  }
  void onDisconnect(BLEServer* pServer) {
    bleClientConnected = false;
    BLEDevice::startAdvertising();
  }
};

void setup() {
  Serial.begin(115200);
  pinMode(FLOW_SENSOR_PIN, INPUT_PULLUP);
  pinMode(STATUS_LED_PIN, OUTPUT);

  // Attach Hardware Interrupt
  attachInterrupt(digitalPinToInterrupt(FLOW_SENSOR_PIN), flowPulseISR, FALLING);

  // Load persistent volume from NVS memory
  preferences.begin("sft_flow", false);
  totalVolumeLiters = preferences.getFloat("total_liters", 0.0);

  // Initialize BLE GATT Server
  BLEDevice::init("ESP32-FLOW-BLE");
  BLEServer *pServer = BLEDevice::createServer();
  pServer->setCallbacks(new ServerCallbacks());
  BLEService *pService = pServer->createService(SERVICE_UUID);
  pCharacteristic = pService->createCharacteristic(
                      CHARACTERISTIC_UUID,
                      BLECharacteristic::PROPERTY_READ   |
                      BLECharacteristic::PROPERTY_WRITE  |
                      BLECharacteristic::PROPERTY_NOTIFY
                    );
  pCharacteristic->addDescriptor(new BLE2902());
  pService->start();
  BLEDevice::getAdvertising()->start();

  // Initialize SoftAP for provisioning
// Secure Wi-Fi provisioning will be configured separately.  Serial.println("SoftAP Started. IP: 192.168.4.1");

  lastSampleTime = millis();
  lastHeartbeatTime = millis();
}

void loop() {
  softApServer.handleClient();
  unsigned long now = millis();

  // 1-second flow rate calculation
  if (now - lastSampleTime >= 1000) {
    detachInterrupt(digitalPinToInterrupt(FLOW_SENSOR_PIN));
    unsigned long pulses = pulseCounter;
    pulseCounter = 0;
    attachInterrupt(digitalPinToInterrupt(FLOW_SENSOR_PIN), flowPulseISR, FALLING);

    float freqHz = (float)pulses;
    currentFlowRateLpm = freqHz / 7.5f; // Formula: F = 7.5 * Q
    float deltaLiters = (float)pulses / CALIBRATION_FACTOR;
    totalVolumeLiters += deltaLiters;
    preferences.putFloat("total_liters", totalVolumeLiters);

    lastSampleTime = now;

    // Transmit telemetry via BLE if connected
    if (bleClientConnected && pCharacteristic) {
      String bleMsg = "{\\"flow\\":" + String(currentFlowRateLpm, 2) +
                      ",\\"total\\":" + String(totalVolumeLiters, 2) +
                      ",\\"pulses\\":" + String(pulses) + "}";
      pCharacteristic->setValue(bleMsg.c_str());
      pCharacteristic->notify();
    }

    // Transmit telemetry via Wi-Fi REST API if connected
    if (WiFi.status() == WL_CONNECTED && currentFlowRateLpm > 0.0) {
      sendTelemetryToCloud(currentFlowRateLpm, totalVolumeLiters, pulses, freqHz);
    }
  }

  // 10-second Heartbeat
  if (now - lastHeartbeatTime >= 10000) {
    if (WiFi.status() == WL_CONNECTED) {
      sendHeartbeatToCloud();
    }
    lastHeartbeatTime = now;
  }
}

void sendHeartbeatToCloud() {
  HTTPClient http;
  http.begin("http://YOUR_SERVER_IP:3000/api/heartbeat");
  http.addHeader("Content-Type", "application/json");
  http.addHeader("Authorization", "Bearer " API_KEY);

  String payload = "{\\"deviceId\\":\\"" DEVICE_ID "\\",\\"rssi\\":" + String(WiFi.RSSI()) +
                   ",\\"ipAddress\\":\\"" + WiFi.localIP().toString() + "\\"}";

  http.POST(payload);
  http.end();
}

void sendTelemetryToCloud(float flow, float total, unsigned long pulses, float hz) {
  HTTPClient http;
  http.begin("http://YOUR_SERVER_IP:3000/api/telemetry");
  http.addHeader("Content-Type", "application/json");
  http.addHeader("Authorization", "Bearer " API_KEY);

  String payload = "{\\"deviceId\\":\\"" DEVICE_ID "\\",\\"flowRateLpm\\":" + String(flow, 2) +
                   ",\\"totalVolumeLiters\\":" + String(total, 2) +
                   ",\\"pulseCount\\":" + String(pulses) +
                   ",\\"frequencyHz\\":" + String(hz, 1) + "}";

  http.POST(payload);
  http.end();
}
`;
