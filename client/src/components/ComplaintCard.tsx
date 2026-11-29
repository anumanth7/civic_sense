import React from 'react';
import { Complaint, ComplaintStatus, UrgencyLevel } from '../types';
import { 
  MapPin, 
  Clock, 
  AlertTriangle, 
  ChevronRight, 
  ShieldAlert, 
  Trash2, 
  Droplets, 
  Zap, 
  Waves, 
  CheckCircle2,
  Calendar
} from 'lucide-react';

interface ComplaintCardProps {
  complaint: Complaint;
  onClick: () => void;
}

export const getCategoryIcon = (category: string) => {
  if (category.includes('Road')) return <AlertTriangle className="w-4 h-4 text-amber-600" />;
  if (category.includes('Sanitation') || category.includes('Garbage')) return <Trash2 className="w-4 h-4 text-emerald-600" />;
  if (category.includes('Water')) return <Droplets className="w-4 h-4 text-blue-600" />;
  if (category.includes('Light') || category.includes('Electrical')) return <Zap className="w-4 h-4 text-yellow-600" />;
  if (category.includes('Drainage') || category.includes('Sewage')) return <Waves className="w-4 h-4 text-cyan-600" />;
  return <ShieldAlert className="w-4 h-4 text-rose-600" />;
};

export const getStatusBadge = (status: ComplaintStatus) => {
  switch (status) {
    case 'Submitted':
      return 'bg-slate-100 text-slate-700 border-slate-300';
    case 'Email Draft Prepared':
      return 'bg-amber-50 text-amber-800 border-amber-300 font-semibold';
    case 'Sent to Authority':
      return 'bg-teal-50 text-teal-800 border-teal-300 font-semibold';
    case 'Verified':
      return 'bg-indigo-50 text-indigo-700 border-indigo-200';
    case 'Assigned':
      return 'bg-blue-50 text-blue-700 border-blue-200';
    case 'In Progress':
      return 'bg-amber-50 text-amber-700 border-amber-300 font-semibold';
    case 'Resolved':
      return 'bg-emerald-50 text-emerald-700 border-emerald-300 font-bold';
    case 'Rejected':
      return 'bg-rose-50 text-rose-700 border-rose-300';
    default:
      return 'bg-slate-100 text-slate-700 border-slate-200';
  }
};

export const getUrgencyBadge = (urgency: UrgencyLevel) => {
  switch (urgency) {
    case 'Critical':
      return 'bg-rose-100 text-rose-800 border-rose-200 animate-pulse';
    case 'High':
      return 'bg-amber-100 text-amber-800 border-amber-200';
    case 'Medium':
      return 'bg-blue-50 text-blue-700 border-blue-100';
    case 'Low':
      return 'bg-slate-100 text-slate-600 border-slate-200';
  }
};

export const ComplaintCard: React.FC<ComplaintCardProps> = ({ complaint, onClick }) => {
  const formattedDate = new Date(complaint.createdAt).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric'
  });

  return (
    <div
      onClick={onClick}
      className="bg-white rounded-2xl p-5 border border-slate-200/90 hover:border-emerald-500/50 hover:shadow-lg transition-all cursor-pointer group flex flex-col justify-between"
    >
      <div>
        {/* Top Header: ID & Badges */}
        <div className="flex items-center justify-between gap-2 mb-3">
          <div className="flex items-center gap-2">
            <span className="font-mono text-xs font-bold text-slate-900 group-hover:text-emerald-700 transition-colors">
              {complaint.id}
            </span>
            <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full border ${getUrgencyBadge(complaint.urgency)}`}>
              {complaint.urgency} Urgency
            </span>
          </div>

          <span className={`text-[11px] font-medium px-2.5 py-0.5 rounded-full border ${getStatusBadge(complaint.status)}`}>
            {complaint.status}
          </span>
        </div>

        {/* Category & Title */}
        <div className="flex items-start gap-2.5 mb-2">
          <div className="p-2 rounded-xl bg-slate-50 border border-slate-100 shrink-0 mt-0.5">
            {getCategoryIcon(complaint.category)}
          </div>
          <div>
            <h3 className="text-sm font-bold text-slate-900 group-hover:text-emerald-800 transition-colors line-clamp-1">
              {complaint.title}
            </h3>
            <span className="text-[11px] text-slate-500 font-medium">
              {complaint.category}
            </span>
          </div>
        </div>

        {/* Clean Structured Description */}
        <p className="text-xs text-slate-600 line-clamp-2 leading-relaxed mb-4">
          {complaint.description}
        </p>
      </div>

      {/* Footer Info: Location & Metadata */}
      <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-500">
        <div className="flex items-center gap-1.5 truncate max-w-[70%]">
          <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
          <span className="truncate">{complaint.locationName}</span>
        </div>

        <div className="flex items-center gap-1 text-slate-400 group-hover:text-emerald-600 transition-colors shrink-0">
          <span>{formattedDate}</span>
          <ChevronRight className="w-3.5 h-3.5" />
        </div>
      </div>
    </div>
  );
};
