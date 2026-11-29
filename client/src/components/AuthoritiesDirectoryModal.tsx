import React, { useState, useEffect } from 'react';
import { 
  X, 
  Building2, 
  ExternalLink, 
  CheckCircle2, 
  ShieldCheck, 
  Phone, 
  Search, 
  Edit3, 
  Plus, 
  AlertTriangle,
  HeartHandshake,
  Loader2,
  Mail
} from 'lucide-react';
import { Authority } from '../types';
import { api } from '../services/api';

interface AuthoritiesDirectoryModalProps {
  isOpen: boolean;
  onClose: () => void;
  isAdmin?: boolean;
}

export const AuthoritiesDirectoryModal: React.FC<AuthoritiesDirectoryModalProps> = ({
  isOpen,
  onClose,
  isAdmin = false,
}) => {
  const [authorities, setAuthorities] = useState<Authority[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [selectedDistrict, setSelectedDistrict] = useState('All');

  // Editing state
  const [editingAuth, setEditingAuth] = useState<Authority | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (isOpen) {
      loadAuthorities();
    }
  }, [isOpen]);

  const loadAuthorities = async () => {
    setLoading(true);
    try {
      const res = await api.listAuthorities();
      setAuthorities(res.authorities);
    } catch (err) {
      console.error('Failed to load authorities:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingAuth) return;

    setIsSaving(true);
    try {
      await api.updateAuthority(editingAuth.id, editingAuth);
      await loadAuthorities();
      setEditingAuth(null);
    } catch (err: any) {
      alert(err.message || 'Failed to update authority');
    } finally {
      setIsSaving(false);
    }
  };

  if (!isOpen) return null;

  const filteredAuthorities = authorities.filter((a) => {
    if (selectedDistrict !== 'All' && !a.districts.includes(selectedDistrict) && !a.districts.includes('All')) {
      return false;
    }
    if (search.trim()) {
      const q = search.toLowerCase();
      const match =
        a.name.toLowerCase().includes(q) ||
        a.classification.toLowerCase().includes(q) ||
        a.problemCategories.some((c) => c.toLowerCase().includes(q));
      if (!match) return false;
    }
    return true;
  });

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 sm:p-6">
      <div className="bg-white rounded-3xl shadow-2xl w-full max-w-4xl border border-slate-200 overflow-hidden flex flex-col max-h-[92vh] animate-in fade-in zoom-in-95 duration-200">
        
        {/* Header */}
        <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between border-b border-slate-800">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-purple-500/20 border border-purple-500/30 flex items-center justify-center text-purple-400">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-white flex items-center gap-2">
                Verified Authority Directory
              </h2>
              <p className="text-xs text-slate-400">
                Official Government Departments, Municipal Corporations & NGO Hotlines
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-white p-1.5 rounded-lg hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Filters Toolbar */}
        <div className="px-6 py-3 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search by authority name, category, or classification..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-9 pr-3 py-1.5 rounded-xl border border-slate-200 bg-white text-xs focus:border-purple-500 focus:ring-2 focus:ring-purple-500/10"
            />
          </div>

          <div className="flex items-center gap-2">
            <span className="text-slate-500 font-medium">District Jurisdiction:</span>
            <select
              value={selectedDistrict}
              onChange={(e) => setSelectedDistrict(e.target.value)}
              className="p-1.5 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-700"
            >
              <option value="All">All Jurisdictions</option>
              <option value="Chennai">Chennai</option>
              <option value="Thanjavur">Thanjavur</option>
            </select>
          </div>
        </div>

        {/* Content Body */}
        <div className="p-6 overflow-y-auto flex-1 space-y-4">
          {loading ? (
            <div className="py-12 flex flex-col items-center justify-center text-slate-500 text-xs">
              <Loader2 className="w-6 h-6 animate-spin text-purple-600 mb-2" />
              <span>Loading verified authorities...</span>
            </div>
          ) : editingAuth ? (
            /* Edit Form for Admin */
            <form onSubmit={handleSaveEdit} className="space-y-4 bg-slate-50 p-5 rounded-2xl border border-slate-200 text-xs">
              <div className="flex items-center justify-between pb-2 border-b border-slate-200">
                <span className="font-bold text-slate-800 text-sm">Edit Authority: {editingAuth.name}</span>
                <button
                  type="button"
                  onClick={() => setEditingAuth(null)}
                  className="text-slate-500 hover:text-slate-700 font-semibold"
                >
                  Cancel
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-700 font-bold mb-1">Official Website URL</label>
                  <input
                    type="url"
                    value={editingAuth.officialWebsite}
                    onChange={(e) => setEditingAuth({ ...editingAuth, officialWebsite: e.target.value })}
                    className="w-full p-2 rounded-xl border border-slate-200 bg-white"
                    required
                  />
                </div>

                <div>
                  <label className="block text-slate-700 font-bold mb-1">Direct Complaint Portal URL</label>
                  <input
                    type="url"
                    value={editingAuth.complaintPortalUrl}
                    onChange={(e) => setEditingAuth({ ...editingAuth, complaintPortalUrl: e.target.value })}
                    className="w-full p-2 rounded-xl border border-slate-200 bg-white"
                    required
                  />
                </div>

                <div>
                  <label className="block text-slate-700 font-bold mb-1">Helpline / Hotline Phone</label>
                  <input
                    type="text"
                    value={editingAuth.helplinePhone}
                    onChange={(e) => setEditingAuth({ ...editingAuth, helplinePhone: e.target.value })}
                    className="w-full p-2 rounded-xl border border-slate-200 bg-white"
                  />
                </div>

                <div>
                  <label className="block text-slate-700 font-bold mb-1">Classification</label>
                  <input
                    type="text"
                    value={editingAuth.classification}
                    onChange={(e) => setEditingAuth({ ...editingAuth, classification: e.target.value })}
                    className="w-full p-2 rounded-xl border border-slate-200 bg-white"
                  />
                </div>

                <div>
                  <label className="block text-slate-700 font-bold mb-1">Official Email Address</label>
                  <input
                    type="email"
                    value={editingAuth.officialEmail || ''}
                    onChange={(e) => setEditingAuth({ ...editingAuth, officialEmail: e.target.value })}
                    className="w-full p-2 rounded-xl border border-slate-200 bg-white"
                  />
                </div>
              </div>

              <div>
                <label className="block text-slate-700 font-bold mb-1">Instructions for Citizens</label>
                <textarea
                  rows={2}
                  value={editingAuth.instructions}
                  onChange={(e) => setEditingAuth({ ...editingAuth, instructions: e.target.value })}
                  className="w-full p-2 rounded-xl border border-slate-200 bg-white resize-none"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingAuth(null)}
                  className="px-4 py-2 rounded-xl border border-slate-300 text-slate-700 hover:bg-slate-100 font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSaving}
                  className="px-5 py-2 rounded-xl bg-purple-600 hover:bg-purple-700 text-white font-bold"
                >
                  {isSaving ? 'Saving...' : 'Save Authority Details'}
                </button>
              </div>
            </form>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {filteredAuthorities.map((auth) => (
                <div
                  key={auth.id}
                  className="p-4 rounded-2xl border border-slate-200 bg-white shadow-2xs hover:border-purple-300 transition-all flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2 mb-2">
                      <div>
                        <div className="flex items-center gap-1.5">
                          <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                            auth.isNgo 
                              ? 'bg-amber-100 text-amber-800 border border-amber-200' 
                              : 'bg-blue-50 text-blue-800 border border-blue-200'
                          }`}>
                            {auth.classification}
                          </span>
                          <span className="text-[10px] text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded border border-emerald-200 font-medium flex items-center gap-1">
                            <CheckCircle2 className="w-3 h-3" />
                            Verified
                          </span>
                        </div>
                        <h3 className="font-bold text-slate-900 text-sm mt-1.5">
                          {auth.name}
                        </h3>
                      </div>

                      {isAdmin && (
                        <button
                          onClick={() => setEditingAuth(auth)}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-purple-600 hover:bg-purple-50 transition-colors"
                          title="Edit Authority Details"
                        >
                          <Edit3 className="w-4 h-4" />
                        </button>
                      )}
                    </div>

                    <div className="space-y-1.5 text-xs text-slate-600 mt-2">
                      <p className="flex items-center gap-1.5">
                        <Mail className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                        <span>Official Email: <strong className="font-mono text-emerald-800">{auth.officialEmail || 'Not Listed'}</strong></span>
                      </p>
                      <p className="flex items-center gap-1.5">
                        <Phone className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <span>Helpline: <strong className="text-slate-800">{auth.helplinePhone}</strong></span>
                      </p>
                      <p className="text-[11px] text-slate-500">
                        Jurisdiction: <span className="font-medium text-slate-700">{auth.districts.join(', ')} ({auth.state})</span>
                      </p>
                      <p className="text-[11px] text-slate-500 line-clamp-2">
                        {auth.instructions}
                      </p>
                    </div>
                  </div>

                  <div className="pt-3 mt-3 border-t border-slate-100 flex items-center justify-between text-xs">
                    <a
                      href={auth.officialWebsite}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-slate-500 hover:text-slate-800 text-[11px] font-medium flex items-center gap-1"
                    >
                      <span>Website</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>

                    <a
                      href={auth.complaintPortalUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-3 py-1.5 rounded-xl bg-purple-50 hover:bg-purple-100 text-purple-700 font-semibold text-[11px] flex items-center gap-1 transition-colors"
                    >
                      <span>Portal Link</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-3 bg-slate-50 border-t border-slate-200 flex justify-between items-center text-xs text-slate-500">
          <span>{authorities.length} Verified Authorities in Directory</span>
          <button
            onClick={onClose}
            className="px-5 py-2 rounded-xl bg-slate-900 hover:bg-black text-white font-bold transition-colors"
          >
            Close Directory
          </button>
        </div>
      </div>
    </div>
  );
};
