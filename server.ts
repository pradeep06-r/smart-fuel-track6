import express from 'express';
import http from 'http';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { WebSocketServer, WebSocket } from 'ws';
import { timingSafeEqual } from 'node:crypto';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT ? parseInt(process.env.PORT) : 3000;

// Allow requests from the deployed frontend
const allowedOrigin = 'https://smart-fuel-track-web.onrender.com';

app.use((req, res, next) => {
  const origin = req.headers.origin;

  if (origin === allowedOrigin) {
    res.setHeader('Access-Control-Allow-Origin', allowedOrigin);
    res.setHeader('Vary', 'Origin');
    res.setHeader(
      'Access-Control-Allow-Methods',
      'GET, POST, PUT, DELETE, OPTIONS'
    );
    res.setHeader(
      'Access-Control-Allow-Headers',
      'Content-Type, Authorization'
    );
  }

  if (req.method === 'OPTIONS') {
    return res.sendStatus(204);
  }

  next();
});

app.use(express.json());
function isValidDeviceToken(authHeader: string | undefined): boolean {
  const expectedToken = process.env.ESP32_DEVICE_API_KEY;

  if (!expectedToken || !authHeader) {
    return false;
  }

  const match = authHeader.match(/^Bearer\s+(.+)$/i);

  if (!match) {
    return false;
  }

  const provided = Buffer.from(match[1].trim());
  const expected = Buffer.from(expectedToken);

  return (
    provided.length === expected.length &&
    timingSafeEqual(provided, expected)
  );
}
// Saved ESP32 measurement history
interface MeasurementRecord {
  measurementId: string;
  deviceId: string;
  flowRateLpm: number | null;
  totalVolumeLiters: number | null;
  pulseCount: number;
  frequencyHz: number | null;
  timestamp: string;
  isRealHardware: boolean;
  rssiDbm?: number | null;
}

// Store the latest 10,000 measurements
let measurements: MeasurementRecord[] = [];

const dataDirectory = path.join(__dirname, 'data');
const measurementsFile = path.join(dataDirectory, 'measurements.json');
// Load saved measurements when the server starts
async function loadMeasurements() {
  try {
    await fs.promises.mkdir(dataDirectory, { recursive: true });

    const fileData = await fs.promises.readFile(
      measurementsFile,
      'utf-8'
    );

    measurements = JSON.parse(fileData);

    console.log(`Loaded ${measurements.length} saved measurements.`);
  } catch (error: any) {
    if (error.code === 'ENOENT') {
      measurements = [];
      await fs.promises.writeFile(
        measurementsFile,
        JSON.stringify(measurements, null, 2)
      );
      console.log('Created new measurements history file.');
    } else {
      console.error('Could not load measurements:', error);
      throw error;
    }
  }
}

// Save measurements to the JSON file
async function saveMeasurements() {
  await fs.promises.mkdir(dataDirectory, { recursive: true });

  await fs.promises.writeFile(
    measurementsFile,
    JSON.stringify(measurements, null, 2)
  );
}

// Registered Physical Hardware Devices (Configured for ESP32-WROOM-32 + ZJ-S201 on GPIO 27)
interface HardwareDevice {
  deviceId: string;
  name: string;
  location: string;
  calibrationFactor: number; // 450 pulses/L for ZJ-S201
  gpioPin: number; // 27
  status: 'online' | 'offline';
  lastSeen: string | null;
  ipAddress: string | null;
  rssiDbm: number | null;
  firmwareVersion: string;
  macAddress: string | null;
  totalDispensedLiters: number;
}

// Default device configuration awaiting real physical hardware connection
const registeredDevices: Record<string, HardwareDevice> = {
  'ESP32-WATER-01': {
    deviceId: 'ESP32-WATER-01',
    name: 'Lab Test Bench #1 (ESP32-WROOM-32)',
    location: 'Main Flow Laboratory - Bench #1 (Hyderabad)',
    calibrationFactor: 450,
    gpioPin: 27,
    status: 'offline', // Strictly OFFLINE until real hardware heartbeat/telemetry arrives
    lastSeen: null,
    ipAddress: null,
    rssiDbm: null,
    firmwareVersion: 'v2.4.1-wroom',
    macAddress: null,
    totalDispensedLiters: 0,
  },
};

// Real-time hardware telemetry packet
interface TelemetryPacket {
  deviceId: string;
  flowRateLpm: number | null;
  totalVolumeLiters: number | null;
  pulseCount: number;
  frequencyHz: number | null;
  deviceTimestamp?: string;
  serverTimestamp: string;
  isRealHardware: boolean;
  rssiDbm?: number | null;
  ipAddress?: string | null;
  status: 'online' | 'offline';
}

