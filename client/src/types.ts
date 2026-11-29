export type UserRole = 'citizen' | 'officer' | 'admin';

export interface User {
  id: string;
  name: string;
  email: string;
  phone?: string;
  role: UserRole;
  department?: string;
  ward?: string;
  location?: string;
}

export type ComplaintStatus =
  | 'Submitted'
  | 'Verified'
  | 'Assigned'
  | 'In Progress'
  | 'Resolved'
  | 'Rejected'
  | 'Email Draft Prepared'
  | 'Sent to Authority';

export type UrgencyLevel = 'Low' | 'Medium' | 'High' | 'Critical';

export interface ClarificationItem {
  question: string;
  answer: string;
}

export interface Authority {
  id: string;
  name: string;
  classification: string;
  isNgo: boolean;
  problemCategories: string[];
  subcategories: string[];
  state: string;
  districts: string[];
  cities: string[];
  officialEmail?: string;
  alternateEmail?: string;
  departmentTitle?: string;
  officialDesignation?: string;
  officialPostalAddress?: string;
  officialWebsite: string;
  complaintPortalUrl: string;
  helplinePhone: string;
  safetyWarning?: string | null;
  instructions: string;
  keepReadyChecklist: string[];
  verificationStatus: string;
  lastVerified: string;
}

export interface Complaint {
  id: string;
  citizenId: string;
  citizenName: string;
  citizenPhone: string;
  citizenEmail?: string;
  title: string;
  category: string;
  subcategory?: string;
  rawDictation: string;
  languageDetected: string;
  description: string;
  locationName: string;
  landmark?: string;
  state?: string;
  district?: string;
  city?: string;
  latitude?: number | null;
  longitude?: number | null;
  urgency: UrgencyLevel;
  duration?: string;
  status: ComplaintStatus;
  recommendedAuthority?: Authority;
  whyAppropriate?: string;
  safetyWarning?: string | null;
  officialEmail?: string;
  emailSubject?: string;
  emailBody?: string;
  emailPreparedAt?: string;
  assignedOfficerId?: string | null;
  assignedOfficerName?: string | null;
  assignedOfficerDept?: string | null;
  assignedAt?: string | null;
  resolvedAt?: string | null;
  resolutionRemarks?: string | null;
  beforeImageUrl?: string | null;
  afterImageUrl?: string | null;
  clarifications?: ClarificationItem[];
  createdAt: string;
  updatedAt: string;
}

export interface TimelineEvent {
  id: string;
  complaintId: string;
  status: ComplaintStatus;
  actionById: string;
  actionByName: string;
  actionByRole: UserRole;
  notes: string;
  evidenceImageUrl?: string | null;
  createdAt: string;
}

export interface MissingQuestion {
  field: string;
  question: string;
  required: boolean;
}

export interface ExtractedData {
  title: string;
  category: string;
  subcategory: string;
  categoryConfidence: number;
  description: string;
  rawDictation: string;
  languageDetected: string;
  state: string;
  district: string | null;
  city: string | null;
  streetOrLandmark: string | null;
  locationName: string | null;
  landmark: string | null;
  urgency: UrgencyLevel;
  urgencyReason: string;
  duration: string | null;
  recommendedAuthority: Authority;
  whyAppropriate: string;
  safetyWarning?: string | null;
  keepReadyChecklist: string[];
}

export interface ExtractionResponse {
  success: boolean;
  data: ExtractedData;
  missingQuestions: MissingQuestion[];
  hasMissingRequiredInfo: boolean;
}

export interface AnalyticsData {
  total: number;
  pending: number;
  submitted: number;
  verified: number;
  assigned: number;
  inProgress: number;
  resolved: number;
  rejected: number;
  categoryCounts: Record<string, number>;
  urgencyCounts: Record<UrgencyLevel, number>;
  areaCounts: Record<string, number>;
  avgResolutionHours: number;
  activeOfficersCount: number;
}
