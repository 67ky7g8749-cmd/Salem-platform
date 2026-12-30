export type NavigationPage =
  | 'dashboard'
  | 'students'
  | 'environment'
  | 'analysis'
  | 'learning'
  | 'reports'
  | 'settings';

export type UserRole = 'principal' | 'accessibility_officer' | 'teacher';

export type FacilityCategory =
  | 'entrances'
  | 'classrooms'
  | 'labs'
  | 'restrooms'
  | 'corridors'
  | 'elevators_ramps';

export type BarrierStatus = 'open' | 'in_progress' | 'resolved';
export type BarrierSeverity = 'high' | 'medium' | 'low';
export type RecommendationPriority = 'high' | 'medium' | 'low';
export type RecommendationStatus = 'pending' | 'approved' | 'rejected';

export type SupportDomain =
  | 'mobility'
  | 'communication'
  | 'sensory'
  | 'learning';

export interface Student {
  id: string;
  code: string; // e.g., SLM-101
  name: string; // Fictional demo name only
  grade: string;
  classroomId: string; // Linked to a classroom facility ID
  mobilityNeeds: string;
  communicationNeeds: string;
  sensoryNeeds: string; // Visual & auditory access needs
  learningNeeds: string;
  requiredAccommodations: string[];
  supportDomains: SupportDomain[];
  assignedTeacherId?: string;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Barrier {
  id: string;
  facilityId: string;
  title: string;
  location: string;
  domain: SupportDomain;
  severity: BarrierSeverity;
  status: BarrierStatus;
  reportedDate: string;
  resolvedDate?: string;
  notes?: string;
}

export interface Facility {
  id: string;
  code: string;
  name: string;
  category: FacilityCategory;
  building: string;
  floor: string;
  imageUrl?: string;
  description: string;
  baseReadinessScore: number; // Architectural baseline (0-100) before open barrier penalties
  features: string[];
  lastInspectedAt: string;
}

export interface Recommendation {
  id: string;
  studentId: string;
  facilityIds: string[];
  barrierIds: string[];
  title: string;
  priority: RecommendationPriority;
  status: RecommendationStatus;
  suggestedAccommodations: string[];
  rationale: string; // سبب التوصية
  matchedDomains: SupportDomain[];
  source: 'simulation_rule' | 'manual';
  reviewedBy?: string;
  reviewedAt?: string;
  reviewNote?: string;
  createdAt: string;
}

export interface ActivityStep {
  id: string;
  instruction: string;
  visualCue: string; // Icon key or short label
}

export interface LearningActivity {
  id: string;
  title: string;
  subject: string;
  targetGrade: string;
  supportDomain: SupportDomain;
  highContrast: boolean;
  largeText: boolean;
  audioHintEnabled: boolean;
  description: string;
  steps: ActivityStep[];
  createdAt: string;
}

export interface UserAccount {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  department: string;
  active: boolean;
  lastActive: string;
}

export interface MonthlyReadinessPoint {
  month: string;
  readiness: number;
  resolvedBarriers: number;
  openBarriers: number;
}

export interface SalemDatabaseState {
  students: Student[];
  facilities: Facility[];
  barriers: Barrier[];
  recommendations: Recommendation[];
  activities: LearningActivity[];
  users: UserAccount[];
  currentRole: UserRole;
  monthlyHistory: MonthlyReadinessPoint[];
}

export const FACILITY_CATEGORY_LABELS: Record<FacilityCategory, string> = {
  entrances: 'المداخل والمخارج',
  classrooms: 'الفصول الدراسية',
  labs: 'المختبرات',
  restrooms: 'دورات المياه',
  corridors: 'الممرات',
  elevators_ramps: 'المصاعد والمنحدرات',
};

export const SUPPORT_DOMAIN_LABELS: Record<SupportDomain, string> = {
  mobility: 'الحركة والتنقل',
  communication: 'التواصل',
  sensory: 'الوصول البصري والسمعي',
  learning: 'التعلم',
};

export const BARRIER_STATUS_LABELS: Record<BarrierStatus, string> = {
  open: 'مفتوح',
  in_progress: 'قيد المعالجة',
  resolved: 'تمت المعالجة',
};

export const PRIORITY_LABELS: Record<RecommendationPriority, string> = {
  high: 'أولوية عالية',
  medium: 'أولوية متوسطة',
  low: 'أولوية منخفضة',
};

export const SEVERITY_LABELS: Record<BarrierSeverity, string> = {
  high: 'مرتفع',
  medium: 'متوسط',
  low: 'منخفض',
};

export const RECOMMENDATION_STATUS_LABELS: Record<RecommendationStatus, string> = {
  pending: 'بانتظار المراجعة',
  approved: 'معتمدة',
  rejected: 'مرفوضة',
};

export const ROLE_LABELS: Record<UserRole, string> = {
  principal: 'مدير المدرسة',
  accessibility_officer: 'مسؤول الإتاحة',
  teacher: 'المعلم',
};

export const ROLE_DESCRIPTIONS: Record<UserRole, string> = {
  principal: 'صلاحيات كاملة لإدارة المدرسة، اعتماد التوصيات، عرض التقارير التنفيذية، وإدارة المستخدمين.',
  accessibility_officer: 'إدارة المرافق والعوائق، تشغيل التحليل الذكي، مراجعة واعتماد التوصيات، وتصدير التقارير.',
  teacher: 'عرض وتحديث ملفات الأطفال، استخدام أدوات التعلم والتواصل، وتخصيص الأنشطة التعليمية.',
};

export interface RolePermissions {
  canManageStudents: boolean;
  canDeleteStudents: boolean;
  canManageFacilities: boolean;
  canManageBarriers: boolean;
  canRunAnalysis: boolean;
  canApproveRecommendations: boolean;
  canUseLearningTools: boolean;
  canExportReports: boolean;
  canManageUsers: boolean;
}

export const ROLE_PERMISSIONS: Record<UserRole, RolePermissions> = {
  principal: {
    canManageStudents: true,
    canDeleteStudents: true,
    canManageFacilities: true,
    canManageBarriers: true,
    canRunAnalysis: true,
    canApproveRecommendations: true,
    canUseLearningTools: true,
    canExportReports: true,
    canManageUsers: true,
  },
  accessibility_officer: {
    canManageStudents: true,
    canDeleteStudents: false,
    canManageFacilities: true,
    canManageBarriers: true,
    canRunAnalysis: true,
    canApproveRecommendations: true,
    canUseLearningTools: true,
    canExportReports: true,
    canManageUsers: false,
  },
  teacher: {
    canManageStudents: true,
    canDeleteStudents: false,
    canManageFacilities: false,
    canManageBarriers: true, // Can report a barrier
    canRunAnalysis: true,
    canApproveRecommendations: false,
    canUseLearningTools: true,
    canExportReports: false,
    canManageUsers: false,
  },
};
