import React, { useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Building2,
  MapPin,
  Pencil,
  Plus,
  Search,
  Trash2,
  Upload,
} from 'lucide-react';
import { useSalem } from '../context/SalemContext';
import {
  BARRIER_STATUS_LABELS,
  Barrier,
  BarrierSeverity,
  BarrierStatus,
  FACILITY_CATEGORY_LABELS,
  Facility,
  FacilityCategory,
  SEVERITY_LABELS,
  SUPPORT_DOMAIN_LABELS,
  SupportDomain,
} from '../types';
import { FACILITY_IMAGES } from '../data/mockData';
import {
  BarrierStatusText,
  Button,
  ConfirmDialog,
  EmptyState,
  FacilityImage,
  FieldLabel,
  Modal,
  PageHeader,
  Panel,
  ReadinessBar,
  SeverityText,
  inputClassName,
} from '../components/common/UI';

const CATEGORIES = Object.keys(FACILITY_CATEGORY_LABELS) as FacilityCategory[];

interface FacilityFormState {
  code: string;
  name: string;
  category: FacilityCategory;
  building: string;
  floor: string;
  description: string;
  baseReadinessScore: number;
  featuresText: string;
  imageUrl: string;
}

interface BarrierFormState {
  facilityId: string;
  title: string;
  location: string;
  domain: SupportDomain;
  severity: BarrierSeverity;
  status: BarrierStatus;
  notes: string;
}

