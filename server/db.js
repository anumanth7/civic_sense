const fs = require('fs');
const path = require('path');
const bcrypt = require('bcryptjs');
const { VERIFIED_AUTHORITIES } = require('./data/authorities');

const DATA_DIR = path.join(__dirname, 'data');
const DATA_FILE = path.join(DATA_DIR, 'civicvoice.json');

// Ensure data directory exists
if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

// Initial seed categories
const DEFAULT_CATEGORIES = [
  { id: 'cat-roads', name: 'Road Damage & Potholes', icon: 'AlertTriangle', department: 'Highways & PWD', slaHours: 48 },
  { id: 'cat-sanitation', name: 'Sanitation & Garbage', icon: 'Trash2', department: 'Solid Waste Management', slaHours: 24 },
  { id: 'cat-water', name: 'Water Supply & Leakage', icon: 'Droplets', department: 'TWAD Board / Water Supply', slaHours: 36 },
  { id: 'cat-lighting', name: 'Streetlighting & Electrical', icon: 'Zap', department: 'TANGEDCO / Municipal Electrical', slaHours: 24 },
  { id: 'cat-drainage', name: 'Drainage & Sewage Overflow', icon: 'Waves', department: 'Public Health & Sewage Dept', slaHours: 36 },
  { id: 'cat-hazards', name: 'Public Hazards & Fallen Trees', icon: 'ShieldAlert', department: 'Disaster Management & Fire', slaHours: 12 },
];

// Helper to seed initial users with hashed passwords
const createInitialUsers = () => {
  const salt = bcrypt.genSaltSync(10);
  return [
    {
      id: 'usr-citizen-1',
      name: 'Karthik Subramanian',
      email: 'citizen@civicvoice.in',
      phone: '+91 98401 23456',
      passwordHash: bcrypt.hashSync('citizen123', salt),
      role: 'citizen',
      location: 'Thanjavur, Tamil Nadu',
      createdAt: new Date('2026-11-01T09:00:00Z').toISOString(),
    },
    {
      id: 'usr-officer-1',
      name: 'Er. Rajesh Kannan',
      email: 'officer@civicvoice.in',
      phone: '+91 94432 78901',
      passwordHash: bcrypt.hashSync('officer123', salt),
      role: 'officer',
      department: 'Highways & PWD',
      ward: 'Ward 14 (Thanjavur Central)',
      createdAt: new Date('2026-10-15T09:00:00Z').toISOString(),
    },
    {
      id: 'usr-officer-2',
      name: 'Dr. Meenakshi Sundaram',
      email: 'sanitation.officer@civicvoice.in',
      phone: '+91 94433 11223',
      passwordHash: bcrypt.hashSync('officer123', salt),
      role: 'officer',
      department: 'Solid Waste Management',
      ward: 'Ward 8 (Kumbakonam Road)',
      createdAt: new Date('2026-10-15T09:00:00Z').toISOString(),
    },
    {
      id: 'usr-admin-1',
      name: 'S. Ananthi IAS',
      email: 'admin@civicvoice.in',
      phone: '+91 94440 99999',
      passwordHash: bcrypt.hashSync('admin123', salt),
      role: 'admin',
      department: 'Municipal Administration Commissionerate',
      createdAt: new Date('2026-10-01T09:00:00Z').toISOString(),
    }
  ];
};

