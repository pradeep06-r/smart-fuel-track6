export type DeviceStatus = 'online' | 'offline' | 'calibrating';
export interface MeasurementRecord {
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
export interface Device {
  deviceId: string;
  name: string;
  location: string;
  apiKey?: never;
  calibrationFactor: number; // pulses per Liter (450 for ZJ-S201)
  status: DeviceStatus;
  lastSeen: string;
  totalDispensedLiters: number;
  ipAddress?: string;
  macAddress?: string;
  rssiDbm?: number;
  firmwareVersion?: string;
  gpioPin?: number;
  createdAt?: string;
}

export interface MonitoringLocation {
  locationId: string;
  name: string;
  latitude: number;
  longitude: number;
  city: string;
  district: string;
  state: string;
  country: string;
  address?: string;
  notes?: string;
  active?: boolean;
  createdAt?: string;
}

export interface Telemetry {
  telemetryId: string;
  deviceId: string;
  locationId?: string;
  flowRateLpm: number | null;
  batchVolumeLiters: number | null;
  totalVolumeLiters: number | null;
  pulseCount: number;
  frequencyHz: number | null;
  timestamp: string;
  isRealHardware?: boolean;
  status?: 'online' | 'offline';
  commType?: 'Wi-Fi' | 'Bluetooth';
}

export type CommMethod = 'Wi-Fi' | 'USB Serial' | 'Bluetooth';

export interface RefillTransaction {
  transactionId: string;
  deviceId: string;
  deviceName: string;
  locationId: string;
  locationName: string;
  city: string;
  district: string;
  state: string;
  country: string;
  latitude: number;
  longitude: number;
  startTime: string;
  endTime: string;
  volumeLiters: number;
  avgFlowRateLpm: number;
  maxFlowRateLpm: number;
  pulseCount: number;
  communicationMethod: CommMethod;
  sensorStatus: string;
  operator: string;
  notes?: string;
  status: 'completed' | 'interrupted' | 'in_progress';
}

export type FuelBrand = 'IndianOil' | 'BPCL' | 'HPCL' | 'Shell' | 'Nayara' | 'Jio-bp';

export interface PetrolStation {
  id: string;
  name: string;
  brand: FuelBrand;
  address: string;
  locality: string;
  city: string;
  district: string;
  state: string;
  pincode: string;
  latitude: number;
  longitude: number;
  distanceKm?: number;
  is24x7: boolean;
  fuels: string[];
  contactPhone?: string;
  rating?: number;
}

export type UserRole = 'admin' | 'operator' | 'viewer';

export interface UserProfile {
  userId: string;
  email: string;
  role: UserRole;
  name: string;
  createdAt: string;
}

export type NavigationSection =
  | 'dashboard'
  | 'locations'
  | 'petrol_bunks'
  | 'history'
  | 'analytics'
  | 'esp32'
  | 'admin';
