import React, { useState } from 'react';
import { Sparkles, Info, X, Keyboard, Languages, CheckCircle2 } from 'lucide-react';

export const WisprFlowBanner: React.FC = () => {
  const [dismissed, setDismissed] = useState(false);

  if (dismissed) return null;

  return (
    <div className="bg-gradient-to-r from-emerald-900 via-teal-900 to-slate-900 text-white rounded-2xl p-4 sm:p-5 shadow-lg border border-emerald-500/30 mb-6 relative overflow-hidden">
      {/* Decorative background glow */}
      <div className="absolute -top-12 -right-12 w-48 h-48 bg-emerald-500/10 rounded-full blur-2xl pointer-events-none" />
      
      <div className="flex items-start justify-between gap-4 relative z-10">
        <div className="flex items-start gap-3.5">
          <div className="w-10 h-10 rounded-xl bg-emerald-500/20 border border-emerald-400/30 flex items-center justify-center shrink-0 text-emerald-400 mt-0.5">
            <Sparkles className="w-5 h-5" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-sm sm:text-base font-bold text-white">
                Voice-First Reporting Powered by Wispr Flow
              </h2>
              <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-400/20 text-emerald-300 border border-emerald-400/30">
                Official Input Method
              </span>
            </div>
            
            <p className="mt-1 text-xs sm:text-sm text-slate-300 leading-relaxed max-w-3xl">
              CivicVoice uses <strong className="text-emerald-300">Wispr Flow</strong> as your system-wide voice dictation tool. 
              Simply focus on any complaint input field, press your Wispr Flow hotkey, and speak naturally. 
              Our engine handles the rest: multilingual parsing, missing detail detection, location extraction, and departmental routing.
            </p>

            <div className="mt-3 flex flex-wrap items-center gap-3 text-xs text-slate-300">
              <span className="inline-flex items-center gap-1.5 bg-white/10 px-2.5 py-1 rounded-md backdrop-blur-xs">
                <Keyboard className="w-3.5 h-3.5 text-emerald-400" />
                Hotkey: <kbd className="px-1 py-0.5 bg-black/40 rounded text-[11px] font-mono">Win + Space</kbd> / <kbd className="px-1 py-0.5 bg-black/40 rounded text-[11px] font-mono">Fn / Option</kbd>
              </span>
              <span className="inline-flex items-center gap-1.5 bg-white/10 px-2.5 py-1 rounded-md backdrop-blur-xs">
                <Languages className="w-3.5 h-3.5 text-emerald-400" />
                Languages: English, தமிழ் (Tamil) & Tanglish
              </span>
              <span className="inline-flex items-center gap-1.5 bg-white/10 px-2.5 py-1 rounded-md backdrop-blur-xs">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                No custom speech recognition app needed
              </span>
            </div>
          </div>
        </div>

        <button
          onClick={() => setDismissed(true)}
          className="text-slate-400 hover:text-white p-1 rounded-lg hover:bg-white/10 transition-colors shrink-0"
          aria-label="Dismiss banner"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};