// Seed realistic complaints matching prompt requirements
const createInitialComplaints = () => {
  return [
    {
      id: 'CV-2026-8492',
      citizenId: 'usr-citizen-1',
      citizenName: 'Karthik Subramanian',
      citizenPhone: '+91 98401 23456',
      title: 'Large dangerous pothole near Thanjavur Old Bus Stand',
      category: 'Road Damage & Potholes',
      rawDictation: 'There is a big pothole near the bus stop in Thanjavur. It has been there for two weeks and two-wheelers are struggling to cross it.',
      languageDetected: 'English',
      description: 'Deep road depression and broken tarmac near the main bus stop causing frequent skidding and near-misses for two-wheelers during peak traffic hours.',
      locationName: 'Near Old Bus Stand, Court Road, Thanjavur',
      landmark: 'Near Old Bus Stand entrance, opposite Annapoorna Hotel',
      latitude: 10.7870,
      longitude: 79.1378,
      urgency: 'High',
      duration: 'Two weeks',
      status: 'In Progress',
      assignedOfficerId: 'usr-officer-1',
      assignedOfficerName: 'Er. Rajesh Kannan',
      assignedOfficerDept: 'Highways & PWD',
      assignedAt: new Date(Date.now() - 36 * 3600 * 1000).toISOString(),
      resolvedAt: null,
      beforeImageUrl: 'https://images.unsplash.com/photo-1515162816999-a0c47dc192f7?auto=format&fit=crop&w=800&q=80',
      afterImageUrl: null,
      clarifications: [
        {
          question: 'Could you confirm the exact landmark or nearby building?',
          answer: 'Opposite Annapoorna Hotel, 20 meters before Old Bus Stand signal'
        }
      ],
      createdAt: new Date(Date.now() - 48 * 3600 * 1000).toISOString(),
      updatedAt: new Date(Date.now() - 12 * 3600 * 1000).toISOString(),
    },
    {
      id: 'CV-2026-8493',
      citizenId: 'usr-citizen-1',
      citizenName: 'Karthik Subramanian',
      citizenPhone: '+91 98401 23456',
      title: 'Overflowing garbage bin spreading waste on road',
      category: 'Sanitation & Garbage',
      rawDictation: 'Inga Rajappa Nagar street corner la kuppai thotti full ah overflow aagi roattula paravi kedakku. Rendu naala yaarum edukala romba smell adikuthu.',
      languageDetected: 'Tanglish',
      description: 'Municipal garbage dumpster overflowing with domestic solid waste and street litter, emitting foul odor and attracting stray cattle.',
      locationName: 'Rajappa Nagar 3rd Cross, Thanjavur',
      landmark: 'Street corner near Pillaiyar Kovil',
      latitude: 10.7725,
      longitude: 79.1390,
      urgency: 'Medium',
      duration: 'Two days',
      status: 'Assigned',
      assignedOfficerId: 'usr-officer-2',
      assignedOfficerName: 'Dr. Meenakshi Sundaram',
      assignedOfficerDept: 'Solid Waste Management',
      assignedAt: new Date(Date.now() - 6 * 3600 * 1000).toISOString(),
      resolvedAt: null,
      beforeImageUrl: 'https://images.unsplash.com/photo-1605600659908-0ef719419d41?auto=format&fit=crop&w=800&q=80',
      afterImageUrl: null,
      clarifications: [
        {
          question: 'Is the waste blocking pedestrian or vehicle movement?',
          answer: 'Yes, half the street lane is blocked by spilled plastic bags.'
        }
      ],
      createdAt: new Date(Date.now() - 18 * 3600 * 1000).toISOString(),
      updatedAt: new Date(Date.now() - 6 * 3600 * 1000).toISOString(),
    },
    {
      id: 'CV-2026-8480',
      citizenId: 'usr-citizen-1',
      citizenName: 'Karthik Subramanian',
      citizenPhone: '+91 98401 23456',
      title: 'Drinking water pipeline fracture causing road flooding',
      category: 'Water Supply & Leakage',
      rawDictation: 'Main drinking water pipeline burst near Medical College Road junction. Pure water is wasting into the storm drain for 4 hours.',
      languageDetected: 'English',
      description: 'Fractured underground drinking water supply main pipe bursting pressurized water, flooding carriage way and wasting potable municipal water.',
      locationName: 'Medical College Road Junction, Thanjavur',
      landmark: 'Near Thanjavur Medical College entrance arch',
      latitude: 10.7580,
      longitude: 79.1065,
      urgency: 'Critical',
      duration: '4 hours',
      status: 'Resolved',
      assignedOfficerId: 'usr-officer-1',
      assignedOfficerName: 'Er. Rajesh Kannan',
      assignedOfficerDept: 'Highways & PWD',
      assignedAt: new Date(Date.now() - 72 * 3600 * 1000).toISOString(),
      resolvedAt: new Date(Date.now() - 24 * 3600 * 1000).toISOString(),
      resolutionRemarks: 'Emergency TWAD maintenance team isolated valve, replaced the ruptured 150mm cast iron pipe segment and restored full road pavement.',
      beforeImageUrl: 'https://images.unsplash.com/photo-1584820927498-cfe5211fd8bf?auto=format&fit=crop&w=800&q=80',
      afterImageUrl: 'https://images.unsplash.com/photo-1541888946425-d0fbb186c5f7?auto=format&fit=crop&w=800&q=80',
      clarifications: [],
      createdAt: new Date(Date.now() - 80 * 3600 * 1000).toISOString(),
      updatedAt: new Date(Date.now() - 24 * 3600 * 1000).toISOString(),
    },
    {
      id: 'CV-2026-8495',
      citizenId: 'usr-citizen-1',
      citizenName: 'Karthik Subramanian',
      citizenPhone: '+91 98401 23456',
      title: 'Dark streetlight stretch near Women\'s College',
      category: 'Streetlighting & Electrical',
      rawDictation: 'Kamarajar Salai la anju streetlight thodarnthu eriyala. Night time la safe ah illa, students romba payapaduraanga.',
      languageDetected: 'Tanglish',
      description: '5 consecutive LED streetlights non-operational on Kamarajar Salai, causing total darkness on pedestrian corridor near college campus.',
      locationName: 'Kamarajar Salai, Thanjavur',
      landmark: 'Opposite Kundavai Naacchiyaar College gate',
      latitude: 10.7812,
      longitude: 79.1320,
      urgency: 'High',
      duration: '3 days',
      status: 'Verified',
      assignedOfficerId: null,
      assignedOfficerName: null,
      assignedOfficerDept: null,
      assignedAt: null,
      resolvedAt: null,
      beforeImageUrl: 'https://images.unsplash.com/photo-1509114397022-ed747cca3f65?auto=format&fit=crop&w=800&q=80',
      afterImageUrl: null,
      clarifications: [
        {
          question: 'Are the light fixtures damaged or is the line power down?',
          answer: 'Pole fixtures seem intact, appears to be an underground cable trip.'
        }
      ],
      createdAt: new Date(Date.now() - 8 * 3600 * 1000).toISOString(),
      updatedAt: new Date(Date.now() - 4 * 3600 * 1000).toISOString(),
    }
  ];
};

