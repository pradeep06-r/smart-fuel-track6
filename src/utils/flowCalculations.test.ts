import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateFlowRateLpm,
  calculateFrequencyHz,
  calculateVolumeLiters,
  calculateTankPercentage,
  evaluateSensorState,
  TURBINE_CONSTANT_K,
} from './flowCalculations';
import { calculateHaversineDistanceKm, formatCoordinates } from './geoUtils';

test('calculateFlowRateLpm computes accurate Q = F / 7.5', () => {
  // At 75 Hz, flow rate should be 10.0 L/min
  assert.equal(calculateFlowRateLpm(75), 10.0);
  // At 0 Hz, flow rate should be 0
  assert.equal(calculateFlowRateLpm(0), 0);
  // At negative or NaN, returns 0
  assert.equal(calculateFlowRateLpm(-5), 0);
  // At 225 Hz, flow rate should be 30.0 L/min (max)
  assert.equal(calculateFlowRateLpm(225), 30.0);
});

test('calculateFrequencyHz computes frequency correctly from delta window', () => {
  // 75 pulses in 1000 ms = 75 Hz
  assert.equal(calculateFrequencyHz(75, 1000), 75.0);
  // 15 pulses in 200 ms = 75 Hz
  assert.equal(calculateFrequencyHz(15, 200), 75.0);
  // 0 pulses = 0 Hz
  assert.equal(calculateFrequencyHz(0, 1000), 0);
});

test('calculateVolumeLiters converts pulses to Liters at 450 pulses/L', () => {
  // 450 pulses = 1.00 Liter
  assert.equal(calculateVolumeLiters(450), 1.0);
  // 900 pulses = 2.00 Liters
  assert.equal(calculateVolumeLiters(900), 2.0);
  // 872 pulses (from screenshot) = ~1.94 L
  assert.equal(calculateVolumeLiters(872), 1.94);
});

test('calculateTankPercentage calculates reservoir level', () => {
  assert.equal(calculateTankPercentage(860, 1000), 86);
  assert.equal(calculateTankPercentage(1000, 1000), 100);
  assert.equal(calculateTankPercentage(0, 1000), 0);
});

test('evaluateSensorState provides proper status labels', () => {
  assert.equal(evaluateSensorState(0, 0).status, 'idle');
  assert.equal(evaluateSensorState(12.5, 93.75).status, 'flowing');
  assert.equal(evaluateSensorState(28, 210).status, 'peak');
});

test('calculateHaversineDistanceKm calculates real distance between Hyderabad coordinates', () => {
  // Distance from Hyderabad station (17.38504, 78.48667) to Secunderabad (~17.4399, 78.4983) is approx 6.2 km
  const dist = calculateHaversineDistanceKm(17.38504, 78.48667, 17.4399, 78.4983);
  assert.ok(dist > 5 && dist < 8, `Expected distance ~6.2km, got ${dist}`);
  assert.equal(calculateHaversineDistanceKm(17.38504, 78.48667, 17.38504, 78.48667), 0);
});

test('formatCoordinates formats to 5 decimals', () => {
  assert.equal(formatCoordinates(17.385041, 78.486672), '17.38504, 78.48667');
});
