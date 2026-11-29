import React, { useState, useEffect, useRef } from 'react';
import { useAuth } from './context/AuthContext';
import { Navbar } from './components/Navbar';
import { WisprFlowBanner } from './components/WisprFlowBanner';
import { ReportIssueModal } from './components/ReportIssueModal';
import { ComplaintDetailModal } from './components/ComplaintDetailModal';
import { DashboardView } from './components/DashboardView';
import { CivicMap } from './components/CivicMap';
import { StoryResultModal } from './components/StoryResultModal';
import { AuthoritiesDirectoryModal } from './components/AuthoritiesDirectoryModal';
import { WisprCredentialsModal } from './components/WisprCredentialsModal';
import { WisprAudioRecorder } from './services/audioRecorder';
import { Complaint, ExtractedData, MissingQuestion } from './types';
import { api } from './services/api';
import { 
  PlusCircle, 
  Sparkles, 
  MapPin, 
  Volume2, 
  ArrowRight,
  Loader2,
  AlertTriangle,
  Waves,
  HeartHandshake,
  Zap,
  Trash2,
  HelpCircle,
  ShieldCheck,
  Mic,
  Square,
  Key,
  CheckCircle2,
  Radio
} from 'lucide-react';

const STORY_PRESETS = [
  {
    icon: <AlertTriangle className="w-4 h-4 text-amber-600" />,
    label: 'Road Problem (Thanjavur)',
    text: 'There is a huge pothole near our bus stand in Thanjavur. Two-wheelers are struggling to cross it.',
    target: 'Thanjavur City Municipal Corporation'
  },
  {
    icon: <Waves className="w-4 h-4 text-cyan-600" />,
    label: 'Drainage Overflow (Chennai)',
    text: 'Drainage water is overflowing in our street in Chennai and it has a terrible smell.',
    target: 'Chennai Metro Water & Sewerage Board (CMWSSB)'
  },
  {
    icon: <HeartHandshake className="w-4 h-4 text-rose-600" />,
    label: 'Injured Animal (Chennai)',
    text: 'A dog has been injured near our apartment in Chennai and cannot walk.',
    target: 'Blue Cross of India (Animal Welfare NGO)'
  },
  {
    icon: <Zap className="w-4 h-4 text-amber-500" />,
    label: 'Electricity Wire Hazard',
    text: 'An electric wire has fallen on the road near our school in Chennai.',
    target: 'TANGEDCO Minnagam (Critical Electrical Hazard)'
  },
  {
    icon: <Trash2 className="w-4 h-4 text-emerald-600" />,
    label: 'Garbage Accumulation',
    text: 'Garbage has not been collected from our street in Chennai for five days.',
    target: 'Greater Chennai Corporation (Sanitation)'
  },
  {
    icon: <HelpCircle className="w-4 h-4 text-purple-600" />,
    label: 'Incomplete Story (No Location)',
    text: 'There is a huge pothole near our bus stand. Two-wheelers are struggling to cross it.',
    target: 'Triggers Jurisdiction Clarification Question'
  }
];

