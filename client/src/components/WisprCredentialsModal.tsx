import React, { useState, useEffect } from 'react';
import { 
  X, 
  Sparkles, 
  CheckCircle2, 
  ExternalLink, 
  Copy, 
  Check, 
  Keyboard, 
  Globe, 
  Key, 
  ShieldCheck,
  Radio,
  FileCode2
} from 'lucide-react';

interface WisprCredentialsModalProps {
  isOpen: boolean;
  onClose: () => void;
  onCredentialsUpdated: () => void;
}

export const WisprCredentialsModal: React.FC<WisprCredentialsModalProps> = ({
  isOpen,
  onClose,
  onCredentialsUpdated,
}) => {
  const [copiedUrl, setCopiedUrl] = useState(false);
  const [copiedConfig, setCopiedConfig] = useState(false);
  const [optionalKey, setOptionalKey] = useState('');
  const [savedKeySuccess, setSavedKeySuccess] = useState(false);

  const mcpUrl = 'https://api.wisprflow.ai/connect/mcp';

  const mcpConfigJson = JSON.stringify({
    mcpServers: {
      "wispr-flow": {
        "type": "http",
        "url": "https://api.wisprflow.ai/connect/mcp"
      }
    }
  }, null, 2);

  const copyToClipboard = (text: string, type: 'url' | 'config') => {
    navigator.clipboard.writeText(text);
    if (type === 'url') {
      setCopiedUrl(true);
      setTimeout(() => setCopiedUrl(false), 2000);
    } else {
      setCopiedConfig(true);
      setTimeout(() => setCopiedConfig(false), 2000);
    }
  };

  const handleSaveOptionalKey = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!optionalKey.trim()) return;

    try {
      const res = await fetch('/api/wispr/config', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ apiKey: optionalKey.trim() })
      });
      if (res.ok) {
        setSavedKeySuccess(true);
        setTimeout(() => setSavedKeySuccess(false), 3000);
        onCredentialsUpdated();
      }
    } catch (err) {
      console.error(err);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 sm:p-6 animate-in fade-in duration-200">
      <div className="bg-white rounded-3xl shadow-2xl w-full max-w-xl border border-slate-200 overflow-hidden flex flex-col">
        
        {/* Header */}
        <div className="px-6 py-5 bg-gradient-to-r from-slate-900 via-slate-800 to-slate-900 text-white flex items-center justify-between border-b border-slate-700">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-emerald-500/20 border border-emerald-500/40 flex items-center justify-center text-emerald-400">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base sm:text-lg font-bold text-white">
                  Wispr Flow Premium Connection
                </h2>
                <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 text-[10px] font-bold border border-emerald-500/30">
                  Ready & Active
                </span>
              </div>
              <p className="text-xs text-slate-300">
                Official Model Context Protocol (MCP) & Native Voice Typing
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-white p-2 rounded-xl hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-6 space-y-6 text-slate-700 max-h-[75vh] overflow-y-auto text-xs sm:text-sm">
          
          {/* Active Status Banner */}
          <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 flex items-start gap-3.5">
            <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
            <div className="space-y-1">
              <h3 className="font-bold text-emerald-900 text-sm">
                No API Key Required for Wispr Flow Voice Typing
              </h3>
              <p className="text-emerald-800 text-xs leading-relaxed">
                Wispr Flow is an OS-level voice dictation app and MCP server. It does not use manual developer API keys. Your voice is transcribed directly into CivicVoice as you speak!
              </p>
            </div>
          </div>

          {/* Workflow 1: Native Voice Typing with shortcut */}
          <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 space-y-3 shadow-2xs">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 rounded-lg bg-emerald-100 text-emerald-700 flex items-center justify-center font-bold text-xs">
                  1
                </div>
                <h4 className="font-bold text-slate-900 text-sm flex items-center gap-2">
                  <Keyboard className="w-4 h-4 text-emerald-600" />
                  How to Dictate with Wispr Flow in CivicVoice
                </h4>
              </div>
              <span className="text-[11px] font-semibold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-lg border border-emerald-200">
                Native Typing
              </span>
            </div>

            <ol className="space-y-2.5 pl-2 text-slate-600 text-xs leading-relaxed">
              <li className="flex items-start gap-2">
                <span className="font-bold text-emerald-700">A.</span>
                <span>Click directly inside the <strong>Story Input Area</strong> on the CivicVoice home screen.</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="font-bold text-emerald-700">B.</span>
                <span>
                  Activate your installed Wispr Flow application using its global shortcut:
                  <span className="inline-flex items-center gap-1.5 ml-2 font-mono font-bold text-slate-900 bg-slate-100 border border-slate-300 px-2 py-0.5 rounded text-[11px]">
                    Win + Space
                  </span> (Windows) or 
                  <span className="inline-flex items-center gap-1.5 ml-1 font-mono font-bold text-slate-900 bg-slate-100 border border-slate-300 px-2 py-0.5 rounded text-[11px]">
                    Option / Fn
                  </span> (Mac).
                </span>
              </li>
              <li className="flex items-start gap-2">
                <span className="font-bold text-emerald-700">C.</span>
                <span>Speak naturally in <strong>English, Tamil, or Tanglish</strong>. Wispr Flow will instantly transcribe and type your story into the box.</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="font-bold text-emerald-700">D.</span>
                <span>Click <strong>"Understand My Problem"</strong> to identify the responsible authority!</span>
              </li>
            </ol>
          </div>

          {/* Workflow 2: Official MCP Server Endpoint */}
          <div className="rounded-2xl border border-indigo-200 bg-indigo-50/40 p-4 sm:p-5 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 rounded-lg bg-indigo-100 text-indigo-700 flex items-center justify-center font-bold text-xs">
                  2
                </div>
                <h4 className="font-bold text-slate-900 text-sm flex items-center gap-2">
                  <Globe className="w-4 h-4 text-indigo-600" />
                  Wispr Flow MCP Server (Model Context Protocol)
                </h4>
              </div>
              <span className="text-[11px] font-semibold text-indigo-700 bg-indigo-100/60 px-2.5 py-1 rounded-lg border border-indigo-200">
                OAuth / SSO
              </span>
            </div>

            <p className="text-xs text-slate-600 leading-relaxed">
              Wispr Flow provides an official remote MCP server at <strong>https://api.wisprflow.ai/connect/mcp</strong>. It connects via browser-based OAuth with your Google/Apple/SSO Wispr account (no manual tokens or API keys needed).
            </p>

            {/* MCP Endpoint URL Copy Bar */}
            <div className="p-2.5 bg-white rounded-xl border border-indigo-200 flex items-center justify-between gap-2">
              <span className="font-mono text-xs text-indigo-950 truncate select-all">
                {mcpUrl}
              </span>
              <button
                onClick={() => copyToClipboard(mcpUrl, 'url')}
                className="px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white font-medium text-xs flex items-center gap-1.5 transition-colors shrink-0 cursor-pointer"
              >
                {copiedUrl ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedUrl ? 'Copied' : 'Copy URL'}</span>
              </button>
            </div>

            {/* MCP JSON config snippet */}
            <div className="relative">
              <div className="flex items-center justify-between text-[11px] text-slate-500 mb-1">
                <span className="flex items-center gap-1 font-semibold">
                  <FileCode2 className="w-3.5 h-3.5 text-slate-400" />
                  MCP Client Config (Antigravity / Claude / Cursor)
                </span>
                <button
                  onClick={() => copyToClipboard(mcpConfigJson, 'config')}
                  className="text-indigo-600 hover:underline flex items-center gap-1"
                >
                  {copiedConfig ? 'Copied' : 'Copy Config'}
                </button>
              </div>
              <pre className="p-3 bg-slate-900 text-slate-200 rounded-xl font-mono text-[11px] overflow-x-auto leading-relaxed">
                {mcpConfigJson}
              </pre>
            </div>
          </div>

          {/* Optional Developer Token */}
          <details className="rounded-xl border border-slate-200 p-3.5 text-xs group">
            <summary className="font-semibold text-slate-700 cursor-pointer flex items-center justify-between">
              <span className="flex items-center gap-1.5">
                <Key className="w-3.5 h-3.5 text-slate-500" />
                Optional: Custom API Key / Token override (advanced)
              </span>
              <span className="text-[10px] text-slate-400 group-open:rotate-180 transition-transform">▼</span>
            </summary>
            <div className="mt-3 pt-3 border-t border-slate-100 space-y-3">
              <p className="text-slate-500 text-[11px]">
                Standard users do not need this. If you have an enterprise custom token, you can save it here:
              </p>
              <form onSubmit={handleSaveOptionalKey} className="flex gap-2">
                <input
                  type="password"
                  placeholder="Optional token (wsp_...)"
                  value={optionalKey}
                  onChange={(e) => setOptionalKey(e.target.value)}
                  className="flex-1 p-2 rounded-lg border border-slate-300 text-xs font-mono"
                />
                <button
                  type="submit"
                  className="px-3 py-2 rounded-lg bg-slate-900 text-white font-semibold text-xs hover:bg-slate-800"
                >
                  Save
                </button>
              </form>
              {savedKeySuccess && (
                <span className="text-emerald-600 text-xs font-medium">Saved to local environment.</span>
              )}
            </div>
          </details>

        </div>

        {/* Footer */}
        <div className="px-6 py-4 bg-slate-50 border-t border-slate-200 flex items-center justify-between">
          <a
            href="https://wisprflow.ai"
            target="_blank"
            rel="noopener noreferrer"
            className="text-xs text-slate-500 hover:text-slate-800 flex items-center gap-1"
          >
            <span>Learn more at wisprflow.ai</span>
            <ExternalLink className="w-3 h-3" />
          </a>

          <button
            onClick={onClose}
            className="px-5 py-2.5 rounded-xl bg-slate-900 hover:bg-black text-white font-bold text-xs transition-colors cursor-pointer"
          >
            Got it, Let's Dictate!
          </button>
        </div>

      </div>
    </div>
  );
};