const createInitialTimeline = () => {
  return [
    {
      id: 'tl-1',
      complaintId: 'CV-2026-8492',
      status: 'Submitted',
      actionById: 'usr-citizen-1',
      actionByName: 'Karthik Subramanian',
      actionByRole: 'citizen',
      notes: 'Complaint registered via Wispr Flow voice dictation with confirmed location and pothole dimensions.',
      evidenceImageUrl: null,
      createdAt: new Date(Date.now() - 48 * 3600 * 1000).toISOString()
    },
    {
      id: 'tl-2',
      complaintId: 'CV-2026-8492',
      status: 'Verified',
      actionById: 'usr-admin-1',
      actionByName: 'S. Ananthi IAS',
      actionByRole: 'admin',
      notes: 'Complaint verified by Control Room desk. Validated high road traffic density at Old Bus Stand.',
      evidenceImageUrl: null,
      createdAt: new Date(Date.now() - 40 * 3600 * 1000).toISOString()
    },
    {
      id: 'tl-3',
      complaintId: 'CV-2026-8492',
      status: 'Assigned',
      actionById: 'usr-admin-1',
      actionByName: 'S. Ananthi IAS',
      actionByRole: 'admin',
      notes: 'Assigned to Highways Assistant Engineer Er. Rajesh Kannan with 48h resolution SLA.',
      evidenceImageUrl: null,
      createdAt: new Date(Date.now() - 36 * 3600 * 1000).toISOString()
    },
    {
      id: 'tl-4',
      complaintId: 'CV-2026-8492',
      status: 'In Progress',
      actionById: 'usr-officer-1',
      actionByName: 'Er. Rajesh Kannan',
      actionByRole: 'officer',
      notes: 'Site inspection completed. Cold-mix asphalt materials and road roller mobilized. Work started tonight to avoid daytime traffic disruption.',
      evidenceImageUrl: 'https://images.unsplash.com/photo-1541888946425-d0fbb186c5f7?auto=format&fit=crop&w=800&q=80',
      createdAt: new Date(Date.now() - 12 * 3600 * 1000).toISOString()
    },
    {
      id: 'tl-5',
      complaintId: 'CV-2026-8480',
      status: 'Submitted',
      actionById: 'usr-citizen-1',
      actionByName: 'Karthik Subramanian',
      actionByRole: 'citizen',
      notes: 'Critical water main burst reported with photo evidence.',
      evidenceImageUrl: null,
      createdAt: new Date(Date.now() - 80 * 3600 * 1000).toISOString()
    },
    {
      id: 'tl-6',
      complaintId: 'CV-2026-8480',
      status: 'Assigned',
      actionById: 'usr-admin-1',
      actionByName: 'S. Ananthi IAS',
      actionByRole: 'admin',
      notes: 'Immediate dispatch to Er. Rajesh Kannan (Emergency response SLA: 12h).',
      evidenceImageUrl: null,
      createdAt: new Date(Date.now() - 72 * 3600 * 1000).toISOString()
    },
    {
      id: 'tl-7',
      complaintId: 'CV-2026-8480',
      status: 'Resolved',
      actionById: 'usr-officer-1',
      actionByName: 'Er. Rajesh Kannan',
      actionByRole: 'officer',
      notes: 'Pipe replaced, leak sealed, water supply restored to Medical College ward, tarmac resurfaced.',
      evidenceImageUrl: 'https://images.unsplash.com/photo-1541888946425-d0fbb186c5f7?auto=format&fit=crop&w=800&q=80',
      createdAt: new Date(Date.now() - 24 * 3600 * 1000).toISOString()
    }
  ];
};

