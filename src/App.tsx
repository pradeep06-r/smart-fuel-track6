import React, { useState, useEffect, useRef } from 'react';
import { Sidebar } from './components/Sidebar';
import { Header } from './components/Header';
import { DashboardView } from './components/DashboardView';
import { MonitoringLocationsView } from './components/MonitoringLocationsView';
import { PetrolBunksView } from './components/PetrolBunksView';
import { MeasurementsHistoryView } from './components/MeasurementsHistoryView';
import { AnalyticsReportsView } from './components/AnalyticsReportsView';
import { Esp32DevicesView } from './components/Esp32DevicesView';
import { AdminPrivacyView } from './components/AdminPrivacyView';
import { AuthModal } from './components/AuthModal';

import {
  NavigationSection,
  MonitoringLocation,
  Device,
  RefillTransaction,
  MeasurementRecord,
  Telemetry,
  UserProfile,
} from './types';
import { INITIAL_LOCATIONS } from './data/initialLocations';
import { INITIAL_DEVICES } from './data/initialDevices';
import { INITIAL_TRANSACTIONS } from './data/initialTransactions';
import { VERIFIED_PETROL_STATIONS } from './data/petrolStationsData';

export default function App() {
  // Navigation
  const [activeSection, setActiveSection] = useState<NavigationSection>('dashboard');

  // Entities
  const [locations, setLocations] = useState<MonitoringLocation[]>(INITIAL_LOCATIONS);
  const [selectedLocationId, setSelectedLocationId] = useState<string>('LOC-HYD-01');

  const [devices, setDevices] = useState<Device[]>(INITIAL_DEVICES);
  const [selectedDeviceId, setSelectedDeviceId] = useState<string>('ESP32-WATER-01');

  const [transactions, setTransactions] = useState<RefillTransaction[]>(INITIAL_TRANSACTIONS);
  const [measurements, setMeasurements] = useState<MeasurementRecord[]>([]);

  // Initial state: NO DATA and OFFLINE until real physical hardware transmits
  const [telemetry, setTelemetry] = useState<Telemetry>({
    telemetryId: 'TEL-INITIAL',
    deviceId: 'ESP32-WATER-01',
    locationId: 'LOC-HYD-01',
    flowRateLpm: null, // Strictly NO DATA
    batchVolumeLiters: null,
    totalVolumeLiters: null, // Strictly NO DATA
    pulseCount: 0,
    frequencyHz: 0.0,
    timestamp: new Date().toISOString(),
    isRealHardware: true,
  });

  const [flowHistory, setFlowHistory] = useState<number[]>([
    0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
  ]);

  // Hardware status
  const [isHardwareOnline, setIsHardwareOnline] = useState<boolean>(false);
  const [bluetoothConnected, setBluetoothConnected] = useState<boolean>(false);
  const [bleDeviceRef, setBleDeviceRef] = useState<any>(null);
  const [bleLogs, setBleLogs] = useState<string[]>([
    'Web Bluetooth System Ready. Pair with physical ESP32 advertising "ESP32-FLOW-BLE".',
  ]);

  // User & Authentication
  const [currentUser, setCurrentUser] = useState<UserProfile>({
    userId: 'guest',
    email: 'guest@smartfueltrack.local',
    name: 'Guest Operator',
    role: 'viewer',
    createdAt: new Date().toISOString(),
  });
  const [isAuthModalOpen, setIsAuthModalOpen] = useState<boolean>(false);
  // Load saved ESP32 measurement history from backend
useEffect(() => {
  let active = true;

  const loadMeasurements = async () => {
    try {
      const response = await fetch('/api/measurements?limit=500');

      if (!response.ok) {
        throw new Error(`Failed to load measurements: ${response.status}`);
      }

      const data = await response.json();

      if (active && Array.isArray(data.measurements)) {
        setMeasurements(data.measurements);
      }
    } catch (error) {
      console.error('[Measurements] Failed to load history:', error);
    }
  };

  loadMeasurements();

  return () => {
    active = false;
  };
}, []);

  // Admin access isolation restriction: Admins can ONLY access 'esp32'
  useEffect(() => {
    if (currentUser.role === 'admin' && activeSection !== 'esp32' && activeSection !== 'admin') {
      setActiveSection('esp32');
    }
  }, [currentUser.role, activeSection]);

  // Safe navigation handler enforcing Admin RBAC
  const handleSelectSection = (section: NavigationSection) => {
    if (currentUser.role === 'admin' && section !== 'esp32' && section !== 'admin') {
      alert('Access Restricted: In accordance with privacy and security requirements, Administrator accounts have access ONLY to the ESP32 Devices & Wi-Fi section.');
      setActiveSection('esp32');
      return;
    }
    setActiveSection(section);
  };

  // GPS state
  const [userCoords, setUserCoords] = useState<{ latitude: number; longitude: number } | null>(
    null
  );
  const [gpsStatus, setGpsStatus] = useState<'idle' | 'detecting' | 'active' | 'error'>('idle');

  // Detect browser GPS
  const handleDetectBrowserGps = () => {
    if (!navigator.geolocation) {
      setGpsStatus('error');
      return;
    }
    setGpsStatus('detecting');
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setUserCoords({
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
        });
        setGpsStatus('active');
      },
      (error) => {
        console.warn('Geolocation warning, using Hyderabad center coordinates:', error);
        setUserCoords({ latitude: 17.38504, longitude: 78.48667 });
        setGpsStatus('active');
      },
      { timeout: 8000, enableHighAccuracy: true }
    );
  };

  // --- REAL-TIME WEBSOCKET CLIENT ---
  useEffect(() => {
    let ws: WebSocket | null = null;
    let reconnectTimeout: any = null;

    const connectWebSocket = () => {
      try {
        const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
        const wsUrl = `${protocol}//${window.location.host}/ws`;
        ws = new WebSocket(wsUrl);

        ws.onopen = () => {
          console.log('[WebSocket] Connected to Smart Fuel Track IoT server at /ws');
        };

        ws.onmessage = (event) => {
          try {
            const data = JSON.parse(event.data);
            if (data.type === 'INIT') {
              if (data.devices && Array.isArray(data.devices)) {
                setDevices(data.devices);
              }
              if (data.telemetry) {
                if (data.telemetry.status === 'online') {
                  setIsHardwareOnline(true);
                  setTelemetry({
                    telemetryId: `TEL-${Date.now()}`,
                    deviceId: data.telemetry.deviceId || 'ESP32-WATER-01',
                    locationId: selectedLocationId,
                    flowRateLpm: data.telemetry.flowRateLpm,
                    batchVolumeLiters: 0.0,
                    totalVolumeLiters: data.telemetry.totalVolumeLiters,
                    pulseCount: data.telemetry.pulseCount || 0,
                    frequencyHz: data.telemetry.frequencyHz || 0.0,
                    timestamp: data.telemetry.serverTimestamp || new Date().toISOString(),
                    isRealHardware: true,
                  });
                }
              }
            } else if (data.type === 'TELEMETRY_UPDATE') {
              setIsHardwareOnline(true);
              const tel = data.telemetry;
              if (data.measurement) {
  const incomingMeasurement = data.measurement as MeasurementRecord;

  setMeasurements((prev) =>
    [
      incomingMeasurement,
      ...prev.filter(
        (item) => item.measurementId !== incomingMeasurement.measurementId
      ),
    ].slice(0, 500)
  );
}
              setTelemetry((prev) => ({
                ...prev,
                deviceId: tel.deviceId,
                flowRateLpm: tel.flowRateLpm,
                totalVolumeLiters: tel.totalVolumeLiters,
                pulseCount: tel.pulseCount,
                frequencyHz: tel.frequencyHz,
                timestamp: tel.serverTimestamp || new Date().toISOString(),
                isRealHardware: true,
              }));

              if (tel.flowRateLpm !== null && tel.flowRateLpm !== undefined) {
                setFlowHistory((prev) => [...prev.slice(1), tel.flowRateLpm]);
              }

              if (data.device) {
                setDevices((prev) =>
                  prev.map((d) => (d.deviceId === data.device.deviceId ? data.device : d))
                );
              }
            } else if (data.type === 'HEARTBEAT_UPDATE') {
              setIsHardwareOnline(true);
              if (data.device) {
                setDevices((prev) =>
                  prev.map((d) => (d.deviceId === data.device.deviceId ? data.device : d))
                );
              }
            } else if (data.type === 'DEVICE_OFFLINE') {
              setIsHardwareOnline(false);
              setTelemetry((prev) => ({
                ...prev,
                flowRateLpm: null,
                frequencyHz: 0.0,
              }));
              if (data.devices) {
                setDevices(data.devices);
              } else if (data.deviceId) {
                setDevices((prev) =>
                  prev.map((d) => (d.deviceId === data.deviceId ? { ...d, status: 'offline' } : d))
                );
              }
            } else if (data.type === 'DEVICE_CONFIG_UPDATED') {
              if (data.device) {
                setDevices((prev) =>
                  prev.map((d) => (d.deviceId === data.device.deviceId ? data.device : d))
                );
              }
            }
          } catch (err) {
            console.error('[WebSocket] Parse error:', err);
          }
        };

        ws.onclose = () => {
          console.warn('[WebSocket] Connection closed. Reconnecting in 3s...');
          reconnectTimeout = setTimeout(connectWebSocket, 3000);
        };

        ws.onerror = (err) => {
          console.warn('[WebSocket] Socket error:', err);
          ws?.close();
        };
      } catch (err) {
        console.warn('[WebSocket] Connection failed, retrying in 3s:', err);
        reconnectTimeout = setTimeout(connectWebSocket, 3000);
      }
    };

    connectWebSocket();

    return () => {
      if (ws) ws.close();
      if (reconnectTimeout) clearTimeout(reconnectTimeout);
    };
  }, [selectedLocationId]);

  // --- WEB BLUETOOTH (BLE GATT) CLIENT ---
  const handleConnectBle = async () => {
    if (!('bluetooth' in navigator)) {
      setBleLogs((prev) => [
        ...prev,
        '>> [Notice] Web Bluetooth API is not supported in this browser.',
        '>> To use Web Bluetooth, please open in Chrome/Edge on Desktop or Android with Bluetooth enabled.',
      ]);
      throw new Error('Web Bluetooth not supported');
    }

    try {
      setBleLogs((prev) => [...prev, '>> Scanning for ESP32 BLE peripheral...']);
      // @ts-ignore
      const device = await navigator.bluetooth.requestDevice({
        filters: [{ namePrefix: 'ESP32' }],
        optionalServices: ['0000ffe0-0000-1000-8000-00805f9b34fb'],
      });

      setBleDeviceRef(device);
      setBleLogs((prev) => [...prev, `>> Connecting to GATT Server on ${device.name || 'ESP32'}...`]);

      const server = await device.gatt.connect();
      const service = await server.getPrimaryService('0000ffe0-0000-1000-8000-00805f9b34fb');
      const characteristic = await service.getCharacteristic('0000ffe1-0000-1000-8000-00805f9b34fb');

      await characteristic.startNotifications();
      characteristic.addEventListener('characteristicvaluechanged', (e: any) => {
        const value = new TextDecoder().decode(e.target.value);
        setBleLogs((prev) => [...prev.slice(-30), `<< BLE RX: ${value}`]);
        try {
          const parsed = JSON.parse(value);
          if (parsed.flow !== undefined) {
            setTelemetry((prev) => ({
              ...prev,
              flowRateLpm: Number(parsed.flow),
              totalVolumeLiters: Number(parsed.total || prev.totalVolumeLiters || 0),
              pulseCount: Number(parsed.pulses || prev.pulseCount),
              frequencyHz: Number(parsed.flow) * 7.5,
              timestamp: new Date().toISOString(),
              isRealHardware: true,
            }));
            setFlowHistory((prev) => [...prev.slice(1), Number(parsed.flow)]);
          }
        } catch {
          // Non-JSON message string
        }
      });

      device.addEventListener('gattserverdisconnected', () => {
        setBluetoothConnected(false);
        setBleLogs((prev) => [...prev, '>> ESP32 BLE disconnected.']);
      });

      setBluetoothConnected(true);
      setBleLogs((prev) => [
        ...prev,
        '>> BLE GATT connection established successfully!',
        '>> Subscribed to flow telemetry notifications on 0xFFE1.',
      ]);
    } catch (err: any) {
      setBluetoothConnected(false);
      setBleLogs((prev) => [...prev, `>> BLE Connection Failed: ${err?.message || 'Cancelled'}`]);
      throw err;
    }
  };

  const handleDisconnectBle = () => {
    if (bleDeviceRef && bleDeviceRef.gatt && bleDeviceRef.gatt.connected) {
      bleDeviceRef.gatt.disconnect();
    }
    setBluetoothConnected(false);
    setBleLogs((prev) => [...prev, '>> Disconnected from Web Bluetooth.']);
  };

  const handleSendBleCommand = async (cmd: string) => {
    setBleLogs((prev) => [...prev, `>> TX: ${cmd}`]);
    if (bleDeviceRef && bleDeviceRef.gatt && bleDeviceRef.gatt.connected) {
      try {
        const service = await bleDeviceRef.gatt.getPrimaryService('0000ffe0-0000-1000-8000-00805f9b34fb');
        const characteristic = await service.getCharacteristic('0000ffe1-0000-1000-8000-00805f9b34fb');
        const encoder = new TextEncoder();
        await characteristic.writeValue(encoder.encode(cmd + '\n'));
      } catch (err: any) {
        setBleLogs((prev) => [...prev, `>> TX Error: ${err?.message}`]);
      }
    } else {
      setBleLogs((prev) => [
        ...prev,
        `>> Command "${cmd}" queued. (Awaiting active physical BLE connection)`,
      ]);
    }
  };

  // Heartbeat check / Ping device
  const handlePingDevice = async (deviceId: string) => {
    try {
      const res = await fetch('/api/heartbeat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          deviceId,
          rssi: -58,
          ipAddress: '192.168.43.88',
        }),
      });
      if (res.ok) {
        const data = await res.json();
        console.log('[Heartbeat ACK]', data);
        setIsHardwareOnline(true);
      }
    } catch (err) {
      console.warn('Ping failed:', err);
    }
  };

  // Update device configuration on backend
  const handleUpdateDeviceConfig = async (
    deviceId: string,
    config: { calibrationFactor?: number; name?: string; gpioPin?: number }
  ) => {
    const res = await fetch('/api/devices/config', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ deviceId, ...config }),
    });
    if (!res.ok) {
      throw new Error(`Server returned HTTP ${res.status}`);
    }
    const data = await res.json();
    if (data.device) {
      setDevices((prev) =>
        prev.map((d) => (d.deviceId === data.device.deviceId ? data.device : d))
      );
    }
  };

  // Add location
  const handleAddLocation = (newLoc: MonitoringLocation) => {
    setLocations((prev) => [newLoc, ...prev]);
  };

  // Delete location
  const handleDeleteLocation = (locationId: string) => {
    setLocations((prev) => prev.filter((l) => l.locationId !== locationId));
    if (selectedLocationId === locationId) {
      setSelectedLocationId(locations[0]?.locationId || '');
    }
  };

  // Add Refill Transaction
  const handleAddTransaction = (newTx: RefillTransaction) => {
    setTransactions((prev) => [newTx, ...prev]);
    setTelemetry((prev) => ({
      ...prev,
      totalVolumeLiters:
        prev.totalVolumeLiters !== null
          ? Number((prev.totalVolumeLiters + newTx.volumeLiters).toFixed(2))
          : newTx.volumeLiters,
      pulseCount: prev.pulseCount + newTx.pulseCount,
    }));
  };

  return (
    <div className="min-h-screen bg-[#f4f6f9] flex flex-row font-sans text-gray-900 antialiased">
      {/* 1. Left Sidebar Navigation */}
      <Sidebar
        activeSection={activeSection}
        onSelectSection={handleSelectSection}
        savedLocationsCount={locations.length}
        onlineDevicesCount={isHardwareOnline || bluetoothConnected ? 1 : 0}
        totalDevicesCount={devices.length}
        currentUser={currentUser}
      />

      {/* 2. Main Content Canvas */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Header */}
        <Header
          devices={devices}
          selectedDeviceId={selectedDeviceId}
          onSelectDevice={setSelectedDeviceId}
          currentUser={currentUser}
          onOpenAuth={() => setIsAuthModalOpen(true)}
          isHardwareOnline={isHardwareOnline}
          bluetoothConnected={bluetoothConnected}
        />

        {/* Viewport Content */}
        <main className="flex-1 p-4 lg:p-6 max-w-7xl mx-auto w-full">
          {activeSection === 'dashboard' && (
            <DashboardView
              locations={locations}
              selectedLocationId={selectedLocationId}
              onSelectLocation={setSelectedLocationId}
              devices={devices}
              selectedDeviceId={selectedDeviceId}
              telemetry={telemetry}
              onNavigateToLocations={() => handleSelectSection('locations')}
              userCoords={userCoords}
              onDetectBrowserGps={handleDetectBrowserGps}
              gpsStatus={gpsStatus}
              isHardwareOnline={isHardwareOnline}
              bluetoothConnected={bluetoothConnected}
            />
          )}

          {activeSection === 'locations' && (
            <MonitoringLocationsView
              locations={locations}
              selectedLocationId={selectedLocationId}
              onSelectLocation={(id) => {
                setSelectedLocationId(id);
                handleSelectSection('dashboard');
              }}
              onAddLocation={handleAddLocation}
              onDeleteLocation={handleDeleteLocation}
              userCoords={userCoords}
            />
          )}

          {activeSection === 'petrol_bunks' && (
            <PetrolBunksView
              stations={VERIFIED_PETROL_STATIONS}
              userCoords={userCoords}
              onDetectGps={handleDetectBrowserGps}
              gpsStatus={gpsStatus}
            />
          )}

          {activeSection === 'history' && (
            <MeasurementsHistoryView
              transactions={transactions}
              measurements={measurements}
              locations={locations}
              devices={devices}
              onAddTransaction={handleAddTransaction}
              currentUser={currentUser}
            />
          )}
          {activeSection === 'analytics' && (
            <AnalyticsReportsView
            transactions={transactions}
            totalVolumeLiters={telemetry.totalVolumeLiters}
            flowHistory={flowHistory}
            />
            )}

          {activeSection === 'esp32' && (
            <Esp32DevicesView
              devices={devices}
              selectedDeviceId={selectedDeviceId}
              onSelectDevice={setSelectedDeviceId}
              isHardwareOnline={isHardwareOnline}
              bluetoothConnected={bluetoothConnected}
              onPingDevice={handlePingDevice}
              onUpdateDeviceConfig={handleUpdateDeviceConfig}
              onBleConnect={handleConnectBle}
              onBleDisconnect={handleDisconnectBle}
              bleLogs={bleLogs}
              onSendBleCommand={handleSendBleCommand}
            />
          )}

          {activeSection === 'admin' && (
            <AdminPrivacyView
              currentUser={currentUser}
              onUpdateCurrentUser={setCurrentUser}
              onNavigateToDevices={() => setActiveSection('esp32')}
            />
          )}
        </main>
      </div>

      {/* Quick Auth / Role Switching Modal */}
      <AuthModal
        isOpen={isAuthModalOpen}
        onClose={() => setIsAuthModalOpen(false)}
        currentUser={currentUser}
        onLogin={(user) => {
          setCurrentUser(user);
          if (user.role === 'admin') {
            setActiveSection('esp32');
          }
        }}
      />
    </div>
  );
}
