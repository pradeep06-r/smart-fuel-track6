import { Device } from '../types';

export const INITIAL_DEVICES: Device[] = [
  {
    deviceId: 'ESP32-WATER-01',
    name: 'Lab Test Bench #1 (ESP32-WROOM-32)',
    location: 'Main Flow Laboratory - Bench #1 (Hyderabad)',
    calibrationFactor: 450,
    status: 'offline', // Offline until real hardware heartbeat received
    lastSeen: '',
    totalDispensedLiters: 0,
    ipAddress: undefined,
    macAddress: undefined,
    rssiDbm: undefined,
    firmwareVersion: 'v2.4.1-wroom',
    gpioPin: 27,
    createdAt: '2026-11-01T00:00:00Z',
  },
];
