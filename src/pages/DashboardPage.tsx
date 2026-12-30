import React, { useMemo } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  BrainCircuit,
  Building2,
  ClipboardCheck,
  ShieldCheck,
  Users,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useSalem } from '../context/SalemContext';
import {
  FACILITY_CATEGORY_LABELS,
  FacilityCategory,
  SUPPORT_DOMAIN_LABELS,
} from '../types';
import {
  BarrierStatusText,
  Button,
  PageHeader,
  Panel,
  PriorityText,
  ReadinessBar,
  RecommendationStatusText,
} from '../components/common/UI';

const BARRIER_CHART_COLORS = {
  open: '#b91c1c',
  in_progress: '#d97706',
  resolved: '#0e9f9a',
};

export const DashboardPage: React.FC = () => {
  const {
    students,
    facilities,
    barriers,
    recommendations,
    monthlyHistory,
    overallReadiness,
    totalSupportNeedsCount,
    openBarriersCount,
    inProgressBarriersCount,
    resolvedBarriersCount,
    pendingRecommendationsCount,
    getFacilityReadiness,
    setActivePage,
    setSelectedStudentIdForAnalysis,
  } = useSalem();

  // Readiness averaged per facility category
  const categoryReadinessData = useMemo(() => {
    const categories = Object.keys(FACILITY_CATEGORY_LABELS) as FacilityCategory[];
    return categories.map((cat) => {
      const catFacilities = facilities.filter((f) => f.category === cat);
      const avg =
        catFacilities.length === 0
          ? 0
          : Math.round(
              catFacilities.reduce((sum, f) => sum + getFacilityReadiness(f.id), 0) /
                catFacilities.length
            );
      return {
        name: FACILITY_CATEGORY_LABELS[cat],
        readiness: avg,
        count: catFacilities.length,
      };
    });
  }, [facilities, getFacilityReadiness]);

  const barrierDistribution = useMemo(
    () => [
      { name: 'مفتوح', value: openBarriersCount, color: BARRIER_CHART_COLORS.open },
      {
        name: 'قيد المعالجة',
        value: inProgressBarriersCount,
        color: BARRIER_CHART_COLORS.in_progress,
      },
      { name: 'تمت المعالجة', value: resolvedBarriersCount, color: BARRIER_CHART_COLORS.resolved },
    ],
    [openBarriersCount, inProgressBarriersCount, resolvedBarriersCount]
  );

  // Combine historical months with current live readiness for December
  const trendData = useMemo(() => {
    if (monthlyHistory.length === 0) return [];
    return monthlyHistory.map((pt, idx) =>
      idx === monthlyHistory.length - 1
        ? {
            ...pt,
            readiness: overallReadiness,
            openBarriers: openBarriersCount + inProgressBarriersCount,
            resolvedBarriers: resolvedBarriersCount,
          }
        : pt
    );
  }, [monthlyHistory, overallReadiness, openBarriersCount, inProgressBarriersCount, resolvedBarriersCount]);

  const recentRecommendations = useMemo(() => recommendations.slice(0, 4), [recommendations]);
  const urgentBarriers = useMemo(
    () => barriers.filter((b) => b.status !== 'resolved').slice(0, 4),
    [barriers]
  );

  const kpis = [
    {
      label: 'الأطفال المسجلون',
      value: students.length,
      suffix: 'طلاب',
      icon: Users,
      accent: 'text-[#0b4f6c]',
      onClick: () => setActivePage('students'),
    },
    {
      label: 'احتياجات الدعم المسجلة',
      value: totalSupportNeedsCount,
      suffix: 'احتياج',
      icon: ClipboardCheck,
      accent: 'text-[#0b4f6c]',
      onClick: () => setActivePage('students'),
    },
    {
      label: 'جاهزية مرافق المدرسة',
      value: `${overallReadiness}%`,
      suffix: `من ${facilities.length} مرافق`,
      icon: ShieldCheck,
      accent: 'text-[#0e9f9a]',
      onClick: () => setActivePage('environment'),
    },
    {
      label: 'العوائق المكتشفة',
      value: openBarriersCount + inProgressBarriersCount,
      suffix: `${openBarriersCount} مفتوح`,
      icon: AlertTriangle,
      accent: 'text-[#b45309]',
      onClick: () => setActivePage('environment'),
    },
    {
      label: 'التوصيات المعلقة',
      value: pendingRecommendationsCount,
      suffix: 'تنتظر الاعتماد',
      icon: BrainCircuit,
      accent: 'text-[#0b4f6c]',
      onClick: () => setActivePage('analysis'),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="نظرة عامة على جاهزية المدرسة"
        subtitle="متابعة مباشرة لملفات دعم الأطفال، جاهزية المرافق، العوائق المرصودة، والتوصيات الناتجة عن محاكاة التحليل الذكي."
        actions={
          <>
            <Button variant="outline" onClick={() => setActivePage('environment')}>
              <Building2 className="w-4 h-4" />
              <span>تسجيل عائق جديد</span>
            </Button>
            <Button variant="primary" onClick={() => setActivePage('analysis')}>
              <BrainCircuit className="w-4 h-4" />
              <span>تشغيل التحليل الذكي</span>
            </Button>
          </>
        }
      />

      {/* 5 KPI Summary Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        {kpis.map((kpi) => {
          const Icon = kpi.icon;
          return (
            <button
              key={kpi.label}
              type="button"
              onClick={kpi.onClick}
              className="text-right bg-white border border-[#e1e8ec] rounded-xl p-5 hover:border-[#b7ced7] transition-colors cursor-pointer group"
            >
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-medium text-[#546d77]">{kpi.label}</span>
                <Icon className={`w-4 h-4 ${kpi.accent} shrink-0`} />
              </div>
              <div className="text-3xl font-semibold text-[#0b2a36] tabular-nums tracking-tight">
                {kpi.value}
              </div>
              <div className="text-xs text-[#6e858f] mt-1">{kpi.suffix}</div>
            </button>
          );
        })}
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Readiness by Facility Category */}
        <Panel className="p-5 lg:col-span-2 flex flex-col">
          <div className="flex items-center justify-between gap-4 mb-5">
            <div>
              <h2 className="text-base font-semibold text-[#0b2a36]">
                مستوى جاهزية المدرسة حسب نوع المرفق
              </h2>
              <p className="text-xs text-[#5e7781] mt-0.5">
                النسبة المئوية المحسوبة تلقائياً وفق العوائق المفتوحة في كل فئة
              </p>
            </div>
            <span className="text-xs font-mono tabular-nums text-[#0b4f6c] font-semibold">
              المتوسط {overallReadiness}%
            </span>
          </div>
          <div className="h-[260px] w-full" dir="ltr">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={categoryReadinessData}
                margin={{ top: 8, right: 12, left: -12, bottom: 8 }}
              >
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#eaf0f3" />
                <XAxis
                  dataKey="name"
                  tick={{ fill: '#4b636b', fontSize: 11 }}
                  axisLine={{ stroke: '#dce5e9' }}
                  tickLine={false}
                />
                <YAxis
                  domain={[0, 100]}
                  tick={{ fill: '#69808a', fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                  unit="%"
                />
                <Tooltip
                  formatter={(value: unknown) => [`${value}%`, 'نسبة الجاهزية']}
                  contentStyle={{
                    borderRadius: '8px',
                    border: '1px solid #d8e3e8',
                    fontSize: '12px',
                    direction: 'rtl',
                  }}
                />
                <Bar dataKey="readiness" radius={[6, 6, 0, 0]} maxBarSize={44}>
                  {categoryReadinessData.map((entry, index) => (
                    <Cell
                      key={entry.name}
                      fill={
                        entry.readiness >= 85
                          ? '#0e9f9a'
                          : index % 2 === 0
                            ? '#0b4f6c'
                            : '#167ca5'
                      }
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Panel>

        {/* Barrier Status Breakdown */}
        <Panel className="p-5 flex flex-col">
          <div className="mb-3">
            <h2 className="text-base font-semibold text-[#0b2a36]">توزيع حالة العوائق</h2>
            <p className="text-xs text-[#5e7781] mt-0.5">
              إجمالي {barriers.length} ملاحظات وعوائق مسجلة
            </p>
          </div>
          <div className="h-[190px] w-full" dir="ltr">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={barrierDistribution}
                  cx="50%"
                  cy="50%"
                  innerRadius={52}
                  outerRadius={78}
                  paddingAngle={3}
                  dataKey="value"
                >
                  {barrierDistribution.map((item) => (
                    <Cell key={item.name} fill={item.color} />
                  ))}
                </Pie>
                <Tooltip
                  formatter={(value: unknown, name: unknown) => [`${value} عائق`, String(name)]}
                  contentStyle={{
                    borderRadius: '8px',
                    border: '1px solid #d8e3e8',
                    fontSize: '12px',
                    direction: 'rtl',
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="mt-2 space-y-2 border-t border-[#edf2f4] pt-3">
            {barrierDistribution.map((item) => (
              <div key={item.name} className="flex items-center justify-between text-xs">
                <span className="flex items-center gap-2 text-[#36545f]">
                  <span
                    className="w-2.5 h-2.5 rounded-sm shrink-0"
                    style={{ backgroundColor: item.color }}
                  />
                  <span>{item.name}</span>
                </span>
                <span className="font-mono tabular-nums font-semibold text-[#0b2a36]">
                  {item.value}
                </span>
              </div>
            ))}
          </div>
        </Panel>
      </div>

      {/* Trend Chart + Quick Readiness Overview */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <Panel className="p-5 lg:col-span-2">
          <div className="flex items-center justify-between gap-4 mb-4">
            <div>
              <h2 className="text-base font-semibold text-[#0b2a36]">تطور جاهزية المدرسة شهرياً</h2>
              <p className="text-xs text-[#5e7781] mt-0.5">
                مؤشر تراكمي خلال آخر 6 أشهر (بيانات تجريبية متجددة للشهر الحالي)
              </p>
            </div>
          </div>
          <div className="h-[220px] w-full" dir="ltr">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={trendData} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
                <defs>
                  <linearGradient id="readinessGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#0e9f9a" stopOpacity={0.28} />
                    <stop offset="95%" stopColor="#0e9f9a" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#eaf0f3" />
                <XAxis
                  dataKey="month"
                  tick={{ fill: '#4b636b', fontSize: 11 }}
                  axisLine={{ stroke: '#dce5e9' }}
                  tickLine={false}
                />
                <YAxis
                  domain={[50, 100]}
                  tick={{ fill: '#69808a', fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                  unit="%"
                />
                <Tooltip
                  formatter={(value: unknown) => [`${value}%`, 'الجاهزية']}
                  contentStyle={{
                    borderRadius: '8px',
                    border: '1px solid #d8e3e8',
                    fontSize: '12px',
                    direction: 'rtl',
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="readiness"
                  stroke="#0e9f9a"
                  strokeWidth={2.5}
                  fill="url(#readinessGrad)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </Panel>

        <Panel className="p-5 flex flex-col">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-semibold text-[#0b2a36]">أقل المرافق جاهزية</h2>
            <button
              type="button"
              onClick={() => setActivePage('environment')}
              className="text-xs font-medium text-[#0b4f6c] hover:text-[#0e9f9a] inline-flex items-center gap-1 cursor-pointer"
            >
              <span>عرض الكل</span>
              <ArrowLeft className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="space-y-4 flex-1">
            {[...facilities]
              .sort((a, b) => getFacilityReadiness(a.id) - getFacilityReadiness(b.id))
              .slice(0, 4)
              .map((facility) => {
                const score = getFacilityReadiness(facility.id);
                const openCount = barriers.filter(
                  (b) => b.facilityId === facility.id && b.status !== 'resolved'
                ).length;
                return (
                  <div key={facility.id} className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2 text-sm">
                      <span className="font-medium text-[#0b2a36] truncate">{facility.name}</span>
                      <span className="font-mono tabular-nums text-xs font-semibold text-[#0b4f6c] shrink-0">
                        {score}%
                      </span>
                    </div>
                    <ReadinessBar value={score} />
                    <div className="text-[11px] text-[#6a818b]">
                      {FACILITY_CATEGORY_LABELS[facility.category]}
                      <span aria-hidden="true"> · </span>
                      <span>
                        {openCount === 0 ? 'لا توجد عوائق نشطة' : `${openCount} عوائق نشطة`}
                      </span>
                    </div>
                  </div>
                );
              })}
          </div>
        </Panel>
      </div>

      {/* Recent Recommendations & Alerts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <Panel className="overflow-hidden">
          <div className="px-5 py-4 border-b border-[#eaf0f3] flex items-center justify-between gap-4">
            <h2 className="text-base font-semibold text-[#0b2a36]">التوصيات الأخيرة</h2>
            <button
              type="button"
              onClick={() => setActivePage('analysis')}
              className="text-xs font-medium text-[#0b4f6c] hover:text-[#0e9f9a] inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
            >
              <span>إدارة التوصيات</span>
              <ArrowLeft className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="divide-y divide-[#edf2f4]">
            {recentRecommendations.map((rec) => {
              const student = students.find((s) => s.id === rec.studentId);
              return (
                <button
                  key={rec.id}
                  type="button"
                  onClick={() => {
                    setSelectedStudentIdForAnalysis(rec.studentId);
                    setActivePage('analysis');
                  }}
                  className="w-full text-right px-5 py-3.5 hover:bg-[#f7fafb] transition-colors flex flex-col gap-1.5 cursor-pointer"
                >
                  <div className="flex items-start justify-between gap-3">
                    <span className="text-sm font-medium text-[#0b2a36] leading-snug">
                      {rec.title}
                    </span>
                    <PriorityText priority={rec.priority} />
                  </div>
                  <div className="flex items-center flex-wrap gap-x-2 gap-y-1 text-xs text-[#647b85]">
                    <span>{student ? `${student.name} (${student.code})` : 'ملف مرتبط'}</span>
                    <span aria-hidden="true">·</span>
                    <RecommendationStatusText status={rec.status} />
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums">{rec.createdAt}</span>
                  </div>
                </button>
              );
            })}
          </div>
        </Panel>

        <Panel className="overflow-hidden">
          <div className="px-5 py-4 border-b border-[#eaf0f3] flex items-center justify-between gap-4">
            <h2 className="text-base font-semibold text-[#0b2a36]">التنبيهات والعوائق النشطة</h2>
            <button
              type="button"
              onClick={() => setActivePage('environment')}
              className="text-xs font-medium text-[#0b4f6c] hover:text-[#0e9f9a] inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
            >
              <span>متابعة المرافق</span>
              <ArrowLeft className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="divide-y divide-[#edf2f4]">
            {urgentBarriers.length === 0 ? (
              <div className="p-8 text-center text-sm text-[#5e7781]">
                جميع العوائق المسجلة تمت معالجتها بالكامل.
              </div>
            ) : (
              urgentBarriers.map((barrier) => {
                const facility = facilities.find((f) => f.id === barrier.facilityId);
                return (
                  <button
                    key={barrier.id}
                    type="button"
                    onClick={() => setActivePage('environment')}
                    className="w-full text-right px-5 py-3.5 hover:bg-[#f7fafb] transition-colors flex flex-col gap-1.5 cursor-pointer"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <span className="text-sm font-medium text-[#0b2a36] leading-snug">
                        {barrier.title}
                      </span>
                      <BarrierStatusText status={barrier.status} />
                    </div>
                    <div className="flex items-center flex-wrap gap-x-2 gap-y-1 text-xs text-[#647b85]">
                      <span>{facility?.name ?? 'مرفق مدرسي'}</span>
                      <span aria-hidden="true">·</span>
                      <span>{SUPPORT_DOMAIN_LABELS[barrier.domain]}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">{barrier.reportedDate}</span>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </Panel>
      </div>
    </div>
  );
};
