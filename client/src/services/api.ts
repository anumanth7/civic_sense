import {
  User,
  Complaint,
  TimelineEvent,
  ExtractionResponse,
  AnalyticsData,
  UserRole,
  Authority
} from '../types';

const API_BASE = '/api';

function getAuthHeader(): Record<string, string> {
  const token = localStorage.getItem('civicvoice_token');
  return token ? { Authorization: `Bearer ${token}` } : {};
}

export const api = {
  // Auth
  async login(email: string, password: string):Promise<{ token: string; user: User }> {
    const res = await fetch(`${API_BASE}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error || 'Login failed');
    }
    return res.json();
  },

  async register(data: { name: string; email: string; password: string; phone?: string; location?: string }): Promise<{ token: string; user: User }> {
    const res = await fetch(`${API_BASE}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error || 'Registration failed');
    }
    return res.json();
  },

  async demoLogin(role: UserRole): Promise<{ token: string; user: User }> {
    const res = await fetch(`${API_BASE}/auth/demo-login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ role }),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error || 'Demo switch failed');
    }
    return res.json();
  },

  async getMe(): Promise<{ user: User }> {
    const res = await fetch(`${API_BASE}/auth/me`, {
      headers: { ...getAuthHeader() },
    });
    if (!res.ok) {
      throw new Error('Failed to fetch user');
    }
    return res.json();
  },

  // Extraction from Wispr Flow dictation
  async extractComplaint(text: string): Promise<ExtractionResponse> {
    const res = await fetch(`${API_BASE}/complaints/extract`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text }),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error || 'Extraction failed');
    }
    return res.json();
  },

  // Complaints
  async createComplaint(complaintData: Partial<Complaint>): Promise<{ complaint: Complaint }> {
    const res = await fetch(`${API_BASE}/complaints`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...getAuthHeader(),
      },
      body: JSON.stringify(complaintData),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error || 'Failed to submit complaint');
    }
    return res.json();
  },

  async listComplaints(params?: {
    status?: string;
    category?: string;
    urgency?: string;
    search?: string;
  }): Promise<{ complaints: Complaint[] }> {
    const query = new URLSearchParams();
    if (params?.status && params.status !== 'All') query.set('status', params.status);
    if (params?.category && params.category !== 'All') query.set('category', params.category);
    if (params?.urgency && params.urgency !== 'All') query.set('urgency', params.urgency);
    if (params?.search) query.set('search', params.search);

    const res = await fetch(`${API_BASE}/complaints?${query.toString()}`, {
      headers: { ...getAuthHeader() },
    });
    if (!res.ok) {
      throw new Error('Failed to fetch complaints');
    }
    return res.json();
  },

  async getComplaint(id: string): Promise<{ complaint: Complaint; timeline: TimelineEvent[] }> {
    const res = await fetch(`${API_BASE}/complaints/${id}`, {
      headers: { ...getAuthHeader() },
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error || 'Complaint not found');
    }
    return res.json();
  },

  async updateStatus(
    id: string,
    data: { status: string; remarks?: string; evidenceImageUrl?: string; afterImageUrl?: string }
  ): Promise<{ complaint: Complaint; timeline: TimelineEvent[] }> {
    const res = await fetch(`${API_BASE}/complaints/${id}/status`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        ...getAuthHeader(),
      },
      body: JSON.stringify(data),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error || 'Failed to update status');
    }
    return res.json();
  },

  async updateCitizenDispatch(
    id: string,
    data: { status: string; notes?: string; officialEmail?: string }
  ): Promise<{ complaint: Complaint; timeline: TimelineEvent[] }> {
    const res = await fetch(`${API_BASE}/complaints/${id}/citizen-dispatch`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        ...getAuthHeader(),
      },
      body: JSON.stringify(data),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error || 'Failed to update dispatch status');
    }
    return res.json();
  },

  async assignComplaint(id: string, officerId: string): Promise<{ complaint: Complaint; timeline: TimelineEvent[] }> {
    const res = await fetch(`${API_BASE}/complaints/${id}/assign`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...getAuthHeader(),
      },
      body: JSON.stringify({ officerId }),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error || 'Failed to assign officer');
    }
    return res.json();
  },

  async addTimelineNote(id: string, notes: string, evidenceImageUrl?: string): Promise<{ timeline: TimelineEvent[] }> {
    const res = await fetch(`${API_BASE}/complaints/${id}/timeline`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...getAuthHeader(),
      },
      body: JSON.stringify({ notes, evidenceImageUrl }),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error || 'Failed to add timeline note');
    }
    return res.json();
  },

  async getOfficers(): Promise<{ officers: User[] }> {
    const res = await fetch(`${API_BASE}/complaints/officers`, {
      headers: { ...getAuthHeader() },
    });
    if (!res.ok) {
      throw new Error('Failed to fetch officers');
    }
    return res.json();
  },

  async uploadImage(file: File): Promise<{ imageUrl: string }> {
    const formData = new FormData();
    formData.append('image', file);

    const res = await fetch(`${API_BASE}/complaints/upload`, {
      method: 'POST',
      headers: { ...getAuthHeader() },
      body: formData,
    });
    if (!res.ok) {
      throw new Error('Image upload failed');
    }
    return res.json();
  },

  async getAnalytics(): Promise<AnalyticsData> {
    const res = await fetch(`${API_BASE}/analytics`, {
      headers: { ...getAuthHeader() },
    });
    if (!res.ok) {
      throw new Error('Failed to fetch analytics');
    }
    return res.json();
  },

  // Verified Authorities Directory
  async listAuthorities(params?: { district?: string; category?: string; search?: string }): Promise<{ authorities: Authority[] }> {
    const query = new URLSearchParams();
    if (params?.district && params.district !== 'All') query.set('district', params.district);
    if (params?.category && params.category !== 'All') query.set('category', params.category);
    if (params?.search) query.set('search', params.search);

    const res = await fetch(`${API_BASE}/authorities?${query.toString()}`);
    if (!res.ok) {
      throw new Error('Failed to fetch authorities directory');
    }
    return res.json();
  },

  async updateAuthority(id: string, data: Partial<Authority>): Promise<{ authority: Authority }> {
    const res = await fetch(`${API_BASE}/authorities/${id}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        ...getAuthHeader(),
      },
      body: JSON.stringify(data),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error || 'Failed to update authority');
    }
    return res.json();
  },

  async createAuthority(data: Partial<Authority>): Promise<{ authority: Authority }> {
    const res = await fetch(`${API_BASE}/authorities`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...getAuthHeader(),
      },
      body: JSON.stringify(data),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error || 'Failed to add authority');
    }
    return res.json();
  },

  async deleteAuthority(id: string): Promise<void> {
    const res = await fetch(`${API_BASE}/authorities/${id}`, {
      method: 'DELETE',
      headers: { ...getAuthHeader() },
    });
    if (!res.ok) {
      throw new Error('Failed to delete authority');
    }
  },
};
