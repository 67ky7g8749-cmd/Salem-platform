import React, { useState } from 'react';
import {
  Check,
  Database,
  Minus,
  Pencil,
  Plus,
  RotateCcw,
  ShieldCheck,
  Trash2,
  UserPlus,
  Users,
} from 'lucide-react';
import { useSalem } from '../context/SalemContext';
import {
  ROLE_DESCRIPTIONS,
  ROLE_LABELS,
  ROLE_PERMISSIONS,
  UserAccount,
  UserRole,
} from '../types';
import { SUPABASE_SCHEMA_PREVIEW } from '../services/repository';
import {
  Button,
  ConfirmDialog,
  FieldLabel,
  Modal,
  PageHeader,
  Panel,
  inputClassName,
} from '../components/common/UI';

const PERMISSION_ROWS: Array<{
  key: keyof (typeof ROLE_PERMISSIONS)['principal'];
  label: string;
}> = [
  { key: 'canManageStudents', label: 'عرض وإضافة وتعديل ملفات الأطفال' },
  { key: 'canDeleteStudents', label: 'حذف ملفات الأطفال نهائياً' },
  { key: 'canManageFacilities', label: 'إضافة وتعديل وحذف المرافق المدرسية' },
  { key: 'canManageBarriers', label: 'تسجيل العوائق وتحديث حالتها' },
  { key: 'canRunAnalysis', label: 'تشغيل محاكاة التحليل الذكي' },
  { key: 'canApproveRecommendations', label: 'مراجعة واعتماد أو رفض التوصيات' },
  { key: 'canUseLearningTools', label: 'استخدام أدوات التعلم والتواصل' },
  { key: 'canExportReports', label: 'تصدير التقارير بصيغة CSV' },
  { key: 'canManageUsers', label: 'إدارة حسابات المستخدمين والصلاحيات' },
];