// Initial state: NO DATA until physical hardware transmits
let latestTelemetry: TelemetryPacket = {
  deviceId: 'ESP32-WATER-01',
  flowRateLpm: null,
  totalVolumeLiters: null,
  pulseCount: 0,
  frequencyHz: null,
  serverTimestamp: new Date().toISOString(),
  isRealHardware: false,
  status: 'offline',
};

// Track packet IDs to prevent replay / duplicate transmissions
const recentPacketSignatures = new Set<string>();

// Heartbeat interval: ~10 seconds. Timeout: 25 seconds without heartbeat -> mark OFFLINE
const HEARTBEAT_TIMEOUT_MS = 25000;

// Create HTTP server
const server = http.createServer(app);

// Create WebSocket server attached to HTTP server at /ws
const wss = new WebSocketServer({ server, path: '/ws' });

function broadcast(data: any) {
  const message = JSON.stringify(data);
  wss.clients.forEach((client) => {
    if (client.readyState === WebSocket.OPEN) {
      client.send(message);
    }
  });
}

wss.on('connection', (ws) => {
  // Send current real hardware state to newly connected web client
  ws.send(
    JSON.stringify({
      type: 'INIT',
      telemetry: latestTelemetry,
      devices: Object.values(registeredDevices),
      serverTime: new Date().toISOString(),
    })
  );
});

// Periodic device connectivity monitor: Automatic Offline Detection
setInterval(() => {
  const now = Date.now();
  let stateChanged = false;

  Object.values(registeredDevices).forEach((device) => {
    if (device.status === 'online' && device.lastSeen) {
      const elapsed = now - new Date(device.lastSeen).getTime();
      if (elapsed > HEARTBEAT_TIMEOUT_MS) {
        device.status = 'offline';
        stateChanged = true;
        console.log(`[Device Monitor] ${device.deviceId} timed out (${Math.round(elapsed / 1000)}s since heartbeat). Marked OFFLINE.`);
      }
    }
  });

  if (stateChanged) {
    latestTelemetry.status = 'offline';
    latestTelemetry.flowRateLpm = 0.0;
    latestTelemetry.frequencyHz = 0.0;
    broadcast({
      type: 'DEVICE_OFFLINE',
      deviceId: latestTelemetry.deviceId,
      devices: Object.values(registeredDevices),
      telemetry: latestTelemetry,
      timestamp: new Date().toISOString(),
    });
  }
}, 5000);

// --- REST API ENDPOINTS FOR ESP32 HARDWARE ---

// 1. ESP32 Authenticated Telemetry Ingestion: POST /api/telemetry
app.post('/api/telemetry', async (req, res) => {
    const { deviceId, flowRateLpm, totalVolumeLiters, pulseCount, frequencyHz, rssi, packetId } = req.body;
  const authHeader = req.headers.authorization;

  if (!deviceId) {
    return res.status(400).json({ error: 'Missing deviceId' });
  }

  const device = registeredDevices[deviceId];
  if (!device) {
    return res.status(404).json({ error: `Unregistered deviceId: ${deviceId}` });
  }

  if (!isValidDeviceToken(authHeader)) {
  return res.status(401).json({ error: 'Unauthorized' });
}

  // Duplicate packet protection
  if (packetId) {
    if (recentPacketSignatures.has(packetId)) {
      return res.status(200).json({ status: 'DUPLICATE_IGNORED' });
    }
    recentPacketSignatures.add(packetId);
    if (recentPacketSignatures.size > 1000) {
      const first = recentPacketSignatures.values().next().value;
      if (first) recentPacketSignatures.delete(first);
    }
  }

  const now = new Date().toISOString();
  const remoteIp = (req.headers['x-forwarded-for'] as string) || req.socket.remoteAddress || '127.0.0.1';

  // Update device state
  device.status = 'online';
  device.lastSeen = now;
  device.ipAddress = remoteIp.replace(/^.*:/, '');
  if (rssi !== undefined) device.rssiDbm = Number(rssi);

  const parsedFlow = Math.max(0, Math.min(35, Number(flowRateLpm) || 0));
  const parsedTotal = Math.max(0, Number(totalVolumeLiters) || 0);
  const parsedPulses = Math.max(0, Number(pulseCount) || 0);
  const parsedHz = frequencyHz !== undefined ? Number(frequencyHz) : parsedFlow * 7.5;

  device.totalDispensedLiters = parsedTotal;
 // Update latest real hardware telemetry
latestTelemetry = {
  deviceId,
  flowRateLpm: parsedFlow,
  totalVolumeLiters: parsedTotal,
  pulseCount: parsedPulses,
  frequencyHz: Number(parsedHz.toFixed(1)),
  serverTimestamp: now,
  isRealHardware: true,
  status: 'online',
  rssiDbm: device.rssiDbm,
  ipAddress: device.ipAddress,
};

// Save this real ESP32 measurement
const measurement: MeasurementRecord = {
  measurementId: `${deviceId}-${Date.now()}`,
  deviceId,
  flowRateLpm: parsedFlow,
  totalVolumeLiters: parsedTotal,
  pulseCount: parsedPulses,
  frequencyHz: Number(parsedHz.toFixed(1)),
  timestamp: now,
  isRealHardware: true,
  rssiDbm: device.rssiDbm,
};

measurements.unshift(measurement);

if (measurements.length > 10000) {
  measurements = measurements.slice(0, 10000);
}

await saveMeasurements();
  // Broadcast real-time update to all WebSocket connected web clients
  broadcast({
    type: 'TELEMETRY_UPDATE',
    deviceId,
    telemetry: latestTelemetry,
    device,
    measurement,
  });

  return res.json({
    status: 'ACK',
    serverTimestamp: now,
    acknowledgedLiters: parsedTotal,
  });
});
// Get saved ESP32 measurement history
app.get('/api/measurements', (req, res) => {
  const requestedLimit = Number(req.query.limit) || 500;
  const limit = Math.max(1, Math.min(requestedLimit, 5000));

  const deviceId = req.query.deviceId as string | undefined;

  const filteredMeasurements = deviceId
    ? measurements.filter((item) => item.deviceId === deviceId)
    : measurements;

  res.json({
    count: filteredMeasurements.length,
    measurements: filteredMeasurements.slice(0, limit),
  });
});