export const EnvironmentPage: React.FC = () => {
  const {
    facilities,
    barriers,
    permissions,
    getFacilityReadiness,
    addFacility,
    updateFacility,
    deleteFacility,
    addBarrier,
    updateBarrier,
    updateBarrierStatus,
    deleteBarrier,
  } = useSalem();

  const [categoryFilter, setCategoryFilter] = useState<'all' | FacilityCategory>('all');
  const [search, setSearch] = useState('');
  const [viewMode, setViewMode] = useState<'facilities' | 'barriers'>('facilities');
  const [barrierStatusFilter, setBarrierStatusFilter] = useState<'all' | BarrierStatus>('all');

  // Facility modal state
  const [facilityModalOpen, setFacilityModalOpen] = useState(false);
  const [editingFacility, setEditingFacility] = useState<Facility | null>(null);
  const [facilityForm, setFacilityForm] = useState<FacilityFormState>({
    code: '',
    name: '',
    category: 'classrooms',
    building: 'المبنى الرئيسي',
    floor: 'الأرضي',
    description: '',
    baseReadinessScore: 90,
    featuresText: '',
    imageUrl: FACILITY_IMAGES.classrooms,
  });
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Selected facility detail/barrier drawer modal
  const [activeFacilityId, setActiveFacilityId] = useState<string | null>(null);
  const activeFacility = useMemo(
    () => facilities.find((f) => f.id === activeFacilityId) ?? null,
    [facilities, activeFacilityId]
  );

  // Barrier modal state
  const [barrierModalOpen, setBarrierModalOpen] = useState(false);
  const [editingBarrier, setEditingBarrier] = useState<Barrier | null>(null);
  const [barrierForm, setBarrierForm] = useState<BarrierFormState>({
    facilityId: facilities[0]?.id ?? '',
    title: '',
    location: '',
    domain: 'mobility',
    severity: 'medium',
    status: 'open',
    notes: '',
  });

  // Delete confirmations
  const [deletingFacility, setDeletingFacility] = useState<Facility | null>(null);
  const [deletingBarrier, setDeletingBarrier] = useState<Barrier | null>(null);

  const filteredFacilities = useMemo(() => {
    const q = search.trim().toLowerCase();
    return facilities.filter((f) => {
      const matchesCat = categoryFilter === 'all' || f.category === categoryFilter;
      const matchesSearch =
        !q ||
        f.name.toLowerCase().includes(q) ||
        f.code.toLowerCase().includes(q) ||
        f.building.toLowerCase().includes(q) ||
        f.description.toLowerCase().includes(q);
      return matchesCat && matchesSearch;
    });
  }, [facilities, categoryFilter, search]);

  const filteredBarriers = useMemo(() => {
    const q = search.trim().toLowerCase();
    return barriers.filter((b) => {
      const fac = facilities.find((f) => f.id === b.facilityId);
      const matchesStatus = barrierStatusFilter === 'all' || b.status === barrierStatusFilter;
      const matchesCat = categoryFilter === 'all' || fac?.category === categoryFilter;
      const matchesSearch =
        !q ||
        b.title.toLowerCase().includes(q) ||
        b.location.toLowerCase().includes(q) ||
        (fac?.name.toLowerCase().includes(q) ?? false);
      return matchesStatus && matchesCat && matchesSearch;
    });
  }, [barriers, facilities, barrierStatusFilter, categoryFilter, search]);

  const openAddFacility = () => {
    setEditingFacility(null);
    setFacilityForm({
      code: `FAC-${facilities.length + 10}`,
      name: '',
      category: 'classrooms',
      building: 'المبنى الرئيسي',
      floor: 'الأرضي',
      description: '',
      baseReadinessScore: 90,
      featuresText: '',
      imageUrl: FACILITY_IMAGES.classrooms,
    });
    setFacilityModalOpen(true);
  };

  const openEditFacility = (f: Facility) => {
    setEditingFacility(f);
    setFacilityForm({
      code: f.code,
      name: f.name,
      category: f.category,
      building: f.building,
      floor: f.floor,
      description: f.description,
      baseReadinessScore: f.baseReadinessScore,
      featuresText: f.features.join('\n'),
      imageUrl: f.imageUrl || FACILITY_IMAGES[f.category],
    });
    setFacilityModalOpen(true);
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setFacilityForm((prev) => ({ ...prev, imageUrl: reader.result as string }));
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSaveFacility = (e: React.FormEvent) => {
    e.preventDefault();
    if (!facilityForm.name.trim()) return;
    const payload = {
      code: facilityForm.code.trim().toUpperCase() || 'FAC-NEW',
      name: facilityForm.name.trim(),
      category: facilityForm.category,
      building: facilityForm.building.trim() || 'المبنى الرئيسي',
      floor: facilityForm.floor.trim() || 'الأرضي',
      description: facilityForm.description.trim(),
      baseReadinessScore: Math.max(40, Math.min(100, Number(facilityForm.baseReadinessScore) || 90)),
      features: facilityForm.featuresText
        .split('\n')
        .map((line) => line.trim())
        .filter(Boolean),
      imageUrl: facilityForm.imageUrl || FACILITY_IMAGES[facilityForm.category],
    };

    if (editingFacility) updateFacility(editingFacility.id, payload);
    else addFacility(payload);
    setFacilityModalOpen(false);
  };

  const openAddBarrier = (facilityId?: string) => {
    setEditingBarrier(null);
    setBarrierForm({
      facilityId: facilityId || facilities[0]?.id || '',
      title: '',
      location: '',
      domain: 'mobility',
      severity: 'medium',
      status: 'open',
      notes: '',
    });
    setBarrierModalOpen(true);
  };

  const openEditBarrier = (barrier: Barrier) => {
    setEditingBarrier(barrier);
    setBarrierForm({
      facilityId: barrier.facilityId,
      title: barrier.title,
      location: barrier.location,
      domain: barrier.domain,
      severity: barrier.severity,
      status: barrier.status,
      notes: barrier.notes ?? '',
    });
    setBarrierModalOpen(true);
  };

  const handleSaveBarrier = (e: React.FormEvent) => {
    e.preventDefault();
    if (!barrierForm.title.trim() || !barrierForm.facilityId) return;
    const payload = {
      facilityId: barrierForm.facilityId,
      title: barrierForm.title.trim(),
      location: barrierForm.location.trim() || 'غير محدد بدقة',
      domain: barrierForm.domain,
      severity: barrierForm.severity,
      status: barrierForm.status,
      notes: barrierForm.notes.trim(),
    };
    if (editingBarrier) updateBarrier(editingBarrier.id, payload);
    else addBarrier(payload);
    setBarrierModalOpen(false);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="البيئة المدرسية والمرافق"
        subtitle="إدارة المداخل والفصول والمختبرات ودورات المياه والممرات والمصاعد مع إضافة الصور وتتبع العوائق ومستوى الجاهزية."
        actions={
          <>
            <Button variant="outline" onClick={() => openAddBarrier()}>
              <AlertTriangle className="w-4 h-4" />
              <span>تسجيل عائق</span>
            </Button>
            {permissions.canManageFacilities && (
              <Button variant="primary" onClick={openAddFacility}>
                <Plus className="w-4 h-4" />
                <span>إضافة مرفق</span>
              </Button>
            )}
          </>
        }
      />

      {/* View Mode + Search + Category Filter */}
      <Panel className="p-4 space-y-4">
        <div className="flex flex-col md:flex-row gap-3 md:items-center justify-between">
          <div className="inline-flex p-1 bg-[#edf3f5] rounded-lg self-start">
            <button
              type="button"
              onClick={() => setViewMode('facilities')}
              className={`px-4 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                viewMode === 'facilities'
                  ? 'bg-white text-[#0b4f6c] shadow-sm'
                  : 'text-[#546d77] hover:text-[#0b2a36]'
              }`}
            >
              المرافق ({facilities.length})
            </button>
            <button
              type="button"
              onClick={() => setViewMode('barriers')}
              className={`px-4 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                viewMode === 'barriers'
                  ? 'bg-white text-[#0b4f6c] shadow-sm'
                  : 'text-[#546d77] hover:text-[#0b2a36]'
              }`}
            >
              سجل العوائق ({barriers.length})
            </button>
          </div>

          <div className="flex flex-col sm:flex-row gap-2.5 flex-1 md:max-w-lg">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-[#7c949e] absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="ابحث باسم المرفق أو العائق أو الموقع..."
                className={`${inputClassName} pr-9`}
              />
            </div>
            {viewMode === 'barriers' && (
              <select
                value={barrierStatusFilter}
                onChange={(e) => setBarrierStatusFilter(e.target.value as 'all' | BarrierStatus)}
                aria-label="تصفية حسب حالة العائق"
                className={`${inputClassName} sm:w-44 cursor-pointer`}
              >
                <option value="all">كل الحالات</option>
                <option value="open">مفتوح</option>
                <option value="in_progress">قيد المعالجة</option>
                <option value="resolved">تمت المعالجة</option>
              </select>
            )}
          </div>
        </div>

        {/* Category segmented buttons */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          <button
            type="button"
            onClick={() => setCategoryFilter('all')}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
              categoryFilter === 'all'
                ? 'bg-[#0b4f6c] text-white'
                : 'bg-[#f1f6f8] text-[#425f6a] hover:bg-[#e4edf1]'
            }`}
          >
            جميع الفئات
          </button>
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategoryFilter(cat)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                categoryFilter === cat
                  ? 'bg-[#0b4f6c] text-white'
                  : 'bg-[#f1f6f8] text-[#425f6a] hover:bg-[#e4edf1]'
              }`}
            >
              {FACILITY_CATEGORY_LABELS[cat]}
            </button>
          ))}
        </div>
      </Panel>

      {/* Facilities Grid */}
      {viewMode === 'facilities' ? (
        filteredFacilities.length === 0 ? (
          <Panel>
            <EmptyState
              icon={Building2}
              title="لا توجد مرافق مطابقة"
              description="عدّل التصفية أو أضف مرفقاً جديداً لبيئة المدرسة."
            />
          </Panel>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
            {filteredFacilities.map((facility) => {
              const score = getFacilityReadiness(facility.id);
              const facBarriers = barriers.filter((b) => b.facilityId === facility.id);
              const activeCount = facBarriers.filter((b) => b.status !== 'resolved').length;
              return (
                <Panel
                  key={facility.id}
                  className="overflow-hidden flex flex-col hover:border-[#b7ced7] transition-colors"
                >
                  <div className="relative h-44 bg-[#eaf1f4] overflow-hidden">
                    <FacilityImage
                      src={facility.imageUrl}
                      alt={facility.name}
                      className="w-full h-44 object-cover"
                    />
                  </div>
                  <div className="p-5 flex flex-col flex-1">
                    <div className="text-xs text-[#647b85] mb-1">
                      <span className="font-mono">{facility.code}</span>
                      <span aria-hidden="true"> · </span>
                      <span>{FACILITY_CATEGORY_LABELS[facility.category]}</span>
                    </div>
                    <h3 className="text-base font-semibold text-[#0b2a36] mb-1">{facility.name}</h3>
                    <p className="text-xs text-[#5d757f] leading-relaxed line-clamp-2 mb-4">
                      {facility.description || `${facility.building} · الدور ${facility.floor}`}
                    </p>

                    <div className="mt-auto space-y-2.5 pt-3 border-t border-[#edf2f4]">
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-[#546d77]">نسبة الجاهزية الحالية</span>
                        <span className="font-mono tabular-nums font-semibold text-[#0b4f6c]">
                          {score}%
                        </span>
                      </div>
                      <ReadinessBar value={score} />
                      <div className="flex items-center justify-between pt-2 text-xs">
                        <span className={activeCount > 0 ? 'text-[#b45309] font-medium' : 'text-[#15803d] font-medium'}>
                          {activeCount === 0
                            ? 'خالية من العوائق النشطة'
                            : `${activeCount} عوائق نشطة`}
                        </span>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => setActiveFacilityId(facility.id)}
                            className="font-semibold text-[#0b4f6c] hover:text-[#0e9f9a] cursor-pointer"
                          >
                            إدارة العوائق
                          </button>
                          {permissions.canManageFacilities && (
                            <button
                              type="button"
                              onClick={() => openEditFacility(facility)}
                              title="تعديل المرفق"
                              className="p-1 rounded text-[#5b747e] hover:text-[#0b4f6c] hover:bg-[#eff5f7] cursor-pointer"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </button>
                          )}
                          {permissions.canManageFacilities && (
                            <button
                              type="button"
                              onClick={() => setDeletingFacility(facility)}
                              title="حذف المرفق"
                              className="p-1 rounded text-[#78909a] hover:text-[#b91c1c] hover:bg-[#fef2f2] cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                </Panel>
              );
            })}
          </div>
        )
      ) : (
        /* Barriers Ledger Table */
        <Panel className="overflow-hidden">
          {filteredBarriers.length === 0 ? (
            <EmptyState
              icon={AlertTriangle}
              title="لا توجد عوائق مسجلة مطابقة"
              description="لا توجد عوائق تطابق معايير البحث أو التصفية الحالية."
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-right border-collapse min-w-[820px]">
                <thead>
                  <tr className="border-b border-[#e1e8ec] bg-[#f7fafb] text-xs font-semibold text-[#4b636b]">
                    <th className="py-3 px-4">العائق</th>
                    <th className="py-3 px-4">المرفق والموقع</th>
                    <th className="py-3 px-4">المجال</th>
                    <th className="py-3 px-4">الأهمية</th>
                    <th className="py-3 px-4">الحالة</th>
                    <th className="py-3 px-4">تاريخ الرصد</th>
                    <th className="py-3 px-4 text-left">إجراء</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#edf2f4] text-sm">
                  {filteredBarriers.map((barrier) => {
                    const fac = facilities.find((f) => f.id === barrier.facilityId);
                    return (
                      <tr key={barrier.id} className="hover:bg-[#f9fbfc]">
                        <td className="py-3.5 px-4 font-medium text-[#0b2a36] max-w-[260px]">
                          <div>{barrier.title}</div>
                          {barrier.notes && (
                            <div className="text-xs text-[#69808a] mt-0.5 line-clamp-1 font-normal">
                              {barrier.notes}
                            </div>
                          )}
                        </td>
                        <td className="py-3.5 px-4 text-xs text-[#4b636b]">
                          <div className="font-medium text-[#1b3a46]">{fac?.name ?? 'مرفق محذوف'}</div>
                          <div className="flex items-center gap-1 text-[#708892] mt-0.5">
                            <MapPin className="w-3 h-3 shrink-0" />
                            <span>{barrier.location}</span>
                          </div>
                        </td>
                        <td className="py-3.5 px-4 text-xs text-[#2d4a54] whitespace-nowrap">
                          {SUPPORT_DOMAIN_LABELS[barrier.domain]}
                        </td>
                        <td className="py-3.5 px-4">
                          <SeverityText severity={barrier.severity} />
                        </td>
                        <td className="py-3.5 px-4">
                          <select
                            value={barrier.status}
                            onChange={(e) =>
                              updateBarrierStatus(barrier.id, e.target.value as BarrierStatus)
                            }
                            aria-label="تحديث حالة العائق"
                            className="rounded-md border border-[#d1dfe5] bg-white px-2 py-1 text-xs font-medium text-[#0b2a36] cursor-pointer focus:border-[#0e9f9a] focus:outline-none"
                          >
                            <option value="open">{BARRIER_STATUS_LABELS.open}</option>
                            <option value="in_progress">{BARRIER_STATUS_LABELS.in_progress}</option>
                            <option value="resolved">{BARRIER_STATUS_LABELS.resolved}</option>
                          </select>
                        </td>
                        <td className="py-3.5 px-4 font-mono tabular-nums text-xs text-[#5d757f] whitespace-nowrap">
                          {barrier.reportedDate}
                        </td>
                        <td className="py-3.5 px-4">
                          <div className="flex items-center justify-end gap-1">
                            <button
                              type="button"
                              onClick={() => openEditBarrier(barrier)}
                              title="تعديل العائق"
                              className="p-1.5 rounded-lg text-[#4b636b] hover:bg-[#edf4f7] hover:text-[#0b4f6c] cursor-pointer"
                            >
                              <Pencil className="w-4 h-4" />
                            </button>
                            {permissions.canManageFacilities && (
                              <button
                                type="button"
                                onClick={() => setDeletingBarrier(barrier)}
                                title="حذف العائق"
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
      )}

      {/* Facility Details & Barriers Modal */}
      <Modal
        open={!!activeFacility}
        onClose={() => setActiveFacilityId(null)}
        title={activeFacility?.name ?? ''}
        subtitle={
          activeFacility
            ? `${activeFacility.code} · ${FACILITY_CATEGORY_LABELS[activeFacility.category]} · ${activeFacility.building} (الدور ${activeFacility.floor})`
            : undefined
        }
        size="xl"
      >
        {activeFacility && (
          <div className="space-y-5">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5 pb-5 border-b border-[#eaf0f3]">
              <div className="rounded-lg overflow-hidden h-40 md:h-full bg-[#eef3f5]">
                <FacilityImage
                  src={activeFacility.imageUrl}
                  alt={activeFacility.name}
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="md:col-span-2 space-y-3">
                <p className="text-sm text-[#2d4a54] leading-relaxed">
                  {activeFacility.description}
                </p>
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-[#546d77]">نسبة الجاهزية الحالية</span>
                    <span className="font-mono font-semibold text-[#0b4f6c]">
                      {getFacilityReadiness(activeFacility.id)}%
                    </span>
                  </div>
                  <ReadinessBar value={getFacilityReadiness(activeFacility.id)} />
                </div>
                {activeFacility.features.length > 0 && (
                  <div>
                    <h4 className="text-xs font-semibold text-[#0b4f6c] mb-1.5">
                      عناصر الإتاحة المتوفرة
                    </h4>
                    <ul className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-xs text-[#2d4a54]">
                      {activeFacility.features.map((feat, i) => (
                        <li key={i} className="flex items-center gap-1.5">
                          <span className="text-[#0e9f9a] font-bold">•</span>
                          <span>{feat}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            </div>

            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-[#0b2a36]">
                العوائق المسجلة داخل هذا المرفق
              </h3>
              <Button size="sm" variant="primary" onClick={() => openAddBarrier(activeFacility.id)}>
                <Plus className="w-3.5 h-3.5" />
                <span>إضافة عائق</span>
              </Button>
            </div>

            <div className="divide-y divide-[#edf2f4] border border-[#e6edf0] rounded-lg overflow-hidden">
              {barriers.filter((b) => b.facilityId === activeFacility.id).length === 0 ? (
                <div className="p-6 text-center text-sm text-[#5e7781]">
                  لا توجد عوائق مسجلة داخل هذا المرفق حالياً.
                </div>
              ) : (
                barriers
                  .filter((b) => b.facilityId === activeFacility.id)
                  .map((b) => (
                    <div
                      key={b.id}
                      className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white"
                    >
                      <div className="space-y-1">
                        <div className="font-medium text-sm text-[#0b2a36]">{b.title}</div>
                        <div className="flex items-center flex-wrap gap-x-2 gap-y-1 text-xs text-[#647b85]">
                          <span>{b.location}</span>
                          <span aria-hidden="true">·</span>
                          <span>{SUPPORT_DOMAIN_LABELS[b.domain]}</span>
                          <span aria-hidden="true">·</span>
                          <SeverityText severity={b.severity} />
                          <span aria-hidden="true">·</span>
                          <BarrierStatusText status={b.status} />
                        </div>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <select
                          value={b.status}
                          onChange={(e) =>
                            updateBarrierStatus(b.id, e.target.value as BarrierStatus)
                          }
                          aria-label="تحديث الحالة"
                          className="rounded-md border border-[#d1dfe5] bg-white px-2 py-1 text-xs font-medium cursor-pointer"
                        >
                          <option value="open">مفتوح</option>
                          <option value="in_progress">قيد المعالجة</option>
                          <option value="resolved">تمت المعالجة</option>
                        </select>
                        <button
                          type="button"
                          onClick={() => openEditBarrier(b)}
                          className="p-1.5 rounded hover:bg-[#eff5f7] text-[#4b636b] cursor-pointer"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))
              )}
            </div>
          </div>
        )}
      </Modal>

      {/* Add / Edit Facility Modal */}
      <Modal
        open={facilityModalOpen}
        onClose={() => setFacilityModalOpen(false)}
        title={editingFacility ? 'تعديل بيانات المرفق' : 'إضافة مرفق مدرسي جديد'}
        subtitle="يمكنك رفع صورة حقيقية أو تجريبية للمرفق وتحديد عناصر الإتاحة المتوفرة فيه."
        size="lg"
      >
        <form onSubmit={handleSaveFacility} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <FieldLabel required>رمز المرفق</FieldLabel>
              <input
                type="text"
                value={facilityForm.code}
                onChange={(e) => setFacilityForm({ ...facilityForm, code: e.target.value })}
                className={`${inputClassName} font-mono`}
                required
              />
            </div>
            <div className="sm:col-span-2">
              <FieldLabel required>اسم المرفق</FieldLabel>
              <input
                type="text"
                value={facilityForm.name}
                onChange={(e) => setFacilityForm({ ...facilityForm, name: e.target.value })}
                placeholder="مثال: مختبر الحاسب الآلي"
                className={inputClassName}
                required
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <FieldLabel>الفئة</FieldLabel>
              <select
                value={facilityForm.category}
                onChange={(e) => {
                  const cat = e.target.value as FacilityCategory;
                  setFacilityForm((prev) => ({
                    ...prev,
                    category: cat,
                    imageUrl: editingFacility ? prev.imageUrl : FACILITY_IMAGES[cat],
                  }));
                }}
                className={inputClassName}
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {FACILITY_CATEGORY_LABELS[c]}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <FieldLabel>المبنى / الجناح</FieldLabel>
              <input
                type="text"
                value={facilityForm.building}
                onChange={(e) => setFacilityForm({ ...facilityForm, building: e.target.value })}
                className={inputClassName}
              />
            </div>
            <div>
              <FieldLabel>الدور</FieldLabel>
              <input
                type="text"
                value={facilityForm.floor}
                onChange={(e) => setFacilityForm({ ...facilityForm, floor: e.target.value })}
                className={inputClassName}
              />
            </div>
          </div>

          {/* Image Upload & Preview */}
          <div>
            <FieldLabel>صورة المرفق</FieldLabel>
            <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center">
              <div className="w-40 h-24 rounded-lg overflow-hidden border border-[#d6e2e7] shrink-0 bg-[#f0f5f7]">
                <FacilityImage
                  src={facilityForm.imageUrl}
                  alt={facilityForm.name || 'معاينة المرفق'}
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="space-y-2">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleImageUpload}
                  className="hidden"
                />
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => fileInputRef.current?.click()}
                >
                  <Upload className="w-3.5 h-3.5" />
                  <span>رفع صورة من الجهاز</span>
                </Button>
                <p className="text-[11px] text-[#6a818b]">
                  يُحفظ العرض محلياً في النسخة التجريبية، ويمكن ربطه لاحقاً بـ Supabase Storage.
                </p>
              </div>
            </div>
          </div>

          <div>
            <FieldLabel>الوصف</FieldLabel>
            <textarea
              rows={2}
              value={facilityForm.description}
              onChange={(e) => setFacilityForm({ ...facilityForm, description: e.target.value })}
              className={inputClassName}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="sm:col-span-2">
              <FieldLabel>عناصر الإتاحة المتوفرة (عنصر في كل سطر)</FieldLabel>
              <textarea
                rows={3}
                value={facilityForm.featuresText}
                onChange={(e) => setFacilityForm({ ...facilityForm, featuresText: e.target.value })}
                placeholder={'باب عريض 100 سم\nمسار أرضي إرشادي\nإضاءة متوازنة'}
                className={inputClassName}
              />
            </div>
            <div>
              <FieldLabel>التقييم المعماري الأساسي (%)</FieldLabel>
              <input
                type="number"
                min={40}
                max={100}
                value={facilityForm.baseReadinessScore}
                onChange={(e) =>
                  setFacilityForm({ ...facilityForm, baseReadinessScore: Number(e.target.value) })
                }
                className={`${inputClassName} font-mono`}
              />
              <p className="text-[11px] text-[#6a818b] mt-1">
                تُخصم منه نقاط تلقائياً عند وجود عوائق مفتوحة.
              </p>
            </div>
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-[#eaf0f3]">
            <Button variant="outline" onClick={() => setFacilityModalOpen(false)}>
              إلغاء
            </Button>
            <Button variant="primary" type="submit">
              {editingFacility ? 'حفظ التعديلات' : 'إضافة المرفق'}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Add / Edit Barrier Modal */}
      <Modal
        open={barrierModalOpen}
        onClose={() => setBarrierModalOpen(false)}
        title={editingBarrier ? 'تعديل سجل العائق' : 'تسجيل عائق جديد في البيئة المدرسية'}
        size="md"
      >
        <form onSubmit={handleSaveBarrier} className="space-y-4">
          <div>
            <FieldLabel required>المرفق</FieldLabel>
            <select
              value={barrierForm.facilityId}
              onChange={(e) => setBarrierForm({ ...barrierForm, facilityId: e.target.value })}
              className={inputClassName}
              required
            >
              {facilities.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.name} ({f.code})
                </option>
              ))}
            </select>
          </div>

          <div>
            <FieldLabel required>وصف العائق</FieldLabel>
            <input
              type="text"
              value={barrierForm.title}
              onChange={(e) => setBarrierForm({ ...barrierForm, title: e.target.value })}
              placeholder="مثال: عتبة مرتفعة عند المدخل الجانبي"
              className={inputClassName}
              required
            />
          </div>

          <div>
            <FieldLabel>الموقع الدقيق داخل المرفق</FieldLabel>
            <input
              type="text"
              value={barrierForm.location}
              onChange={(e) => setBarrierForm({ ...barrierForm, location: e.target.value })}
              placeholder="مثال: الجهة اليمنى بالقرب من باب المختبر"
              className={inputClassName}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <FieldLabel>المجال المتأثر</FieldLabel>
              <select
                value={barrierForm.domain}
                onChange={(e) =>
                  setBarrierForm({ ...barrierForm, domain: e.target.value as SupportDomain })
                }
                className={inputClassName}
              >
                {(Object.keys(SUPPORT_DOMAIN_LABELS) as SupportDomain[]).map((d) => (
                  <option key={d} value={d}>
                    {SUPPORT_DOMAIN_LABELS[d]}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <FieldLabel>درجة الأهمية</FieldLabel>
              <select
                value={barrierForm.severity}
                onChange={(e) =>
                  setBarrierForm({ ...barrierForm, severity: e.target.value as BarrierSeverity })
                }
                className={inputClassName}
              >
                {(Object.keys(SEVERITY_LABELS) as BarrierSeverity[]).map((s) => (
                  <option key={s} value={s}>
                    {SEVERITY_LABELS[s]}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <FieldLabel>الحالة</FieldLabel>
              <select
                value={barrierForm.status}
                onChange={(e) =>
                  setBarrierForm({ ...barrierForm, status: e.target.value as BarrierStatus })
                }
                className={inputClassName}
              >
                {(Object.keys(BARRIER_STATUS_LABELS) as BarrierStatus[]).map((st) => (
                  <option key={st} value={st}>
                    {BARRIER_STATUS_LABELS[st]}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <FieldLabel>ملاحظات المتابعة</FieldLabel>
            <textarea
              rows={2}
              value={barrierForm.notes}
              onChange={(e) => setBarrierForm({ ...barrierForm, notes: e.target.value })}
              className={inputClassName}
            />
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-[#eaf0f3]">
            <Button variant="outline" onClick={() => setBarrierModalOpen(false)}>
              إلغاء
            </Button>
            <Button variant="primary" type="submit">
              {editingBarrier ? 'حفظ التعديلات' : 'تسجيل العائق'}
            </Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={!!deletingFacility}
        onClose={() => setDeletingFacility(null)}
        onConfirm={() => deletingFacility && deleteFacility(deletingFacility.id)}
        title="حذف المرفق المدرسي"
        description={`هل تريد حذف "${deletingFacility?.name}" وجميع العوائق المرتبطة به؟`}
      />

      <ConfirmDialog
        open={!!deletingBarrier}
        onClose={() => setDeletingBarrier(null)}
        onConfirm={() => deletingBarrier && deleteBarrier(deletingBarrier.id)}
        title="حذف سجل العائق"
        description={`هل تريد حذف العائق "${deletingBarrier?.title}" من السجل؟`}
      />
    </div>
  );
};
