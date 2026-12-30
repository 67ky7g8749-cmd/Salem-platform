import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  Barrier,
  BarrierStatus,
  Facility,
  LearningActivity,
  NavigationPage,
  Recommendation,
  RecommendationStatus,
  ROLE_PERMISSIONS,
  RolePermissions,
  SalemDatabaseState,
  Student,
  UserAccount,
  UserRole,
} from '../types';
import {
  calculateFacilityReadiness,
  inferSupportDomainsFromFields,
  runRuleBasedAnalysisForStudent,
} from '../services/analysisEngine';
import { salemRepository } from '../services/repository';

export interface ToastMessage {
  id: string;
  message: string;
  type: 'success' | 'info' | 'warning';
}

interface SalemContextValue extends SalemDatabaseState {
  activePage: NavigationPage;
  setActivePage: (page: NavigationPage) => void;
  selectedStudentIdForAnalysis: string | null;
  setSelectedStudentIdForAnalysis: (id: string | null) => void;
  permissions: RolePermissions;
  setCurrentRole: (role: UserRole) => void;
  toasts: ToastMessage[];
  dismissToast: (id: string) => void;
  notify: (message: string, type?: ToastMessage['type']) => void;

  // Derived metrics
  overallReadiness: number;
  totalSupportNeedsCount: number;
  openBarriersCount: number;
  inProgressBarriersCount: number;
  resolvedBarriersCount: number;
  pendingRecommendationsCount: number;
  approvedRecommendationsCount: number;
  getFacilityReadiness: (facilityId: string) => number;

  // Student CRUD
  addStudent: (data: Omit<Student, 'id' | 'createdAt' | 'updatedAt' | 'supportDomains'>) => Student;
  updateStudent: (id: string, data: Partial<Omit<Student, 'id' | 'createdAt'>>) => void;
  deleteStudent: (id: string) => void;

  // Facility CRUD
  addFacility: (data: Omit<Facility, 'id' | 'lastInspectedAt'>) => Facility;
  updateFacility: (id: string, data: Partial<Omit<Facility, 'id'>>) => void;
  deleteFacility: (id: string) => void;

  // Barrier CRUD
  addBarrier: (data: Omit<Barrier, 'id' | 'reportedDate'>) => Barrier;
  updateBarrier: (id: string, data: Partial<Omit<Barrier, 'id'>>) => void;
  updateBarrierStatus: (id: string, status: BarrierStatus) => void;
  deleteBarrier: (id: string) => void;

  // Recommendations & Analysis
  runAnalysisForStudent: (studentId: string) => number;
  runAnalysisForAllStudents: () => number;
  reviewRecommendation: (id: string, status: RecommendationStatus, reviewNote?: string) => void;
  deleteRecommendation: (id: string) => void;

  // Learning Activities CRUD
  addActivity: (data: Omit<LearningActivity, 'id' | 'createdAt'>) => LearningActivity;
  updateActivity: (id: string, data: Partial<Omit<LearningActivity, 'id' | 'createdAt'>>) => void;
  deleteActivity: (id: string) => void;

  // Users CRUD
  addUser: (data: Omit<UserAccount, 'id' | 'lastActive'>) => UserAccount;
  updateUser: (id: string, data: Partial<Omit<UserAccount, 'id'>>) => void;
  deleteUser: (id: string) => void;

  // Reset demo data
  resetAllData: () => void;
}

const SalemContext = createContext<SalemContextValue | null>(null);

const todayISO = () => new Date().toISOString().split('T')[0];