class Database {
  constructor() {
    this.data = {
      users: [],
      complaints: [],
      timeline: [],
      categories: DEFAULT_CATEGORIES,
      authorities: VERIFIED_AUTHORITIES
    };
    this.load();
  }

  load() {
    try {
      if (fs.existsSync(DATA_FILE)) {
        const raw = fs.readFileSync(DATA_FILE, 'utf-8');
        this.data = JSON.parse(raw);
        // Ensure defaults if empty
        if (!this.data.users || this.data.users.length === 0) {
          this.data.users = createInitialUsers();
        }
        if (!this.data.complaints || this.data.complaints.length === 0) {
          this.data.complaints = createInitialComplaints();
        }
        if (!this.data.timeline || this.data.timeline.length === 0) {
          this.data.timeline = createInitialTimeline();
        }
        if (!this.data.categories || this.data.categories.length === 0) {
          this.data.categories = DEFAULT_CATEGORIES;
        }
        if (!this.data.authorities || this.data.authorities.length === 0 || !this.data.authorities[0].officialEmail) {
          this.data.authorities = VERIFIED_AUTHORITIES;
          this.save();
        }
      } else {
        this.data = {
          users: createInitialUsers(),
          complaints: createInitialComplaints(),
          timeline: createInitialTimeline(),
          categories: DEFAULT_CATEGORIES,
          authorities: VERIFIED_AUTHORITIES
        };
        this.save();
      }
    } catch (err) {
      console.error('Error loading database, initializing fresh seed:', err);
      this.data = {
        users: createInitialUsers(),
        complaints: createInitialComplaints(),
        timeline: createInitialTimeline(),
        categories: DEFAULT_CATEGORIES,
        authorities: VERIFIED_AUTHORITIES
      };
      this.save();
    }
  }

  save() {
    try {
      fs.writeFileSync(DATA_FILE, JSON.stringify(this.data, null, 2), 'utf-8');
    } catch (err) {
      console.error('Error saving database:', err);
    }
  }

  // --- Users ---
  findUserByEmail(email) {
    return this.data.users.find(u => u.email.toLowerCase() === email.toLowerCase());
  }

  findUserById(id) {
    return this.data.users.find(u => u.id === id);
  }

  getOfficers() {
    return this.data.users.filter(u => u.role === 'officer');
  }

