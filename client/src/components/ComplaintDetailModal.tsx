import React, { useState, useEffect } from 'react';
import { 
  X, 
  MapPin, 
  Clock, 
  User, 
  Building2, 
  CheckCircle2, 
  AlertTriangle, 
  Send, 
  Upload, 
  ShieldCheck, 
  ArrowRight, 
  FileText, 
  Image as ImageIcon,
  MessageSquare,
  Sparkles,
  Loader2,
  Mail,
  Download
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';
import { Complaint, ComplaintStatus, TimelineEvent, User as UserType } from '../types';
import { getCategoryIcon, getStatusBadge, getUrgencyBadge } from './ComplaintCard';
import { generateComplaintPdf } from '../services/complaintPdfGenerator';
import { prepareEmailDraft, downloadPdfBlob, openGmailWithDownloadedPdf } from '../services/gmailDraftService';

interface ComplaintDetailModalProps {
  complaintId: string | null;
  onClose: () => void;
  onComplaintUpdated: () => void;
}

const STATUS_STEPS: ComplaintStatus[] = [
  'Submitted',
  'Verified',
  'Assigned',
  'In Progress',
  'Resolved'
];

export const ComplaintDetailModal: React.FC<ComplaintDetailModalProps> = ({
  complaintId,
  onClose,
  onComplaintUpdated,
}) => {
  const { user } = useAuth();
  const [complaint, setComplaint] = useState<Complaint | null>(null);
  const [timeline, setTimeline] = useState<TimelineEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Citizen follow-up note
  const [citizenNote, setCitizenNote] = useState('');
  const [isSubmittingNote, setIsSubmittingNote] = useState(false);

  // Officer / Admin status update state
  const [targetStatus, setTargetStatus] = useState<ComplaintStatus>('In Progress');
  const [officerRemarks, setOfficerRemarks] = useState('');
  const [afterPhotoFile, setAfterPhotoFile] = useState<File | null>(null);
  const [afterPhotoPreview, setAfterPhotoPreview] = useState<string | null>(null);
  const [isUpdatingStatus, setIsUpdatingStatus] = useState(false);

  // Admin Assignment state
  const [officersList, setOfficersList] = useState<UserType[]>([]);
  const [selectedOfficerId, setSelectedOfficerId] = useState('');
  const [isAssigning, setIsAssigning] = useState(false);

  // Load complaint data
  useEffect(() => {
    if (!complaintId) return;

    async function loadData() {
      setLoading(true);
      setError(null);
      try {
        const res = await api.getComplaint(complaintId!);
        setComplaint(res.complaint);
        setTimeline(res.timeline);
        setTargetStatus(res.complaint.status);

        // If admin, load officers list for assignment dropdown
        if (user?.role === 'admin') {
          const officersRes = await api.getOfficers();
          setOfficersList(officersRes.officers);
        }
      } catch (err: any) {
        setError(err.message || 'Failed to load complaint details.');
      } finally {
        setLoading(false);
      }
    }

    loadData();
  }, [complaintId, user]);

  if (!complaintId) return null;

  // Calculate current progress index
  const getCurrentStepIndex = () => {
    if (!complaint) return 0;
    if (complaint.status === 'Rejected') return -1;
    return STATUS_STEPS.indexOf(complaint.status);
  };

  // Citizen adds note
  const handleAddCitizenNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!citizenNote.trim() || !complaint) return;

    setIsSubmittingNote(true);
    try {
      const res = await api.addTimelineNote(complaint.id, citizenNote.trim());
      setTimeline(res.timeline);
      setCitizenNote('');
      onComplaintUpdated();
    } catch (err: any) {
      alert(err.message || 'Failed to post note.');
    } finally {
      setIsSubmittingNote(false);
    }
  };

  // Officer updates status & remarks
  const handleOfficerUpdate = async () => {
    if (!complaint) return;
    setIsUpdatingStatus(true);
    try {
      let afterImageUrl: string | undefined = undefined;
      if (afterPhotoFile) {
        const uploadRes = await api.uploadImage(afterPhotoFile);
        afterImageUrl = uploadRes.imageUrl;
      }

      const res = await api.updateStatus(complaint.id, {
        status: targetStatus,
        remarks: officerRemarks.trim() || `Status updated to ${targetStatus}`,
        afterImageUrl
      });

      setComplaint(res.complaint);
      setTimeline(res.timeline);
      setOfficerRemarks('');
      setAfterPhotoFile(null);
      setAfterPhotoPreview(null);
      onComplaintUpdated();
    } catch (err: any) {
      alert(err.message || 'Failed to update status.');
    } finally {
      setIsUpdatingStatus(false);
    }
  };

  // Admin assigns complaint to officer
  const handleAdminAssign = async () => {
    if (!complaint || !selectedOfficerId) return;
    setIsAssigning(true);
    try {
      const res = await api.assignComplaint(complaint.id, selectedOfficerId);
      setComplaint(res.complaint);
      setTimeline(res.timeline);
      setSelectedOfficerId('');
      onComplaintUpdated();
    } catch (err: any) {
      alert(err.message || 'Failed to assign officer.');
    } finally {
      setIsAssigning(false);
    }
  };

  const handleAfterPhotoSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      setAfterPhotoFile(file);
      setAfterPhotoPreview(URL.createObjectURL(file));
    }
  };

  const handleDownloadPdf = () => {
    if (!complaint) return;
    const auth = complaint.recommendedAuthority || {
      id: 'auth-tcmc',
      name: 'Thanjavur City Municipal Corporation (TCMC)',
      classification: 'Municipal Corporation',
      isNgo: false,
      problemCategories: [complaint.category],
      subcategories: [],
      state: complaint.state || 'Tamil Nadu',
      districts: [complaint.district || 'Thanjavur'],
      cities: [complaint.city || 'Thanjavur'],
      officialEmail: complaint.officialEmail || 'commr.thanjavur@tn.gov.in',
      officialWebsite: 'https://thanjavurcorporation.tn.gov.in',
      complaintPortalUrl: 'https://thanjavurcorporation.tn.gov.in',
      helplinePhone: '1800-425-1155',
      instructions: '',
      keepReadyChecklist: [],
      verificationStatus: 'Verified',
      lastVerified: '2026-11-20'
    };

    const res = generateComplaintPdf({
      referenceNumber: complaint.id,
      date: new Date(complaint.createdAt).toLocaleString('en-IN', {
        dateStyle: 'medium',
        timeStyle: 'short',
        timeZone: 'Asia/Kolkata'
      }),
      citizen: {
        name: complaint.citizenName,
        phone: complaint.citizenPhone,
        email: complaint.citizenEmail || 'citizen@civicvoice.org'
      },
      authority: auth,
      category: complaint.category,
      subcategory: complaint.subcategory,
      title: complaint.title,
      description: complaint.description,
      locationName: complaint.locationName,
      landmark: complaint.landmark,
      city: complaint.city,
      district: complaint.district,
      state: complaint.state,
      latitude: complaint.latitude,
      longitude: complaint.longitude,
      urgency: complaint.urgency,
      duration: complaint.duration
    });

    downloadPdfBlob(res.blob, res.filename);
  };

  const handleOpenGmail = () => {
    if (!complaint) return;
    const auth = complaint.recommendedAuthority || {
      id: 'auth-tcmc',
      name: 'Thanjavur City Municipal Corporation (TCMC)',
      classification: 'Municipal Corporation',
      isNgo: false,
      problemCategories: [complaint.category],
      subcategories: [],
      state: complaint.state || 'Tamil Nadu',
      districts: [complaint.district || 'Thanjavur'],
      cities: [complaint.city || 'Thanjavur'],
      officialEmail: complaint.officialEmail || 'commr.thanjavur@tn.gov.in',
      officialWebsite: 'https://thanjavurcorporation.tn.gov.in',
      complaintPortalUrl: 'https://thanjavurcorporation.tn.gov.in',
      helplinePhone: '1800-425-1155',
      instructions: '',
      keepReadyChecklist: [],
      verificationStatus: 'Verified',
      lastVerified: '2026-11-20'
    };

    const pdfRes = generateComplaintPdf({
      referenceNumber: complaint.id,
      date: new Date(complaint.createdAt).toLocaleString('en-IN', {
        dateStyle: 'medium',
        timeStyle: 'short',
        timeZone: 'Asia/Kolkata'
      }),
      citizen: {
        name: complaint.citizenName,
        phone: complaint.citizenPhone,
        email: complaint.citizenEmail || 'citizen@civicvoice.org'
      },
      authority: auth,
      category: complaint.category,
      subcategory: complaint.subcategory,
      title: complaint.title,
      description: complaint.description,
      locationName: complaint.locationName,
      landmark: complaint.landmark,
      city: complaint.city,
      district: complaint.district,
      state: complaint.state,
      latitude: complaint.latitude,
      longitude: complaint.longitude,
      urgency: complaint.urgency,
      duration: complaint.duration
    });

    const draft = prepareEmailDraft({
      referenceNumber: complaint.id,
      category: complaint.category,
      subcategory: complaint.subcategory,
      locationName: complaint.locationName,
      landmark: complaint.landmark,
      city: complaint.city,
      description: complaint.description,
      duration: complaint.duration,
      urgency: complaint.urgency,
      citizenName: complaint.citizenName,
      citizenPhone: complaint.citizenPhone,
      citizenEmail: complaint.citizenEmail || 'citizen@civicvoice.org',
      authority: auth,
      customRecipientEmail: complaint.officialEmail
    });

    openGmailWithDownloadedPdf(pdfRes.blob, draft);
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 sm:p-6">
      <div className="bg-white rounded-3xl shadow-2xl w-full max-w-3xl border border-slate-200 overflow-hidden flex flex-col max-h-[92vh] animate-in fade-in zoom-in-95 duration-200">
        
        {/* Header */}
        <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between border-b border-slate-800">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-emerald-500/20 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
              <FileText className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-mono text-xs font-bold text-emerald-400">
                  {complaint?.id}
                </span>
                <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full border ${complaint ? getUrgencyBadge(complaint.urgency) : ''}`}>
                  {complaint?.urgency} Priority
                </span>
              </div>
              <h2 className="text-sm font-bold text-white line-clamp-1 mt-0.5">
                {complaint?.title}
              </h2>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-white p-1.5 rounded-lg hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content Body */}
        <div className="p-6 overflow-y-auto flex-1 space-y-6">
          {loading ? (
            <div className="py-12 flex flex-col items-center justify-center text-slate-500 text-sm">
              <Loader2 className="w-8 h-8 animate-spin text-emerald-600 mb-2" />
              <span>Loading grievance lifecycle & timeline...</span>
            </div>
          ) : error || !complaint ? (
            <div className="p-4 bg-rose-50 text-rose-700 rounded-2xl text-xs">
              {error || 'Complaint not found.'}
            </div>
          ) : (
            <>
              {/* Lifecycle Progress Stepper */}
              <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 sm:p-5">
                <p className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-3">
                  Resolution Progress Workflow
                </p>

                <div className="flex items-center justify-between relative">
                  {STATUS_STEPS.map((step, idx) => {
                    const currentIndex = getCurrentStepIndex();
                    const isDone = currentIndex >= idx;
                    const isCurrent = currentIndex === idx;

                    return (
                      <div key={step} className="flex flex-col items-center flex-1 relative z-10">
                        <div
                          className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold transition-all ${
                            isCurrent
                              ? 'bg-emerald-600 text-white ring-4 ring-emerald-500/20 shadow-sm scale-110'
                              : isDone
                              ? 'bg-emerald-500 text-white'
                              : 'bg-slate-200 text-slate-500'
                          }`}
                        >
                          {isDone ? <CheckCircle2 className="w-4 h-4" /> : idx + 1}
                        </div>
                        <span
                          className={`text-[11px] mt-1.5 font-medium text-center ${
                            isCurrent
                              ? 'text-emerald-900 font-bold'
                              : isDone
                              ? 'text-slate-700 font-semibold'
                              : 'text-slate-400'
                          }`}
                        >
                          {step}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Core Information Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                {/* Category & Status */}
                <div className="p-4 rounded-2xl border border-slate-200 bg-white">
                  <span className="text-slate-500 font-semibold block mb-1">Department & Category</span>
                  <div className="flex items-center gap-2">
                    {getCategoryIcon(complaint.category)}
                    <span className="font-bold text-slate-800 text-sm">{complaint.category}</span>
                  </div>
                  <p className="text-[11px] text-slate-500 mt-1">
                    Duration: <strong className="text-slate-700">{complaint.duration || 'Not specified'}</strong>
                  </p>
                </div>

                {/* Location & Landmark */}
                <div className="p-4 rounded-2xl border border-slate-200 bg-white">
                  <span className="text-slate-500 font-semibold block mb-1">Location Details</span>
                  <div className="flex items-start gap-2">
                    <MapPin className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                    <div>
                      <p className="font-bold text-slate-800 text-sm">{complaint.locationName}</p>
                      {complaint.landmark && (
                        <p className="text-[11px] text-slate-500">Landmark: {complaint.landmark}</p>
                      )}
                      {complaint.latitude && (
                        <p className="text-[10px] text-emerald-700 font-mono mt-0.5">
                          GPS: {complaint.latitude.toFixed(4)}, {complaint.longitude?.toFixed(4)}
                        </p>
                      )}
                    </div>
                  </div>
                </div>

                {/* Assigned Officer */}
                <div className="p-4 rounded-2xl border border-slate-200 bg-white">
                  <span className="text-slate-500 font-semibold block mb-1">Assigned Municipal Officer</span>
                  {complaint.assignedOfficerName ? (
                    <div className="flex items-center gap-2">
                      <Building2 className="w-4 h-4 text-blue-600" />
                      <div>
                        <p className="font-bold text-slate-800">{complaint.assignedOfficerName}</p>
                        <p className="text-[11px] text-slate-500">{complaint.assignedOfficerDept || 'Public Works'}</p>
                      </div>
                    </div>
                  ) : (
                    <div className="text-amber-700 font-medium">Pending Assignment by Admin</div>
                  )}
                </div>

                {/* Citizen Details */}
                <div className="p-4 rounded-2xl border border-slate-200 bg-white">
                  <span className="text-slate-500 font-semibold block mb-1">Reported By</span>
                  <div className="flex items-center gap-2">
                    <User className="w-4 h-4 text-slate-500" />
                    <div>
                      <p className="font-bold text-slate-800">{complaint.citizenName}</p>
                      <p className="text-[11px] text-slate-500">
                        {new Date(complaint.createdAt).toLocaleDateString('en-IN', {
                          day: 'numeric',
                          month: 'short',
                          year: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit'
                        })}
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Original Wispr Flow Dictation & Structured Description */}
              <div className="bg-emerald-50/50 border border-emerald-200 rounded-2xl p-4 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-emerald-900 flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-emerald-600" />
                    Original Wispr Flow Dictation
                  </span>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-emerald-100 text-emerald-800">
                    {complaint.languageDetected}
                  </span>
                </div>
                <p className="text-xs text-slate-700 italic bg-white p-3 rounded-xl border border-emerald-100">
                  "{complaint.rawDictation}"
                </p>

                <div className="pt-2">
                  <span className="text-[11px] font-bold text-slate-600 uppercase tracking-wider block">
                    Structured Extraction Summary:
                  </span>
                  <p className="text-xs text-slate-800 mt-0.5 font-medium">
                    {complaint.description}
                  </p>
                </div>
              </div>

              {/* Photo Evidence (Before & After) */}
              {(complaint.beforeImageUrl || complaint.afterImageUrl) && (
                <div>
                  <p className="text-xs font-bold text-slate-700 mb-2 flex items-center gap-1.5">
                    <ImageIcon className="w-4 h-4 text-slate-500" />
                    Resolution Visual Evidence (Before & After)
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {complaint.beforeImageUrl && (
                      <div className="rounded-2xl border border-slate-200 overflow-hidden bg-slate-50">
                        <div className="bg-slate-100 px-3 py-1.5 text-[11px] font-bold text-slate-700 flex justify-between">
                          <span>Reported Condition (Before)</span>
                          <span className="text-rose-600">Initial State</span>
                        </div>
                        <img
                          src={complaint.beforeImageUrl}
                          alt="Before Issue"
                          className="w-full h-44 object-cover"
                        />
                      </div>
                    )}
                    {complaint.afterImageUrl && (
                      <div className="rounded-2xl border border-emerald-300 overflow-hidden bg-emerald-50">
                        <div className="bg-emerald-100 px-3 py-1.5 text-[11px] font-bold text-emerald-900 flex justify-between">
                          <span>Resolved Condition (After)</span>
                          <span className="text-emerald-700">Fixed</span>
                        </div>
                        <img
                          src={complaint.afterImageUrl}
                          alt="After Fix"
                          className="w-full h-44 object-cover"
                        />
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Resolution Remarks (if resolved) */}
              {complaint.resolutionRemarks && (
                <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-xs">
                  <span className="font-bold text-emerald-900 block mb-1">
                    Official Municipal Resolution Remarks:
                  </span>
                  <p className="text-emerald-800 leading-relaxed">
                    {complaint.resolutionRemarks}
                  </p>
                </div>
              )}

              {/* FORMAL PDF REPRESENTATION & GMAIL ROUTING CARD */}
              <div className="p-4 bg-gradient-to-br from-emerald-50 via-teal-50 to-slate-50 border border-emerald-300 rounded-2xl space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-bold text-emerald-950 uppercase tracking-wider flex items-center gap-1.5">
                    <FileText className="w-4 h-4 text-emerald-600" />
                    Formal Government Representation & Gmail Routing
                  </span>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-200">
                    {complaint.officialEmail || 'commr.thanjavur@tn.gov.in'}
                  </span>
                </div>

                <p className="text-xs text-slate-700 leading-relaxed">
                  Generated legal representation letter for {complaint.recommendedAuthority?.name || 'Responsible Municipal Body'}. You can download the PDF representation or launch a prefilled Gmail draft.
                </p>

                <div className="flex flex-wrap gap-2.5 pt-1">
                  <button
                    onClick={handleDownloadPdf}
                    className="px-3.5 py-2 rounded-xl bg-white border border-emerald-400 text-emerald-800 hover:bg-emerald-50 text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5 text-emerald-600" />
                    <span>Download PDF Complaint</span>
                  </button>

                  <button
                    onClick={handleOpenGmail}
                    className="px-4 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer shadow-xs"
                  >
                    <Mail className="w-3.5 h-3.5" />
                    <span>Open Gmail to Send Complaint</span>
                  </button>
                </div>
              </div>

              {/* TIMELINE AUDIT HISTORY */}
              <div>
                <p className="text-xs font-bold text-slate-700 mb-3 flex items-center gap-1.5">
                  <Clock className="w-4 h-4 text-slate-500" />
                  Official Timeline & Status History
                </p>
                <div className="space-y-3 relative before:absolute before:inset-0 before:left-3 before:w-0.5 before:bg-slate-200">
                  {timeline.map((event) => (
                    <div key={event.id} className="relative flex items-start gap-3 pl-1 text-xs">
                      <div className="w-5 h-5 rounded-full bg-white border-2 border-emerald-500 flex items-center justify-center shrink-0 mt-0.5 z-10">
                        <div className="w-1.5 h-1.5 rounded-full bg-emerald-600" />
                      </div>
                      <div className="flex-1 bg-slate-50 border border-slate-200 rounded-xl p-3">
                        <div className="flex flex-wrap items-center justify-between gap-1 mb-1">
                          <span className="font-bold text-slate-800">
                            {event.actionByName} ({event.actionByRole})
                          </span>
                          <span className="text-[10px] text-slate-400">
                            {new Date(event.createdAt).toLocaleTimeString('en-IN', {
                              hour: '2-digit',
                              minute: '2-digit',
                              day: 'numeric',
                              month: 'short'
                            })}
                          </span>
                        </div>
                        <span className={`inline-block text-[10px] font-semibold px-2 py-0.5 rounded-md mb-1 border ${getStatusBadge(event.status)}`}>
                          Status: {event.status}
                        </span>
                        <p className="text-slate-600">{event.notes}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* ROLE-SPECIFIC ACTION CONTROLS */}

              {/* 1. CITIZEN: Add Follow-up Note */}
              {user?.role === 'citizen' && (
                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200">
                  <p className="text-xs font-bold text-slate-800 mb-2 flex items-center gap-1.5">
                    <MessageSquare className="w-3.5 h-3.5 text-emerald-600" />
                    Add Additional Note / Follow-up to Complaint
                  </p>
                  <form onSubmit={handleAddCitizenNote} className="flex gap-2">
                    <input
                      type="text"
                      placeholder="Add an update (e.g. 'Pothole has deepened after rain')..."
                      value={citizenNote}
                      onChange={(e) => setCitizenNote(e.target.value)}
                      className="flex-1 p-2.5 rounded-xl border border-slate-200 text-xs text-slate-800 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
                    />
                    <button
                      type="submit"
                      disabled={isSubmittingNote || !citizenNote.trim()}
                      className="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold disabled:opacity-50 flex items-center gap-1.5 transition-colors"
                    >
                      {isSubmittingNote ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
                      <span>Post</span>
                    </button>
                  </form>
                </div>
              )}

              {/* 2. OFFICER: Update Progress, Remarks & Upload Resolution Evidence */}
              {user?.role === 'officer' && (
                <div className="p-5 rounded-2xl bg-blue-50/70 border border-blue-200 space-y-3">
                  <div className="flex items-center gap-2">
                    <Building2 className="w-4 h-4 text-blue-700" />
                    <h3 className="text-xs font-bold text-blue-900 uppercase tracking-wide">
                      Municipal Officer Action Station
                    </h3>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        Transition Complaint Status
                      </label>
                      <select
                        value={targetStatus}
                        onChange={(e) => setTargetStatus(e.target.value as ComplaintStatus)}
                        className="w-full p-2.5 rounded-xl border border-slate-200 text-xs text-slate-800 bg-white"
                      >
                        <option value="In Progress">In Progress (Work commenced)</option>
                        <option value="Resolved">Resolved (Complete resolution)</option>
                        <option value="Rejected">Rejected (Duplicate or out of jurisdiction)</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        Attach Resolution Proof Image
                      </label>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handleAfterPhotoSelect}
                        className="w-full text-xs text-slate-600 file:mr-2 file:py-1.5 file:px-3 file:rounded-xl file:border-0 file:text-xs file:font-semibold file:bg-blue-600 file:text-white hover:file:bg-blue-700"
                      />
                    </div>
                  </div>

                  {afterPhotoPreview && (
                    <div className="mt-2">
                      <p className="text-[11px] text-slate-600 mb-1">Proof Preview:</p>
                      <img
                        src={afterPhotoPreview}
                        alt="Resolution Preview"
                        className="w-24 h-24 object-cover rounded-xl border border-blue-300"
                      />
                    </div>
                  )}

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Official Remarks / Work Log
                    </label>
                    <textarea
                      rows={2}
                      value={officerRemarks}
                      onChange={(e) => setOfficerRemarks(e.target.value)}
                      placeholder="e.g. Cold asphalt patching completed, site leveled and traffic reopened..."
                      className="w-full p-2.5 rounded-xl border border-slate-200 text-xs text-slate-800 bg-white resize-none"
                    />
                  </div>

                  <button
                    onClick={handleOfficerUpdate}
                    disabled={isUpdatingStatus}
                    className="w-full py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow-xs hover:shadow-md transition-all flex items-center justify-center gap-2"
                  >
                    {isUpdatingStatus ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle2 className="w-4 h-4" />}
                    <span>Submit Status Update & Remarks</span>
                  </button>
                </div>
              )}

              {/* 3. ADMIN: Assign Complaint to Officer */}
              {user?.role === 'admin' && (
                <div className="p-5 rounded-2xl bg-purple-50/70 border border-purple-200 space-y-3">
                  <div className="flex items-center gap-2">
                    <ShieldCheck className="w-4 h-4 text-purple-700" />
                    <h3 className="text-xs font-bold text-purple-900 uppercase tracking-wide">
                      Admin Command Console — Assign Officer
                    </h3>
                  </div>

                  <div className="flex flex-col sm:flex-row gap-2">
                    <select
                      value={selectedOfficerId}
                      onChange={(e) => setSelectedOfficerId(e.target.value)}
                      className="flex-1 p-2.5 rounded-xl border border-slate-200 text-xs text-slate-800 bg-white"
                    >
                      <option value="">Select Municipal Officer to Assign...</option>
                      {officersList.map((officer) => (
                        <option key={officer.id} value={officer.id}>
                          {officer.name} — {officer.department || 'Highways'} ({officer.ward || 'Thanjavur'})
                        </option>
                      ))}
                    </select>

                    <button
                      onClick={handleAdminAssign}
                      disabled={isAssigning || !selectedOfficerId}
                      className="px-5 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-xs font-bold disabled:opacity-50 transition-colors flex items-center justify-center gap-1.5"
                    >
                      {isAssigning ? <Loader2 className="w-4 h-4 animate-spin" /> : <ArrowRight className="w-4 h-4" />}
                      <span>Assign Task</span>
                    </button>
                  </div>
                </div>
              )}
            </>
          )}
        </div>

        {/* Modal Footer */}
        <div className="px-6 py-3.5 bg-slate-50 border-t border-slate-200 flex justify-end">
          <button
            onClick={onClose}
            className="px-5 py-2 rounded-xl bg-slate-900 hover:bg-black text-white text-xs font-bold transition-colors"
          >
            Close Details
          </button>
        </div>
      </div>
    </div>
  );
};