export const AppContent: React.FC = () => {
  const { user, loading: authLoading } = useAuth();
  const [activeTab, setActiveTab] = useState<string>('story');
  const [complaints, setComplaints] = useState<Complaint[]>([]);

  // Storytelling state
  const [storyText, setStoryText] = useState('');
  const [isAnalyzingStory, setIsAnalyzingStory] = useState(false);
  const [storyError, setStoryError] = useState<string | null>(null);

  // Wispr Flow Direct API integration state
  const [isWisprConnected, setIsWisprConnected] = useState(false);
  const [isWisprModalOpen, setIsWisprModalOpen] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [recordingSeconds, setRecordingSeconds] = useState(0);
  const [isTranscribing, setIsTranscribing] = useState(false);
  const recorderRef = useRef<WisprAudioRecorder | null>(null);
  const timerRef = useRef<any>(null);

  // Results Modal state
  const [storyResultData, setStoryResultData] = useState<ExtractedData | null>(null);
  const [missingQuestions, setMissingQuestions] = useState<MissingQuestion[]>([]);
  const [isResultModalOpen, setIsResultModalOpen] = useState(false);

  // Modals state
  const [isDirectoryOpen, setIsDirectoryOpen] = useState(false);
  const [isReportModalOpen, setIsReportModalOpen] = useState(false);
  const [selectedComplaintId, setSelectedComplaintId] = useState<string | null>(null);

  const storyTextareaRef = useRef<HTMLTextAreaElement>(null);

  // Check Wispr Flow status
  const checkWisprStatus = async () => {
    try {
      const res = await fetch('/api/wispr/status');
      const data = await res.json();
      setIsWisprConnected(Boolean(data.connected));
    } catch {
      setIsWisprConnected(false);
    }
  };

  // Load complaints for current user/role
  const fetchComplaints = async () => {
    try {
      const res = await api.listComplaints();
      setComplaints(res.complaints);
    } catch (err) {
      console.error('Failed to load complaints:', err);
    }
  };

  useEffect(() => {
    checkWisprStatus();
    if (user) {
      fetchComplaints();
      if (user.role === 'citizen') {
        setActiveTab('story');
      } else if (user.role === 'officer') {
        setActiveTab('worklist');
      } else {
        setActiveTab('analytics');
      }
    }
  }, [user]);

  // Audio Recording Handlers
  const startWisprRecording = async () => {
    if (!isWisprConnected) {
      // Prompt user to enter credentials
      setIsWisprModalOpen(true);
      return;
    }

    try {
      const recorder = new WisprAudioRecorder();
      await recorder.start();
      recorderRef.current = recorder;
      setIsRecording(true);
      setRecordingSeconds(0);
      setStoryError(null);

      timerRef.current = setInterval(() => {
        setRecordingSeconds((prev) => prev + 1);
      }, 1000);
    } catch (err: any) {
      console.error('Microphone error:', err);
      setStoryError(`Microphone access error: ${err.message}. Please allow microphone permissions or type manually.`);
      setIsRecording(false);
    }
  };

  const stopWisprRecording = async () => {
    if (!recorderRef.current) return;

    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }

    setIsRecording(false);
    setIsTranscribing(true);

    try {
      const { base64 } = await recorderRef.current.stop();
      recorderRef.current = null;

      // Call backend proxy which invokes Wispr Flow REST API
      const res = await fetch('/api/wispr/transcribe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ audio: base64 })
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || 'Wispr Flow transcription failed');
      }

      if (data.text) {
        setStoryText((prev) => (prev ? prev + ' ' + data.text : data.text));
      }
    } catch (err: any) {
      console.error('Transcription error:', err);
      setStoryError(`Wispr Flow transcription error: ${err.message}`);
    } finally {
      setIsTranscribing(false);
    }
  };

  // Story Analysis Action
  const handleUnderstandProblem = async () => {
    if (!storyText.trim()) {
      setStoryError('Please speak or type your civic problem story into the box above.');
      storyTextareaRef.current?.focus();
      return;
    }

    setIsAnalyzingStory(true);
    setStoryError(null);

    try {
      const res = await api.extractComplaint(storyText);
      setStoryResultData(res.data);
      setMissingQuestions(res.missingQuestions || []);
      setIsResultModalOpen(true);
    } catch (err: any) {
      setStoryError(err.message || 'Failed to analyze story');
    } finally {
      setIsAnalyzingStory(false);
    }
  };

  const handleSelectPreset = (text: string) => {
    setStoryText(text);
    setStoryError(null);
    storyTextareaRef.current?.focus();
  };

  if (authLoading) {
    return (
      <div className="min-h-screen bg-slate-900 flex flex-col items-center justify-center text-white p-4">
        <Loader2 className="w-10 h-10 animate-spin text-emerald-500 mb-3" />
        <h1 className="text-xl font-bold">CivicVoice</h1>
        <p className="text-xs text-slate-400 mt-1">Initializing civic authority discovery engine...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col font-sans">
      {/* Navigation Header */}
      <Navbar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        onOpenReportModal={() => setIsReportModalOpen(true)}
        onOpenDirectory={() => setIsDirectoryOpen(true)}
        onOpenWisprCredentials={() => setIsWisprModalOpen(true)}
        isWisprConnected={isWisprConnected}
      />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6">
        
        {/* Wispr Flow Guidance Banner */}
        <WisprFlowBanner />

        {/* PRIMARY CITIZEN VIEW: STORYTELLING & AUTHORITY DISCOVERY */}
        {user?.role === 'citizen' && activeTab === 'story' && (
          <div className="space-y-8">
            
            {/* Main Headline Hero */}
            <div className="text-center max-w-3xl mx-auto pt-2 pb-2">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800 border border-emerald-200 mb-3">
                <Volume2 className="w-3.5 h-3.5 text-emerald-700" />
                Intelligent Authority Discovery
              </span>
              <h1 className="text-3xl sm:text-5xl font-black text-slate-900 tracking-tight leading-tight">
                What's happening around you?
              </h1>
              <p className="mt-3 text-base sm:text-lg text-slate-600 font-medium">
                Tell us your problem. We'll help you find the right authority.
              </p>
            </div>

            {/* Central Story Input Element (Section 2 & 8 Priority) */}
            <div className="max-w-3xl mx-auto bg-white rounded-3xl border-2 border-emerald-500/30 shadow-xl p-6 sm:p-8 space-y-4 relative overflow-hidden">
              
              {/* Input Header & Mode Switcher */}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
                  <span className="text-xs font-bold text-slate-800 uppercase tracking-wider">
                    Story Input Area
                  </span>
                  <span className="text-[11px] font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-200">
                    Wispr Flow Ready
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  <div className="hidden sm:flex items-center gap-1.5 text-[11px] font-mono text-slate-500 bg-slate-100 px-2.5 py-1 rounded-lg border border-slate-200">
                    <span className="font-semibold text-slate-700">Shortcut:</span>
                    <span className="font-bold text-emerald-800 bg-white px-1.5 py-0.5 rounded shadow-2xs border border-slate-200">Win + Space</span>
                    <span>or</span>
                    <span className="font-bold text-emerald-800 bg-white px-1.5 py-0.5 rounded shadow-2xs border border-slate-200">Option</span>
                  </div>

                  {/* Wispr Info / MCP Pill */}
                  <button
                    onClick={() => setIsWisprModalOpen(true)}
                    className="text-[11px] font-semibold px-2.5 py-1 rounded-lg border border-emerald-300 bg-emerald-50 text-emerald-800 hover:bg-emerald-100 flex items-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <Sparkles className="w-3 h-3 text-emerald-600" />
                    <span>MCP & Shortcuts</span>
                  </button>
                </div>
              </div>

              {/* Large Text Area */}
              <div className="relative">
                <textarea
                  ref={storyTextareaRef}
                  value={storyText}
                  onChange={(e) => {
                    setStoryText(e.target.value);
                    if (storyError) setStoryError(null);
                  }}
                  rows={6}
                  placeholder="Click here and speak naturally using Wispr Flow, or type directly... 

Example: 'There is a huge pothole near our bus stand in Thanjavur. It has been there for two weeks and two-wheelers are struggling to cross it safely.'"
                  className="w-full p-4 rounded-2xl border-2 border-slate-200 focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/10 text-sm sm:text-base text-slate-800 transition-all placeholder:text-slate-400 resize-none font-sans leading-relaxed"
                />

                {storyText && (
                  <button
                    onClick={() => setStoryText('')}
                    className="absolute top-3 right-3 text-slate-400 hover:text-slate-600 text-xs px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 transition-colors"
                  >
                    Clear
                  </button>
                )}
              </div>

              {/* Wispr Instruction Bar (Section 2 Requirement) */}
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 p-3.5 rounded-2xl bg-gradient-to-r from-emerald-50 via-teal-50/50 to-slate-50 border border-emerald-200/80">
                <div className="flex items-center gap-2.5">
                  <div className="w-7 h-7 rounded-xl bg-emerald-600 text-white flex items-center justify-center shrink-0 shadow-xs">
                    <Mic className="w-4 h-4" />
                  </div>
                  <div>
                    <p className="text-xs font-bold text-slate-900">
                      Speak naturally using Wispr Flow. Your words will appear here automatically.
                    </p>
                    <p className="text-[11px] text-slate-600">
                      Supports English, Tamil & Tanglish. You can also edit the transcription manually.
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 self-end sm:self-center shrink-0">
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-emerald-800 bg-emerald-100/70 border border-emerald-300 px-2.5 py-1 rounded-lg">
                    <span className="w-2 h-2 rounded-full bg-emerald-600 animate-pulse" />
                    Wispr Flow Active
                  </span>
                </div>
              </div>

              {storyError && (
                <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-rose-700 text-xs flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                  <span>{storyError}</span>
                </div>
              )}

              {/* Primary Action Button */}
              <div className="pt-2">
                <button
                  type="button"
                  onClick={handleUnderstandProblem}
                  disabled={isAnalyzingStory}
                  className="w-full py-4 rounded-2xl bg-gradient-to-r from-emerald-600 via-teal-600 to-emerald-700 hover:from-emerald-700 hover:to-teal-800 text-white font-extrabold text-sm sm:text-base shadow-lg shadow-emerald-600/30 hover:shadow-xl transition-all flex items-center justify-center gap-2.5 group cursor-pointer"
                >
                  {isAnalyzingStory ? (
                    <>
                      <Loader2 className="w-5 h-5 animate-spin" />
                      <span>Analyzing Story & Identifying Authority...</span>
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-5 h-5 text-emerald-200 group-hover:rotate-12 transition-transform" />
                      <span>Understand My Problem</span>
                      <ArrowRight className="w-5 h-5 text-emerald-200 group-hover:translate-x-1.5 transition-transform" />
                    </>
                  )}
                </button>
              </div>
            </div>

            {/* Test Presets for Instant Verification */}
            <div className="max-w-3xl mx-auto space-y-3">
              <div className="flex items-center justify-between">
                <p className="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-emerald-600" />
                  Try Specific Story Scenarios (1-Click Test):
                </p>
                <button
                  onClick={() => setIsDirectoryOpen(true)}
                  className="text-xs text-emerald-700 hover:text-emerald-800 font-semibold flex items-center gap-1"
                >
                  <ShieldCheck className="w-3.5 h-3.5" />
                  <span>Browse All Verified Authorities</span>
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {STORY_PRESETS.map((preset, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => handleSelectPreset(preset.text)}
                    className="p-3 bg-white rounded-2xl border border-slate-200 hover:border-emerald-400 hover:shadow-sm text-left transition-all group flex flex-col justify-between"
                  >
                    <div>
                      <div className="flex items-center gap-2 mb-1">
                        {preset.icon}
                        <span className="text-xs font-bold text-slate-900 group-hover:text-emerald-700 transition-colors">
                          {preset.label}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-600 italic line-clamp-2">
                        "{preset.text}"
                      </p>
                    </div>
                    <span className="text-[10px] text-slate-400 mt-2 block border-t border-slate-100 pt-1 font-medium">
                      ➔ {preset.target}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* CITIZEN TAB 2: MY FILED GRIEVANCES & TRACKING */}
        {(activeTab === 'complaints' || activeTab === 'worklist' || activeTab === 'analytics') && (
          <DashboardView
            userRole={user?.role || 'citizen'}
            complaints={complaints}
            onSelectComplaint={(c) => setSelectedComplaintId(c.id)}
            onOpenReportModal={() => setIsReportModalOpen(true)}
            onRefresh={fetchComplaints}
          />
        )}

        {/* TAB 3: CIVIC MAP */}
        {activeTab === 'map' && (
          <div className="space-y-4">
            <CivicMap
              complaints={complaints}
              onSelectComplaint={(c) => setSelectedComplaintId(c.id)}
            />
          </div>
        )}
      </main>

      {/* Footer */}
      <footer className="bg-white border-t border-slate-200 py-6 text-xs text-slate-500 mt-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <span className="font-bold text-slate-800">CivicVoice</span>
            <span>—</span>
            <span>Speak. Understand. Resolve.</span>
            <span className="text-[10px] px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-700 font-semibold border border-emerald-200">
              Wispr Flow Premium Workflow
            </span>
          </div>

          <div className="flex items-center gap-4 text-slate-400">
            <button
              onClick={() => setIsWisprModalOpen(true)}
              className="text-emerald-700 font-medium hover:underline flex items-center gap-1"
            >
              <Key className="w-3 h-3" />
              <span>Wispr Credentials</span>
            </button>
            <span>•</span>
            <button
              onClick={() => setIsDirectoryOpen(true)}
              className="text-slate-600 hover:text-emerald-700 font-medium"
            >
              Verified Authorities Directory
            </button>
          </div>
        </div>
      </footer>

      {/* WISPR FLOW CREDENTIALS & CONNECTION MODAL */}
      <WisprCredentialsModal
        isOpen={isWisprModalOpen}
        onClose={() => setIsWisprModalOpen(false)}
        onCredentialsUpdated={checkWisprStatus}
      />

      {/* STORY RESULTS MODAL: Clear Recommendation & Navigation */}
      <StoryResultModal
        isOpen={isResultModalOpen}
        onClose={() => setIsResultModalOpen(false)}
        extractedData={storyResultData}
        missingQuestions={missingQuestions}
        rawStory={storyText}
        onComplaintSaved={(newComplaint) => {
          setComplaints((prev) => [newComplaint, ...prev]);
        }}
      />

      {/* VERIFIED AUTHORITIES DIRECTORY MODAL */}
      <AuthoritiesDirectoryModal
        isOpen={isDirectoryOpen}
        onClose={() => setIsDirectoryOpen(false)}
        isAdmin={user?.role === 'admin'}
      />

      {/* Existing Full Report Modal (Wispr Flow Voice Dictation) */}
      <ReportIssueModal
        isOpen={isReportModalOpen}
        onClose={() => setIsReportModalOpen(false)}
        onComplaintSubmitted={(newComplaint) => {
          setComplaints((prev) => [newComplaint, ...prev]);
        }}
      />

      {/* Complaint Lifecycle Detail Modal */}
      <ComplaintDetailModal
        complaintId={selectedComplaintId}
        onClose={() => setSelectedComplaintId(null)}
        onComplaintUpdated={fetchComplaints}
      />
    </div>
  );
};

export const App: React.FC = () => {
  return <AppContent />;
};

export default App;