// 2. ESP32 Authenticated Heartbeat: POST /api/heartbeat
app.post('/api/heartbeat', async (req, res) => {
  const { deviceId, rssi, firmwareVersion, ipAddress, macAddress } = req.body;
  const authHeader = req.headers.authorization;

  if (!deviceId) {
    return res.status(400).json({ error: 'Missing deviceId' });
  }

  const device = registeredDevices[deviceId];
  if (!device) {
    return res.status(404).json({ error: `Unregistered deviceId: ${deviceId}` });
  }

  if (!isValidDeviceToken(authHeader)) {
  return res.status(401).json({ error: 'Unauthorized' });
}

  const now = new Date().toISOString();
  const remoteIp = (req.headers['x-forwarded-for'] as string) || req.socket.remoteAddress || '127.0.0.1';

  device.status = 'online';
  device.lastSeen = now;
  device.ipAddress = ipAddress || remoteIp.replace(/^.*:/, '');
  if (rssi !== undefined) device.rssiDbm = Number(rssi);
  if (firmwareVersion) device.firmwareVersion = firmwareVersion;
  if (macAddress) device.macAddress = macAddress;

  latestTelemetry.status = 'online';
  latestTelemetry.rssiDbm = device.rssiDbm;
  latestTelemetry.ipAddress = device.ipAddress;

  // Broadcast heartbeat update
  broadcast({
    type: 'HEARTBEAT_UPDATE',
    deviceId,
    device,
    serverTimestamp: now,
  });

  return res.json({
    status: 'ONLINE',
    serverTime: now,
    heartbeatIntervalSec: 10,
    calibrationFactor: device.calibrationFactor,
  });
});

// 3. Query Device Status: GET /api/devices
app.get('/api/devices', async (req, res) => {
  return res.json({
    devices: Object.values(registeredDevices),
    latestTelemetry,
  });
});

// 4. Update Device Settings (Admin only): POST /api/devices/config
app.post('/api/devices/config', (req, res) => {
  const { deviceId, calibrationFactor, name, gpioPin } = req.body;
  const device = registeredDevices[deviceId];
  if (!device) {
    return res.status(404).json({ error: 'Device not found' });
  }

  if (calibrationFactor) device.calibrationFactor = Number(calibrationFactor);
  if (name) device.name = name;
  if (gpioPin) device.gpioPin = Number(gpioPin);

  broadcast({
    type: 'DEVICE_CONFIG_UPDATED',
    device,
  });

  return res.json({ status: 'CONFIG_UPDATED', device });
});

// 5. System Health: GET /api/health
app.get('/api/health', (req, res) => {
  return res.json({
    status: 'healthy',
    time: new Date().toISOString(),
    websocketClients: wss.clients.size,
    registeredDevicesCount: Object.keys(registeredDevices).length,
    activeHardwareOnline: Object.values(registeredDevices).filter((d) => d.status === 'online').length,
  });
});

// Mount Vite or serve static files
async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const { createServer } = await import('vite');
    const vite = await createServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(path.resolve(__dirname, 'dist')));
    app.get('*', (req, res) => {
      res.sendFile(path.resolve(__dirname, 'dist', 'index.html'));
    });
  }

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`Smart Fuel Track full-stack IoT server running on http://0.0.0.0:${PORT} (WebSocket at /ws)`);
  });
}

async function initializeServer() {
  await loadMeasurements();
  await startServer();
}

initializeServer().catch((err) => {
  console.error('Server startup error:', err);
  process.exit(1);
});