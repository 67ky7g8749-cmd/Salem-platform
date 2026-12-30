import React, { useMemo, useState } from 'react';
import {
  BrainCircuit,
  Eye,
  Pencil,
  Plus,
  Search,
  Trash2,
  Users,
} from 'lucide-react';
import { useSalem } from '../context/SalemContext';
import { SUPPORT_DOMAIN_LABELS, Student, SupportDomain } from '../types';
import {
  Button,
  ConfirmDialog,
  EmptyState,
  FieldLabel,
  Modal,
  PageHeader,
  Panel,
  inputClassName,
} from '../components/common/UI';

const GRADES = [
  'الصف الأول الابتدائي',
  'الصف الثاني الابتدائي',
  'الصف الثالث الابتدائي',
  'الصف الرابع الابتدائي',
  'الصف الخامس الابتدائي',
  'الصف السادس الابتدائي',
];

interface StudentFormState {
  code: string;
  name: string;
  grade: string;
  classroomId: string;
  mobilityNeeds: string;
  communicationNeeds: string;
  sensoryNeeds: string;
  learningNeeds: string;
  requiredAccommodationsText: string;
  notes: string;
}

const emptyForm = (defaultClassroomId: string, nextNum: number): StudentFormState => ({
  code: `SLM-${100 + nextNum}`,
  name: '',
  grade: 'الصف الرابع الابتدائي',
  classroomId: defaultClassroomId,
  mobilityNeeds: 'حركة مستقلة بالكامل.',
  communicationNeeds: 'تواصل لفظي طبيعي.',
  sensoryNeeds: 'لا توجد متطلبات خاصة مسجلة.',
  learningNeeds: '',
  requiredAccommodationsText: '',
  notes: 'بيانات تجريبية غير حقيقية ولا تحتوي على معلومات طبية حساسة.',
});

