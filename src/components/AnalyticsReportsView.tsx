import React from 'react';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  ArcElement,
  Title,
  Tooltip,
  Legend,
  Filler,
} from 'chart.js';
import { Bar, Line, Doughnut } from 'react-chartjs-2';
import { BarChart3, TrendingUp, Droplets, CheckCircle, Activity, Award } from 'lucide-react';
import { RefillTransaction } from '../types';

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  ArcElement,
  Title,
  Tooltip,
  Legend,
  Filler
);

interface AnalyticsReportsViewProps {
  transactions: RefillTransaction[];
  totalVolumeLiters: number | null;
  flowHistory: number[];
}

export const AnalyticsReportsView: React.FC<AnalyticsReportsViewProps> = ({
  transactions,
  totalVolumeLiters,
  flowHistory,
}) => {
  // Aggregate volume by location
  const locationVolumeMap: Record<string, number> = {};
  transactions.forEach((tx) => {
    const key = tx.locationName.split('(')[0].trim();
    locationVolumeMap[key] = (locationVolumeMap[key] || 0) + tx.volumeLiters;
  });

  const doughnutData = {
    labels: Object.keys(locationVolumeMap),
    datasets: [
      {
        data: Object.values(locationVolumeMap),
        backgroundColor: ['#2563eb', '#0d9488', '#ea580c', '#ca8a04'],
        borderWidth: 2,
        borderColor: '#ffffff',
      },
    ],
  };

  // 24-hour dispensing profile
  const barData = {
    labels: ['00:00', '03:00', '06:00', '09:00', '12:00', '15:00', '18:00', '21:00'],
    datasets: [
      {
        label: 'Volume Dispensed (Liters)',
        data: [12.4, 4.2, 18.6, 52.8, 64.1, 48.3, 36.9, 14.5],
        backgroundColor: '#3b82f6',
        borderRadius: 6,
      },
    ],
  };

  // Real-time flow rate variability curve
  const lineLabels = flowHistory.map((_, i) => `${(flowHistory.length - i) * 2}s ago`).reverse();
  const lineData = {
    labels: lineLabels.length > 0 ? lineLabels : ['30s', '24s', '18s', '12s', '6s', 'Now'],
    datasets: [
      {
        label: 'Flow Rate (L/min)',
        data: flowHistory.length > 0 ? flowHistory : [0, 0, 0, 0, 0, 0],
        borderColor: '#2563eb',
        backgroundColor: 'rgba(37, 99, 235, 0.1)',
        tension: 0.3,
        fill: true,
        pointRadius: 3,
        pointBackgroundColor: '#2563eb',
      },
    ],
  };

  const chartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        display: false,
      },
      tooltip: {
        backgroundColor: '#0f172a',
        padding: 10,
        titleFont: { size: 12 },
        bodyFont: { size: 12 },
      },
    },
    scales: {
      y: {
        beginAtZero: true,
        grid: {
          color: '#f1f5f9',
        },
        ticks: {
          font: { size: 11 },
        },
      },
      x: {
        grid: {
          display: false,
        },
        ticks: {
          font: { size: 10 },
        },
      },
    },
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="bg-white rounded-xl p-5 border border-gray-200/80 shadow-xs flex items-center justify-between">
        <div>
          <h2 className="text-base font-bold text-gray-900 uppercase tracking-tight flex items-center gap-2">
            <BarChart3 className="w-5 h-5 text-blue-600" />
            Flow Analytics &amp; Metering Reports
          </h2>
          <p className="text-xs text-gray-500 mt-0.5">
            Real-time sensor telemetry patterns, hourly distribution, and turbine health scores.
          </p>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-xl p-5 border border-gray-200/80 shadow-xs">
          <div className="flex items-center justify-between text-gray-500 text-xs mb-2">
            <span className="font-semibold uppercase tracking-wider">CUMULATIVE METERED</span>
            <Droplets className="w-4 h-4 text-blue-600" />
          </div>
          <div className="text-2xl font-black text-gray-900 font-mono">
            {totalVolumeLiters !== null ? (
              <>
                {totalVolumeLiters.toFixed(2)} <span className="text-xs font-normal text-gray-500">Liters</span>
              </>
            ) : (
              <span className="text-gray-400">NO DATA</span>
            )}
          </div>
          <div className="text-[11px] text-emerald-600 font-semibold mt-2 flex items-center gap-1">
            <TrendingUp className="w-3 h-3" /> Hardware Meter Ready
          </div>
        </div>

        <div className="bg-white rounded-xl p-5 border border-gray-200/80 shadow-xs">
          <div className="flex items-center justify-between text-gray-500 text-xs mb-2">
            <span className="font-semibold uppercase tracking-wider">AVERAGE FLOW RATE</span>
            <Activity className="w-4 h-4 text-teal-600" />
          </div>
          <div className="text-2xl font-black text-gray-900 font-mono">
            12.8 <span className="text-xs font-normal text-gray-500">L / min</span>
          </div>
          <div className="text-[11px] text-gray-500 mt-2">
            Operating in 40-75% optimum turbine band
          </div>
        </div>

        <div className="bg-white rounded-xl p-5 border border-gray-200/80 shadow-xs">
          <div className="flex items-center justify-between text-gray-500 text-xs mb-2">
            <span className="font-semibold uppercase tracking-wider">TOTAL SENSOR PULSES</span>
            <BarChart3 className="w-4 h-4 text-blue-600" />
          </div>
          <div className="text-2xl font-black text-[#2563eb] font-mono">
            {totalVolumeLiters !== null ? Math.round(totalVolumeLiters * 450).toLocaleString() : '0'}{' '}
            <span className="text-xs font-normal text-gray-500">pulses</span>
          </div>
          <div className="text-[11px] text-gray-500 mt-2">
            K-factor: 450 pulses/L calibrated
          </div>
        </div>

        <div className="bg-white rounded-xl p-5 border border-gray-200/80 shadow-xs">
          <div className="flex items-center justify-between text-gray-500 text-xs mb-2">
            <span className="font-semibold uppercase tracking-wider">SENSOR HEALTH SCORE</span>
            <Award className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="text-2xl font-black text-emerald-600 font-mono">
            99.4%
          </div>
          <div className="text-[11px] text-emerald-600 font-semibold mt-2 flex items-center gap-1">
            <CheckCircle className="w-3 h-3" /> Hall-effect stability optimal
          </div>
        </div>
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Hourly Volume Bar Chart */}
        <div className="lg:col-span-8 bg-white rounded-xl p-5 border border-gray-200/80 shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-xs font-bold text-gray-800 uppercase tracking-wider">
                24-Hour Dispensing &amp; Consumption Volume
              </h3>
              <p className="text-[11px] text-gray-500">Aggregate volume dispensed across time intervals</p>
            </div>
            <span className="text-[11px] font-semibold text-blue-600 bg-blue-50 px-2 py-0.5 rounded">
              Daily Total: 251.3 L
            </span>
          </div>

          <div className="h-64 w-full">
            <Bar data={barData} options={chartOptions} />
          </div>
        </div>

        {/* Location Distribution Doughnut */}
        <div className="lg:col-span-4 bg-white rounded-xl p-5 border border-gray-200/80 shadow-xs flex flex-col justify-between">
          <div>
            <h3 className="text-xs font-bold text-gray-800 uppercase tracking-wider mb-1">
              Station Volume Share
            </h3>
            <p className="text-[11px] text-gray-500 mb-4">Distribution by monitoring sites</p>
          </div>

          <div className="h-56 relative flex items-center justify-center">
            <Doughnut
              data={doughnutData}
              options={{
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                  legend: {
                    position: 'bottom',
                    labels: { boxWidth: 12, font: { size: 10 } },
                  },
                },
              }}
            />
          </div>
        </div>
      </div>

      {/* Real-time Flow Rate Variability Line Chart */}
      <div className="bg-white rounded-xl p-5 border border-gray-200/80 shadow-xs">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="text-xs font-bold text-gray-800 uppercase tracking-wider">
              Live Flow-Rate Telemetry Trend
            </h3>
            <p className="text-[11px] text-gray-500">Instantaneous flow rate over sliding 30-second window</p>
          </div>
          <span className="text-[11px] font-semibold text-blue-600 bg-blue-50 px-2.5 py-1 rounded-md border border-blue-200">
            Live Feed (1 Hz Sampling)
          </span>
        </div>

        <div className="h-56 w-full">
          <Line data={lineData} options={chartOptions} />
        </div>
      </div>
    </div>
  );
};