  createUser(userData) {
    const salt = bcrypt.genSaltSync(10);
    const newUser = {
      id: `usr-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      name: userData.name,
      email: userData.email,
      phone: userData.phone || '',
      passwordHash: bcrypt.hashSync(userData.password, salt),
      role: userData.role || 'citizen',
      location: userData.location || '',
      department: userData.department || null,
      ward: userData.ward || null,
      createdAt: new Date().toISOString()
    };
    this.data.users.push(newUser);
    this.save();
    return newUser;
  }

  // --- Complaints ---
  listComplaints(filter = {}) {
    let list = [...this.data.complaints];

    if (filter.role === 'citizen' && filter.userId) {
      list = list.filter(c => c.citizenId === filter.userId);
    } else if (filter.role === 'officer' && filter.userId) {
      // Officer sees assigned complaints or open ones in their department
      list = list.filter(c => c.assignedOfficerId === filter.userId || !c.assignedOfficerId);
    }

    if (filter.status && filter.status !== 'All') {
      list = list.filter(c => c.status.toLowerCase() === filter.status.toLowerCase());
    }

    if (filter.category && filter.category !== 'All') {
      list = list.filter(c => c.category.toLowerCase().includes(filter.category.toLowerCase()));
    }

    if (filter.urgency && filter.urgency !== 'All') {
      list = list.filter(c => c.urgency.toLowerCase() === filter.urgency.toLowerCase());
    }

    if (filter.search) {
      const q = filter.search.toLowerCase();
      list = list.filter(c =>
        c.id.toLowerCase().includes(q) ||
        c.title.toLowerCase().includes(q) ||
        c.description.toLowerCase().includes(q) ||
        c.locationName.toLowerCase().includes(q) ||
        (c.landmark && c.landmark.toLowerCase().includes(q))
      );
    }

    // Sort by updated/created desc
    list.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    return list;
  }

  getComplaintById(id) {
    return this.data.complaints.find(c => c.id.toUpperCase() === id.toUpperCase());
  }

  generateComplaintId() {
    const year = new Date().getFullYear();
    const randomNum = Math.floor(1000 + Math.random() * 9000);
    return `CV-${year}-${randomNum}`;
  }

  createComplaint(complaintData) {
    const id = this.generateComplaintId();
    const initialStatus = complaintData.status || 'Submitted';
    const newComplaint = {
      id,
      citizenId: complaintData.citizenId || 'usr-citizen-1',
      citizenName: complaintData.citizenName || 'Karthik Subramanian',
      citizenPhone: complaintData.citizenPhone || '+91 98401 23456',
      citizenEmail: complaintData.citizenEmail || 'karthik.subramanian@gmail.com',
      title: complaintData.title || `${complaintData.category} at ${complaintData.locationName}`,
      category: complaintData.category,
      subcategory: complaintData.subcategory || '',
      rawDictation: complaintData.rawDictation || '',
      languageDetected: complaintData.languageDetected || 'English',
      description: complaintData.description,
      locationName: complaintData.locationName,
      landmark: complaintData.landmark || '',
      city: complaintData.city || '',
      district: complaintData.district || '',
      state: complaintData.state || 'Tamil Nadu',
      latitude: complaintData.latitude || null,
      longitude: complaintData.longitude || null,
      urgency: complaintData.urgency || 'Medium',
      duration: complaintData.duration || 'Not specified',
      status: initialStatus,
      recommendedAuthority: complaintData.recommendedAuthority || null,
      officialEmail: complaintData.officialEmail || (complaintData.recommendedAuthority ? complaintData.recommendedAuthority.officialEmail : ''),
      whyAppropriate: complaintData.whyAppropriate || '',
      safetyWarning: complaintData.safetyWarning || null,
      emailSubject: complaintData.emailSubject || '',
      emailBody: complaintData.emailBody || '',
      emailPreparedAt: complaintData.emailPreparedAt || (initialStatus === 'Email Draft Prepared' ? new Date().toISOString() : null),
      assignedOfficerId: null,
      assignedOfficerName: null,
      assignedOfficerDept: null,
      assignedAt: null,
      resolvedAt: null,
      beforeImageUrl: complaintData.beforeImageUrl || null,
      afterImageUrl: null,
      clarifications: complaintData.clarifications || [],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    this.data.complaints.unshift(newComplaint);

    // Add initial timeline event
    this.addTimelineEvent({
      complaintId: id,
      status: initialStatus,
      actionById: newComplaint.citizenId,
      actionByName: newComplaint.citizenName,
      actionByRole: 'citizen',
      notes: initialStatus === 'Email Draft Prepared'
        ? `Formal PDF complaint generated and Gmail draft prepared for ${newComplaint.recommendedAuthority ? newComplaint.recommendedAuthority.name : 'official authority'}.`
        : 'Complaint submitted by citizen via Wispr Flow voice dictation.',
      evidenceImageUrl: newComplaint.beforeImageUrl
    });

    this.save();
    return newComplaint;
  }

  updateComplaint(id, updates) {
    const index = this.data.complaints.findIndex(c => c.id.toUpperCase() === id.toUpperCase());
    if (index === -1) return null;

    this.data.complaints[index] = {
      ...this.data.complaints[index],
      ...updates,
      updatedAt: new Date().toISOString()
    };

    this.save();
    return this.data.complaints[index];
  }

  // --- Timeline ---
  getTimeline(complaintId) {
    return this.data.timeline
      .filter(t => t.complaintId.toUpperCase() === complaintId.toUpperCase())
      .sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));
  }

  addTimelineEvent(eventData) {
    const newEvent = {
      id: `tl-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      complaintId: eventData.complaintId,
      status: eventData.status,
      actionById: eventData.actionById,
      actionByName: eventData.actionByName,
      actionByRole: eventData.actionByRole,
      notes: eventData.notes || '',
      evidenceImageUrl: eventData.evidenceImageUrl || null,
      createdAt: new Date().toISOString()
    };
    this.data.timeline.push(newEvent);
    this.save();
    return newEvent;
  }