export const StudentsPage: React.FC = () => {
  const {
    students,
    facilities,
    recommendations,
    permissions,
    addStudent,
    updateStudent,
    deleteStudent,
    setSelectedStudentIdForAnalysis,
    setActivePage,
  } = useSalem();

  const classrooms = useMemo(
    () => facilities.filter((f) => f.category === 'classrooms'),
    [facilities]
  );

  const [search, setSearch] = useState('');
  const [gradeFilter, setGradeFilter] = useState('all');
  const [domainFilter, setDomainFilter] = useState<'all' | SupportDomain>('all');

  const [formOpen, setFormOpen] = useState(false);
  const [editingStudent, setEditingStudent] = useState<Student | null>(null);
  const [form, setForm] = useState<StudentFormState>(() =>
    emptyForm(classrooms[0]?.id ?? facilities[0]?.id ?? '', students.length + 1)
  );
  const [formError, setFormError] = useState('');

  const [viewingStudent, setViewingStudent] = useState<Student | null>(null);
  const [deletingStudent, setDeletingStudent] = useState<Student | null>(null);

  const filteredStudents = useMemo(() => {
    return students.filter((s) => {
      const q = search.trim().toLowerCase();
      const matchesSearch =
        !q ||
        s.name.toLowerCase().includes(q) ||
        s.code.toLowerCase().includes(q) ||
        s.grade.toLowerCase().includes(q) ||
        s.requiredAccommodations.some((a) => a.toLowerCase().includes(q));
      const matchesGrade = gradeFilter === 'all' || s.grade === gradeFilter;
      const matchesDomain = domainFilter === 'all' || s.supportDomains.includes(domainFilter);
      return matchesSearch && matchesGrade && matchesDomain;
    });
  }, [students, search, gradeFilter, domainFilter]);

  const openAddModal = () => {
    setEditingStudent(null);
    setForm(emptyForm(classrooms[0]?.id ?? facilities[0]?.id ?? '', students.length + 1));
    setFormError('');
    setFormOpen(true);
  };

  const openEditModal = (student: Student) => {
    setEditingStudent(student);
    setForm({
      code: student.code,
      name: student.name,
      grade: student.grade,
      classroomId: student.classroomId,
      mobilityNeeds: student.mobilityNeeds,
      communicationNeeds: student.communicationNeeds,
      sensoryNeeds: student.sensoryNeeds,
      learningNeeds: student.learningNeeds,
      requiredAccommodationsText: student.requiredAccommodations.join('\n'),
      notes: student.notes ?? '',
    });
    setFormError('');
    setFormOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.code.trim() || !form.name.trim()) {
      setFormError('يرجى إدخال رمز الطفل والاسم التجريبي.');
      return;
    }

    const accommodations = form.requiredAccommodationsText
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean);

    const payload = {
      code: form.code.trim().toUpperCase(),
      name: form.name.trim(),
      grade: form.grade,
      classroomId: form.classroomId,
      mobilityNeeds: form.mobilityNeeds.trim() || 'حركة مستقلة بالكامل.',
      communicationNeeds: form.communicationNeeds.trim() || 'تواصل لفظي طبيعي.',
      sensoryNeeds: form.sensoryNeeds.trim() || 'لا توجد متطلبات خاصة مسجلة.',
      learningNeeds: form.learningNeeds.trim() || 'لا توجد متطلبات إضافية حالياً.',
      requiredAccommodations: accommodations,
      notes: form.notes.trim(),
    };

    if (editingStudent) {
      updateStudent(editingStudent.id, payload);
    } else {
      addStudent(payload);
    }
    setFormOpen(false);
  };

  const handleOpenAnalysis = (studentId: string) => {
    setSelectedStudentIdForAnalysis(studentId);
    setActivePage('analysis');
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="إدارة ملفات الأطفال"
        subtitle="سجل منظم لاحتياجات الوصول والحركة والتواصل والتعلم والتسهيلات المطلوبة لكل طفل (بيانات تجريبية غير حساسة)."
        actions={
          permissions.canManageStudents && (
            <Button variant="primary" onClick={openAddModal}>
              <Plus className="w-4 h-4" />
              <span>إضافة ملف طفل</span>
            </Button>
          )
        }
      />

      {/* Search & Filters */}
      <Panel className="p-4">
        <div className="flex flex-col md:flex-row gap-3 items-stretch md:items-center">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-[#7c949e] absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="ابحث بالاسم، رمز الطفل، الصف، أو التسهيلات..."
              className={`${inputClassName} pr-9`}
            />
          </div>
          <select
            value={gradeFilter}
            onChange={(e) => setGradeFilter(e.target.value)}
            aria-label="تصفية حسب الصف الدراسي"
            className={`${inputClassName} md:w-52 cursor-pointer`}
          >
            <option value="all">جميع الصفوف الدراسية</option>
            {GRADES.map((g) => (
              <option key={g} value={g}>
                {g}
              </option>
            ))}
          </select>
          <select
            value={domainFilter}
            onChange={(e) => setDomainFilter(e.target.value as 'all' | SupportDomain)}
            aria-label="تصفية حسب مجال الدعم"
            className={`${inputClassName} md:w-52 cursor-pointer`}
          >
            <option value="all">جميع مجالات الدعم</option>
            {(Object.keys(SUPPORT_DOMAIN_LABELS) as SupportDomain[]).map((d) => (
              <option key={d} value={d}>
                {SUPPORT_DOMAIN_LABELS[d]}
              </option>
            ))}
          </select>
        </div>
      </Panel>

      {/* Students Table */}
      <Panel className="overflow-hidden">
        {filteredStudents.length === 0 ? (
          <EmptyState
            icon={Users}
            title="لا توجد ملفات مطابقة للبحث"
            description="جرّب تعديل معايير البحث أو التصفية، أو أضف ملف طفل تجريبي جديد."
            action={
              permissions.canManageStudents ? (
                <Button variant="primary" onClick={openAddModal}>
                  <Plus className="w-4 h-4" />
                  <span>إضافة ملف جديد</span>
                </Button>
              ) : undefined
            }
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-right border-collapse min-w-[780px]">
              <thead>
                <tr className="border-b border-[#e1e8ec] bg-[#f7fafb] text-xs font-semibold text-[#4b636b]">
                  <th className="py-3 px-4">الرمز</th>
                  <th className="py-3 px-4">الاسم التجريبي</th>
                  <th className="py-3 px-4">الصف والفصل</th>
                  <th className="py-3 px-4">مجالات الدعم</th>
                  <th className="py-3 px-4">التسهيلات</th>
                  <th className="py-3 px-4">التوصيات</th>
                  <th className="py-3 px-4 text-left">إجراءات</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#edf2f4] text-sm">
                {filteredStudents.map((student) => {
                  const classroom = facilities.find((f) => f.id === student.classroomId);
                  const stuRecsCount = recommendations.filter((r) => r.studentId === student.id).length;
                  return (
                    <tr key={student.id} className="hover:bg-[#f9fbfc] transition-colors">
                      <td className="py-3.5 px-4 font-mono tabular-nums text-xs font-semibold text-[#0b4f6c] whitespace-nowrap">
                        {student.code}
                      </td>
                      <td className="py-3.5 px-4 font-medium text-[#0b2a36] whitespace-nowrap">
                        {student.name}
                      </td>
                      <td className="py-3.5 px-4 text-xs text-[#4b636b]">
                        <div>{student.grade}</div>
                        <div className="text-[#78909a] mt-0.5">{classroom?.name ?? 'غير محدد'}</div>
                      </td>
                      <td className="py-3.5 px-4 text-xs text-[#2d4a54]">
                        {student.supportDomains.map((d) => SUPPORT_DOMAIN_LABELS[d]).join(' · ')}
                      </td>
                      <td className="py-3.5 px-4 text-xs font-mono tabular-nums text-[#0b2a36]">
                        {student.requiredAccommodations.length} تسهيلات
                      </td>
                      <td className="py-3.5 px-4 text-xs font-mono tabular-nums text-[#0e9f9a]">
                        {stuRecsCount}
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="flex items-center justify-end gap-1">
                          <button
                            type="button"
                            onClick={() => setViewingStudent(student)}
                            title="عرض التفاصيل"
                            className="p-1.5 rounded-lg text-[#4b636b] hover:bg-[#edf4f7] hover:text-[#0b4f6c] cursor-pointer"
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleOpenAnalysis(student.id)}
                            title="تحليل الاحتياجات"
                            className="p-1.5 rounded-lg text-[#0e9f9a] hover:bg-[#e8f7f6] cursor-pointer"
                          >
                            <BrainCircuit className="w-4 h-4" />
                          </button>
                          {permissions.canManageStudents && (
                            <button
                              type="button"
                              onClick={() => openEditModal(student)}
                              title="تعديل الملف"
                              className="p-1.5 rounded-lg text-[#4b636b] hover:bg-[#edf4f7] hover:text-[#0b4f6c] cursor-pointer"
                            >
                              <Pencil className="w-4 h-4" />
                            </button>
                          )}
                          {permissions.canDeleteStudents && (
                            <button
                              type="button"
                              onClick={() => setDeletingStudent(student)}
                              title="حذف الملف"
                              className="p-1.5 rounded-lg text-[#6f858f] hover:bg-[#fef2f2] hover:text-[#b91c1c] cursor-pointer"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Panel>

      {/* Detail Modal */}
      <Modal
        open={!!viewingStudent}
        onClose={() => setViewingStudent(null)}
        title={viewingStudent ? `${viewingStudent.name} (${viewingStudent.code})` : ''}
        subtitle={
          viewingStudent
            ? `${viewingStudent.grade} · آخر تحديث ${viewingStudent.updatedAt}`
            : undefined
        }
        size="lg"
      >
        {viewingStudent && (
          <div className="space-y-5 text-sm">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pb-4 border-b border-[#eaf0f3]">
              <div>
                <div className="text-xs text-[#69808a] mb-1">الفصل الدراسي المرتبط</div>
                <div className="font-medium text-[#0b2a36]">
                  {facilities.find((f) => f.id === viewingStudent.classroomId)?.name ?? 'غير محدد'}
                </div>
              </div>
              <div>
                <div className="text-xs text-[#69808a] mb-1">مجالات الدعم النشطة</div>
                <div className="font-medium text-[#0b4f6c]">
                  {viewingStudent.supportDomains.map((d) => SUPPORT_DOMAIN_LABELS[d]).join(' · ')}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <h4 className="text-xs font-semibold text-[#0b4f6c] mb-1">احتياجات الحركة والتنقل</h4>
                <p className="text-[#2c4a55] leading-relaxed">{viewingStudent.mobilityNeeds}</p>
              </div>
              <div>
                <h4 className="text-xs font-semibold text-[#0b4f6c] mb-1">احتياجات التواصل</h4>
                <p className="text-[#2c4a55] leading-relaxed">{viewingStudent.communicationNeeds}</p>
              </div>
              <div>
                <h4 className="text-xs font-semibold text-[#0b4f6c] mb-1">
                  احتياجات الوصول البصري والسمعي
                </h4>
                <p className="text-[#2c4a55] leading-relaxed">{viewingStudent.sensoryNeeds}</p>
              </div>
              <div>
                <h4 className="text-xs font-semibold text-[#0b4f6c] mb-1">احتياجات التعلم</h4>
                <p className="text-[#2c4a55] leading-relaxed">{viewingStudent.learningNeeds}</p>
              </div>
            </div>

            <div className="pt-4 border-t border-[#eaf0f3]">
              <h4 className="text-xs font-semibold text-[#0b4f6c] mb-2">التسهيلات المطلوبة</h4>
              {viewingStudent.requiredAccommodations.length === 0 ? (
                <p className="text-xs text-[#6c828c]">لم تُضف تسهيلات محددة بعد.</p>
              ) : (
                <ul className="space-y-1.5 text-[#1f3b46]">
                  {viewingStudent.requiredAccommodations.map((item, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <span className="text-[#0e9f9a] font-bold">•</span>
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            {viewingStudent.notes && (
              <div className="pt-3 border-t border-[#eaf0f3] text-xs text-[#5d757f]">
                ملاحظات: {viewingStudent.notes}
              </div>
            )}

            <div className="flex items-center justify-end gap-2.5 pt-2">
              <Button
                variant="outline"
                onClick={() => {
                  const s = viewingStudent;
                  setViewingStudent(null);
                  openEditModal(s);
                }}
              >
                <Pencil className="w-4 h-4" />
                <span>تعديل الملف</span>
              </Button>
              <Button
                variant="primary"
                onClick={() => {
                  const id = viewingStudent.id;
                  setViewingStudent(null);
                  handleOpenAnalysis(id);
                }}
              >
                <BrainCircuit className="w-4 h-4" />
                <span>تحليل احتياجات الطفل</span>
              </Button>
            </div>
          </div>
        )}
      </Modal>

      {/* Add / Edit Student Modal */}
      <Modal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title={editingStudent ? 'تعديل ملف الطفل' : 'إضافة ملف طفل جديد'}
        subtitle="أدخل احتياجات الدعم والتسهيلات التعليمية فقط دون أي معلومات طبية حساسة."
        size="lg"
      >
        <form onSubmit={handleSave} className="space-y-4">
          {formError && (
            <div className="p-3 rounded-lg bg-[#fef2f2] border border-[#fecaca] text-xs text-[#b91c1c]">
              {formError}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <FieldLabel required>رمز الطفل</FieldLabel>
              <input
                type="text"
                value={form.code}
                onChange={(e) => setForm({ ...form, code: e.target.value })}
                placeholder="SLM-107"
                className={`${inputClassName} font-mono`}
                required
              />
            </div>
            <div className="sm:col-span-2">
              <FieldLabel required>الاسم (تجريبي)</FieldLabel>
              <input
                type="text"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="مثال: ريان الزهراني"
                className={inputClassName}
                required
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <FieldLabel>الصف الدراسي</FieldLabel>
              <select
                value={form.grade}
                onChange={(e) => setForm({ ...form, grade: e.target.value })}
                className={inputClassName}
              >
                {GRADES.map((g) => (
                  <option key={g} value={g}>
                    {g}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <FieldLabel>الفصل الدراسي المرتبط</FieldLabel>
              <select
                value={form.classroomId}
                onChange={(e) => setForm({ ...form, classroomId: e.target.value })}
                className={inputClassName}
              >
                {(classrooms.length > 0 ? classrooms : facilities).map((fac) => (
                  <option key={fac.id} value={fac.id}>
                    {fac.name} ({fac.code})
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <FieldLabel>احتياجات الحركة والتنقل</FieldLabel>
              <textarea
                rows={2}
                value={form.mobilityNeeds}
                onChange={(e) => setForm({ ...form, mobilityNeeds: e.target.value })}
                className={inputClassName}
                placeholder="مثال: يحتاج ممرات واسعة ومنحدرات مناسبة..."
              />
            </div>
            <div>
              <FieldLabel>احتياجات التواصل</FieldLabel>
              <textarea
                rows={2}
                value={form.communicationNeeds}
                onChange={(e) => setForm({ ...form, communicationNeeds: e.target.value })}
                className={inputClassName}
                placeholder="مثال: يفضل الدعم بالرموز المرئية والبطاقات..."
              />
            </div>
            <div>
              <FieldLabel>احتياجات الوصول البصري والسمعي</FieldLabel>
              <textarea
                rows={2}
                value={form.sensoryNeeds}
                onChange={(e) => setForm({ ...form, sensoryNeeds: e.target.value })}
                className={inputClassName}
                placeholder="مثال: تباين ألوان مرتفع أو تقليل الصدى الصوتي..."
              />
            </div>
            <div>
              <FieldLabel>احتياجات التعلم</FieldLabel>
              <textarea
                rows={2}
                value={form.learningNeeds}
                onChange={(e) => setForm({ ...form, learningNeeds: e.target.value })}
                className={inputClassName}
                placeholder="مثال: تقسيم المهام إلى خطوات قصيرة مرقمة..."
              />
            </div>
          </div>

          <div>
            <FieldLabel>التسهيلات المطلوبة (تسهيل واحد في كل سطر)</FieldLabel>
            <textarea
              rows={3}
              value={form.requiredAccommodationsText}
              onChange={(e) => setForm({ ...form, requiredAccommodationsText: e.target.value })}
              className={inputClassName}
              placeholder={'مثال:\nمقعد في الصف الأول\nبطاقات مرئية للتعليمات\nقراءة صوتية للأسئلة'}
            />
          </div>

          <div>
            <FieldLabel>ملاحظات إضافية</FieldLabel>
            <input
              type="text"
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
              className={inputClassName}
            />
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-[#eaf0f3]">
            <Button variant="outline" onClick={() => setFormOpen(false)}>
              إلغاء
            </Button>
            <Button variant="primary" type="submit">
              {editingStudent ? 'حفظ التعديلات' : 'إضافة الملف'}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Delete Confirmation */}
      <ConfirmDialog
        open={!!deletingStudent}
        onClose={() => setDeletingStudent(null)}
        onConfirm={() => deletingStudent && deleteStudent(deletingStudent.id)}
        title="حذف ملف الطفل"
        description={`هل أنت متأكد من حذف ملف "${deletingStudent?.name}" (${deletingStudent?.code})؟ سيتم حذف التوصيات المرتبطة بهذا الملف أيضاً.`}
      />
    </div>
  );
};