export const SettingsPage: React.FC = () => {
  const {
    users,
    currentRole,
    setCurrentRole,
    permissions,
    addUser,
    updateUser,
    deleteUser,
    resetAllData,
    notify,
  } = useSalem();

  const [tab, setTab] = useState<'users' | 'roles' | 'integration'>('users');

  const [userModalOpen, setUserModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<UserAccount | null>(null);
  const [userForm, setUserForm] = useState({
    name: '',
    email: '',
    role: 'teacher' as UserRole,
    department: '',
    active: true,
  });

  const [deletingUser, setDeletingUser] = useState<UserAccount | null>(null);
  const [resetConfirmOpen, setResetConfirmOpen] = useState(false);

  const openAddUser = () => {
    setEditingUser(null);
    setUserForm({
      name: '',
      email: '',
      role: 'teacher',
      department: 'التعليم الشامل',
      active: true,
    });
    setUserModalOpen(true);
  };

  const openEditUser = (u: UserAccount) => {
    setEditingUser(u);
    setUserForm({
      name: u.name,
      email: u.email,
      role: u.role,
      department: u.department,
      active: u.active,
    });
    setUserModalOpen(true);
  };

  const handleSaveUser = (e: React.FormEvent) => {
    e.preventDefault();
    if (!userForm.name.trim() || !userForm.email.trim()) return;
    if (editingUser) {
      updateUser(editingUser.id, userForm);
    } else {
      addUser(userForm);
    }
    setUserModalOpen(false);
  };

  const handleCopySchema = () => {
    navigator.clipboard?.writeText(SUPABASE_SCHEMA_PREVIEW);
    notify('تم نسخ مخطط جداول Supabase المقترح إلى الحافظة.');
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="الإعدادات وإدارة الصلاحيات"
        subtitle="إدارة حسابات فريق العمل وتوزيع الأدوار المنفصلة لمدير المدرسة ومسؤول الإتاحة والمعلم، مع جاهزية الربط المستقبلي."
        actions={
          tab === 'users' && permissions.canManageUsers ? (
            <Button variant="primary" onClick={openAddUser}>
              <UserPlus className="w-4 h-4" />
              <span>إضافة مستخدم</span>
            </Button>
          ) : undefined
        }
      />

      {/* Tabs */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1 border-b border-[#e1e8ec]">
        <button
          type="button"
          onClick={() => setTab('users')}
          className={`inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium border-b-2 transition-colors whitespace-nowrap cursor-pointer ${
            tab === 'users'
              ? 'border-[#0e9f9a] text-[#0b4f6c]'
              : 'border-transparent text-[#5b747e] hover:text-[#0b2a36]'
          }`}
        >
          <Users className="w-4 h-4" />
          <span>إدارة المستخدمين ({users.length})</span>
        </button>
        <button
          type="button"
          onClick={() => setTab('roles')}
          className={`inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium border-b-2 transition-colors whitespace-nowrap cursor-pointer ${
            tab === 'roles'
              ? 'border-[#0e9f9a] text-[#0b4f6c]'
              : 'border-transparent text-[#5b747e] hover:text-[#0b2a36]'
          }`}
        >
          <ShieldCheck className="w-4 h-4" />
          <span>مصفوفة الأدوار والصلاحيات</span>
        </button>
        <button
          type="button"
          onClick={() => setTab('integration')}
          className={`inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium border-b-2 transition-colors whitespace-nowrap cursor-pointer ${
            tab === 'integration'
              ? 'border-[#0e9f9a] text-[#0b4f6c]'
              : 'border-transparent text-[#5b747e] hover:text-[#0b2a36]'
          }`}
        >
          <Database className="w-4 h-4" />
          <span>جاهزية الربط مع Supabase</span>
        </button>
      </div>

      {/* TAB 1: Users */}
      {tab === 'users' && (
        <div className="space-y-4">
          {!permissions.canManageUsers && (
            <div className="p-4 rounded-xl bg-[#fff8ed] border border-[#f5d59c] text-xs text-[#92400e]">
              تعديل أو إضافة المستخدمين متاح فقط لدور <strong>مدير المدرسة</strong>. يمكنك تبديل
              الدور النشط من الشريط العلوي لتجربة صلاحيات الإدارة.
            </div>
          )}

          <Panel className="overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-right border-collapse min-w-[720px]">
                <thead>
                  <tr className="border-b border-[#e1e8ec] bg-[#f7fafb] text-xs font-semibold text-[#4b636b]">
                    <th className="py-3 px-4">الاسم</th>
                    <th className="py-3 px-4">البريد الإلكتروني</th>
                    <th className="py-3 px-4">الدور الوظيفي</th>
                    <th className="py-3 px-4">القسم</th>
                    <th className="py-3 px-4">الحالة</th>
                    <th className="py-3 px-4">آخر نشاط</th>
                    {permissions.canManageUsers && <th className="py-3 px-4 text-left">إجراءات</th>}
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#edf2f4] text-sm">
                  {users.map((user) => (
                    <tr key={user.id} className="hover:bg-[#f9fbfc]">
                      <td className="py-3.5 px-4 font-medium text-[#0b2a36] whitespace-nowrap">
                        {user.name}
                      </td>
                      <td className="py-3.5 px-4 font-mono text-xs text-[#4b636b] whitespace-nowrap">
                        {user.email}
                      </td>
                      <td className="py-3.5 px-4 text-xs font-semibold text-[#0b4f6c] whitespace-nowrap">
                        {ROLE_LABELS[user.role]}
                      </td>
                      <td className="py-3.5 px-4 text-xs text-[#4b636b]">{user.department}</td>
                      <td className="py-3.5 px-4 text-xs whitespace-nowrap">
                        {permissions.canManageUsers ? (
                          <button
                            type="button"
                            onClick={() => updateUser(user.id, { active: !user.active })}
                            className={`font-medium cursor-pointer ${
                              user.active ? 'text-[#15803d]' : 'text-[#6e858f]'
                            }`}
                          >
                            {user.active ? 'نشط' : 'موقوف'}
                          </button>
                        ) : (
                          <span className={user.active ? 'text-[#15803d]' : 'text-[#6e858f]'}>
                            {user.active ? 'نشط' : 'موقوف'}
                          </span>
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-xs text-[#6e858f] whitespace-nowrap">
                        {user.lastActive}
                      </td>
                      {permissions.canManageUsers && (
                        <td className="py-3.5 px-4">
                          <div className="flex items-center justify-end gap-1">
                            <button
                              type="button"
                              onClick={() => openEditUser(user)}
                              title="تعديل المستخدم"
                              className="p-1.5 rounded-lg text-[#4b636b] hover:bg-[#edf4f7] hover:text-[#0b4f6c] cursor-pointer"
                            >
                              <Pencil className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setDeletingUser(user)}
                              title="حذف المستخدم"
                              className="p-1.5 rounded-lg text-[#758c96] hover:bg-[#fef2f2] hover:text-[#b91c1c] cursor-pointer"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Panel>
        </div>
      )}

      {/* TAB 2: Roles & Permissions Matrix */}
      {tab === 'roles' && (
        <div className="space-y-5">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {(['principal', 'accessibility_officer', 'teacher'] as UserRole[]).map((role) => {
              const isCurrent = currentRole === role;
              return (
                <Panel
                  key={role}
                  className={`p-5 flex flex-col justify-between ${
                    isCurrent ? 'border-[#0e9f9a] ring-1 ring-[#0e9f9a]/30' : ''
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <h3 className="text-base font-semibold text-[#0b2a36]">{ROLE_LABELS[role]}</h3>
                      {isCurrent && (
                        <span className="text-xs font-semibold text-[#0e9f9a]">الدور النشط</span>
                      )}
                    </div>
                    <p className="text-xs text-[#4b636b] leading-relaxed">
                      {ROLE_DESCRIPTIONS[role]}
                    </p>
                  </div>
                  <div className="mt-4 pt-3 border-t border-[#edf2f4]">
                    <Button
                      size="sm"
                      variant={isCurrent ? 'accent' : 'outline'}
                      onClick={() => setCurrentRole(role)}
                      className="w-full"
                    >
                      {isCurrent ? 'قيد المعاينة حالياً' : `معاينة النظام بدور ${ROLE_LABELS[role]}`}
                    </Button>
                  </div>
                </Panel>
              );
            })}
          </div>

          <Panel className="overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-right border-collapse min-w-[600px]">
                <thead>
                  <tr className="border-b border-[#e1e8ec] bg-[#f7fafb] text-xs font-semibold text-[#4b636b]">
                    <th className="py-3 px-4">الصلاحية</th>
                    <th className="py-3 px-4 text-center">مدير المدرسة</th>
                    <th className="py-3 px-4 text-center">مسؤول الإتاحة</th>
                    <th className="py-3 px-4 text-center">المعلم</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#edf2f4] text-sm">
                  {PERMISSION_ROWS.map((row) => (
                    <tr key={row.key}>
                      <td className="py-3 px-4 text-[#0b2a36]">{row.label}</td>
                      {(['principal', 'accessibility_officer', 'teacher'] as UserRole[]).map(
                        (role) => {
                          const allowed = ROLE_PERMISSIONS[role][row.key];
                          return (
                            <td key={role} className="py-3 px-4 text-center">
                              {allowed ? (
                                <Check className="w-4 h-4 text-[#0e9f9a] mx-auto" />
                              ) : (
                                <Minus className="w-4 h-4 text-[#c2cfd5] mx-auto" />
                              )}
                            </td>
                          );
                        }
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Panel>
        </div>
      )}

      {/* TAB 3: Supabase & AI Integration Readiness */}
      {tab === 'integration' && (
        <div className="space-y-5">
          <Panel className="p-6 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-semibold text-[#0b2a36]">
                  بنية التخزين الحالية وجاهزية الترقية
                </h2>
                <p className="text-xs text-[#5e7781] mt-1">
                  تعتمد النسخة التجريبية على طبقة مستودع بيانات معزولة تحفظ محلياً في المتصفح
                  لتسهيل الاستبدال المباشر بـ Supabase وواجهات الذكاء الاصطناعي لاحقاً.
                </p>
              </div>
              <Button variant="outline" size="sm" onClick={() => setResetConfirmOpen(true)}>
                <RotateCcw className="w-4 h-4" />
                <span>إعادة ضبط البيانات التجريبية</span>
              </Button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2">
              <div className="p-4 rounded-lg bg-[#f6fafb] border border-[#e3ecef]">
                <div className="text-xs font-semibold text-[#0b4f6c] mb-1">طبقة البيانات</div>
                <p className="text-xs text-[#4b636b] leading-relaxed">
                  معزولة داخل واجهة موحدة في المستودع البرمجي، وتدعم ربط جداول الطلاب والمرافق
                  والعوائق والتوصيات بـ PostgreSQL / Supabase.
                </p>
              </div>
              <div className="p-4 rounded-lg bg-[#f6fafb] border border-[#e3ecef]">
                <div className="text-xs font-semibold text-[#0b4f6c] mb-1">محرك التحليل</div>
                <p className="text-xs text-[#4b636b] leading-relaxed">
                  يعمل حالياً كمحاكاة منطقية شفافة لقواعد المطابقة، ومهيأ للاستبدال باستدعاء
                  Edge Function آمن نحو نماذج الذكاء الاصطناعي.
                </p>
              </div>
              <div className="p-4 rounded-lg bg-[#f6fafb] border border-[#e3ecef]">
                <div className="text-xs font-semibold text-[#0b4f6c] mb-1">الأمان والخصوصية</div>
                <p className="text-xs text-[#4b636b] leading-relaxed">
                  البيانات التجريبية الحالية خالية تماماً من أي سجلات طبية حساسة أو هويات حقيقية،
                  مع جاهزية تطبيق سياسات RLS عند الربط.
                </p>
              </div>
            </div>
          </Panel>

          <Panel className="overflow-hidden">
            <div className="px-5 py-3.5 border-b border-[#e6edf0] flex items-center justify-between gap-4">
              <h3 className="text-sm font-semibold text-[#0b2a36]">
                مخطط الجداول المقترح لـ Supabase (SQL)
              </h3>
              <Button size="sm" variant="secondary" onClick={handleCopySchema}>
                نسخ المخطط
              </Button>
            </div>
            <pre
              dir="ltr"
              className="p-5 bg-[#0b2430] text-[#d6edf2] text-xs font-mono overflow-x-auto leading-relaxed"
            >
              {SUPABASE_SCHEMA_PREVIEW}
            </pre>
          </Panel>
        </div>
      )}

      {/* Add / Edit User Modal */}
      <Modal
        open={userModalOpen}
        onClose={() => setUserModalOpen(false)}
        title={editingUser ? 'تعديل حساب المستخدم' : 'إضافة مستخدم جديد'}
        size="md"
      >
        <form onSubmit={handleSaveUser} className="space-y-4">
          <div>
            <FieldLabel required>الاسم الكامل</FieldLabel>
            <input
              type="text"
              value={userForm.name}
              onChange={(e) => setUserForm({ ...userForm, name: e.target.value })}
              placeholder="مثال: أ. مها القحطاني"
              className={inputClassName}
              required
            />
          </div>
          <div>
            <FieldLabel required>البريد الإلكتروني المدرسي</FieldLabel>
            <input
              type="email"
              value={userForm.email}
              onChange={(e) => setUserForm({ ...userForm, email: e.target.value })}
              placeholder="name@salem-school.edu.sa"
              className={`${inputClassName} font-mono`}
              dir="ltr"
              required
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <FieldLabel>الدور الوظيفي</FieldLabel>
              <select
                value={userForm.role}
                onChange={(e) => setUserForm({ ...userForm, role: e.target.value as UserRole })}
                className={inputClassName}
              >
                <option value="principal">مدير المدرسة</option>
                <option value="accessibility_officer">مسؤول الإتاحة</option>
                <option value="teacher">المعلم</option>
              </select>
            </div>
            <div>
              <FieldLabel>القسم</FieldLabel>
              <input
                type="text"
                value={userForm.department}
                onChange={(e) => setUserForm({ ...userForm, department: e.target.value })}
                className={inputClassName}
              />
            </div>
          </div>

          <label className="inline-flex items-center gap-2 text-sm text-[#2c4a55] cursor-pointer">
            <input
              type="checkbox"
              checked={userForm.active}
              onChange={(e) => setUserForm({ ...userForm, active: e.target.checked })}
              className="accent-[#0e9f9a] w-4 h-4"
            />
            <span>الحساب نشط</span>
          </label>

          <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-[#eaf0f3]">
            <Button variant="outline" onClick={() => setUserModalOpen(false)}>
              إلغاء
            </Button>
            <Button variant="primary" type="submit">
              {editingUser ? 'حفظ التعديلات' : (
                <>
                  <Plus className="w-4 h-4" />
                  <span>إضافة الحساب</span>
                </>
              )}
            </Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={!!deletingUser}
        onClose={() => setDeletingUser(null)}
        onConfirm={() => deletingUser && deleteUser(deletingUser.id)}
        title="حذف حساب المستخدم"
        description={`هل تريد حذف حساب "${deletingUser?.name}" من قائمة مستخدمي المنصة؟`}
      />

      <ConfirmDialog
        open={resetConfirmOpen}
        onClose={() => setResetConfirmOpen(false)}
        onConfirm={resetAllData}
        title="إعادة ضبط البيانات التجريبية"
        description="سيؤدي هذا الإجراء إلى استعادة ملفات الأطفال والمرافق والعوائق والتوصيات الافتراضية وحذف التعديلات المحلية الحالية."
        confirmLabel="استعادة البيانات الافتراضية"
      />
    </div>
  );
};
