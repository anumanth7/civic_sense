import React, { useState, useRef, useEffect } from 'react';
import { 
  X, 
  Sparkles, 
  ArrowRight, 
  Check, 
  MapPin, 
  AlertTriangle, 
  Clock, 
  CheckCircle2, 
  HelpCircle, 
  Edit3, 
  RotateCcw, 
  Upload, 
  Navigation, 
  Send,
  Loader2,
  Volume2
} from 'lucide-react';
import { api } from '../services/api';
import { Complaint, ExtractedData, MissingQuestion, UrgencyLevel } from '../types';

interface ReportIssueModalProps {
  isOpen: boolean;
  onClose: () => void;
  onComplaintSubmitted: (complaint: Complaint) => void;
}

type Step = 'dictate' | 'clarify' | 'confirm' | 'success';

const SAMPLE_DICTATIONS = [
  {
    label: 'Pothole near bus stop (English - Prompt Spec)',
    lang: 'English',
    text: 'There is a big pothole near the bus stop in Thanjavur. It has been there for two weeks and two-wheelers are struggling to cross it.'
  },
  {
    label: 'Overflowing garbage bin (Tanglish)',
    lang: 'Tanglish',
    text: 'Inga Rajappa Nagar street corner la kuppai thotti full ah overflow aagi roattula paravi kedakku. Rendu naala yaarum edukala romba smell adikuthu.'
  },
  {
    label: 'Streetlights not working (Tanglish)',
    lang: 'Tanglish',
    text: 'Kamarajar Salai la anju streetlight thodarnthu eriyala. Night time la safe ah illa, students romba payapaduraanga.'
  },
  {
    label: 'Vague location (Triggers Clarification Question)',
    lang: 'Tanglish',
    text: 'Inga bus stop kitta periya kuzhi irukku, two-wheelers vilunthu poraanga.'
  },
  {
    label: 'Water pipeline burst (Tamil)',
    lang: 'Tamil',
    text: 'மெடிக்கல் காலேஜ் ரோடு சந்திப்பில் குடிநீர் குழாய் உடைந்து நான்கு மணி நேரமாக தண்ணீர் சாலையில் வீணாகிறது.'
  }
];

const CATEGORY_OPTIONS = [
  'Road Damage & Potholes',
  'Sanitation & Garbage',
  'Water Supply & Leakage',
  'Streetlighting & Electrical',
  'Drainage & Sewage Overflow',
  'Public Hazards & Fallen Trees',
];

const URGENCY_OPTIONS: UrgencyLevel[] = ['Low', 'Medium', 'High', 'Critical'];

