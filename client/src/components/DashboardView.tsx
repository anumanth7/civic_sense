import React, { useState, useEffect } from 'react';
import { 
  BarChart3, 
  TrendingUp, 
  CheckCircle2, 
  Clock, 
  AlertTriangle, 
  Users, 
  Filter, 
  Search, 
  MapPin, 
  ArrowUpRight,
  ShieldCheck,
  Building2,
  Calendar,
  Layers,
  RefreshCw
} from 'lucide-react';
import { AnalyticsData, Complaint, UserRole } from '../types';
import { api } from '../services/api';
import { ComplaintCard, getCategoryIcon } from './ComplaintCard';

interface DashboardViewProps {
  userRole: UserRole;
  complaints: Complaint[];
  onSelectComplaint: (complaint: Complaint) => void;
  onOpenReportModal: () => void;
  onRefresh: () => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  userRole,
  complaints,
  onSelectComplaint,
  onOpenReportModal,
  onRefresh,
}) => {
  const [analytics, setAnalytics] = useState<AnalyticsData | null>(null);
  const [loading, setLoading] = useState(false);

  // Filters
  const [statusFilter, setStatusFilter] = useState('All');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [urgencyFilter, setUrgencyFilter] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');

  // Fetch analytics if officer or admin
  useEffect(() => {
    if (userRole === 'officer' || userRole === 'admin') {
      loadAnalytics();
    }
  }, [userRole]);

  const loadAnalytics = async () => {
    setLoading(true);
    try {
      const data = await api.getAnalytics();
      setAnalytics(data);
    } catch (err) {
      console.error('Analytics load error:', err);
    } finally {
      setLoading(false);
    }
  };

  // Filter complaints list
  const filteredComplaints = complaints.filter((c) => {
    if (statusFilter !== 'All' && c.status.toLowerCase() !== statusFilter.toLowerCase()) return false;
    if (categoryFilter !== 'All' && !c.category.toLowerCase().includes(categoryFilter.toLowerCase())) return false;
    if (urgencyFilter !== 'All' && c.urgency !== urgencyFilter) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const match =
        c.id.toLowerCase().includes(q) ||
        c.title.toLowerCase().includes(q) ||
        c.description.toLowerCase().includes(q) ||
        c.locationName.toLowerCase().includes(q) ||
        (c.landmark && c.landmark.toLowerCase().includes(q));
      if (!match) return false;
    }
    return true;
  });

  const uniqueCategories = Array.from(new Set(complaints.map((c) => c.category)));

  return (
    <div className="space-y-6">
      {/* Analytics KPI Row (Officer & Admin) */}
      {(userRole === 'officer' || userRole === 'admin') && analytics && (
        <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white p-5 rounded-3xl border border-slate-200/90 shadow-2xs">
            <div className="flex items-center justify-between text-slate-500 mb-2">
              <span className="text-xs font-semibold uppercase tracking-wider">Total Grievances</span>
              <div className="p-2 rounded-xl bg-slate-100 text-slate-700">
                <Layers className="w-4 h-4" />
              </div>
            </div>
            <div className="text-2xl sm:text-3xl font-black text-slate-900">{analytics.total}</div>
            <p className="text-[11px] text-slate-500 mt-1">Across all municipal wards</p>
          </div>

          <div className="bg-white p-5 rounded-3xl border border-slate-200/90 shadow-2xs">
            <div className="flex items-center justify-between text-slate-500 mb-2">
              <span className="text-xs font-semibold uppercase tracking-wider">Pending Action</span>
              <div className="p-2 rounded-xl bg-amber-50 text-amber-700">
                <Clock className="w-4 h-4" />
              </div>
            </div>
            <div className="text-2xl sm:text-3xl font-black text-amber-600">{analytics.pending}</div>
            <p className="text-[11px] text-amber-700/80 mt-1">
              {analytics.inProgress} currently in progress
            </p>
          </div>

          <div className="bg-white p-5 rounded-3xl border border-slate-200/90 shadow-2xs">
            <div className="flex items-center justify-between text-slate-500 mb-2">
              <span className="text-xs font-semibold uppercase tracking-wider">Resolved</span>
              <div className="p-2 rounded-xl bg-emerald-50 text-emerald-700">
                <CheckCircle2 className="w-4 h-4" />
              </div>
            </div>
            <div className="text-2xl sm:text-3xl font-black text-emerald-600">{analytics.resolved}</div>
            <p className="text-[11px] text-emerald-700/80 mt-1">
              {Math.round((analytics.resolved / (analytics.total || 1)) * 100)}% resolution rate
            </p>
          </div>

          <div className="bg-white p-5 rounded-3xl border border-slate-200/90 shadow-2xs">
            <div className="flex items-center justify-between text-slate-500 mb-2">
              <span className="text-xs font-semibold uppercase tracking-wider">Mean SLA Time</span>
              <div className="p-2 rounded-xl bg-blue-50 text-blue-700">
                <TrendingUp className="w-4 h-4" />
              </div>
            </div>
            <div className="text-2xl sm:text-3xl font-black text-blue-600">
              {analytics.avgResolutionHours}h
            </div>
            <p className="text-[11px] text-blue-700/80 mt-1">Average turnaround SLA</p>
          </div>
        </div>
      )}

      {/* Admin Visual Breakdown: Category Distribution & Urgency Mix */}
      {userRole === 'admin' && analytics && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          {/* Category Breakdown */}
          <div className="lg:col-span-2 bg-white p-5 rounded-3xl border border-slate-200 shadow-2xs">
            <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider mb-4 flex items-center justify-between">
              <span>Departmental & Category Distribution</span>
              <span className="text-slate-400 font-normal">Active Breakdown</span>
            </h3>
            <div className="space-y-3">
              {Object.entries(analytics.categoryCounts).map(([cat, count]) => {
                const pct = Math.round((count / (analytics.total || 1)) * 100);
                return (
                  <div key={cat} className="space-y-1">
                    <div className="flex justify-between text-xs">
                      <span className="font-medium text-slate-700 flex items-center gap-1.5">
                        {getCategoryIcon(cat)}
                        {cat}
                      </span>
                      <span className="font-bold text-slate-900">{count} ({pct}%)</span>
                    </div>
                    <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
                      <div
                        className="h-full bg-emerald-500 rounded-full transition-all duration-500"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Urgency & Ward Summary */}
          <div className="bg-white p-5 rounded-3xl border border-slate-200 shadow-2xs flex flex-col justify-between">
            <div>
              <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider mb-4">
                Urgency & Priority Mix
              </h3>
              <div className="space-y-2.5">
                <div className="flex items-center justify-between p-2.5 rounded-xl bg-rose-50 border border-rose-100 text-xs">
                  <span className="font-bold text-rose-800 flex items-center gap-1.5">
                    <AlertTriangle className="w-3.5 h-3.5" />
                    Critical Emergency
                  </span>
                  <span className="font-black text-rose-900">{analytics.urgencyCounts.Critical || 0}</span>
                </div>
                <div className="flex items-center justify-between p-2.5 rounded-xl bg-amber-50 border border-amber-100 text-xs">
                  <span className="font-bold text-amber-800">High Impact</span>
                  <span className="font-black text-amber-900">{analytics.urgencyCounts.High || 0}</span>
                </div>
                <div className="flex items-center justify-between p-2.5 rounded-xl bg-blue-50 border border-blue-100 text-xs">
                  <span className="font-bold text-blue-800">Medium Routine</span>
                  <span className="font-black text-blue-900">{analytics.urgencyCounts.Medium || 0}</span>
                </div>
                <div className="flex items-center justify-between p-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs">
                  <span className="font-bold text-slate-700">Low / Minor</span>
                  <span className="font-black text-slate-900">{analytics.urgencyCounts.Low || 0}</span>
                </div>
              </div>
            </div>

            <div className="pt-4 border-t border-slate-100 text-center">
              <p className="text-[11px] text-slate-500">
                {analytics.activeOfficersCount} Municipal Officers on Active Field Duty
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Filter Toolbar */}
      <div className="bg-white p-4 rounded-3xl border border-slate-200 shadow-2xs space-y-3">
        <div className="flex flex-col sm:flex-row gap-3 items-center justify-between">
          {/* Search Field */}
          <div className="relative w-full sm:w-80">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search by ID, location, or problem..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-4 py-2 rounded-2xl border border-slate-200 text-xs text-slate-800 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
            />
          </div>

          {/* Quick Filters */}
          <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
            {/* Status Filter */}
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="p-2 rounded-xl border border-slate-200 text-xs text-slate-700 bg-slate-50 cursor-pointer font-medium"
            >
              <option value="All">All Statuses</option>
              <option value="Submitted">Submitted</option>
              <option value="Verified">Verified</option>
              <option value="Assigned">Assigned</option>
              <option value="In Progress">In Progress</option>
              <option value="Resolved">Resolved</option>
              <option value="Rejected">Rejected</option>
            </select>

            {/* Category Filter */}
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="p-2 rounded-xl border border-slate-200 text-xs text-slate-700 bg-slate-50 cursor-pointer font-medium"
            >
              <option value="All">All Categories</option>
              {uniqueCategories.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>

            {/* Urgency Filter */}
            <select
              value={urgencyFilter}
              onChange={(e) => setUrgencyFilter(e.target.value)}
              className="p-2 rounded-xl border border-slate-200 text-xs text-slate-700 bg-slate-50 cursor-pointer font-medium"
            >
              <option value="All">All Priorities</option>
              <option value="Critical">Critical</option>
              <option value="High">High</option>
              <option value="Medium">Medium</option>
              <option value="Low">Low</option>
            </select>

            {/* Refresh Button */}
            <button
              onClick={() => {
                onRefresh();
                if (userRole === 'officer' || userRole === 'admin') loadAnalytics();
              }}
              title="Refresh"
              className="p-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-600 transition-colors"
            >
              <RefreshCw className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Complaints Grid / List */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-sm font-bold text-slate-800 flex items-center gap-2">
            <span>Complaints Feed</span>
            <span className="text-xs px-2 py-0.5 rounded-full bg-slate-200 text-slate-700 font-medium">
              {filteredComplaints.length}
            </span>
          </h2>
        </div>

        {filteredComplaints.length === 0 ? (
          <div className="bg-white rounded-3xl border border-dashed border-slate-300 p-12 text-center space-y-3">
            <div className="w-12 h-12 rounded-2xl bg-slate-100 flex items-center justify-center text-slate-400 mx-auto">
              <Filter className="w-6 h-6" />
            </div>
            <h3 className="text-sm font-bold text-slate-800">No grievances match your criteria</h3>
            <p className="text-xs text-slate-500 max-w-sm mx-auto">
              Try adjusting your filter options or submit a new grievance using Wispr Flow voice dictation.
            </p>
            <button
              onClick={onOpenReportModal}
              className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold shadow-xs"
            >
              Report a Civic Issue
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredComplaints.map((complaint) => (
              <ComplaintCard
                key={complaint.id}
                complaint={complaint}
                onClick={() => onSelectComplaint(complaint)}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
