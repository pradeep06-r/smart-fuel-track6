import React, { useState, useMemo } from 'react';
import * as XLSX from 'xlsx';
import {
  ClipboardList,
  Download,
  Search,
  Filter,
  FileSpreadsheet,
  Plus,
  Calendar,
  CheckCircle2,
  Clock,
  Wifi,
  Radio,
} from 'lucide-react';
import {
  RefillTransaction,
  MonitoringLocation,
  Device,
  MeasurementRecord,
} from '../types';
interface MeasurementsHistoryViewProps {
  transactions: RefillTransaction[];
  measurements: MeasurementRecord[];
  locations: MonitoringLocation[];
  devices: Device[];
  onAddTransaction: (tx: RefillTransaction) => void;
  currentUser: { name: string; role: string };
}

export const MeasurementsHistoryView: React.FC<MeasurementsHistoryViewProps> = ({
  transactions,
  measurements,
  locations,
  devices,
  onAddTransaction,
  currentUser,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedLocation, setSelectedLocation] = useState('All');
  const [showLogModal, setShowLogModal] = useState(false);

  // New transaction form state
  const [newVolume, setNewVolume] = useState('45.0');
  const [newDevice, setNewDevice] = useState(devices[0]?.deviceId || 'ESP32-WATER-01');
  const [newLocation, setNewLocation] = useState(locations[0]?.locationId || 'LOC-HYD-01');
  const [newNotes, setNewNotes] = useState('Field dispensing audit session');

  const filteredTransactions = useMemo(() => {
    return transactions.filter((tx) => {
      if (selectedLocation !== 'All' && tx.locationId !== selectedLocation) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchId = tx.transactionId.toLowerCase().includes(q);
        const matchLoc = tx.locationName.toLowerCase().includes(q);
        const matchOp = tx.operator.toLowerCase().includes(q);
        const matchDev = tx.deviceName.toLowerCase().includes(q);
        if (!matchId && !matchLoc && !matchOp && !matchDev) return false;
      }
      return true;
    });
  }, [transactions, selectedLocation, searchQuery]);


  // Export actual ESP32 sensor measurements to Excel
  const handleExportExcel = () => {
    if (measurements.length === 0) {
      alert('No ESP32 sensor measurements available to export.');
      return;
    }

    const exportData = measurements.map((item) => ({
      'Measurement ID': item.measurementId,
      'Device ID': item.deviceId,
      'Date & Time': new Date(item.timestamp).toLocaleString(),
      'Flow Rate (L/min)': item.flowRateLpm ?? '',
      'Total Volume (L)': item.totalVolumeLiters ?? '',
      'Pulse Count': item.pulseCount,
      'Frequency (Hz)': item.frequencyHz ?? '',
      'Wi-Fi Signal (dBm)': item.rssiDbm ?? '',
      'Real Hardware': item.isRealHardware ? 'Yes' : 'No',
    }));

    const worksheet = XLSX.utils.json_to_sheet(exportData);
    const workbook = XLSX.utils.book_new();

    XLSX.utils.book_append_sheet(
      workbook,
      worksheet,
      'ESP32 Measurements'
    );

    XLSX.writeFile(
      workbook,
      `SmartFuelTrack_ESP32_Measurements_${new Date().toISOString().slice(0, 10)}.xlsx`
    );
  };

  // Export actual ESP32 sensor measurements to CSV
  const handleExportCsv = () => {
    if (measurements.length === 0) {
      alert('No ESP32 sensor measurements available to export.');
      return;
    }

    const headers = [
      'Measurement ID',
      'Device ID',
      'Date & Time',
      'Flow Rate (L/min)',
      'Total Volume (L)',
      'Pulse Count',
      'Frequency (Hz)',
      'Wi-Fi Signal (dBm)',
      'Real Hardware',
    ];

    const escapeCsv = (value: string | number | boolean) =>
      `"${String(value).replace(/"/g, '""')}"`;

    const rows = measurements.map((item) => [
      item.measurementId,
      item.deviceId,
      new Date(item.timestamp).toLocaleString(),
      item.flowRateLpm ?? '',
      item.totalVolumeLiters ?? '',
      item.pulseCount,
      item.frequencyHz ?? '',
      item.rssiDbm ?? '',
      item.isRealHardware ? 'Yes' : 'No',
    ]);

    const csvContent = [
      headers,
      ...rows,
    ]
      .map((row) => row.map(escapeCsv).join(','))
      .join('\r\n');

    const blob = new Blob(
      ['\uFEFF' + csvContent],
      { type: 'text/csv;charset=utf-8;' }
    );

    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');

    link.href = url;
    link.download = `SmartFuelTrack_ESP32_Measurements_${new Date().toISOString().slice(0, 10)}.csv`;

    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    URL.revokeObjectURL(url);
  };

  const handleCreateBatch = (e: React.FormEvent) => {
    e.preventDefault();
    const volume = parseFloat(newVolume) || 10;
    const targetLoc = locations.find((l) => l.locationId === newLocation) || locations[0];
    const targetDev = devices.find((d) => d.deviceId === newDevice) || devices[0];

    const newTx: RefillTransaction = {
      transactionId: `TX-${Date.now().toString().slice(-8)}`,
      deviceId: targetDev.deviceId,
      deviceName: targetDev.name,
      locationId: targetLoc.locationId,
      locationName: targetLoc.name,
      city: targetLoc.city,
      district: targetLoc.district,
      state: targetLoc.state,
      country: 'India',
      latitude: targetLoc.latitude,
      longitude: targetLoc.longitude,
      startTime: new Date(Date.now() - 180000).toISOString(),
      endTime: new Date().toISOString(),
      volumeLiters: Number(volume.toFixed(2)),
      avgFlowRateLpm: 12.8,
      maxFlowRateLpm: 16.5,
      pulseCount: Math.round(volume * 450),
      communicationMethod: 'Wi-Fi',
      sensorStatus: 'Normal (GPIO 27)',
      operator: currentUser.name,
      notes: newNotes,
      status: 'completed',
    };

    onAddTransaction(newTx);
    setShowLogModal(false);
  };

  return (
    <div className="space-y-5">
      {/* View Header */}
      <div className="bg-white rounded-xl p-5 border border-gray-200/80 shadow-xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-base font-bold text-gray-900 uppercase tracking-tight flex items-center gap-2">
            <ClipboardList className="w-5 h-5 text-blue-600" />
            Measurements &amp; Refill History
          </h2>
          <p className="text-xs text-gray-500 mt-0.5">
            Historical audit log of all liquid dispensed, turbine sensor pulse metrics, and operator session details.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            onClick={() => setShowLogModal(true)}
            className="flex items-center gap-1.5 px-3 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-semibold shadow-xs transition-colors"
          >
            <Plus className="w-4 h-4" />
            Record Batch
          </button>

          <button
            onClick={handleExportExcel}
            className="flex items-center gap-1.5 px-3 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-semibold shadow-xs transition-colors"
            title="Download formatted Excel spreadsheet"
          >
            <FileSpreadsheet className="w-4 h-4" />
            Export Excel
          </button>

          <button
            onClick={handleExportCsv}
            className="flex items-center gap-1.5 px-3 py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 border border-gray-300 rounded-lg text-xs font-semibold transition-colors"
            title="Download CSV file"
          >
            <Download className="w-4 h-4" />
            CSV
          </button>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white rounded-xl p-4 border border-gray-200/80 shadow-xs flex flex-col sm:flex-row items-center justify-between gap-3 text-xs">
        <div className="relative w-full sm:w-80">
          <input
            type="text"
            placeholder="Search transaction ID, operator, location..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full border border-gray-300 rounded-lg pl-8 pr-3 py-2 text-xs focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
          />
          <Search className="w-4 h-4 text-gray-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto">
          <span className="text-gray-500 font-medium">Filter Location:</span>
          <select
            value={selectedLocation}
            onChange={(e) => setSelectedLocation(e.target.value)}
            className="border border-gray-300 rounded-lg px-3 py-1.5 bg-white text-xs font-medium text-gray-700 focus:outline-hidden"
          >
            <option value="All">All Locations</option>
            {locations.map((loc) => (
              <option key={loc.locationId} value={loc.locationId}>
                {loc.name}
              </option>
            ))}
          </select>
        </div>
      </div>
      {/* Actual ESP32 Sensor Measurements */}
<div className="bg-white rounded-xl border border-gray-200/80 shadow-xs overflow-hidden">
  <div className="p-4 border-b border-gray-200 flex items-center justify-between">
    <div>
      <h3 className="text-sm font-bold text-gray-900">
        Actual ESP32 Sensor Measurements
      </h3>
      <p className="text-xs text-gray-500 mt-1">
        Real readings received from physical ESP32 hardware
      </p>
    </div>
    <span className="bg-blue-50 text-blue-700 px-3 py-1 rounded-full text-xs font-bold">
      {measurements.length} Records
    </span>
  </div>

  <div className="overflow-x-auto">
    <table className="w-full text-left text-xs text-gray-700">
      <thead className="bg-gray-50 text-gray-600 uppercase font-bold">
        <tr>
          <th className="px-4 py-3">Device ID</th>
          <th className="px-4 py-3">Flow Rate</th>
          <th className="px-4 py-3">Total Volume</th>
          <th className="px-4 py-3">Pulse Count</th>
          <th className="px-4 py-3">Frequency</th>
          <th className="px-4 py-3">Wi-Fi RSSI</th>
          <th className="px-4 py-3">Timestamp</th>
          <th className="px-4 py-3">Source</th>
        </tr>
      </thead>

      <tbody className="divide-y divide-gray-100">
        {measurements.length === 0 ? (
          <tr>
            <td colSpan={8} className="px-4 py-8 text-center text-gray-400">
              No ESP32 measurements available.
            </td>
          </tr>
        ) : (
          measurements.map((item) => (
            <tr
              key={item.measurementId}
              className="hover:bg-gray-50"
            >
              <td className="px-4 py-3 font-mono font-semibold">
                {item.deviceId}
              </td>
              <td className="px-4 py-3 font-mono">
                {item.flowRateLpm ?? '--'} L/min
              </td>
              <td className="px-4 py-3 font-mono font-bold text-blue-700">
                {item.totalVolumeLiters?.toFixed(3) ?? '--'} L
              </td>
              <td className="px-4 py-3 font-mono">
                {item.pulseCount.toLocaleString()}
              </td>
              <td className="px-4 py-3 font-mono">
                {item.frequencyHz ?? '--'} Hz
              </td>
              <td className="px-4 py-3 font-mono">
                {item.rssiDbm ?? '--'} dBm
              </td>
              <td className="px-4 py-3 text-gray-500">
                {new Date(item.timestamp).toLocaleString()}
              </td>
              <td className="px-4 py-3">
                <span className="text-emerald-700 bg-emerald-50 px-2 py-1 rounded">
                  {item.isRealHardware ? 'Real Hardware' : 'Other'}
                </span>
              </td>
            </tr>
          ))
        )}
      </tbody>
    </table>
  </div>
</div>

      {/* Transactions Table */}
      <div className="bg-white rounded-xl border border-gray-200/80 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-gray-700">
            <thead className="bg-gray-50 border-b border-gray-200 text-[11px] font-bold text-gray-600 uppercase tracking-wider">
              <tr>
                <th className="px-4 py-3">Transaction ID</th>
                <th className="px-4 py-3">Monitoring Site</th>
                <th className="px-4 py-3">Hardware Node</th>
                <th className="px-4 py-3">Volume Dispensed</th>
                <th className="px-4 py-3">Avg / Peak Flow</th>
                <th className="px-4 py-3">Pulse Count</th>
                <th className="px-4 py-3">Comm Protocol</th>
                <th className="px-4 py-3">Operator</th>
                <th className="px-4 py-3">Timestamp</th>
                <th className="px-4 py-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 font-medium">
              {filteredTransactions.length === 0 ? (
                <tr>
                  <td colSpan={10} className="px-4 py-8 text-center text-gray-400">
                    No transactions found matching the filter criteria.
                  </td>
                </tr>
              ) : (
                filteredTransactions.map((tx) => (
                  <tr key={tx.transactionId} className="hover:bg-gray-50/70 transition-colors">
                    <td className="px-4 py-3 font-mono font-bold text-blue-700">
                      {tx.transactionId}
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-semibold text-gray-900">{tx.locationName}</div>
                      <div className="text-[10px] text-gray-400 font-mono">
                        {tx.city}, {tx.state}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="text-gray-800">{tx.deviceName}</div>
                      <div className="text-[10px] text-gray-400 font-mono">{tx.deviceId}</div>
                    </td>
                    <td className="px-4 py-3">
                      <span className="font-mono font-bold text-gray-900 text-sm">
                        {tx.volumeLiters.toFixed(2)}
                      </span>
                      <span className="text-gray-500 text-[11px] ml-1">L</span>
                    </td>
                    <td className="px-4 py-3 font-mono text-[11px]">
                      <div>Avg: {tx.avgFlowRateLpm.toFixed(1)} L/m</div>
                      <div className="text-gray-400">Peak: {tx.maxFlowRateLpm.toFixed(1)} L/m</div>
                    </td>
                    <td className="px-4 py-3 font-mono text-gray-600">
                      {tx.pulseCount.toLocaleString()} p
                    </td>
                    <td className="px-4 py-3">
                      <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-gray-700 bg-gray-100 px-2 py-0.5 rounded-md">
                        {tx.communicationMethod === 'Wi-Fi' && <Wifi className="w-3 h-3 text-blue-600" />}
                        {tx.communicationMethod === 'Bluetooth' && <Radio className="w-3 h-3 text-blue-600" />}
                        {tx.communicationMethod}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-gray-700 text-[11px]">
                      {tx.operator}
                    </td>
                    <td className="px-4 py-3 text-gray-500 font-mono text-[11px]">
                      {new Date(tx.endTime).toLocaleString([], {
                        month: 'short',
                        day: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </td>
                    <td className="px-4 py-3">
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold uppercase bg-emerald-100 text-emerald-800">
                        <CheckCircle2 className="w-3 h-3" />
                        {tx.status}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Record Batch Modal */}
      {showLogModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs">
          <div className="bg-white rounded-xl shadow-xl border border-gray-200 max-w-md w-full p-6">
            <h3 className="text-sm font-bold text-gray-900 uppercase tracking-tight mb-4 flex items-center gap-2">
              <Plus className="w-4 h-4 text-blue-600" />
              Record Refill Dispense Batch
            </h3>

            <form onSubmit={handleCreateBatch} className="space-y-3.5 text-xs">
              <div>
                <label className="block font-semibold text-gray-700 mb-1">
                  Monitoring Site
                </label>
                <select
                  value={newLocation}
                  onChange={(e) => setNewLocation(e.target.value)}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 text-xs focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
                >
                  {locations.map((loc) => (
                    <option key={loc.locationId} value={loc.locationId}>
                      {loc.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-semibold text-gray-700 mb-1">
                  Dispensing Device
                </label>
                <select
                  value={newDevice}
                  onChange={(e) => setNewDevice(e.target.value)}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 text-xs focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
                >
                  {devices.map((d) => (
                    <option key={d.deviceId} value={d.deviceId}>
                      {d.name} ({d.deviceId})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-semibold text-gray-700 mb-1">
                  Volume Dispensed (Liters) *
                </label>
                <input
                  type="number"
                  step="0.01"
                  required
                  value={newVolume}
                  onChange={(e) => setNewVolume(e.target.value)}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 font-mono text-xs focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
                />
                <span className="text-[11px] text-gray-400 mt-1 block">
                  Calculated pulses: ~{Math.round((parseFloat(newVolume) || 0) * 450)} pulses
                </span>
              </div>

              <div>
                <label className="block font-semibold text-gray-700 mb-1">
                  Batch Notes
                </label>
                <textarea
                  rows={2}
                  value={newNotes}
                  onChange={(e) => setNewNotes(e.target.value)}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 text-xs focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-gray-100">
                <button
                  type="button"
                  onClick={() => setShowLogModal(false)}
                  className="px-4 py-2 border border-gray-200 text-gray-700 rounded-lg hover:bg-gray-100 text-xs font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 text-xs font-semibold"
                >
                  Log Dispense
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