export const ReportIssueModal: React.FC<ReportIssueModalProps> = ({
  isOpen,
  onClose,
  onComplaintSubmitted,
}) => {
  const [step, setStep] = useState<Step>('dictate');
  const [dictatedText, setDictatedText] = useState('');
  const [isExtracting, setIsExtracting] = useState(false);
  const [extractError, setExtractError] = useState<string | null>(null);

  // Extracted fields for editing
  const [extracted, setExtracted] = useState<ExtractedData | null>(null);
  const [missingQuestions, setMissingQuestions] = useState<MissingQuestion[]>([]);
  const [clarificationAnswers, setClarificationAnswers] = useState<Record<string, string>>({});

  // Editable fields during confirmation
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('');
  const [description, setDescription] = useState('');
  const [locationName, setLocationName] = useState('');
  const [landmark, setLandmark] = useState('');
  const [urgency, setUrgency] = useState<UrgencyLevel>('Medium');
  const [duration, setDuration] = useState('');
  const [latitude, setLatitude] = useState<number | null>(null);
  const [longitude, setLongitude] = useState<number | null>(null);
  const [isGeolocating, setIsGeolocating] = useState(false);
  const [geoStatus, setGeoStatus] = useState<string | null>(null);

  // Evidence photo
  const [selectedPhoto, setSelectedPhoto] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const [isUploadingPhoto, setIsUploadingPhoto] = useState(false);

  // Submission state
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submittedComplaint, setSubmittedComplaint] = useState<Complaint | null>(null);

  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // Auto-focus textarea when modal opens
  useEffect(() => {
    if (isOpen && step === 'dictate') {
      setTimeout(() => {
        textareaRef.current?.focus();
      }, 150);
    }
  }, [isOpen, step]);

  if (!isOpen) return null;

  const handleReset = () => {
    setStep('dictate');
    setDictatedText('');
    setExtracted(null);
    setMissingQuestions([]);
    setClarificationAnswers({});
    setTitle('');
    setCategory('');
    setDescription('');
    setLocationName('');
    setLandmark('');
    setUrgency('Medium');
    setDuration('');
    setLatitude(null);
    setLongitude(null);
    setGeoStatus(null);
    setSelectedPhoto(null);
    setPhotoPreview(null);
    setSubmittedComplaint(null);
    setExtractError(null);
  };

  const handleSelectSample = (text: string) => {
    setDictatedText(text);
    textareaRef.current?.focus();
  };

  // Step 1 -> Step 2 / 3: Call NLP extraction API
  const handleProcessDictation = async () => {
    if (!dictatedText.trim()) {
      setExtractError('Please enter or dictate a complaint description first.');
      return;
    }

    setIsExtracting(true);
    setExtractError(null);

    try {
      const res = await api.extractComplaint(dictatedText);
      const data = res.data;
      setExtracted(data);

      // Populate initial editable fields
      setTitle(data.title);
      setCategory(data.category);
      setDescription(data.description);
      setLocationName(data.locationName || '');
      setLandmark(data.landmark || '');
      setUrgency(data.urgency);
      setDuration(data.duration || '');

      // Check if missing critical information
      if (res.missingQuestions && res.missingQuestions.length > 0) {
        setMissingQuestions(res.missingQuestions);
        // Pre-fill existing answers map
        const initialAnswers: Record<string, string> = {};
        res.missingQuestions.forEach(q => {
          initialAnswers[q.field] = '';
        });
        setClarificationAnswers(initialAnswers);
        setStep('clarify');
      } else {
        setStep('confirm');
      }
    } catch (err: any) {
      console.error(err);
      setExtractError(err.message || 'Failed to extract complaint details.');
    } finally {
      setIsExtracting(false);
    }
  };

  // Step 2: Apply Clarifications and proceed to confirmation
  const handleApplyClarifications = () => {
    // If user provided a location answer, apply it
    if (clarificationAnswers['locationName'] && clarificationAnswers['locationName'].trim()) {
      setLocationName(clarificationAnswers['locationName'].trim());
      setTitle(`${category} at ${clarificationAnswers['locationName'].trim()}`);
    }
    if (clarificationAnswers['landmark'] && clarificationAnswers['landmark'].trim()) {
      setLandmark(clarificationAnswers['landmark'].trim());
    }
    if (clarificationAnswers['duration'] && clarificationAnswers['duration'].trim()) {
      setDuration(clarificationAnswers['duration'].trim());
    }

    setStep('confirm');
  };

  // Geolocation handling
  const handleGetLocation = () => {
    if (!navigator.geolocation) {
      setGeoStatus('Geolocation is not supported by your browser.');
      return;
    }

    setIsGeolocating(true);
    setGeoStatus('Requesting GPS permission from device...');

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLatitude(pos.coords.latitude);
        setLongitude(pos.coords.longitude);
        setIsGeolocating(false);
        setGeoStatus(`GPS pinned: ${pos.coords.latitude.toFixed(4)}, ${pos.coords.longitude.toFixed(4)}`);
        
        // If location name is still empty, add default coordinate reference
        if (!locationName) {
          setLocationName(`GPS Location (${pos.coords.latitude.toFixed(4)}, ${pos.coords.longitude.toFixed(4)})`);
        }
      },
      (err) => {
        setIsGeolocating(false);
        setGeoStatus(`Permission denied or unavailable: ${err.message}. Please provide manual location.`);
      },
      { timeout: 10000, enableHighAccuracy: true }
    );
  };

  // Photo upload handling
  const handlePhotoSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      setSelectedPhoto(file);
      setPhotoPreview(URL.createObjectURL(file));
    }
  };

  // Final Confirmation -> Submit to Database
  const handleFinalSubmit = async () => {
    if (!category || !description || !locationName) {
      setExtractError('Please ensure Category, Description, and Location are filled.');
      return;
    }

    setIsSubmitting(true);
    setExtractError(null);

    try {
      let beforeImageUrl = photoPreview;
      
      // If photo was picked from device, upload it to the server
      if (selectedPhoto) {
        setIsUploadingPhoto(true);
        try {
          const uploadRes = await api.uploadImage(selectedPhoto);
          beforeImageUrl = uploadRes.imageUrl;
        } catch (uploadErr) {
          console.warn('Image upload fallback to preview:', uploadErr);
        } finally {
          setIsUploadingPhoto(false);
        }
      }

      // Compile clarifications history
      const clarificationsList = missingQuestions.map(q => ({
        question: q.question,
        answer: clarificationAnswers[q.field] || 'Not provided'
      })).filter(c => c.answer !== 'Not provided');

      const payload = {
        title: title || `${category} at ${locationName}`,
        category,
        rawDictation: dictatedText,
        languageDetected: extracted?.languageDetected || 'English',
        description,
        locationName,
        landmark,
        latitude,
        longitude,
        urgency,
        duration: duration || 'Not specified',
        beforeImageUrl,
        clarifications: clarificationsList
      };

      const res = await api.createComplaint(payload);
      setSubmittedComplaint(res.complaint);
      onComplaintSubmitted(res.complaint);
      setStep('success');
    } catch (err: any) {
      console.error('Final submit error:', err);
      setExtractError(err.message || 'Failed to submit complaint.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 sm:p-6">
      <div className="bg-white rounded-3xl shadow-2xl w-full max-w-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[92vh] animate-in fade-in zoom-in-95 duration-200">
        
        {/* Modal Header */}
        <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between border-b border-slate-800">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-emerald-500/20 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-white flex items-center gap-2">
                Report a Civic Grievance
              </h2>
              <p className="text-xs text-slate-400">
                Dictate via Wispr Flow • Auto-Structured • Rapid Resolution
              </p>
            </div>
          </div>
          <button
            onClick={() => {
              handleReset();
              onClose();
            }}
            className="text-slate-400 hover:text-white p-1.5 rounded-lg hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Stepper Progress Bar */}
        <div className="px-6 py-3 bg-slate-50 border-b border-slate-200 flex items-center justify-between text-xs font-medium">
          <div className="flex items-center gap-2">
            <span className={`w-5 h-5 rounded-full flex items-center justify-center text-[11px] font-bold ${
              step === 'dictate' ? 'bg-emerald-600 text-white' : 'bg-emerald-100 text-emerald-800'
            }`}>1</span>
            <span className={step === 'dictate' ? 'text-emerald-900 font-bold' : 'text-slate-500'}>Dictate</span>
          </div>
          <div className="h-0.5 w-8 bg-slate-200" />
          <div className="flex items-center gap-2">
            <span className={`w-5 h-5 rounded-full flex items-center justify-center text-[11px] font-bold ${
              step === 'clarify' ? 'bg-amber-600 text-white' : (step === 'confirm' || step === 'success' ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-200 text-slate-600')
            }`}>2</span>
            <span className={step === 'clarify' ? 'text-amber-900 font-bold' : 'text-slate-500'}>Clarify</span>
          </div>
          <div className="h-0.5 w-8 bg-slate-200" />
          <div className="flex items-center gap-2">
            <span className={`w-5 h-5 rounded-full flex items-center justify-center text-[11px] font-bold ${
              step === 'confirm' ? 'bg-emerald-600 text-white' : (step === 'success' ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-200 text-slate-600')
            }`}>3</span>
            <span className={step === 'confirm' ? 'text-emerald-900 font-bold' : 'text-slate-500'}>Confirm</span>
          </div>
          <div className="h-0.5 w-8 bg-slate-200" />
          <div className="flex items-center gap-2">
            <span className={`w-5 h-5 rounded-full flex items-center justify-center text-[11px] font-bold ${
              step === 'success' ? 'bg-emerald-600 text-white' : 'bg-slate-200 text-slate-600'
            }`}>4</span>
            <span className={step === 'success' ? 'text-emerald-900 font-bold' : 'text-slate-500'}>Submitted</span>
          </div>
        </div>

        {/* Modal Body Content */}
        <div className="p-6 overflow-y-auto flex-1">
          {extractError && (
            <div className="mb-4 p-3.5 bg-rose-50 border border-rose-200 rounded-xl text-rose-700 text-xs flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>{extractError}</span>
            </div>
          )}

          {/* STEP 1: DICTATE WITH WISPR FLOW */}
          {step === 'dictate' && (
            <div className="space-y-4">
              <div className="bg-emerald-50/70 border border-emerald-200/80 rounded-2xl p-4">
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
                    <span className="text-xs font-bold text-emerald-900 tracking-wide uppercase">
                      Wispr Flow Voice Dictation Target
                    </span>
                  </div>
                  <span className="text-[11px] text-emerald-700 font-medium">
                    English • தமிழ் • Tanglish
                  </span>
                </div>
                <p className="text-xs text-emerald-800 leading-relaxed">
                  Focus the text area below and use <strong>Wispr Flow</strong> to dictate your problem naturally. 
                  Mention the problem, location, how long it has been there, and hazards.
                </p>
              </div>

              {/* Main Dictation Input Field */}
              <div className="relative">
                <textarea
                  ref={textareaRef}
                  value={dictatedText}
                  onChange={(e) => setDictatedText(e.target.value)}
                  rows={5}
                  placeholder="Focus here and speak with Wispr Flow... Example: 'There is a big pothole near the bus stop in Thanjavur. It has been there for two weeks and two-wheelers are struggling to cross it.'"
                  className="w-full p-4 rounded-2xl border-2 border-slate-200 focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/10 text-sm text-slate-800 transition-all placeholder:text-slate-400 resize-none font-sans"
                />
                {dictatedText && (
                  <button
                    onClick={() => setDictatedText('')}
                    className="absolute top-3 right-3 text-slate-400 hover:text-slate-600 text-xs px-2 py-1 rounded bg-slate-100 hover:bg-slate-200"
                  >
                    Clear
                  </button>
                )}
              </div>

              {/* Quick Sample Presets (For reviewer convenience) */}
              <div>
                <p className="text-xs font-semibold text-slate-500 mb-2 flex items-center gap-1.5">
                  <Volume2 className="w-3.5 h-3.5 text-emerald-600" />
                  Try Sample Wispr Flow Presets (Instant Demonstration):
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {SAMPLE_DICTATIONS.map((sample, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => handleSelectSample(sample.text)}
                      className="text-left p-2.5 rounded-xl border border-slate-200 bg-white hover:bg-emerald-50/60 hover:border-emerald-300 transition-all text-xs text-slate-700 group flex items-start justify-between gap-2"
                    >
                      <div>
                        <span className="font-semibold text-slate-900 group-hover:text-emerald-700 block">
                          {sample.label}
                        </span>
                        <span className="text-[11px] text-slate-500 line-clamp-1 italic mt-0.5">
                          "{sample.text}"
                        </span>
                      </div>
                      <span className="text-[10px] font-medium px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 shrink-0">
                        {sample.lang}
                      </span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Optional Photo Attachment */}
              <div className="border border-slate-200 rounded-2xl p-3.5 bg-slate-50 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-white border border-slate-200 flex items-center justify-center text-slate-500">
                    <Upload className="w-4 h-4" />
                  </div>
                  <div>
                    <p className="text-xs font-semibold text-slate-800">Attach Issue Photo (Optional)</p>
                    <p className="text-[11px] text-slate-500">Pothole photo, garbage pile, or broken pipe evidence</p>
                  </div>
                </div>

                <label className="cursor-pointer px-3 py-1.5 bg-white border border-slate-300 hover:border-emerald-500 text-slate-700 hover:text-emerald-700 rounded-xl text-xs font-medium transition-all shadow-2xs">
                  <span>Browse Photo</span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handlePhotoSelect}
                    className="hidden"
                  />
                </label>
              </div>

              {photoPreview && (
                <div className="relative inline-block">
                  <img
                    src={photoPreview}
                    alt="Preview"
                    className="w-24 h-24 object-cover rounded-xl border border-slate-200 shadow-xs"
                  />
                  <button
                    onClick={() => {
                      setSelectedPhoto(null);
                      setPhotoPreview(null);
                    }}
                    className="absolute -top-2 -right-2 bg-rose-600 text-white rounded-full p-1 hover:bg-rose-700"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </div>
              )}
            </div>
          )}

          {/* STEP 2: CLARIFICATION & MISSING DETAILS */}
          {step === 'clarify' && (
            <div className="space-y-4">
              <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 text-amber-900">
                <div className="flex items-center gap-2 mb-1">
                  <HelpCircle className="w-4 h-4 text-amber-600" />
                  <h3 className="text-xs font-bold uppercase tracking-wide">
                    CivicVoice Clarification
                  </h3>
                </div>
                <p className="text-xs text-amber-800 leading-relaxed">
                  CivicVoice never invents missing details. We noticed a couple of crucial points need confirmation before routing to the municipal officer:
                </p>
              </div>

              <div className="space-y-3">
                {missingQuestions.map((q, idx) => (
                  <div key={idx} className="p-4 rounded-2xl border border-slate-200 bg-white shadow-xs">
                    <div className="flex items-center justify-between mb-1.5">
                      <label className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                        <span className="w-4 h-4 rounded-full bg-amber-100 text-amber-800 text-[10px] flex items-center justify-center font-bold">
                          {idx + 1}
                        </span>
                        {q.question}
                      </label>
                      {q.required && (
                        <span className="text-[10px] font-semibold text-rose-600 bg-rose-50 px-1.5 py-0.5 rounded">
                          Required
                        </span>
                      )}
                    </div>
                    <input
                      type="text"
                      placeholder="Type or dictate answer with Wispr Flow (e.g. Near New Bus Stand, Thanjavur)..."
                      value={clarificationAnswers[q.field] || ''}
                      onChange={(e) =>
                        setClarificationAnswers({
                          ...clarificationAnswers,
                          [q.field]: e.target.value,
                        })
                      }
                      className="w-full p-3 rounded-xl border border-slate-200 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 text-xs text-slate-800"
                    />
                  </div>
                ))}
              </div>

              {/* GPS Quick Pin Helper */}
              <div className="flex items-center justify-between p-3.5 rounded-xl border border-slate-200 bg-slate-50">
                <div className="flex items-center gap-2">
                  <Navigation className="w-4 h-4 text-emerald-600" />
                  <div>
                    <p className="text-xs font-medium text-slate-800">Need exact coordinates?</p>
                    <p className="text-[11px] text-slate-500">Allow browser GPS to tag location directly</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={handleGetLocation}
                  disabled={isGeolocating}
                  className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-medium flex items-center gap-1.5 transition-colors"
                >
                  {isGeolocating ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <MapPin className="w-3.5 h-3.5" />}
                  <span>Pin GPS</span>
                </button>
              </div>

              {geoStatus && (
                <p className="text-[11px] text-emerald-700 bg-emerald-50 p-2 rounded-lg border border-emerald-100">
                  {geoStatus}
                </p>
              )}
            </div>
          )}

          {/* STEP 3: STRUCTURED CONFIRMATION SCREEN (EDITABLE) */}
          {step === 'confirm' && (
            <div className="space-y-4">
              <div className="bg-slate-50 border border-slate-200 rounded-2xl p-3.5 flex items-center justify-between">
                <div>
                  <span className="text-xs font-semibold text-slate-500">Original Dictation:</span>
                  <p className="text-xs text-slate-800 italic mt-0.5 line-clamp-2">
                    "{dictatedText}"
                  </p>
                </div>
                <span className="text-[10px] font-bold px-2 py-1 rounded-md bg-emerald-100 text-emerald-800 shrink-0">
                  {extracted?.languageDetected || 'English'}
                </span>
              </div>

              {/* Editable Fields Form */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                
                {/* Category Selector */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Complaint Category
                  </label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="w-full p-2.5 rounded-xl border border-slate-200 text-xs text-slate-800 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
                  >
                    {CATEGORY_OPTIONS.map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </div>

                {/* Urgency Selector */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Urgency / Severity Level
                  </label>
                  <select
                    value={urgency}
                    onChange={(e) => setUrgency(e.target.value as UrgencyLevel)}
                    className="w-full p-2.5 rounded-xl border border-slate-200 text-xs text-slate-800 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
                  >
                    {URGENCY_OPTIONS.map((u) => (
                      <option key={u} value={u}>{u}</option>
                    ))}
                  </select>
                </div>

                {/* Complaint Title */}
                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Complaint Title / Headline
                  </label>
                  <input
                    type="text"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    className="w-full p-2.5 rounded-xl border border-slate-200 text-xs text-slate-800 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 font-medium"
                  />
                </div>

                {/* Structured Description */}
                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Problem Description (Structured)
                  </label>
                  <textarea
                    rows={2}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    className="w-full p-2.5 rounded-xl border border-slate-200 text-xs text-slate-800 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 resize-none"
                  />
                </div>

                {/* Location & Landmark */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Location Name / Street / Ward
                  </label>
                  <input
                    type="text"
                    value={locationName}
                    onChange={(e) => setLocationName(e.target.value)}
                    className="w-full p-2.5 rounded-xl border border-slate-200 text-xs text-slate-800 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Nearby Landmark
                  </label>
                  <input
                    type="text"
                    value={landmark}
                    onChange={(e) => setLandmark(e.target.value)}
                    placeholder="e.g. Opposite Annapoorna Hotel, near bus stop"
                    className="w-full p-2.5 rounded-xl border border-slate-200 text-xs text-slate-800 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
                  />
                </div>

                {/* Duration Observed */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Duration Observed
                  </label>
                  <input
                    type="text"
                    value={duration}
                    onChange={(e) => setDuration(e.target.value)}
                    placeholder="e.g. Two weeks, few days"
                    className="w-full p-2.5 rounded-xl border border-slate-200 text-xs text-slate-800 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
                  />
                </div>

                {/* Geolocation Tagging */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Map Coordinates
                  </label>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={handleGetLocation}
                      disabled={isGeolocating}
                      className="flex-1 p-2 rounded-xl border border-emerald-300 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 text-xs font-medium flex items-center justify-center gap-1.5 transition-colors"
                    >
                      <Navigation className="w-3.5 h-3.5" />
                      <span>{latitude ? `${latitude.toFixed(3)}, ${longitude?.toFixed(3)}` : 'Tag GPS Location'}</span>
                    </button>
                    {latitude && (
                      <span className="text-[11px] text-emerald-600 font-bold flex items-center">
                        <CheckCircle2 className="w-4 h-4" />
                      </span>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* STEP 4: SUBMISSION SUCCESS & UNIQUE ID */}
          {step === 'success' && submittedComplaint && (
            <div className="py-6 text-center space-y-4 animate-in fade-in zoom-in duration-300">
              <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-600 mx-auto flex items-center justify-center shadow-md">
                <Check className="w-8 h-8 stroke-[3]" />
              </div>
              <div>
                <span className="text-xs font-bold uppercase tracking-wider text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-full border border-emerald-200">
                  Complaint Filed Successfully
                </span>
                <h3 className="text-2xl font-black text-slate-900 mt-2">
                  {submittedComplaint.id}
                </h3>
                <p className="text-xs text-slate-500 mt-1">
                  Keep this tracking ID to monitor municipal resolution in real-time.
                </p>
              </div>

              <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 text-left text-xs space-y-2 max-w-md mx-auto">
                <div className="flex justify-between">
                  <span className="text-slate-500">Category:</span>
                  <span className="font-semibold text-slate-800">{submittedComplaint.category}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Location:</span>
                  <span className="font-semibold text-slate-800">{submittedComplaint.locationName}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Status:</span>
                  <span className="font-semibold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                    {submittedComplaint.status}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Urgency:</span>
                  <span className="font-semibold text-amber-600">{submittedComplaint.urgency}</span>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Modal Footer Controls */}
        <div className="px-6 py-4 bg-slate-50 border-t border-slate-200 flex items-center justify-between">
          {step === 'dictate' && (
            <>
              <button
                type="button"
                onClick={() => {
                  handleReset();
                  onClose();
                }}
                className="px-4 py-2 rounded-xl text-slate-600 hover:text-slate-900 text-xs font-medium hover:bg-slate-100 transition-colors"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleProcessDictation}
                disabled={isExtracting || !dictatedText.trim()}
                className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-xs font-semibold shadow-xs hover:shadow-md transition-all flex items-center gap-2"
              >
                {isExtracting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Analyzing Dictation...</span>
                  </>
                ) : (
                  <>
                    <span>Extract & Verify</span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>
            </>
          )}

          {step === 'clarify' && (
            <>
              <button
                type="button"
                onClick={() => setStep('dictate')}
                className="px-4 py-2 rounded-xl text-slate-600 hover:text-slate-900 text-xs font-medium hover:bg-slate-100 transition-colors flex items-center gap-1.5"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Back to Dictation
              </button>
              <button
                type="button"
                onClick={handleApplyClarifications}
                className="px-5 py-2.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold shadow-xs hover:shadow-md transition-all flex items-center gap-2"
              >
                <span>Continue to Confirmation</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </>
          )}

          {step === 'confirm' && (
            <>
              <button
                type="button"
                onClick={() => setStep('dictate')}
                className="px-4 py-2 rounded-xl text-slate-600 hover:text-slate-900 text-xs font-medium hover:bg-slate-100 transition-colors flex items-center gap-1.5"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Edit Dictation
              </button>
              <button
                type="button"
                onClick={handleFinalSubmit}
                disabled={isSubmitting}
                className="px-6 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-xs font-bold shadow-md shadow-emerald-600/20 hover:shadow-lg transition-all flex items-center gap-2"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Registering Complaint...</span>
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Confirm & File Complaint</span>
                  </>
                )}
              </button>
            </>
          )}

          {step === 'success' && (
            <div className="w-full flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => {
                  handleReset();
                  onClose();
                }}
                className="px-6 py-2.5 rounded-xl bg-slate-900 hover:bg-black text-white text-xs font-bold transition-colors"
              >
                Go to My Complaints
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
