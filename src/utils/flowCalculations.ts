/**
 * ZJ-S201 1/2" Hall-Effect Water & Fuel Flow Sensor Calculations
 *
 * Characteristics:
 * - Flow range: 1 - 30 L/min
 * - Pulse frequency constant: F (Hz) = 7.5 * Q (L/min)
 * - Calibration factor: 450 pulses per Liter (7.5 Hz * 60 seconds = 450 pulses/L)
 * - Sensor input pin: GPIO 27 (ESP32-WROOM-32) with 10k pull-up
 */

export const TURBINE_CONSTANT_K = 7.5; // Hz per (L/min)
export const CALIBRATION_PULSES_PER_LITER = 450; // pulses / L

/**
 * Calculates instantaneous flow rate (Liters per minute) from turbine frequency (Hz).
 * Formula: Q = F / 7.5
 */
export function calculateFlowRateLpm(frequencyHz: number): number {
  if (frequencyHz <= 0 || !Number.isFinite(frequencyHz)) return 0;
  const flow = frequencyHz / TURBINE_CONSTANT_K;
  return Number(Math.max(0, Math.min(30, flow)).toFixed(2));
}

/**
 * Calculates frequency in Hz from pulse count sampled over deltaMs milliseconds.
 */
export function calculateFrequencyHz(pulsesInWindow: number, deltaMs: number): number {
  if (pulsesInWindow <= 0 || deltaMs <= 0) return 0;
  const hz = (pulsesInWindow * 1000) / deltaMs;
  return Number(hz.toFixed(1));
}

/**
 * Calculates net liquid volume (Liters) from raw pulse count.
 * Formula: V = pulses / 450
 */
export function calculateVolumeLiters(pulses: number, calibrationFactor = CALIBRATION_PULSES_PER_LITER): number {
  if (pulses <= 0 || calibrationFactor <= 0) return 0;
  const volume = pulses / calibrationFactor;
  return Number(volume.toFixed(2));
}

/**
 * Computes reservoir percentage remaining given current volume and tank capacity.
 */
export function calculateTankPercentage(currentLiters: number, capacityLiters = 1000): number {
  if (capacityLiters <= 0) return 0;
  const pct = (currentLiters / capacityLiters) * 100;
  return Math.max(0, Math.min(100, Math.round(pct)));
}

/**
 * Evaluates turbine sensor operational state based on flow rate and frequency.
 */
export function evaluateSensorState(flowRateLpm: number, frequencyHz: number): {
  status: 'idle' | 'flowing' | 'peak' | 'abnormal';
  label: string;
  badgeClass: string;
} {
  if (flowRateLpm <= 0.05 || frequencyHz <= 0.3) {
    return {
      status: 'idle',
      label: 'IDLE / ZERO FLOW',
      badgeClass: 'bg-slate-100 text-slate-700 border-slate-200',
    };
  }
  if (flowRateLpm > 25) {
    return {
      status: 'peak',
      label: 'PEAK FLOW (NEAR MAX)',
      badgeClass: 'bg-amber-100 text-amber-800 border-amber-300',
    };
  }
  return {
    status: 'flowing',
    label: 'ACTIVE FLOWING',
    badgeClass: 'bg-emerald-100 text-emerald-800 border-emerald-300',
  };
}
