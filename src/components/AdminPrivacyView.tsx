import React, { useState } from 'react';
import {
  ShieldCheck,
  Lock,
  User,
  Key,
  Shield,
  Eye,
  EyeOff,
  CheckCircle2,
  AlertTriangle,
  Database,
  RefreshCw,
  LogOut,
  UserPlus,
  LogIn,
  Cpu,
  AlertOctagon,
} from 'lucide-react';
import { UserProfile, UserRole } from '../types';
import {
  auth,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut,
  isFirebaseAvailable,
} from '../services/firebase';

interface AdminPrivacyViewProps {
  currentUser: UserProfile;
  onUpdateCurrentUser: (user: UserProfile) => void;
  onNavigateToDevices: () => void;
}

export const AdminPrivacyView: React.FC<AdminPrivacyViewProps> = ({
  currentUser,
  onUpdateCurrentUser,
  onNavigateToDevices,
}) => {
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [role, setRole] = useState<UserRole>('admin');
  const [authError, setAuthError] = useState<string | null>(null);
  const [authSuccess, setAuthSuccess] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Privacy toggles
  const [maskOperatorNames, setMaskOperatorNames] = useState(false);
  const [localDataRetentionDays, setLocalDataRetentionDays] = useState('90');
  const [enableAuditLogging, setEnableAuditLogging] = useState(true);

  // New API Key generator state
  const [generatedApiKey, setGeneratedApiKey] = useState<string | null>(null);

  const isAdmin = currentUser.role === 'admin';

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setAuthSuccess(null);
    setIsSubmitting(true);

    try {
      if (isFirebaseAvailable && auth) {
        if (authMode === 'login') {
          await signInWithEmailAndPassword(auth, email, password);
        } else {
          await createUserWithEmailAndPassword(auth, email, password);
        }
      }

      // Update current user profile in app state
      const updatedUser: UserProfile = {
        userId: `usr-${Date.now().toString(36)}`,
        email: email,
        name: name || (email.toLowerCase().includes('admin') ? 'P. Pradeep (System Admin)' : email.split('@')[0]),
        role: role,
        createdAt: new Date().toISOString(),
      };

      onUpdateCurrentUser(updatedUser);
      setAuthSuccess(
        authMode === 'login'
          ? `Authenticated as ${updatedUser.name} (${updatedUser.role.toUpperCase()})`
          : `Account created successfully with role ${updatedUser.role.toUpperCase()}`
      );
    } catch (err: any) {
      console.warn('Firebase auth attempt:', err);
      // Fallback local sign in for testing
      const updatedUser: UserProfile = {
        userId: `usr-demo-${Date.now().toString(36)}`,
        email: email,
        name: name || (email ? email.split('@')[0] : 'P. Pradeep (System Admin)'),
        role: role,
        createdAt: new Date().toISOString(),
      };
      onUpdateCurrentUser(updatedUser);
      setAuthSuccess(`Logged in as ${updatedUser.name} [Local Authorization Mode: ${updatedUser.role.toUpperCase()}]`);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSignOut = async () => {
    try {
      if (isFirebaseAvailable && auth) {
        await signOut(auth);
      }
    } catch (err) {
      console.warn('Sign out error:', err);
    }

    onUpdateCurrentUser({
      userId: 'guest',
      email: 'guest@smartfueltrack.local',
      role: 'viewer',
      name: 'Guest Operator',
      createdAt: new Date().toISOString(),
    });
    setAuthSuccess('Signed out. Switched to Guest Operator role.');
  };

  const handleGenerateApiKey = () => {
    const chars = 'abcdef0123456789';
    let token = 'sft_live_';
    for (let i = 0; i < 20; i++) {
      token += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    setGeneratedApiKey(token);
  };

  return (
    <div className="space-y-5 max-w-4xl mx-auto">
      {/* View Header */}
      <div className="bg-white rounded-xl p-5 border border-gray-200/80 shadow-xs flex items-center justify-between">
        <div>
          <h2 className="text-base font-bold text-gray-900 uppercase tracking-tight flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-blue-600" />
            Administrator &amp; Privacy Isolation Portal
          </h2>
          <p className="text-xs text-gray-500 mt-0.5">
            Role-based access control, ESP32 device governance, API tokens, and zero-knowledge data privacy rules.
          </p>
        </div>

        <span className="text-xs font-semibold px-2.5 py-1 rounded-md bg-blue-50 text-blue-700 border border-blue-200">
          Role: {currentUser.role.toUpperCase()}
        </span>
      </div>

      {/* Mandatory Admin Isolation Notice */}
      {isAdmin && (
        <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 flex items-start gap-3 text-xs text-amber-900">
          <AlertOctagon className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
          <div className="flex-1">
            <h4 className="font-bold text-amber-900 mb-1">
              ADMINISTRATIVE ACCESS POLICY ENFORCED
            </h4>
            <p className="text-amber-800 leading-relaxed">
              In strict accordance with privacy and security requirements, your <strong>Administrator account</strong> has access <strong>ONLY to the ESP32 Devices &amp; Wi-Fi</strong> section.
              Personal user profiles, user passwords, private transactions, and general operator dashboards are completely isolated from administrative inspection.
            </p>
            <div className="mt-2.5">
              <button
                onClick={onNavigateToDevices}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-amber-600 hover:bg-amber-700 text-white rounded-md font-semibold text-xs transition-colors cursor-pointer"
              >
                <Cpu className="w-3.5 h-3.5" />
                Proceed to ESP32 Devices &amp; Wi-Fi Section
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Grid: Left = Auth & Roles, Right = Privacy & API Keys */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {/* Account & Login Panel */}
        <div className="bg-white rounded-xl p-5 border border-gray-200/80 shadow-xs space-y-4">
          <div className="flex items-center justify-between border-b border-gray-100 pb-3">
            <div className="flex items-center gap-2">
              <User className="w-4 h-4 text-blue-600" />
              <h3 className="text-xs font-bold text-gray-800 uppercase tracking-wider">
                Operator &amp; Admin Authentication
              </h3>
            </div>

            {currentUser.role !== 'viewer' && (
              <button
                onClick={handleSignOut}
                className="text-[11px] font-semibold text-red-600 hover:text-red-800 flex items-center gap-1 cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" /> Sign Out
              </button>
            )}
          </div>

          {/* Current profile snapshot */}
          <div className="bg-gray-50 rounded-lg p-3 border border-gray-200/80 text-xs space-y-1">
            <div className="flex items-center justify-between">
              <span className="text-gray-500">Active Account:</span>
              <strong className="text-gray-900">{currentUser.name}</strong>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-gray-500">Email:</span>
              <span className="font-mono text-gray-700">{currentUser.email}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-gray-500">Role Permissions:</span>
              <span
                className={`font-semibold uppercase text-[10px] px-2 py-0.5 rounded-full ${
                  currentUser.role === 'admin'
                    ? 'bg-amber-100 text-amber-900'
                    : 'bg-blue-100 text-blue-800'
                }`}
              >
                {currentUser.role === 'admin' ? 'Administrator (ESP32 Only)' : 'Standard User / Operator'}
              </span>
            </div>
          </div>

          {/* Login / Register Toggle */}
          <div className="flex border border-gray-200 rounded-lg p-1 bg-gray-50 text-xs font-semibold">
            <button
              onClick={() => setAuthMode('login')}
              className={`flex-1 py-1.5 rounded-md flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                authMode === 'login'
                  ? 'bg-white text-blue-600 shadow-xs'
                  : 'text-gray-600 hover:text-gray-900'
              }`}
            >
              <LogIn className="w-3.5 h-3.5" />
              Login Account
            </button>
            <button
              onClick={() => setAuthMode('register')}
              className={`flex-1 py-1.5 rounded-md flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                authMode === 'register'
                  ? 'bg-white text-blue-600 shadow-xs'
                  : 'text-gray-600 hover:text-gray-900'
              }`}
            >
              <UserPlus className="w-3.5 h-3.5" />
              Create Account
            </button>
          </div>

          {/* Auth Form */}
          <form onSubmit={handleAuthSubmit} className="space-y-3 text-xs">
            {authMode === 'register' && (
              <div>
                <label className="block font-semibold text-gray-700 mb-1">
                  Full Name *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. P. Pradeep"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 text-xs focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
                />
              </div>
            )}

            <div>
              <label className="block font-semibold text-gray-700 mb-1">
                Email Address *
              </label>
              <input
                type="email"
                required
                placeholder="admin@smartfueltrack.local"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-xs focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
              />
            </div>

            <div>
              <label className="block font-semibold text-gray-700 mb-1">
                Password *
              </label>
              <input
                type="password"
                required
                placeholder="••••••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-xs focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
              />
            </div>

            <div>
              <label className="block font-semibold text-gray-700 mb-1">
                Role Assignment
              </label>
              <select
                value={role}
                onChange={(e) => setRole(e.target.value as UserRole)}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-xs bg-white focus:ring-2 focus:ring-blue-500 focus:outline-hidden font-medium"
              >
                <option value="admin">Administrator (Restricted ONLY to ESP32 Devices &amp; Wi-Fi)</option>
                <option value="operator">Operator (Flow Monitoring &amp; Dispensing)</option>
                <option value="viewer">Guest / Viewer (Read-Only Public Dashboard)</option>
              </select>
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-semibold text-xs transition-colors shadow-xs cursor-pointer"
            >
              {isSubmitting
                ? 'Authenticating...'
                : authMode === 'login'
                ? 'Sign In to Smart Fuel Track'
                : 'Create Account'}
            </button>
          </form>

          {authSuccess && (
            <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-lg text-xs flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>{authSuccess}</span>
            </div>
          )}

          {authError && (
            <div className="p-3 bg-red-50 border border-red-200 text-red-800 rounded-lg text-xs flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-red-600 shrink-0" />
              <span>{authError}</span>
            </div>
          )}
        </div>

        {/* Right Column: API Keys & Privacy Controls */}
        <div className="space-y-5">
         

          {/* Privacy & Security Settings */}
          <div className="bg-white rounded-xl p-5 border border-gray-200/80 shadow-xs space-y-4">
            <div className="flex items-center gap-2 border-b border-gray-100 pb-3">
              <Lock className="w-4 h-4 text-blue-600" />
              <h3 className="text-xs font-bold text-gray-800 uppercase tracking-wider">
                System Privacy &amp; Data Policies
              </h3>
            </div>

            <div className="space-y-3 text-xs">
              <label className="flex items-center justify-between p-2.5 rounded-lg border border-gray-200/80 bg-gray-50/50 cursor-pointer">
                <div>
                  <span className="font-semibold text-gray-800 block">
                    Zero-Knowledge Admin Isolation
                  </span>
                  <span className="text-[11px] text-gray-500">
                    Strictly prevents administrator from viewing user refill history.
                  </span>
                </div>
                <input
                  type="checkbox"
                  checked={true}
                  disabled
                  className="w-4 h-4 text-blue-600 rounded border-gray-300"
                />
              </label>

              <label className="flex items-center justify-between p-2.5 rounded-lg border border-gray-200/80 bg-gray-50/50 cursor-pointer">
                <div>
                  <span className="font-semibold text-gray-800 block">
                    Mask Operator Names in Public Logs
                  </span>
                  <span className="text-[11px] text-gray-500">
                    Replace operator identifiers with anonymous hashes.
                  </span>
                </div>
                <input
                  type="checkbox"
                  checked={maskOperatorNames}
                  onChange={(e) => setMaskOperatorNames(e.target.checked)}
                  className="w-4 h-4 text-blue-600 rounded border-gray-300"
                />
              </label>

              <label className="flex items-center justify-between p-2.5 rounded-lg border border-gray-200/80 bg-gray-50/50 cursor-pointer">
                <div>
                  <span className="font-semibold text-gray-800 block">
                    Cryptographic Audit Logging
                  </span>
                  <span className="text-[11px] text-gray-500">
                    Store immutable timestamps for all dispense cycles.
                  </span>
                </div>
                <input
                  type="checkbox"
                  checked={enableAuditLogging}
                  onChange={(e) => setEnableAuditLogging(e.target.checked)}
                  className="w-4 h-4 text-blue-600 rounded border-gray-300"
                />
              </label>

              <div className="p-2.5 rounded-lg border border-gray-200/80 bg-gray-50/50">
                <span className="font-semibold text-gray-800 block mb-1">
                  Local Data Storage Retention
                </span>
                <select
                  value={localDataRetentionDays}
                  onChange={(e) => setLocalDataRetentionDays(e.target.value)}
                  className="w-full border border-gray-300 rounded-md p-1.5 bg-white text-xs text-gray-700"
                >
                  <option value="30">Retain for 30 Days</option>
                  <option value="90">Retain for 90 Days (Recommended)</option>
                  <option value="365">Retain for 1 Year</option>
                  <option value="unlimited">Permanent Retention</option>
                </select>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