const genId = (prefix: string) => `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;

export const SalemProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, setState] = useState<SalemDatabaseState>(() => salemRepository.loadState());
  const [activePage, setActivePage] = useState<NavigationPage>('dashboard');
  const [selectedStudentIdForAnalysis, setSelectedStudentIdForAnalysis] = useState<string | null>(null);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  useEffect(() => {
    salemRepository.saveState(state);
  }, [state]);

  const notify = useCallback((message: string, type: ToastMessage['type'] = 'success') => {
    const id = genId('tst');
    setToasts((prev) => [...prev.slice(-3), { id, message, type }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3600);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const setCurrentRole = useCallback(
    (role: UserRole) => {
      setState((prev) => ({ ...prev, currentRole: role }));
      const label = role === 'principal' ? 'مدير المدرسة' : role === 'accessibility_officer' ? 'مسؤول الإتاحة' : 'المعلم';
      notify(`تم تبديل عرض الصلاحيات إلى: ${label}`, 'info');
    },
    [notify]
  );

  const permissions = useMemo(() => ROLE_PERMISSIONS[state.currentRole], [state.currentRole]);

  const getFacilityReadiness = useCallback(
    (facilityId: string) => {
      const facility = state.facilities.find((f) => f.id === facilityId);
      if (!facility) return 0;
      return calculateFacilityReadiness(facility, state.barriers);
    },
    [state.facilities, state.barriers]
  );

  const overallReadiness = useMemo(() => {
    if (state.facilities.length === 0) return 0;
    const sum = state.facilities.reduce((acc, f) => acc + calculateFacilityReadiness(f, state.barriers), 0);
    return Math.round(sum / state.facilities.length);
  }, [state.facilities, state.barriers]);

  const totalSupportNeedsCount = useMemo(
    () => state.students.reduce((acc, s) => acc + s.supportDomains.length, 0),
    [state.students]
  );

  const openBarriersCount = useMemo(
    () => state.barriers.filter((b) => b.status === 'open').length,
    [state.barriers]
  );

  const inProgressBarriersCount = useMemo(
    () => state.barriers.filter((b) => b.status === 'in_progress').length,
    [state.barriers]
  );

  const resolvedBarriersCount = useMemo(
    () => state.barriers.filter((b) => b.status === 'resolved').length,
    [state.barriers]
  );

  const pendingRecommendationsCount = useMemo(
    () => state.recommendations.filter((r) => r.status === 'pending').length,
    [state.recommendations]
  );

  const approvedRecommendationsCount = useMemo(
    () => state.recommendations.filter((r) => r.status === 'approved').length,
    [state.recommendations]
  );

  // Student CRUD
  const addStudent = useCallback(
    (data: Omit<Student, 'id' | 'createdAt' | 'updatedAt' | 'supportDomains'>) => {
      const domains = inferSupportDomainsFromFields({
        mobilityNeeds: data.mobilityNeeds,
        communicationNeeds: data.communicationNeeds,
        sensoryNeeds: data.sensoryNeeds,
        learningNeeds: data.learningNeeds,
      });
      const newStudent: Student = {
        ...data,
        id: genId('stu'),
        supportDomains: domains,
        createdAt: todayISO(),
        updatedAt: todayISO(),
      };
      setState((prev) => ({
        ...prev,
        students: [newStudent, ...prev.students],
      }));
      notify(`تمت إضافة ملف الطفل ${newStudent.name} بنجاح.`);
      return newStudent;
    },
    [notify]
  );

  const updateStudent = useCallback(
    (id: string, data: Partial<Omit<Student, 'id' | 'createdAt'>>) => {
      setState((prev) => ({
        ...prev,
        students: prev.students.map((s) => {
          if (s.id !== id) return s;
          const merged = { ...s, ...data };
          const domains = inferSupportDomainsFromFields({
            mobilityNeeds: merged.mobilityNeeds,
            communicationNeeds: merged.communicationNeeds,
            sensoryNeeds: merged.sensoryNeeds,
            learningNeeds: merged.learningNeeds,
          });
          return { ...merged, supportDomains: domains, updatedAt: todayISO() };
        }),
      }));
      notify('تم حفظ تعديلات ملف الطفل.');
    },
    [notify]
  );

  const deleteStudent = useCallback(
    (id: string) => {
      setState((prev) => ({
        ...prev,
        students: prev.students.filter((s) => s.id !== id),
        recommendations: prev.recommendations.filter((r) => r.studentId !== id),
      }));
      notify('تم حذف ملف الطفل والتوصيات المرتبطة به.', 'info');
    },
    [notify]
  );

  // Facility CRUD
  const addFacility = useCallback(
    (data: Omit<Facility, 'id' | 'lastInspectedAt'>) => {
      const newFacility: Facility = {
        ...data,
        id: genId('fac'),
        lastInspectedAt: todayISO(),
      };
      setState((prev) => ({
        ...prev,
        facilities: [newFacility, ...prev.facilities],
      }));
      notify(`تمت إضافة المرفق "${newFacility.name}".`);
      return newFacility;
    },
    [notify]
  );

  const updateFacility = useCallback(
    (id: string, data: Partial<Omit<Facility, 'id'>>) => {
      setState((prev) => ({
        ...prev,
        facilities: prev.facilities.map((f) =>
          f.id === id ? { ...f, ...data, lastInspectedAt: todayISO() } : f
        ),
      }));
      notify('تم تحديث بيانات المرفق.');
    },
    [notify]
  );

  const deleteFacility = useCallback(
    (id: string) => {
      setState((prev) => ({
        ...prev,
        facilities: prev.facilities.filter((f) => f.id !== id),
        barriers: prev.barriers.filter((b) => b.facilityId !== id),
        recommendations: prev.recommendations.map((r) => ({
          ...r,
          facilityIds: r.facilityIds.filter((fid) => fid !== id),
        })),
      }));
      notify('تم حذف المرفق وسجل العوائق التابع له.', 'info');
    },
    [notify]
  );

  // Barrier CRUD
  const addBarrier = useCallback(
    (data: Omit<Barrier, 'id' | 'reportedDate'>) => {
      const newBarrier: Barrier = {
        ...data,
        id: genId('bar'),
        reportedDate: todayISO(),
        resolvedDate: data.status === 'resolved' ? todayISO() : undefined,
      };
      setState((prev) => ({
        ...prev,
        barriers: [newBarrier, ...prev.barriers],
      }));
      notify('تم تسجيل العائق وتحديث نسبة جاهزية المرفق.');
      return newBarrier;
    },
    [notify]
  );

  const updateBarrier = useCallback(
    (id: string, data: Partial<Omit<Barrier, 'id'>>) => {
      setState((prev) => ({
        ...prev,
        barriers: prev.barriers.map((b) => {
          if (b.id !== id) return b;
          const nextStatus = data.status ?? b.status;
          return {
            ...b,
            ...data,
            resolvedDate: nextStatus === 'resolved' ? b.resolvedDate || todayISO() : undefined,
          };
        }),
      }));
      notify('تم تحديث بيانات العائق.');
    },
    [notify]
  );

  const updateBarrierStatus = useCallback(
    (id: string, status: BarrierStatus) => {
      setState((prev) => ({
        ...prev,
        barriers: prev.barriers.map((b) =>
          b.id === id
            ? {
                ...b,
                status,
                resolvedDate: status === 'resolved' ? todayISO() : undefined,
              }
            : b
        ),
      }));
      notify(
        status === 'resolved'
          ? 'تم إغلاق العائق واحتساب تحسّن جاهزية المدرسة.'
          : 'تم تحديث حالة معالجة العائق.'
      );
    },
    [notify]
  );

  const deleteBarrier = useCallback(
    (id: string) => {
      setState((prev) => ({
        ...prev,
        barriers: prev.barriers.filter((b) => b.id !== id),
      }));
      notify('تم حذف سجل العائق.', 'info');
    },
    [notify]
  );

  // Recommendations & Simulation Analysis
  const runAnalysisForStudent = useCallback(
    (studentId: string) => {
      const student = state.students.find((s) => s.id === studentId);
      if (!student) return 0;

      const generated = runRuleBasedAnalysisForStudent(student, state.facilities, state.barriers);
      const newRecs: Recommendation[] = generated.map((g) => ({
        ...g,
        id: genId('rec'),
        status: 'pending',
        createdAt: todayISO(),
      }));

      setState((prev) => ({
        ...prev,
        recommendations: [
          ...newRecs,
          // Remove previous pending simulated recommendations for same student to keep queue clean
          ...prev.recommendations.filter(
            (r) => !(r.studentId === studentId && r.status === 'pending' && r.source === 'simulation_rule')
          ),
        ],
      }));

      notify(`تم إنشاء ${newRecs.length} ${newRecs.length === 1 ? 'توصية تحليلية' : 'توصيات تحليلية'} للطالب ${student.name}.`);
      return newRecs.length;
    },
    [state.students, state.facilities, state.barriers, notify]
  );

  const runAnalysisForAllStudents = useCallback(() => {
    const newRecs: Recommendation[] = [];
    for (const student of state.students) {
      const generated = runRuleBasedAnalysisForStudent(student, state.facilities, state.barriers);
      for (const g of generated) {
        newRecs.push({
          ...g,
          id: genId('rec'),
          status: 'pending',
          createdAt: todayISO(),
        });
      }
    }

    setState((prev) => ({
      ...prev,
      recommendations: [
        ...newRecs,
        // Keep approved and rejected historical decisions intact
        ...prev.recommendations.filter((r) => r.status !== 'pending'),
      ],
    }));

    notify(`اكتملت المحاكاة الشاملة: تم توليد ${newRecs.length} توصية مرتبطة بالبيئة المدرسية.`);
    return newRecs.length;
  }, [state.students, state.facilities, state.barriers, notify]);

  const reviewRecommendation = useCallback(
    (id: string, status: RecommendationStatus, reviewNote?: string) => {
      const activeUser =
        state.users.find((u) => u.role === state.currentRole)?.name ||
        (state.currentRole === 'principal' ? 'مدير المدرسة' : 'مسؤول الإتاحة');

      setState((prev) => ({
        ...prev,
        recommendations: prev.recommendations.map((r) =>
          r.id === id
            ? {
                ...r,
                status,
                reviewNote: reviewNote ?? r.reviewNote,
                reviewedBy: status === 'pending' ? undefined : activeUser,
                reviewedAt: status === 'pending' ? undefined : todayISO(),
              }
            : r
        ),
      }));

      if (status === 'approved') notify('تم اعتماد التوصية وإضافتها لخطة التنفيذ.');
      else if (status === 'rejected') notify('تم رفض التوصية وتوثيق الملاحظة.', 'info');
      else notify('تمت إعادة التوصية إلى قائمة المراجعة.', 'info');
    },
    [state.users, state.currentRole, notify]
  );

  const deleteRecommendation = useCallback(
    (id: string) => {
      setState((prev) => ({
        ...prev,
        recommendations: prev.recommendations.filter((r) => r.id !== id),
      }));
      notify('تم حذف التوصية.', 'info');
    },
    [notify]
  );

  // Learning Activities CRUD
  const addActivity = useCallback(
    (data: Omit<LearningActivity, 'id' | 'createdAt'>) => {
      const activity: LearningActivity = {
        ...data,
        id: genId('act'),
        createdAt: todayISO(),
      };
      setState((prev) => ({
        ...prev,
        activities: [activity, ...prev.activities],
      }));
      notify(`تم حفظ النشاط التعليمي "${activity.title}".`);
      return activity;
    },
    [notify]
  );

  const updateActivity = useCallback(
    (id: string, data: Partial<Omit<LearningActivity, 'id' | 'createdAt'>>) => {
      setState((prev) => ({
        ...prev,
        activities: prev.activities.map((a) => (a.id === id ? { ...a, ...data } : a)),
      }));
      notify('تم تحديث النشاط التعليمي.');
    },
    [notify]
  );

  const deleteActivity = useCallback(
    (id: string) => {
      setState((prev) => ({
        ...prev,
        activities: prev.activities.filter((a) => a.id !== id),
      }));
      notify('تم حذف النشاط التعليمي.', 'info');
    },
    [notify]
  );

  // Users CRUD
  const addUser = useCallback(
    (data: Omit<UserAccount, 'id' | 'lastActive'>) => {
      const newUser: UserAccount = {
        ...data,
        id: genId('usr'),
        lastActive: 'الآن',
      };
      setState((prev) => ({
        ...prev,
        users: [...prev.users, newUser],
      }));
      notify(`تمت إضافة حساب "${newUser.name}".`);
      return newUser;
    },
    [notify]
  );

  const updateUser = useCallback(
    (id: string, data: Partial<Omit<UserAccount, 'id'>>) => {
      setState((prev) => ({
        ...prev,
        users: prev.users.map((u) => (u.id === id ? { ...u, ...data } : u)),
      }));
      notify('تم تحديث بيانات المستخدم والصلاحية.');
    },
    [notify]
  );

  const deleteUser = useCallback(
    (id: string) => {
      setState((prev) => ({
        ...prev,
        users: prev.users.filter((u) => u.id !== id),
      }));
      notify('تم حذف حساب المستخدم.', 'info');
    },
    [notify]
  );

  const resetAllData = useCallback(() => {
    const fresh = salemRepository.resetState();
    setState(fresh);
    notify('تمت استعادة البيانات التجريبية الافتراضية.', 'info');
  }, [notify]);

  const value: SalemContextValue = {
    ...state,
    activePage,
    setActivePage,
    selectedStudentIdForAnalysis,
    setSelectedStudentIdForAnalysis,
    permissions,
    setCurrentRole,
    toasts,
    dismissToast,
    notify,
    overallReadiness,
    totalSupportNeedsCount,
    openBarriersCount,
    inProgressBarriersCount,
    resolvedBarriersCount,
    pendingRecommendationsCount,
    approvedRecommendationsCount,
    getFacilityReadiness,
    addStudent,
    updateStudent,
    deleteStudent,
    addFacility,
    updateFacility,
    deleteFacility,
    addBarrier,
    updateBarrier,
    updateBarrierStatus,
    deleteBarrier,
    runAnalysisForStudent,
    runAnalysisForAllStudents,
    reviewRecommendation,
    deleteRecommendation,
    addActivity,
    updateActivity,
    deleteActivity,
    addUser,
    updateUser,
    deleteUser,
    resetAllData,
  };

  return <SalemContext.Provider value={value}>{children}</SalemContext.Provider>;
};

export function useSalem() {
  const ctx = useContext(SalemContext);
  if (!ctx) throw new Error('useSalem must be used inside SalemProvider');
  return ctx;
}