  // --- Analytics ---
  getAnalytics() {
    const complaints = this.data.complaints;
    const total = complaints.length;
    const submitted = complaints.filter(c => c.status === 'Submitted').length;
    const verified = complaints.filter(c => c.status === 'Verified').length;
    const assigned = complaints.filter(c => c.status === 'Assigned').length;
    const inProgress = complaints.filter(c => c.status === 'In Progress').length;
    const resolved = complaints.filter(c => c.status === 'Resolved').length;
    const rejected = complaints.filter(c => c.status === 'Rejected').length;
    const pending = total - resolved - rejected;

    // Category breakdown
    const categoryCounts = {};
    complaints.forEach(c => {
      categoryCounts[c.category] = (categoryCounts[c.category] || 0) + 1;
    });

    // Urgency breakdown
    const urgencyCounts = {
      Critical: complaints.filter(c => c.urgency === 'Critical').length,
      High: complaints.filter(c => c.urgency === 'High').length,
      Medium: complaints.filter(c => c.urgency === 'Medium').length,
      Low: complaints.filter(c => c.urgency === 'Low').length,
    };

    // Location / Area breakdown
    const areaCounts = {};
    complaints.forEach(c => {
      const area = c.locationName.split(',').pop()?.trim() || 'General';
      areaCounts[area] = (areaCounts[area] || 0) + 1;
    });

    // Average resolution time (hours) for resolved complaints
    let totalResolutionHours = 0;
    let resolvedCount = 0;
    complaints.forEach(c => {
      if (c.status === 'Resolved' && c.resolvedAt && c.createdAt) {
        const diffHours = (new Date(c.resolvedAt) - new Date(c.createdAt)) / (1000 * 3600);
        if (diffHours > 0) {
          totalResolutionHours += diffHours;
          resolvedCount++;
        }
      }
    });
    const avgResolutionHours = resolvedCount > 0 ? Math.round(totalResolutionHours / resolvedCount) : 28;

    return {
      total,
      pending,
      submitted,
      verified,
      assigned,
      inProgress,
      resolved,
      rejected,
      categoryCounts,
      urgencyCounts,
      areaCounts,
      avgResolutionHours,
      activeOfficersCount: this.getOfficers().length
    };
  }

  // --- Authorities Directory Management ---
  listAuthorities(filter = {}) {
    let list = [...(this.data.authorities || [])];
    if (filter.district && filter.district !== 'All') {
      list = list.filter(a => a.districts.includes(filter.district) || a.districts.includes('All'));
    }
    if (filter.category && filter.category !== 'All') {
      list = list.filter(a => a.problemCategories.some(c => c.toLowerCase().includes(filter.category.toLowerCase())));
    }
    if (filter.isNgo !== undefined) {
      list = list.filter(a => a.isNgo === filter.isNgo);
    }
    if (filter.search) {
      const q = filter.search.toLowerCase();
      list = list.filter(a =>
        a.name.toLowerCase().includes(q) ||
        a.classification.toLowerCase().includes(q) ||
        a.problemCategories.some(c => c.toLowerCase().includes(q))
      );
    }
    return list;
  }

  getAuthorityById(id) {
    return (this.data.authorities || []).find(a => a.id === id);
  }

  createAuthority(authData) {
    const id = authData.id || `auth-${Date.now()}`;
    const newAuth = {
      id,
      name: authData.name,
      classification: authData.classification || 'Government Department',
      isNgo: Boolean(authData.isNgo),
      problemCategories: authData.problemCategories || [],
      subcategories: authData.subcategories || [],
      state: authData.state || 'Tamil Nadu',
      districts: authData.districts || ['All'],
      cities: authData.cities || ['All'],
      officialWebsite: authData.officialWebsite || '',
      complaintPortalUrl: authData.complaintPortalUrl || authData.officialWebsite || '',
      helplinePhone: authData.helplinePhone || '',
      safetyWarning: authData.safetyWarning || null,
      instructions: authData.instructions || '',
      keepReadyChecklist: authData.keepReadyChecklist || [],
      verificationStatus: 'Verified',
      lastVerified: new Date().toISOString().split('T')[0]
    };
    this.data.authorities.push(newAuth);
    this.save();
    return newAuth;
  }

