import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  BrainCircuit,
  Building2,
  CheckCircle2,
  Info,
  Play,
  RefreshCw,
  RotateCcw,
  Trash2,
  XCircle,
} from 'lucide-react';
import { useSalem } from '../context/SalemContext';
import {
  Recommendation,
  RecommendationStatus,
  SUPPORT_DOMAIN_LABELS,
} from '../types';
import {
  BarrierStatusText,
  Button,
  ConfirmDialog,
  EmptyState,
  Modal,
  PageHeader,
  Panel,
  PriorityText,
  RecommendationStatusText,
  inputClassName,
} from '../components/common/UI';

export const AnalysisPage: React.FC = () => {
  const {
    students,
    facilities,
    barriers,
    recommendations,
    permissions,
    selectedStudentIdForAnalysis,
    setSelectedStudentIdForAnalysis,
    runAnalysisForStudent,
    runAnalysisForAllStudents,
    reviewRecommendation,
    deleteRecommendation,
  } = useSalem();

  const [statusFilter, setStatusFilter] = useState<'all' | RecommendationStatus>('all');
  const [reviewingRec, setReviewingRec] = useState<Recommendation | null>(null);
  const [reviewNote, setReviewNote] = useState('');
  const [deletingRec, setDeletingRec] = useState<Recommendation | null>(null);

  const selectedStudent = useMemo(
    () =>
      selectedStudentIdForAnalysis
        ? students.find((s) => s.id === selectedStudentIdForAnalysis) ?? null
        : null,
    [students, selectedStudentIdForAnalysis]
  );

  const filteredRecommendations = useMemo(() => {
    return recommendations.filter((rec) => {
      const matchesStudent =
        !selectedStudentIdForAnalysis || rec.studentId === selectedStudentIdForAnalysis;
      const matchesStatus = statusFilter === 'all' || rec.status === statusFilter;
      return matchesStudent && matchesStatus;
    });
  }, [recommendations, selectedStudentIdForAnalysis, statusFilter]);

  const handleOpenReview = (rec: Recommendation) => {
    setReviewingRec(rec);
    setReviewNote(rec.reviewNote ?? '');
  };

  const handleDecision = (decision: RecommendationStatus) => {
    if (!reviewingRec) return;
    reviewRecommendation(reviewingRec.id, decision, reviewNote.trim());
    setReviewingRec(null);
    setReviewNote('');
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="التحليل الذكي ومواءمة البيئة المدرسية"
        subtitle="مقارنة احتياجات الأطفال المسجلة مع بيانات المرافق والعوائق الحالية لتوليد توصيات وتسهيلات ذات أولوية."
        actions={
          <Button variant="primary" onClick={runAnalysisForAllStudents}>
            <RefreshCw className="w-4 h-4" />
            <span>تحليل جميع الملفات</span>
          </Button>
        }
      />

      {/* Explicit Transparency Notice */}
      <div className="flex items-start gap-3 p-4 rounded-xl bg-[#f0f6f9] border border-[#cde0e8] text-sm text-[#174050]">
        <Info className="w-5 h-5 text-[#0b4f6c] shrink-0 mt-0.5" />
        <div className="leading-relaxed">
          <span className="font-semibold text-[#0b2a36]">ملاحظة شفافية: </span>
          تعتمد هذه الصفحة حالياً على{' '}
          <span className="font-medium">محاكاة منطقية لقواعد المطابقة التجريبية</span> تقارن
          حقول ملفات الأطفال بسجل المرافق والعوائق الفعلي داخل النظام، ولا تمثل مخرجات نموذج
          ذكاء اصطناعي مدرّب فعلياً. البنية البرمجية مهيأة للربط لاحقاً مع واجهات الذكاء
          الاصطناعي عبر Supabase Edge Functions.
        </div>
      </div>

      {/* Interactive Student Selector & Trigger */}
      <Panel className="p-5">
        <div className="flex flex-col lg:flex-row gap-4 lg:items-end justify-between">
          <div className="flex flex-col sm:flex-row gap-3 flex-1">
            <div className="flex-1 max-w-md">
              <label className="block text-xs font-medium text-[#2c4a55] mb-1.5">
                اختر طفلاً لمقارنة احتياجاته ببيئة المدرسة
              </label>
              <select
                value={selectedStudentIdForAnalysis ?? ''}
                onChange={(e) => setSelectedStudentIdForAnalysis(e.target.value || null)}
                className={inputClassName}
              >
                <option value="">عرض توصيات جميع الأطفال ({students.length})</option>
                {students.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.code} — {s.name} ({s.grade})
                  </option>
                ))}
              </select>
            </div>
            {selectedStudent && (
              <div className="sm:self-end">
                <Button
                  variant="accent"
                  onClick={() => runAnalysisForStudent(selectedStudent.id)}
                >
                  <Play className="w-4 h-4" />
                  <span>تحديث تحليل {selectedStudent.name}</span>
                </Button>
              </div>
            )}
          </div>

          {/* Status segmented filter */}
          <div className="inline-flex p-1 bg-[#edf3f5] rounded-lg self-start lg:self-end overflow-x-auto max-w-full">
            {(
              [
                ['all', 'الكل'],
                ['pending', 'المعلقة'],
                ['approved', 'المعتمدة'],
                ['rejected', 'المرفوضة'],
              ] as Array<['all' | RecommendationStatus, string]>
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setStatusFilter(key)}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                  statusFilter === key
                    ? 'bg-white text-[#0b4f6c] shadow-sm'
                    : 'text-[#546d77] hover:text-[#0b2a36]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        {/* Selected Student Summary Strip */}
        {selectedStudent && (
          <div className="mt-5 pt-4 border-t border-[#eaf0f3] grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
            <div>
              <div className="text-[#69808a] mb-1">احتياجات الطفل المسجلة</div>
              <div className="font-medium text-[#0b2a36]">
                {selectedStudent.supportDomains.map((d) => SUPPORT_DOMAIN_LABELS[d]).join(' · ')}
              </div>
            </div>
            <div>
              <div className="text-[#69808a] mb-1">الفصل المرتبط</div>
              <div className="font-medium text-[#0b2a36]">
                {facilities.find((f) => f.id === selectedStudent.classroomId)?.name ?? 'غير محدد'}
              </div>
            </div>
            <div>
              <div className="text-[#69808a] mb-1">التسهيلات المطلوبة حالياً</div>
              <div className="text-[#2c4a55]">
                {selectedStudent.requiredAccommodations.slice(0, 2).join(' · ') || 'غير محددة'}
              </div>
            </div>
          </div>
        )}
      </Panel>

      {/* Recommendations List */}
      {filteredRecommendations.length === 0 ? (
        <Panel>
          <EmptyState
            icon={BrainCircuit}
            title="لا توجد توصيات مطابقة للعرض الحالي"
            description="اضغط على زر تحليل الملفات لتوليد توصيات مقارنة جديدة استناداً لأحدث بيانات العوائق والطلاب."
            action={
              <Button variant="primary" onClick={runAnalysisForAllStudents}>
                <RefreshCw className="w-4 h-4" />
                <span>تشغيل المحاكاة التحليلية</span>
              </Button>
            }
          />
        </Panel>
      ) : (
        <div className="space-y-4">
          {filteredRecommendations.map((rec) => {
            const student = students.find((s) => s.id === rec.studentId);
            const relFacilities = rec.facilityIds
              .map((id) => facilities.find((f) => f.id === id))
              .filter(Boolean);
            const relBarriers = rec.barrierIds
              .map((id) => barriers.find((b) => b.id === id))
              .filter(Boolean);

            return (
              <Panel key={rec.id} className="p-5 sm:p-6">
                <div className="flex flex-col md:flex-row md:items-start justify-between gap-4 pb-4 border-b border-[#edf2f4]">
                  <div className="space-y-1.5 min-w-0">
                    <div className="flex items-center flex-wrap gap-x-2.5 gap-y-1 text-xs">
                      <PriorityText priority={rec.priority} />
                      <span className="text-[#b8c7ce]" aria-hidden="true">
                        ·
                      </span>
                      <RecommendationStatusText status={rec.status} />
                      <span className="text-[#b8c7ce]" aria-hidden="true">
                        ·
                      </span>
                      <span className="text-[#5e7781]">
                        {student ? `${student.name} (${student.code})` : 'ملف طفل'}
                      </span>
                      <span className="text-[#b8c7ce]" aria-hidden="true">
                        ·
                      </span>
                      <span className="font-mono tabular-nums text-[#78909a]">{rec.createdAt}</span>
                    </div>
                    <h3 className="text-lg font-semibold text-[#0b2a36] leading-snug">{rec.title}</h3>
                  </div>

                  <div className="flex items-center gap-2 shrink-0 flex-wrap">
                    {permissions.canApproveRecommendations ? (
                      <Button
                        size="sm"
                        variant={rec.status === 'pending' ? 'primary' : 'outline'}
                        onClick={() => handleOpenReview(rec)}
                      >
                        <CheckCircle2 className="w-4 h-4" />
                        <span>
                          {rec.status === 'pending' ? 'مراجعة واعتماد التوصية' : 'تحديث القرار'}
                        </span>
                      </Button>
                    ) : (
                      <span className="text-xs text-[#6e858f]">
                        الاعتماد متاح لمدير المدرسة أو مسؤول الإتاحة
                      </span>
                    )}
                    {permissions.canApproveRecommendations && (
                      <button
                        type="button"
                        onClick={() => setDeletingRec(rec)}
                        title="حذف التوصية"
                        className="p-2 rounded-lg text-[#7a919b] hover:bg-[#fef2f2] hover:text-[#b91c1c] cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>

                {/* Structured Analysis Details */}
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 pt-4 text-sm">
                  {/* Column 1: Child Needs & Relevant Facilities */}
                  <div className="space-y-4">
                    <div>
                      <h4 className="text-xs font-semibold text-[#0b4f6c] mb-1.5">
                        احتياجات الطفل المرتبطة
                      </h4>
                      <p className="text-xs text-[#2d4a54] leading-relaxed">
                        {rec.matchedDomains.map((d) => SUPPORT_DOMAIN_LABELS[d]).join(' · ')}
                      </p>
                      {student && (
                        <p className="text-xs text-[#5d757f] mt-1 leading-relaxed line-clamp-2">
                          {student.mobilityNeeds !== 'حركة مستقلة بالكامل.'
                            ? student.mobilityNeeds
                            : student.sensoryNeeds !== 'لا توجد متطلبات خاصة مسجلة.'
                              ? student.sensoryNeeds
                              : student.communicationNeeds}
                        </p>
                      )}
                    </div>
                    <div>
                      <h4 className="text-xs font-semibold text-[#0b4f6c] mb-1.5 flex items-center gap-1.5">
                        <Building2 className="w-3.5 h-3.5" />
                        <span>المرافق ذات الصلة</span>
                      </h4>
                      <ul className="space-y-1 text-xs text-[#2c4a55]">
                        {relFacilities.map((f) => (
                          <li key={f!.id}>
                            {f!.name}{' '}
                            <span className="font-mono text-[#7a919b]">({f!.code})</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>

                  {/* Column 2: Potential Barriers */}
                  <div>
                    <h4 className="text-xs font-semibold text-[#0b4f6c] mb-2 flex items-center gap-1.5">
                      <AlertTriangle className="w-3.5 h-3.5 text-[#b45309]" />
                      <span>العوائق المحتملة المرصودة</span>
                    </h4>
                    {relBarriers.length === 0 ? (
                      <p className="text-xs text-[#15803d]">
                        لا توجد عوائق مفتوحة مرتبطة مباشرة بهذه التوصية (متابعة وقائية).
                      </p>
                    ) : (
                      <div className="space-y-2.5">
                        {relBarriers.map((b) => (
                          <div key={b!.id} className="text-xs pb-2 border-b border-[#f0f4f6] last:border-0">
                            <div className="font-medium text-[#0b2a36]">{b!.title}</div>
                            <div className="flex items-center gap-2 mt-0.5 text-[#69808a]">
                              <span>{b!.location}</span>
                              <span aria-hidden="true">·</span>
                              <BarrierStatusText status={b!.status} />
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Column 3: Suggested Accommodations & Rationale */}
                  <div className="space-y-4">
                    <div>
                      <h4 className="text-xs font-semibold text-[#0b4f6c] mb-1.5">
                        التسهيلات المقترحة
                      </h4>
                      <ul className="space-y-1.5 text-xs text-[#1e3c47] leading-relaxed">
                        {rec.suggestedAccommodations.map((acc, idx) => (
                          <li key={idx} className="flex items-start gap-2">
                            <span className="text-[#0e9f9a] font-bold">•</span>
                            <span>{acc}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                    <div>
                      <h4 className="text-xs font-semibold text-[#0b4f6c] mb-1">سبب التوصية</h4>
                      <p className="text-xs text-[#4b636b] leading-relaxed">{rec.rationale}</p>
                    </div>
                  </div>
                </div>

                {/* Review Record Footer */}
                {(rec.reviewedBy || rec.reviewNote) && (
                  <div className="mt-4 pt-3 border-t border-[#edf2f4] text-xs text-[#4b636b] flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div>
                      {rec.reviewedBy && (
                        <span>
                          تمت المراجعة بواسطة: <strong className="text-[#0b2a36]">{rec.reviewedBy}</strong>
                          {rec.reviewedAt && ` (${rec.reviewedAt})`}
                        </span>
                      )}
                      {rec.reviewNote && <span className="mr-2">· {rec.reviewNote}</span>}
                    </div>
                  </div>
                )}
              </Panel>
            );
          })}
        </div>
      )}

      {/* Review & Approval Modal */}
      <Modal
        open={!!reviewingRec}
        onClose={() => setReviewingRec(null)}
        title="مراجعة واعتماد التوصية"
        subtitle={reviewingRec?.title}
        size="md"
      >
        {reviewingRec && (
          <div className="space-y-4">
            <div className="text-xs text-[#4b636b] leading-relaxed bg-[#f5f9fa] p-3 rounded-lg border border-[#e3ecef]">
              <strong className="text-[#0b2a36] block mb-1">ملخص سبب التوصية:</strong>
              {reviewingRec.rationale}
            </div>

            <div>
              <label className="block text-xs font-medium text-[#2c4a55] mb-1.5">
                ملاحظة المراجعة أو توجيهات التنفيذ (اختياري)
              </label>
              <textarea
                rows={3}
                value={reviewNote}
                onChange={(e) => setReviewNote(e.target.value)}
                placeholder="مثال: تم التوجيه لفريق الصيانة للتنفيذ قبل بداية الأسبوع القادم..."
                className={inputClassName}
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-3 border-t border-[#eaf0f3] flex-wrap">
              {reviewingRec.status !== 'pending' && (
                <Button variant="ghost" size="sm" onClick={() => handleDecision('pending')}>
                  <RotateCcw className="w-4 h-4" />
                  <span>إعادة للمراجعة</span>
                </Button>
              )}
              <Button variant="outline" onClick={() => handleDecision('rejected')}>
                <XCircle className="w-4 h-4 text-[#b91c1c]" />
                <span>رفض</span>
              </Button>
              <Button variant="accent" onClick={() => handleDecision('approved')}>
                <CheckCircle2 className="w-4 h-4" />
                <span>اعتماد التوصية</span>
              </Button>
            </div>
          </div>
        )}
      </Modal>

      <ConfirmDialog
        open={!!deletingRec}
        onClose={() => setDeletingRec(null)}
        onConfirm={() => deletingRec && deleteRecommendation(deletingRec.id)}
        title="حذف التوصية"
        description="هل تريد حذف هذه التوصية من القائمة؟ يمكنك إعادة توليد التوصيات في أي وقت بتشغيل التحليل."
      />
    </div>
  );
};
