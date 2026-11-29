import React from 'react';
import { useAuth } from '../context/AuthContext';
import { UserRole } from '../types';
import { 
  Building2, 
  MapPin, 
  PlusCircle, 
  BarChart3, 
  ShieldCheck, 
  UserCheck, 
  LogOut, 
  Mic, 
  ListFilter,
  Sparkles,
  Key
} from 'lucide-react';

interface NavbarProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
  onOpenReportModal: () => void;
  onOpenDirectory: () => void;
  onOpenWisprCredentials: () => void;
  isWisprConnected: boolean;
}

export const Navbar: React.FC<NavbarProps> = ({
  activeTab,
  setActiveTab,
  onOpenReportModal,
  onOpenDirectory,
  onOpenWisprCredentials,
  isWisprConnected,
}) => {
  const { user, demoLogin, logout } = useAuth();

  const handleRoleSwitch = (role: UserRole) => {
    demoLogin(role);
    if (role === 'citizen') {
      setActiveTab('complaints');
    } else if (role === 'officer') {
      setActiveTab('worklist');
    } else {
      setActiveTab('analytics');
    }
  };

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-200 shadow-xs">
      {/* Top Demo Role Switcher Strip */}
      <div className="bg-slate-900 text-slate-300 text-xs py-1.5 px-4">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-semibold bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
              ROLE SWITCHER
            </span>
            <span className="hidden sm:inline text-slate-400">Switch persona for live end-to-end testing:</span>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              onClick={() => handleRoleSwitch('citizen')}
              className={`px-2.5 py-1 rounded transition-all text-xs font-medium flex items-center gap-1.5 ${
                user?.role === 'citizen'
                  ? 'bg-emerald-600 text-white shadow-xs'
                  : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
              }`}
            >
              <UserCheck className="w-3.5 h-3.5" />
              Citizen (Karthik)
            </button>
            <button
              onClick={() => handleRoleSwitch('officer')}
              className={`px-2.5 py-1 rounded transition-all text-xs font-medium flex items-center gap-1.5 ${
                user?.role === 'officer'
                  ? 'bg-blue-600 text-white shadow-xs'
                  : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
              }`}
            >
              <Building2 className="w-3.5 h-3.5" />
              Officer (Er. Rajesh)
            </button>
            <button
              onClick={() => handleRoleSwitch('admin')}
              className={`px-2.5 py-1 rounded transition-all text-xs font-medium flex items-center gap-1.5 ${
                user?.role === 'admin'
                  ? 'bg-purple-600 text-white shadow-xs'
                  : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
              }`}
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              Admin (S. Ananthi IAS)
            </button>
          </div>
        </div>
      </div>

      {/* Main Navigation Bar */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Logo & Tagline */}
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-700 flex items-center justify-center text-white shadow-md shadow-emerald-500/20">
              <Mic className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xl font-bold tracking-tight text-slate-900 font-sans">
                  Civic<span className="text-emerald-600">Voice</span>
                </span>
                <span className="text-[10px] font-semibold tracking-wider uppercase px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200">
                  Wispr Flow Ready
                </span>
              </div>
              <p className="text-xs text-slate-500 font-medium">Speak. Report. Resolve.</p>
            </div>
          </div>

          {/* Navigation Links based on active role */}
          <nav className="hidden md:flex items-center gap-1">
            {user?.role === 'citizen' && (
              <>
                <button
                  onClick={() => setActiveTab('story')}
                  className={`px-3.5 py-2 rounded-lg text-sm font-medium transition-colors flex items-center gap-1.5 ${
                    activeTab === 'story'
                      ? 'bg-emerald-50 text-emerald-700 font-semibold'
                      : 'text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  <Sparkles className="w-4 h-4" />
                  Find Authority
                </button>
                <button
                  onClick={() => setActiveTab('complaints')}
                  className={`px-3.5 py-2 rounded-lg text-sm font-medium transition-colors flex items-center gap-1.5 ${
                    activeTab === 'complaints'
                      ? 'bg-emerald-50 text-emerald-700 font-semibold'
                      : 'text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  <ListFilter className="w-4 h-4" />
                  My Grievances
                </button>
                <button
                  onClick={() => setActiveTab('map')}
                  className={`px-3.5 py-2 rounded-lg text-sm font-medium transition-colors flex items-center gap-1.5 ${
                    activeTab === 'map'
                      ? 'bg-emerald-50 text-emerald-700 font-semibold'
                      : 'text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  <MapPin className="w-4 h-4" />
                  Civic Map
                </button>
                <button
                  onClick={onOpenDirectory}
                  className="px-3.5 py-2 rounded-lg text-sm font-medium text-slate-600 hover:bg-slate-100 transition-colors flex items-center gap-1.5"
                >
                  <ShieldCheck className="w-4 h-4 text-emerald-600" />
                  Authority Directory
                </button>
              </>
            )}

            {user?.role === 'officer' && (
              <>
                <button
                  onClick={() => setActiveTab('worklist')}
                  className={`px-3.5 py-2 rounded-lg text-sm font-medium transition-colors flex items-center gap-1.5 ${
                    activeTab === 'worklist'
                      ? 'bg-blue-50 text-blue-700 font-semibold'
                      : 'text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  <ListFilter className="w-4 h-4" />
                  Assigned Worklist
                </button>
                <button
                  onClick={() => setActiveTab('map')}
                  className={`px-3.5 py-2 rounded-lg text-sm font-medium transition-colors flex items-center gap-1.5 ${
                    activeTab === 'map'
                      ? 'bg-blue-50 text-blue-700 font-semibold'
                      : 'text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  <MapPin className="w-4 h-4" />
                  Field Map
                </button>
                <button
                  onClick={() => setActiveTab('analytics')}
                  className={`px-3.5 py-2 rounded-lg text-sm font-medium transition-colors flex items-center gap-1.5 ${
                    activeTab === 'analytics'
                      ? 'bg-blue-50 text-blue-700 font-semibold'
                      : 'text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  <BarChart3 className="w-4 h-4" />
                  Performance
                </button>
              </>
            )}

            {user?.role === 'admin' && (
              <>
                <button
                  onClick={() => setActiveTab('analytics')}
                  className={`px-3.5 py-2 rounded-lg text-sm font-medium transition-colors flex items-center gap-1.5 ${
                    activeTab === 'analytics'
                      ? 'bg-purple-50 text-purple-700 font-semibold'
                      : 'text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  <BarChart3 className="w-4 h-4" />
                  Overview & SLA
                </button>
                <button
                  onClick={() => setActiveTab('complaints')}
                  className={`px-3.5 py-2 rounded-lg text-sm font-medium transition-colors flex items-center gap-1.5 ${
                    activeTab === 'complaints'
                      ? 'bg-purple-50 text-purple-700 font-semibold'
                      : 'text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  <ListFilter className="w-4 h-4" />
                  All Complaints
                </button>
                <button
                  onClick={onOpenDirectory}
                  className="px-3.5 py-2 rounded-lg text-sm font-medium text-purple-700 bg-purple-50 hover:bg-purple-100 transition-colors flex items-center gap-1.5 font-semibold"
                >
                  <ShieldCheck className="w-4 h-4 text-purple-600" />
                  Authority Directory
                </button>
                <button
                  onClick={() => setActiveTab('map')}
                  className={`px-3.5 py-2 rounded-lg text-sm font-medium transition-colors flex items-center gap-1.5 ${
                    activeTab === 'map'
                      ? 'bg-purple-50 text-purple-700 font-semibold'
                      : 'text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  <MapPin className="w-4 h-4" />
                  City-wide Map
                </button>
              </>
            )}
          </nav>

          {/* Action Button & User Profile */}
          <div className="flex items-center gap-2.5">
            <button
              onClick={onOpenWisprCredentials}
              className="px-3 py-1.5 rounded-xl border border-emerald-300 bg-emerald-50 text-emerald-800 hover:bg-emerald-100 shadow-2xs text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer"
              title="Wispr Flow Voice Dictation & MCP Info"
            >
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              <Sparkles className="w-3.5 h-3.5 text-emerald-600" />
              <span className="hidden sm:inline">Wispr Flow: Ready</span>
              <span className="sm:hidden">Wispr Flow</span>
            </button>

            <button
              onClick={onOpenReportModal}
              className="px-4 py-2 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white font-medium text-sm shadow-sm shadow-emerald-600/30 hover:shadow-md transition-all flex items-center gap-2 group"
            >
              <PlusCircle className="w-4 h-4 group-hover:rotate-90 transition-transform" />
              <span>Report a Civic Issue</span>
            </button>

            {/* Profile Dropdown / Indicator */}
            <div className="hidden sm:flex items-center pl-3 border-l border-slate-200 text-right">
              <div>
                <p className="text-xs font-semibold text-slate-800 leading-tight">{user?.name}</p>
                <p className="text-[11px] text-slate-500 capitalize">{user?.department || user?.role}</p>
              </div>
              <button
                onClick={logout}
                title="Logout"
                className="ml-2.5 p-1.5 text-slate-400 hover:text-rose-600 rounded-lg hover:bg-rose-50 transition-colors"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </header>
  );
};