  updateAuthority(id, updates) {
    const idx = (this.data.authorities || []).findIndex(a => a.id === id);
    if (idx === -1) return null;
    this.data.authorities[idx] = {
      ...this.data.authorities[idx],
      ...updates,
      lastVerified: new Date().toISOString().split('T')[0]
    };
    this.save();
    return this.data.authorities[idx];
  }

  deleteAuthority(id) {
    const idx = (this.data.authorities || []).findIndex(a => a.id === id);
    if (idx === -1) return false;
    this.data.authorities.splice(idx, 1);
    this.save();
    return true;
  }

  /**
   * Intelligently selects the responsible authority from the verified directory
   */
  findBestAuthority({ category, subcategory, district, city, rawStory = '' }) {
    const authorities = this.data.authorities || VERIFIED_AUTHORITIES;
    const storyLower = (rawStory || '').toLowerCase();
    const catLower = (category || '').toLowerCase();
    const distLower = (district || '').toLowerCase();
    const cityLower = (city || '').toLowerCase();

    // 1. Animal Welfare / Injured Animals
    if (
      catLower.includes('animal') ||
      storyLower.includes('animal') ||
      storyLower.includes('dog') ||
      storyLower.includes('puppy') ||
      storyLower.includes('cat') ||
      storyLower.includes('cow') ||
      storyLower.includes('cattle') ||
      storyLower.includes('injured dog') ||
      storyLower.includes('cannot walk') ||
      storyLower.includes('blue cross')
    ) {
      const blueCross = authorities.find(a => a.id === 'auth-bluecross');
      if (blueCross) {
        return {
          authority: blueCross,
          whyAppropriate: 'Your story describes an injured or distressed animal. Blue Cross of India is an accredited Animal Welfare NGO providing medical care, veterinary surgery, and rescue ambulance services in this region (distinct from municipal corporations).',
          safetyWarning: null
        };
      }
    }

    // 2. Electrical Hazard / Fallen Electric Wire / Transformer
    if (
      storyLower.includes('electric wire') ||
      storyLower.includes('wire has fallen') ||
      storyLower.includes('fallen wire') ||
      storyLower.includes('live wire') ||
      storyLower.includes('current wire') ||
      storyLower.includes('transformer') ||
      storyLower.includes('sparking') ||
      catLower.includes('electrical hazard') ||
      catLower.includes('fallen electric')
    ) {
      const tangedco = authorities.find(a => a.id === 'auth-tangedco');
      if (tangedco) {
        return {
          authority: tangedco,
          whyAppropriate: 'A fallen electrical wire or sparking transformer is an acute high-voltage emergency that poses an immediate risk of fatal electrocution. TANGEDCO Minnagam is the statutory state electricity authority with 24/7 technical line crews authorized to isolate live lines.',
          safetyWarning: tangedco.safetyWarning
        };
      }
    }

    // 3. Drainage / Sewage Overflow
    if (catLower.includes('drainage') || catLower.includes('sewage') || storyLower.includes('drainage') || storyLower.includes('sewage') || storyLower.includes('saakadai')) {
      if (distLower.includes('chennai') || cityLower.includes('chennai')) {
        const cmwssb = authorities.find(a => a.id === 'auth-cmwssb');
        if (cmwssb) {
          return {
            authority: cmwssb,
            whyAppropriate: 'In Chennai, underground sewage lines, manhole blockages, and sewage overflows onto streets are handled by Chennai Metro Water & Sewerage Board (CMWSSB), which operates specialized sewer jetting and suction machinery.',
            safetyWarning: null
          };
        }
      } else if (distLower.includes('thanjavur') || cityLower.includes('thanjavur')) {
        const tcmc = authorities.find(a => a.id === 'auth-tcmc');
        if (tcmc) {
          return {
            authority: tcmc,
            whyAppropriate: 'In Thanjavur, public street drainage, open channels, and storm gutters are maintained by the Thanjavur City Municipal Corporation Public Health & Drainage wing.',
            safetyWarning: null
          };
        }
      }
    }

    // 4. Road Damage & Potholes
    if (catLower.includes('road') || catLower.includes('pothole') || storyLower.includes('pothole') || storyLower.includes('salai') || storyLower.includes('crater')) {
      if (distLower.includes('thanjavur') || cityLower.includes('thanjavur')) {
        const tcmc = authorities.find(a => a.id === 'auth-tcmc');
        if (tcmc) {
          return {
            authority: tcmc,
            whyAppropriate: 'The road damage is situated within Thanjavur. The Thanjavur City Municipal Corporation is the municipal body responsible for maintaining city roads, filling potholes, and coordinating with the municipal engineering cell.',
            safetyWarning: null
          };
        }
      } else if (distLower.includes('chennai') || cityLower.includes('chennai')) {
        const gcc = authorities.find(a => a.id === 'auth-gcc');
        if (gcc) {
          return {
            authority: gcc,
            whyAppropriate: 'Greater Chennai Corporation (GCC) maintains bus route roads and interior residential streets across all 15 zones in Chennai and coordinates road milling and pothole restoration.',
            safetyWarning: null
          };
        }
      } else if (storyLower.includes('highway') || storyLower.includes('sh-') || storyLower.includes('bypass')) {
        const tnHighways = authorities.find(a => a.id === 'auth-tnhighways');
        if (tnHighways) {
          return {
            authority: tnHighways,
            whyAppropriate: 'This issue is situated on a major state highway or arterial corridor under the jurisdiction of the Tamil Nadu Highways Department.',
            safetyWarning: null
          };
        }
      }
    }

    // 5. Sanitation & Garbage
    if (catLower.includes('sanitation') || catLower.includes('garbage') || storyLower.includes('garbage') || storyLower.includes('kuppai') || storyLower.includes('waste')) {
      if (distLower.includes('chennai') || cityLower.includes('chennai')) {
        const gcc = authorities.find(a => a.id === 'auth-gcc');
        if (gcc) {
          return {
            authority: gcc,
            whyAppropriate: 'Solid Waste Management (SWM) and door-to-door bin clearance in Chennai are statutory responsibilities of Greater Chennai Corporation and its designated sanitation concessionaires.',
            safetyWarning: null
          };
        }
      } else if (distLower.includes('thanjavur') || cityLower.includes('thanjavur')) {
        const tcmc = authorities.find(a => a.id === 'auth-tcmc');
        if (tcmc) {
          return {
            authority: tcmc,
            whyAppropriate: 'Thanjavur City Municipal Corporation’s Solid Waste Management division conducts daily waste clearance and oversees dumper placer bins across municipal wards.',
            safetyWarning: null
          };
        }
      }
    }

    // 6. Streetlighting & Electrical (General / Non-emergency)
    if (catLower.includes('lighting') || catLower.includes('streetlight') || storyLower.includes('streetlight') || storyLower.includes('vilakku')) {
      if (distLower.includes('chennai') || cityLower.includes('chennai')) {
        const gcc = authorities.find(a => a.id === 'auth-gcc');
        if (gcc) {
          return {
            authority: gcc,
            whyAppropriate: 'Street lighting maintenance on public residential and arterial streets in Chennai is overseen by the Greater Chennai Corporation Electrical Department.',
            safetyWarning: null
          };
        }
      } else if (distLower.includes('thanjavur') || cityLower.includes('thanjavur')) {
        const tcmc = authorities.find(a => a.id === 'auth-tcmc');
        if (tcmc) {
          return {
            authority: tcmc,
            whyAppropriate: 'Thanjavur City Municipal Corporation Electrical Department maintains LED streetlight fixtures, cables, and timers on city roads.',
            safetyWarning: null
          };
        }
      }
    }

    // Default Match based on district or apex state helpline
    const districtMatch = authorities.find(a =>
      (a.districts.includes(district) || a.districts.includes(city) || a.cities.includes(city)) && !a.isNgo
    );
    if (districtMatch) {
      return {
        authority: districtMatch,
        whyAppropriate: `This issue is located within ${district || city || 'this jurisdiction'}, which falls under the civic jurisdiction of ${districtMatch.name}.`,
        safetyWarning: null
      };
    }

    const cmHelpline = authorities.find(a => a.id === 'auth-cmhelpline') || authorities[0];
    return {
      authority: cmHelpline,
      whyAppropriate: 'Based on your narrative, this issue spans civic administration. Mudhalvarin Mugavari (CM Helpline) acts as the central grievance intake point across Tamil Nadu and automatically routes your complaint to the relevant District Collector and Department Head.',
      safetyWarning: null
    };
  }
}

const db = new Database();
module.exports = db;
