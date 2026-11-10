import React from 'react';
import {
  LayoutDashboard,
  MapPin,
  Fuel,
  ClipboardList,
  BarChart3,
  Cpu,
  ShieldCheck,
  Radio,
  Lock,
} from 'lucide-react';
import { NavigationSection, UserProfile } from '../types';

interface SidebarProps {
  activeSection: NavigationSection;
  onSelectSection: (section: NavigationSection) => void;
  savedLocationsCount: number;
  onlineDevicesCount: number;
  totalDevicesCount: number;
  currentUser: UserProfile;
}

export const Sidebar: React.FC<SidebarProps> = ({
  activeSection,
  onSelectSection,
  savedLocationsCount,
  onlineDevicesCount,
  totalDevicesCount,
  currentUser,
}) => {
  const isAdmin = currentUser.role === 'admin';

  const navItems = [
    {
      id: 'dashboard' as NavigationSection,
      label: 'Dashboard & Monitor',
      icon: LayoutDashboard,
      badge: 'Live',
      badgeClass: 'bg-blue-600 text-white text-[10px] font-semibold px-2 py-0.5 rounded-full',
      adminAllowed: false,
    },
    {
      id: 'locations' as NavigationSection,
      label: 'Monitoring Locations',
      icon: MapPin,
      badge: `${savedLocationsCount}`,
      badgeClass: 'bg-slate-800 text-slate-300 text-[10px] font-semibold px-2 py-0.5 rounded-full',
      adminAllowed: false,
    },
    {
      id: 'petrol_bunks' as NavigationSection,
      label: 'All-India Petrol Bunks',
      icon: Fuel,
      badge: 'GPS',
      badgeClass: 'bg-slate-800 text-slate-300 text-[10px] font-semibold px-2 py-0.5 rounded-full',
      adminAllowed: false,
    },
    {
      id: 'history' as NavigationSection,
      label: 'Measurements & History',
      icon: ClipboardList,
      badge: null,
      badgeClass: '',
      adminAllowed: false,
    },
    {
      id: 'analytics' as NavigationSection,
      label: 'Analytics & Reports',
      icon: BarChart3,
      badge: null,
      badgeClass: '',
      adminAllowed: false,
    },
    {
      id: 'esp32' as NavigationSection,
      label: 'ESP32 Devices & Wi-Fi',
      icon: Cpu,
      badge: `${onlineDevicesCount}/${totalDevicesCount}`,
      badgeClass: 'bg-slate-800 text-slate-300 text-[10px] font-semibold px-2 py-0.5 rounded-full',
      adminAllowed: true,
    },
    {
      id: 'admin' as NavigationSection,
      label: 'Admin & Privacy Portal',
      icon: ShieldCheck,
      badge: 'Protected',
      badgeClass: 'bg-slate-800 text-slate-300 text-[10px] font-semibold px-2 py-0.5 rounded-full',
      adminAllowed: true,
    },
  ];

  return (
    <aside className="w-64 bg-[#0a1128] text-white flex flex-col shrink-0 select-none border-r border-slate-900 min-h-screen">
      {/* Top Sidebar Brand */}
      <div className="p-4 flex items-center gap-3 border-b border-slate-800/80">
        <div className="w-10 h-10 rounded-lg bg-blue-600 flex items-center justify-center text-white font-bold text-base shadow-inner">
          SF
        </div>
        <div>
          <h2 className="text-sm font-bold tracking-tight text-white uppercase leading-tight">
            SMART FUEL
            <br />
            MANAGEMENT
          </h2>
          <p className="text-[11px] text-slate-400 font-normal">
            Smart Fuel Track • GPS IoT
          </p>
        </div>
      </div>

      {/* Main Console Nav */}
      <div className="flex-1 py-4 px-2">
        <div className="px-3 pb-2 text-[10px] font-bold text-slate-400 uppercase tracking-widest flex items-center justify-between">
          <span>MAIN CONSOLE</span>
          {isAdmin && (
            <span className="text-[9px] text-amber-400 font-semibold bg-amber-950/60 border border-amber-800/80 px-1.5 py-0.5 rounded">
              ADMIN MODE
            </span>
          )}
        </div>

        <nav className="space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeSection === item.id;
            const isRestrictedForAdmin = isAdmin && !item.adminAllowed;

            return (
              <button
                key={item.id}
                onClick={() => onSelectSection(item.id)}
                className={`w-full flex items-center justify-between px-3 py-2.5 rounded-lg text-xs font-medium transition-all ${
                  isActive
                    ? 'bg-[#1d4ed8] text-white shadow-xs'
                    : isRestrictedForAdmin
                    ? 'text-slate-500 hover:text-slate-400 hover:bg-white/5 opacity-60'
                    : 'text-slate-300 hover:text-white hover:bg-white/5'
                }`}
                title={
                  isRestrictedForAdmin
                    ? 'Access Restricted: Admins can only access ESP32 Devices & Wi-Fi'
                    : item.label
                }
              >
                <div className="flex items-center gap-3">
                  <Icon
                    className={`w-4 h-4 ${
                      isActive ? 'text-white' : 'text-slate-400'
                    }`}
                  />
                  <span>{item.label}</span>
                </div>

                <div className="flex items-center gap-1.5">
                  {isRestrictedForAdmin ? (
                    <Lock className="w-3 h-3 text-slate-500" />
                  ) : (
                    item.badge && (
                      <span className={item.badgeClass}>{item.badge}</span>
                    )
                  )}
                </div>
              </button>
            );
          })}
        </nav>
      </div>

      {/* Bottom Sensor Unit Info */}
      <div className="p-3 mx-2 mb-3 rounded-lg bg-slate-900/80 border border-slate-800 flex items-center justify-between text-xs">
        <div className="flex items-center gap-2">
          <Radio className="w-4 h-4 text-emerald-400 animate-pulse" />
          <span className="text-[11px] text-slate-400">Sensor Unit</span>
        </div>
        <span className="font-mono text-xs font-semibold text-slate-200">
          ZJ-S201 (1/2&quot;)
        </span>
      </div>
    </aside>
  );
};
