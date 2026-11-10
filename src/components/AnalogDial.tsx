import React from 'react';
import { evaluateSensorState } from '../utils/flowCalculations';

interface AnalogDialProps {
  flowRateLpm: number | null;
  frequencyHz: number | null;
  isOnline: boolean;
}

export const AnalogDial: React.FC<AnalogDialProps> = ({ flowRateLpm, frequencyHz, isOnline }) => {
  const maxFlow = 30;
  const hasReading = flowRateLpm !== null && Number.isFinite(flowRateLpm);
  const clampedFlow = hasReading ? Math.max(0, Math.min(maxFlow, flowRateLpm)) : 0;

  // Map 0 -> -180 deg (pointing left), 15 -> -90 deg (pointing up), 30 -> 0 deg (pointing right)
  const angle = hasReading ? -180 + (clampedFlow / maxFlow) * 180 : -180;

  const sensorState = hasReading
    ? evaluateSensorState(clampedFlow, frequencyHz || 0)
    : {
        status: 'idle' as const,
        label: isOnline ? 'AWAITING FLOW' : 'OFFLINE / NO DATA',
        badgeClass: 'bg-slate-100 text-slate-700 border-slate-200',
      };

  const cx = 150;
  const cy = 135;

  return (
    <div className="bg-white rounded-xl p-5 border border-gray-200/80 shadow-xs flex flex-col justify-between h-full">
      {/* Card Header */}
      <div className="flex items-center justify-between border-b border-gray-100 pb-3 mb-2">
        <h3 className="text-xs font-bold text-gray-800 tracking-wider uppercase">
          ANALOG FLOW METER DIAL
        </h3>
        <span className="text-xs font-mono text-gray-500">0 - 30 L/min range</span>
      </div>

      {/* SVG Analog Gauge */}
      <div className="flex flex-col items-center justify-center py-2 relative">
        <svg viewBox="0 0 300 170" className="w-full max-w-[280px] overflow-visible">
          {/* Background Arc */}
          <path
            d="M 55 135 A 95 95 0 0 1 245 135"
            fill="none"
            stroke="#e2e8f0"
            strokeWidth="20"
            strokeLinecap="round"
          />

          {/* Active Flow Colored Progress Arc */}
          {hasReading && clampedFlow > 0 && (
            <path
              d="M 55 135 A 95 95 0 0 1 245 135"
              fill="none"
              stroke="#2563eb"
              strokeWidth="20"
              strokeLinecap="round"
              strokeDasharray={298}
              strokeDashoffset={298 - (clampedFlow / maxFlow) * 298}
              className="transition-all duration-300 ease-out"
            />
          )}

          {/* Scale Numbers */}
          <text x="45" y="148" textAnchor="middle" className="text-[12px] font-bold fill-gray-500 font-mono">
            0
          </text>
          <text x="150" y="32" textAnchor="middle" className="text-[12px] font-bold fill-gray-500 font-mono">
            15
          </text>
          <text x="255" y="148" textAnchor="middle" className="text-[12px] font-bold fill-gray-500 font-mono">
            30
          </text>

          {/* Tick marks around the arc */}
          {[0, 5, 10, 15, 20, 25, 30].map((val) => {
            const tickAngle = (-180 + (val / maxFlow) * 180) * (Math.PI / 180);
            const x1 = cx + 80 * Math.cos(tickAngle);
            const y1 = cy + 80 * Math.sin(tickAngle);
            const x2 = cx + 88 * Math.cos(tickAngle);
            const y2 = cy + 88 * Math.sin(tickAngle);
            return (
              <line
                key={val}
                x1={x1}
                y1={y1}
                x2={x2}
                y2={y2}
                stroke="#94a3b8"
                strokeWidth={val % 15 === 0 ? "2.5" : "1.5"}
              />
            );
          })}

          {/* Needle with pivot */}
          <g
            style={{
              transform: `rotate(${angle}deg)`,
              transformOrigin: `${cx}px ${cy}px`,
              transition: 'transform 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
            }}
          >
            <line
              x1={cx}
              y1={cy}
              x2={cx + 85}
              y2={cy}
              stroke="#0f172a"
              strokeWidth="4"
              strokeLinecap="round"
            />
            <polygon
              points={`${cx + 82},${cy - 4} ${cx + 94},${cy} ${cx + 82},${cy + 4}`}
              fill="#0f172a"
            />
          </g>

          {/* Pivot Circle */}
          <circle cx={cx} cy={cy} r="6" fill="#0f172a" />
          <circle cx={cx} cy={cy} r="2.5" fill="#38bdf8" />

          {/* Center Digital Readout cleanly spaced above pivot */}
          <text
            x={cx}
            y={cy - 14}
            textAnchor="middle"
            className="text-[20px] font-black fill-gray-900 font-mono tracking-tight"
          >
            {hasReading ? clampedFlow.toFixed(2) : 'NO DATA'}
          </text>
          <text
            x={cx}
            y={cy + 20}
            textAnchor="middle"
            className="text-[10px] font-bold fill-gray-500 uppercase tracking-widest"
          >
            LITERS / MIN
          </text>
        </svg>

        {/* Dual status pill tags */}
        <div className="grid grid-cols-2 gap-3 w-full mt-2">
          <div className="bg-gray-50 border border-gray-200/80 rounded-md py-2 px-3 text-center">
            <span className="text-[11px] font-bold text-gray-700 tracking-wider">
              {sensorState.label}
            </span>
          </div>

          <div className="bg-gray-50 border border-gray-200/80 rounded-md py-2 px-3 text-center font-mono">
            <span className="text-[11px] font-semibold text-gray-700">
              {hasReading && frequencyHz !== null ? `${frequencyHz.toFixed(1)} Hz (pulses/s)` : '0.0 Hz (pulses/s)'}
            </span>
          </div>
        </div>
      </div>

      {/* Bottom Turbine Constant Formula Box */}
      <div className="mt-4 pt-3 border-t border-gray-100 flex items-center justify-between text-xs text-gray-600 bg-gray-50/70 rounded-md px-3 py-2">
        <span className="text-[11px] text-gray-500">Turbine Formula:</span>
        <span className="font-mono font-semibold text-gray-800">
          F = 7.5 &times; Q
        </span>
      </div>
    </div>
  );
};
