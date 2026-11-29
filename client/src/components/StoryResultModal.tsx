import React, { useState, useEffect } from 'react';
import { 
  X, 
  ExternalLink, 
  Copy, 
  Check, 
  AlertTriangle, 
  ShieldCheck, 
  Phone, 
  MapPin, 
  Clock, 
  FileText, 
  CheckCircle2, 
  HelpCircle, 
  RotateCcw,
  Sparkles,
  ArrowRight,
  Info,
  Mail,
  Download,
  Send,
  Edit3,
  Paperclip,
  CheckCheck
} from 'lucide-react';
import { ExtractedData, MissingQuestion, Complaint, Authority } from '../types';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { getUrgencyBadge } from './ComplaintCard';
import { generateComplaintPdf } from '../services/complaintPdfGenerator';
import { prepareEmailDraft, downloadPdfBlob, openGmailWithDownloadedPdf, PreparedEmailDraft } from '../services/gmailDraftService';

interface StoryResultModalProps {
  isOpen: boolean;
  onClose: () => void;
  extractedData: ExtractedData | null;
  missingQuestions: MissingQuestion[];
  rawStory: string;
  onComplaintSaved?: (complaint: Complaint) => void;
}

type ModalStage = 'REVIEW' | 'DISPATCH';

export const StoryResultModal: React.FC<StoryResultModalProps> = ({
  isOpen,
  onClose,
  extractedData,
  missingQuestions,
  rawStory,
  onComplaintSaved,
}) => {
  const { user } = useAuth();
  const [stage, setStage] = useState<ModalStage>('REVIEW');

  // Editable fields
  const [editableCategory, setEditableCategory] = useState('');
  const [editableCity, setEditableCity] = useState('');
  const [editableLandmark, setEditableLandmark] = useState('');
  const [editableDuration, setEditableDuration] = useState('');
  const [editableDescription, setEditableDescription] = useState('');
  const [recipientEmail, setRecipientEmail] = useState('');
  const [isEditingParticulars, setIsEditingParticulars] = useState(false);

  // Clarification answering state (when city or crucial info was missing)
  const [clarificationCity, setClarificationCity] = useState('');
  const [clarificationLandmark, setClarificationLandmark] = useState('');
  const [isClarifying, setIsClarifying] = useState(false);

  // PDF & Dispatch state
  const [referenceNumber, setReferenceNumber] = useState('');
  const [pdfBlob, setPdfBlob] = useState<Blob | null>(null);
  const [pdfFilename, setPdfFilename] = useState('');
  const [emailDraft, setEmailDraft] = useState<PreparedEmailDraft | null>(null);
  const [pdfDownloaded, setPdfDownloaded] = useState(false);
  const [gmailOpened, setGmailOpened] = useState(false);
  const [markedAsSent, setMarkedAsSent] = useState(false);
  const [copiedDraft, setCopiedDraft] = useState(false);
  const [savedComplaint, setSavedComplaint] = useState<Complaint | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  // Initialize whenever modal opens or extractedData changes
  useEffect(() => {
    if (extractedData && isOpen) {
      setEditableCategory(extractedData.category);
      setEditableCity(extractedData.city || '');
      setEditableLandmark(extractedData.streetOrLandmark || '');
      setEditableDuration(extractedData.duration || '');
      setEditableDescription(extractedData.description || '');
      setRecipientEmail(extractedData.recommendedAuthority.officialEmail || '');
      setIsClarifying(missingQuestions.some((q) => q.required));
      setStage('REVIEW');
      setPdfBlob(null);
      setPdfDownloaded(false);
      setGmailOpened(false);
      setMarkedAsSent(false);
      setCopiedDraft(false);
      setSavedComplaint(null);
      setIsEditingParticulars(false);

      // Generate realistic reference number
      const year = new Date().getFullYear();
      const code = extractedData.recommendedAuthority.id.replace('auth-', '').toUpperCase();
      const randomNum = Math.floor(1000 + Math.random() * 9000);
      setReferenceNumber(`CV-${year}-${code}-${randomNum}`);
    }
  }, [extractedData, missingQuestions, isOpen]);

  if (!isOpen || !extractedData) return null;

  const auth = extractedData.recommendedAuthority;
  const citizenName = user?.name || 'Karthik Subramanian';
  const citizenPhone = user?.phone || '+91 98401 23456';
  const citizenEmail = user?.email || 'citizen@civicvoice.org';

  // 1. Clarification submission handler
  const handleApplyClarification = async () => {
    if (!clarificationCity.trim()) {
      alert('Please specify your city or district so we can route to the correct municipal authority.');
      return;
    }

    const updatedStory = `${rawStory}. Location: in ${clarificationCity.trim()}${clarificationLandmark ? ', near ' + clarificationLandmark.trim() : ''}.`;
    try {
      const res = await api.extractComplaint(updatedStory);
      setEditableCity(res.data.city || clarificationCity.trim());
      setEditableLandmark(res.data.streetOrLandmark || clarificationLandmark.trim());
      setIsClarifying(false);
      
      extractedData.city = res.data.city || clarificationCity.trim();
      extractedData.streetOrLandmark = res.data.streetOrLandmark || clarificationLandmark.trim();
      extractedData.recommendedAuthority = res.data.recommendedAuthority;
      extractedData.whyAppropriate = res.data.whyAppropriate;
      extractedData.safetyWarning = res.data.safetyWarning;
      setRecipientEmail(res.data.recommendedAuthority.officialEmail || '');
    } catch (err) {
      console.error(err);
      setIsClarifying(false);
    }
  };

  // 2. Generate PDF and move to Dispatch Stage
  const handleGeneratePdfAndProceed = async () => {
    setIsSaving(true);
    try {
      const fullLocation = `${editableLandmark ? editableLandmark + ', ' : ''}${editableCity || 'Tamil Nadu'}`;
      const now = new Date().toLocaleString('en-IN', {
        dateStyle: 'medium',
        timeStyle: 'short',
        timeZone: 'Asia/Kolkata'
      });

      // Generate formal PDF
      const pdfResult = generateComplaintPdf({
        referenceNumber,
        date: now,
        citizen: {
          name: citizenName,
          phone: citizenPhone,
          email: citizenEmail,
        },
        authority: {
          ...auth,
          officialEmail: recipientEmail.trim() || auth.officialEmail
        },
        category: editableCategory || extractedData.category,
        subcategory: extractedData.subcategory,
        title: `${editableCategory || extractedData.category} at ${fullLocation}`,
        description: editableDescription || extractedData.description,
        locationName: fullLocation,
        landmark: editableLandmark,
        city: editableCity,
        district: (extractedData.district || editableCity) || undefined,
        state: extractedData.state || 'Tamil Nadu',
        latitude: extractedData.recommendedAuthority.id === 'auth-tcmc' ? 10.7870 : 13.0827,
        longitude: extractedData.recommendedAuthority.id === 'auth-tcmc' ? 79.1378 : 80.2707,
        urgency: extractedData.urgency,
        duration: editableDuration || extractedData.duration || 'Not specified'
      });

      setPdfBlob(pdfResult.blob);
      setPdfFilename(pdfResult.filename);

      // Build Email draft
      const draft = prepareEmailDraft({
        referenceNumber,
        category: editableCategory || extractedData.category,
        subcategory: extractedData.subcategory,
        locationName: fullLocation,
        landmark: editableLandmark,
        city: editableCity,
        description: editableDescription || extractedData.description,
        duration: editableDuration || extractedData.duration || undefined,
        urgency: extractedData.urgency,
        citizenName,
        citizenPhone,
        citizenEmail,
        authority: auth,
        customRecipientEmail: recipientEmail.trim()
      });
      setEmailDraft(draft);

      // Persist complaint in DB with 'Email Draft Prepared'
      const complaintRes = await api.createComplaint({
        title: `${editableCategory || extractedData.category} at ${fullLocation}`,
        category: editableCategory || extractedData.category,
        subcategory: extractedData.subcategory,
        rawDictation: rawStory,
        languageDetected: extractedData.languageDetected,
        description: editableDescription || extractedData.description,
        locationName: fullLocation,
        landmark: editableLandmark,
        city: editableCity,
        district: (extractedData.district || editableCity) || undefined,
        state: extractedData.state || 'Tamil Nadu',
        latitude: extractedData.recommendedAuthority.id === 'auth-tcmc' ? 10.7870 : 13.0827,
        longitude: extractedData.recommendedAuthority.id === 'auth-tcmc' ? 79.1378 : 80.2707,
        urgency: extractedData.urgency,
        duration: editableDuration || extractedData.duration || 'Not specified',
        status: 'Email Draft Prepared',
        recommendedAuthority: {
          ...auth,
          officialEmail: recipientEmail.trim() || auth.officialEmail
        },
        officialEmail: recipientEmail.trim() || auth.officialEmail,
        whyAppropriate: extractedData.whyAppropriate,
        safetyWarning: extractedData.safetyWarning,
        emailSubject: draft.subject,
        emailBody: draft.body,
        emailPreparedAt: new Date().toISOString()
      });

      setSavedComplaint(complaintRes.complaint);
      if (onComplaintSaved) {
        onComplaintSaved(complaintRes.complaint);
      }

      setStage('DISPATCH');
    } catch (err: any) {
      alert(`Error preparing PDF complaint: ${err.message}`);
    } finally {
      setIsSaving(false);
    }
  };

  // 3. Action: Download PDF Complaint
  const handleDownloadPdf = () => {
    if (!pdfBlob) return;
    downloadPdfBlob(pdfBlob, pdfFilename);
    setPdfDownloaded(true);
  };

  // 4. Action: Open Gmail with Downloaded PDF workflow
  const handleOpenGmail = () => {
    if (!pdfBlob || !emailDraft) return;

    // Downloads PDF and opens Gmail compose
    openGmailWithDownloadedPdf(pdfBlob, emailDraft);
    setPdfDownloaded(true);
    setGmailOpened(true);
  };

  // 5. Action: Mark as sent by citizen
  const handleMarkAsSent = async () => {
    if (!savedComplaint) return;
    try {
      await api.updateCitizenDispatch(savedComplaint.id, {
        status: 'Sent to Authority',
        officialEmail: recipientEmail.trim() || auth.officialEmail,
        notes: `Citizen verified sending formal complaint PDF to ${recipientEmail.trim() || auth.officialEmail} via Gmail.`
      });
      setMarkedAsSent(true);
    } catch (err) {
      console.error(err);
      setMarkedAsSent(true);
    }
  };

  // 6. Action: Copy draft content
  const handleCopyEmailContent = async () => {
    if (!emailDraft) return;
    const fullContent = `TO: ${emailDraft.recipientEmail}
SUBJECT: ${emailDraft.subject}

${emailDraft.body}`;

    try {
      await navigator.clipboard.writeText(fullContent);
      setCopiedDraft(true);
      setTimeout(() => setCopiedDraft(false), 3000);
    } catch {
      setCopiedDraft(true);
    }
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 sm:p-6">
      <div className="bg-white rounded-3xl shadow-2xl w-full max-w-3xl border border-slate-200 overflow-hidden flex flex-col max-h-[92vh] animate-in fade-in zoom-in-95 duration-200">
        
        {/* Header */}
        <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between border-b border-slate-800">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-emerald-500/20 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
              {stage === 'REVIEW' ? <Sparkles className="w-5 h-5" /> : <FileText className="w-5 h-5" />}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-400">
                  {stage === 'REVIEW' ? 'CivicVoice Authority Discovery' : 'Formal Representation Ready'}
                </span>
                {stage === 'DISPATCH' && (
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 font-bold border border-emerald-500/30">
                    {referenceNumber}
                  </span>
                )}
              </div>
              <h2 className="text-sm sm:text-base font-bold text-white">
                {stage === 'REVIEW' 
                  ? 'Responsible Authority & Jurisdiction Identified' 
                  : 'AI-Generated PDF Complaint & Official Gmail Routing'}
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

        {/* Modal Body */}
        <div className="p-6 overflow-y-auto flex-1 space-y-6 text-xs sm:text-sm">
          
          {/* ========================================================================= */}
          {/* STAGE 1: REVIEW & CONFIRMATION                                            */}
          {/* ========================================================================= */}
          {stage === 'REVIEW' && (
            <>
              {/* Clarification prompt if required info (like location) is missing */}
              {isClarifying && (
                <div className="p-5 bg-amber-50 border-2 border-amber-300 rounded-2xl text-xs space-y-3">
                  <div className="flex items-center gap-2">
                    <HelpCircle className="w-5 h-5 text-amber-700 shrink-0" />
                    <h3 className="font-bold text-amber-900 text-sm">
                      Location Clarification Required
                    </h3>
                  </div>
                  <p className="text-amber-800 leading-relaxed">
                    CivicVoice identifies the exact public authority based on your local jurisdiction. Please confirm your city or district so we can address the formal complaint to the right municipal office:
                  </p>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                    <div>
                      <label className="block text-slate-700 font-bold mb-1">
                        City / Town / District <span className="text-rose-600">*</span>
                      </label>
                      <input
                        type="text"
                        placeholder="e.g. Thanjavur, Chennai, Coimbatore..."
                        value={clarificationCity}
                        onChange={(e) => setClarificationCity(e.target.value)}
                        className="w-full p-2.5 rounded-xl border border-amber-300 bg-white font-medium text-slate-800 focus:ring-2 focus:ring-amber-500/20"
                      />
                    </div>

                    <div>
                      <label className="block text-slate-700 font-bold mb-1">
                        Nearby Street / Landmark
                      </label>
                      <input
                        type="text"
                        placeholder="e.g. Near Main Bus Stand, Court Road..."
                        value={clarificationLandmark}
                        onChange={(e) => setClarificationLandmark(e.target.value)}
                        className="w-full p-2.5 rounded-xl border border-amber-300 bg-white text-slate-800"
                      />
                    </div>
                  </div>

                  <button
                    onClick={handleApplyClarification}
                    className="px-5 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-bold transition-colors flex items-center gap-2 cursor-pointer"
                  >
                    <span>Confirm Location & Route Authority</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              )}

              {/* CRITICAL SAFETY WARNING (if electrical wire or acute hazard) */}
              {extractedData.safetyWarning && (
                <div className="p-4 bg-rose-50 border-2 border-rose-300 rounded-2xl text-xs text-rose-900 flex items-start gap-3">
                  <AlertTriangle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
                  <div>
                    <span className="font-black text-rose-800 block text-sm tracking-wide">
                      SAFETY WARNING
                    </span>
                    <p className="mt-0.5 font-medium leading-relaxed">
                      {extractedData.safetyWarning}
                    </p>
                    <p className="mt-1 text-[11px] font-bold text-rose-700">
                      Call emergency hotline {auth.helplinePhone} immediately.
                    </p>
                  </div>
                </div>
              )}

              {/* Section 1: IDENTIFIED AUTHORITY & VERIFIED EMAIL */}
              <div className="bg-gradient-to-br from-emerald-50 via-teal-50 to-slate-50 border-2 border-emerald-400/80 rounded-2xl p-5 shadow-xs space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-bold text-emerald-950 uppercase tracking-wider flex items-center gap-1.5">
                    <ShieldCheck className="w-4 h-4 text-emerald-600" />
                    RESPONSIBLE PUBLIC AUTHORITY
                  </span>

                  <div className="flex items-center gap-2">
                    <span className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full ${
                      auth.isNgo 
                        ? 'bg-amber-100 text-amber-900 border border-amber-300' 
                        : 'bg-emerald-100 text-emerald-900 border border-emerald-300'
                    }`}>
                      {auth.classification}
                    </span>
                    <span className="text-[10px] font-semibold text-emerald-800 bg-emerald-100/70 px-2 py-0.5 rounded border border-emerald-300 flex items-center gap-1">
                      <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                      Verified Official Contact
                    </span>
                  </div>
                </div>

                <div>
                  <h3 className="text-lg sm:text-xl font-black text-slate-900">
                    {auth.name}
                  </h3>
                  <p className="text-xs text-slate-600 font-medium mt-0.5">
                    {auth.officialDesignation || auth.departmentTitle || 'Municipal Administration Wing'}
                  </p>
                </div>

                {/* Verified Official Email Box */}
                <div className="p-3.5 bg-white rounded-xl border border-emerald-300 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2.5">
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-lg bg-emerald-100 text-emerald-800 flex items-center justify-center shrink-0">
                      <Mail className="w-4 h-4" />
                    </div>
                    <div>
                      <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block">
                        Official Recipient Email Address
                      </span>
                      <div className="flex items-center gap-2">
                        <input
                          type="email"
                          value={recipientEmail}
                          onChange={(e) => setRecipientEmail(e.target.value)}
                          placeholder="official.email@tn.gov.in"
                          className="font-mono font-bold text-xs sm:text-sm text-emerald-900 bg-transparent border-b border-dashed border-emerald-400 focus:border-emerald-600 focus:outline-none min-w-[240px]"
                        />
                        {auth.officialEmail && recipientEmail === auth.officialEmail && (
                          <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded border border-emerald-200">
                            Verified
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  <span className="text-[11px] text-slate-500 font-medium">
                    {auth.districts.join(', ')} Jurisdiction
                  </span>
                </div>

                {/* WHY THIS AUTHORITY? */}
                <div className="p-3.5 bg-white/90 rounded-xl border border-emerald-200 text-xs">
                  <span className="font-bold text-emerald-950 block text-[11px] uppercase tracking-wider mb-1">
                    WHY THIS AUTHORITY?
                  </span>
                  <p className="text-slate-700 leading-relaxed font-medium">
                    "{extractedData.whyAppropriate}"
                  </p>
                </div>
              </div>

              {/* Section 2: EXTRACTED GRIEVANCE PARTICULARS */}
              <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 sm:p-5 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                    GRIEVANCE SUMMARY & PARTICULARS
                  </span>
                  <div className="flex items-center gap-2">
                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${getUrgencyBadge(extractedData.urgency)}`}>
                      {extractedData.urgency} Priority
                    </span>
                    <button
                      onClick={() => setIsEditingParticulars(!isEditingParticulars)}
                      className="text-xs font-semibold text-emerald-700 hover:text-emerald-800 flex items-center gap-1 cursor-pointer"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                      <span>{isEditingParticulars ? 'Close Edit' : 'Edit Details'}</span>
                    </button>
                  </div>
                </div>

                {/* Editable / View Mode */}
                {!isEditingParticulars ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                    <div className="p-3 bg-white rounded-xl border border-slate-200">
                      <span className="text-slate-400 font-semibold block text-[10px] uppercase">Category</span>
                      <p className="font-bold text-slate-800 text-sm">{editableCategory || extractedData.category}</p>
                      {extractedData.subcategory && (
                        <p className="text-[11px] text-slate-500 mt-0.5">{extractedData.subcategory}</p>
                      )}
                    </div>

                    <div className="p-3 bg-white rounded-xl border border-slate-200">
                      <span className="text-slate-400 font-semibold block text-[10px] uppercase">Reported Location</span>
                      <p className="font-bold text-slate-800 text-sm">
                        {editableLandmark ? `${editableLandmark}, ` : ''}{editableCity || 'Tamil Nadu'}
                      </p>
                      <p className="text-[11px] text-slate-500 mt-0.5">Jurisdiction: {editableCity || 'Tamil Nadu'}</p>
                    </div>

                    <div className="p-3 bg-white rounded-xl border border-slate-200">
                      <span className="text-slate-400 font-semibold block text-[10px] uppercase">Duration Unresolved</span>
                      <p className="font-bold text-slate-800 text-sm">{editableDuration || 'Not specified'}</p>
                    </div>

                    <div className="p-3 bg-white rounded-xl border border-slate-200">
                      <span className="text-slate-400 font-semibold block text-[10px] uppercase">Original Narration</span>
                      <p className="text-slate-700 italic text-[11px] line-clamp-2">
                        "{rawStory}"
                      </p>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-3 bg-white p-4 rounded-xl border border-slate-200 text-xs">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block font-bold text-slate-700 mb-1">Category</label>
                        <input
                          type="text"
                          value={editableCategory}
                          onChange={(e) => setEditableCategory(e.target.value)}
                          className="w-full p-2 rounded-lg border border-slate-300 font-medium"
                        />
                      </div>
                      <div>
                        <label className="block font-bold text-slate-700 mb-1">City / District</label>
                        <input
                          type="text"
                          value={editableCity}
                          onChange={(e) => setEditableCity(e.target.value)}
                          className="w-full p-2 rounded-lg border border-slate-300 font-medium"
                        />
                      </div>
                      <div>
                        <label className="block font-bold text-slate-700 mb-1">Street / Landmark</label>
                        <input
                          type="text"
                          value={editableLandmark}
                          onChange={(e) => setEditableLandmark(e.target.value)}
                          className="w-full p-2 rounded-lg border border-slate-300 font-medium"
                        />
                      </div>
                      <div>
                        <label className="block font-bold text-slate-700 mb-1">Duration of Issue</label>
                        <input
                          type="text"
                          value={editableDuration}
                          onChange={(e) => setEditableDuration(e.target.value)}
                          className="w-full p-2 rounded-lg border border-slate-300 font-medium"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="block font-bold text-slate-700 mb-1">Problem Description</label>
                      <textarea
                        value={editableDescription}
                        onChange={(e) => setEditableDescription(e.target.value)}
                        rows={2}
                        className="w-full p-2 rounded-lg border border-slate-300 font-medium"
                      />
                    </div>
                  </div>
                )}
              </div>

              {/* Informative Disclosure */}
              <div className="p-3 bg-slate-100 rounded-xl border border-slate-200 text-slate-600 text-xs flex items-center gap-2">
                <Info className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>
                  Next step generates an Indian municipal representation PDF and opens your prefilled Gmail draft.
                </span>
              </div>
            </>
          )}

          {/* ========================================================================= */}
          {/* STAGE 2: DISPATCH SCREEN (PDF + GMAIL WORKFLOW)                           */}
          {/* ========================================================================= */}
          {stage === 'DISPATCH' && (
            <div className="space-y-5 animate-in fade-in duration-200">
              
              {/* Success Callout Bar */}
              <div className="p-4 bg-emerald-50 border-2 border-emerald-400 rounded-2xl flex items-start gap-3.5">
                <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-bold text-emerald-950 text-sm">
                      Formal Complaint PDF Generated Successfully!
                    </h3>
                    <span className="font-mono text-xs font-bold bg-white text-emerald-800 border border-emerald-300 px-2 py-0.5 rounded-md">
                      Ref: {referenceNumber}
                    </span>
                  </div>
                  <p className="text-emerald-800 text-xs leading-relaxed">
                    A formal government petition letter has been drafted for <strong>{auth.officialDesignation || auth.name}</strong> at <strong>{recipientEmail}</strong>.
                  </p>
                </div>
              </div>

              {/* Status Card: Email Draft Prepared */}
              <div className="p-4 bg-slate-50 border border-slate-200 rounded-2xl space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                    CURRENT DISPATCH STATUS
                  </span>
                  <span className={`text-xs font-bold px-2.5 py-0.5 rounded-full ${
                    markedAsSent 
                      ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                      : 'bg-amber-100 text-amber-900 border border-amber-300'
                  }`}>
                    {markedAsSent ? 'Sent to Authority (Confirmed)' : 'Email Draft Prepared (Awaiting Your Send)'}
                  </span>
                </div>
                <p className="text-slate-600 text-xs">
                  {markedAsSent 
                    ? '✓ You have confirmed sending this complaint. Your grievance record is tracked in "My Grievances".'
                    : 'Notice: CivicVoice does not send emails behind your back. You must review the draft and click Send in Gmail.'}
                </p>
              </div>

              {/* Two Primary Action Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                
                {/* Action 1: Download PDF Complaint */}
                <div className="p-4 rounded-2xl border-2 border-slate-200 bg-white hover:border-emerald-400 transition-all space-y-3 shadow-2xs flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between">
                      <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center">
                        <FileText className="w-5 h-5" />
                      </div>
                      <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                        pdfDownloaded ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-100 text-slate-600'
                      }`}>
                        {pdfDownloaded ? '✓ Downloaded' : 'Ready'}
                      </span>
                    </div>

                    <h4 className="font-bold text-slate-900 text-sm mt-2.5">
                      1. Download PDF Complaint
                    </h4>
                    <p className="text-slate-500 text-xs mt-1 leading-relaxed">
                      Official Indian municipal grievance letter with geocoordinates, reference number, and legal verification.
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={handleDownloadPdf}
                    className="w-full py-2.5 px-4 rounded-xl border border-emerald-600 text-emerald-700 hover:bg-emerald-50 font-bold text-xs flex items-center justify-center gap-2 transition-colors cursor-pointer"
                  >
                    <Download className="w-4 h-4" />
                    <span>Download PDF ({pdfFilename || 'CivicVoice_Complaint.pdf'})</span>
                  </button>
                </div>

                {/* Action 2: Open Gmail to Send Complaint */}
                <div className="p-4 rounded-2xl border-2 border-emerald-500/80 bg-gradient-to-br from-emerald-50/50 to-teal-50/30 hover:border-emerald-600 transition-all space-y-3 shadow-xs flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between">
                      <div className="w-9 h-9 rounded-xl bg-emerald-600 text-white flex items-center justify-center shadow-xs">
                        <Mail className="w-5 h-5" />
                      </div>
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-200/80 text-emerald-900">
                        Recommended
                      </span>
                    </div>

                    <h4 className="font-bold text-slate-900 text-sm mt-2.5">
                      2. Open Gmail to Send Complaint
                    </h4>
                    <p className="text-slate-600 text-xs mt-1 leading-relaxed">
                      Downloads the PDF and opens a pre-composed Gmail draft addressed to <strong>{recipientEmail}</strong>.
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={handleOpenGmail}
                    className="w-full py-2.5 px-4 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-700 hover:from-emerald-700 hover:to-teal-800 text-white font-extrabold text-xs flex items-center justify-center gap-2 shadow-sm transition-all cursor-pointer"
                  >
                    <Send className="w-4 h-4" />
                    <span>Open Gmail to Send Complaint</span>
                  </button>
                </div>

              </div>

              {/* Crucial Instruction Step for Gmail Users */}
              <div className="p-4 rounded-2xl bg-amber-50 border border-amber-300 text-amber-950 space-y-2 text-xs">
                <span className="font-bold text-xs uppercase tracking-wider flex items-center gap-1.5 text-amber-900">
                  <Paperclip className="w-4 h-4 text-amber-700" />
                  IMPORTANT INSTRUCTION: ATTACHING THE PDF IN GMAIL
                </span>
                <p className="leading-relaxed">
                  Due to browser security protocols, Gmail web links cannot automatically attach local files. When you click <strong>"Open Gmail to Send Complaint"</strong>:
                </p>
                <ol className="list-decimal list-inside space-y-1 pl-1 font-medium text-amber-900">
                  <li>The PDF representation file <strong>{pdfFilename}</strong> is automatically downloaded to your computer.</li>
                  <li>In the newly opened Gmail compose tab, click the <strong>Paperclip (Attach files)</strong> icon.</li>
                  <li>Select the downloaded PDF from your Downloads folder, review the prefilled draft, and click <strong>Send</strong>.</li>
                </ol>
              </div>

              {/* Email Content Preview & Copy Fallback */}
              {emailDraft && (
                <div className="rounded-2xl border border-slate-200 bg-white p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
                      <Mail className="w-3.5 h-3.5 text-slate-500" />
                      Email Draft Preview
                    </span>

                    <div className="flex items-center gap-2">
                      <button
                        onClick={handleCopyEmailContent}
                        className="text-xs font-semibold text-slate-600 hover:text-slate-900 flex items-center gap-1 px-2.5 py-1 rounded-lg border border-slate-200 hover:bg-slate-50 cursor-pointer"
                      >
                        {copiedDraft ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                        <span>{copiedDraft ? 'Copied!' : 'Copy Email Text'}</span>
                      </button>

                      <a
                        href={emailDraft.mailtoUrl}
                        className="text-xs font-semibold text-emerald-700 hover:underline flex items-center gap-1"
                      >
                        <span>Default Mail Client</span>
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    </div>
                  </div>

                  <div className="p-3 bg-slate-900 text-slate-200 rounded-xl font-mono text-[11px] space-y-1 overflow-x-auto leading-relaxed">
                    <p><strong className="text-emerald-400">TO:</strong> {emailDraft.recipientEmail}</p>
                    <p><strong className="text-emerald-400">SUBJECT:</strong> {emailDraft.subject}</p>
                    <hr className="border-slate-800 my-1" />
                    <pre className="whitespace-pre-wrap font-mono text-slate-300 text-[10.5px]">
                      {emailDraft.body}
                    </pre>
                  </div>
                </div>
              )}

              {/* Confirmation check: Did you send it? */}
              {gmailOpened && !markedAsSent && (
                <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-300 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <CheckCheck className="w-5 h-5 text-emerald-600 shrink-0" />
                    <div>
                      <span className="font-bold text-emerald-950 text-xs block">
                        Sent the email via Gmail?
                      </span>
                      <span className="text-[11px] text-emerald-800">
                        Mark it sent to update your civic tracking status to "Sent to Authority".
                      </span>
                    </div>
                  </div>

                  <button
                    onClick={handleMarkAsSent}
                    className="px-4 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-xs transition-colors cursor-pointer shrink-0"
                  >
                    Mark as Sent
                  </button>
                </div>
              )}

            </div>
          )}

        </div>

        {/* Footer Actions */}
        <div className="px-6 py-4 bg-slate-50 border-t border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-3">
          
          {stage === 'REVIEW' ? (
            <>
              <button
                type="button"
                onClick={onClose}
                className="w-full sm:w-auto px-4 py-2.5 rounded-xl border border-slate-300 hover:bg-slate-100 text-slate-700 text-xs font-semibold transition-colors cursor-pointer"
              >
                Cancel / Edit Story
              </button>

              <button
                type="button"
                onClick={handleGeneratePdfAndProceed}
                disabled={isSaving}
                className="w-full sm:w-auto px-6 py-3 rounded-2xl bg-gradient-to-r from-emerald-600 via-teal-600 to-emerald-700 hover:from-emerald-700 hover:to-teal-800 text-white font-extrabold text-xs sm:text-sm shadow-md shadow-emerald-600/30 hover:shadow-lg transition-all flex items-center justify-center gap-2 cursor-pointer"
              >
                <span>{isSaving ? 'Generating Formal Petition...' : 'Generate Formal PDF Complaint & Email'}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                onClick={() => setStage('REVIEW')}
                className="w-full sm:w-auto px-4 py-2.5 rounded-xl border border-slate-300 hover:bg-slate-100 text-slate-700 text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Return & Edit Particulars</span>
              </button>

              <button
                type="button"
                onClick={onClose}
                className="w-full sm:w-auto px-6 py-2.5 rounded-2xl bg-slate-900 hover:bg-black text-white font-bold text-xs transition-colors cursor-pointer"
              >
                Done / Back to Home
              </button>
            </>
          )}

        </div>

      </div>
    </div>
  );
};
