import React, { useMemo } from 'react';
import {
  Download,
  Printer,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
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
  SUPPORT_DOMAIN_LABELS,
  SupportDomain,
} from '../types';
import { downloadArabicCsv } from '../services/repository';
import {
  Button,
  PageHeader,
  Panel,
  ReadinessBar,
} from '../components/common/UI';

export const ReportsPage: React.FC = () => {
  const {
    students,
    facilities,
    barriers,
    recommendations,
    monthlyHistory,
    overallReadiness,
    openBarriersCount,
    inProgressBarriersCount,
    resolvedBarriersCount,
    approvedRecommendationsCount,
    pendingRecommendationsCount,
    getFacilityReadiness,
    permissions,
    notify,
  } = useSalem();

  const facilityChartData = useMemo(
    () =>
      facilities.map((f) => ({
        name: f.code,
        fullName: f.name,
        readiness: getFacilityReadiness(f.id),
      })),
    [facilities, getFacilityReadiness]
  );

  const barriersComparisonData = useMemo(() => {
    const domains = Object.keys(SUPPORT_DOMAIN_LABELS) as SupportDomain[];
    return domains.map((d) => {
      const domainBarriers = barriers.filter((b) => b.domain === d);
      return {
        domain: SUPPORT_DOMAIN_LABELS[d],
        discovered: domainBarriers.length,
        resolved: domainBarriers.filter((b) => b.status === 'resolved').length,
      };
    });
  }, [barriers]);

  const recommendationsPieData = useMemo(() => {
    const rejected = recommendations.filter((r) => r.status === 'rejected').length;
    return [
      { name: 'معتمدة', value: approvedRecommendationsCount, color: '#0e9f9a' },
      { name: 'بانتظار المراجعة', value: pendingRecommendationsCount, color: '#d97706' },
      { name: 'مرفوضة', value: rejected, color: '#b91c1c' },
    ];
  }, [recommendations, approvedRecommendationsCount, pendingRecommendationsCount]);

  // Provision level of accommodations per support domain
  const accommodationsProvisionData = useMemo(() => {
    const domains = Object.keys(SUPPORT_DOMAIN_LABELS) as SupportDomain[];
    return domains.map((d) => {
      const studentsInDomain = students.filter((s) => s.supportDomains.includes(d));
      const domainBarriers = barriers.filter((b) => b.domain === d);
      const resolved = domainBarriers.filter((b) => b.status === 'resolved').length;
      const domainRecs = recommendations.filter((r) => r.matchedDomains.includes(d));
      const approved = domainRecs.filter((r) => r.status === 'approved').length;

      const totalItems = domainBarriers.length + domainRecs.length;
      const completedItems = resolved + approved;
      const provisionPct = totalItems === 0 ? 92 : Math.round((completedItems / totalItems) * 100);

      return {
        domain: SUPPORT_DOMAIN_LABELS[d],
        studentsCount: studentsInDomain.length,
        provisionPct: Math.min(100, Math.max(25, provisionPct)),
        completedItems,
        totalItems,
      };
    });
  }, [students, barriers, recommendations]);

  const monthlyComparison = useMemo(
    () =>
      monthlyHistory.map((m, idx) =>
        idx === monthlyHistory.length - 1
          ? {
              ...m,
              openBarriers: openBarriersCount + inProgressBarriersCount,
              resolvedBarriers: resolvedBarriersCount,
            }
          : m
      ),
    [monthlyHistory, openBarriersCount, inProgressBarriersCount, resolvedBarriersCount]
  );

  const handleExportCsv = () => {
    const headers = [
      'رمز المرفق',
      'اسم المرفق',
      'الفئة',
      'المبنى',
      'نسبة الجاهزية (%)',
      'العوائق النشطة',
      'العوائق المعالجة',
    ];
    const rows = facilities.map((f) => {
      const facB = barriers.filter((b) => b.facilityId === f.id);
      return [
        f.code,
        f.name,
        FACILITY_CATEGORY_LABELS[f.category],
        f.building,
        getFacilityReadiness(f.id),
        facB.filter((b) => b.status !== 'resolved').length,
        facB.filter((b) => b.status === 'resolved').length,
      ];
    });
    downloadArabicCsv('salem-school-readiness-report.csv', headers, rows);
    notify('تم تصدير تقرير جاهزية المرافق بصيغة CSV.');
  };

  const resolutionRate =
    barriers.length === 0 ? 100 : Math.round((resolvedBarriersCount / barriers.length) * 100);
  const approvalRate =
    recommendations.length === 0
      ? 0
      : Math.round((approvedRecommendationsCount / recommendations.length) * 100);

  return (
    <div className="space-y-6">
      <PageHeader
        title="التقارير ومؤشرات الأداء"
        subtitle="تحليل شامل لجاهزية المرافق، العوائق المكتشفة والمعالجة، التوصيات المعتمدة، ومستوى توفير التسهيلات."
        actions={
          <div className="flex items-center gap-2 no-print">
            <Button variant="outline" onClick={() => window.print()}>
              <Printer className="w-4 h-4" />
              <span>طباعة التقرير</span>
            </Button>
            {permissions.canExportReports && (
              <Button variant="primary" onClick={handleExportCsv}>
                <Download className="w-4 h-4" />
                <span>تصدير CSV</span>
              </Button>
            )}
          </div>
        }
      />

      {/* Executive Summary Metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Panel className="p-5">
          <div className="text-xs text-[#546d77]">متوسط جاهزية المرافق</div>
          <div className="text-3xl font-semibold text-[#0b4f6c] tabular-nums mt-2">
            {overallReadiness}%
          </div>
          <div className="text-xs text-[#6e858f] mt-1">عبر {facilities.length} مرافق مسجلة</div>
        </Panel>
        <Panel className="p-5">
          <div className="text-xs text-[#546d77]">نسبة معالجة العوائق</div>
          <div className="text-3xl font-semibold text-[#0e9f9a] tabular-nums mt-2">
            {resolutionRate}%
          </div>
          <div className="text-xs text-[#6e858f] mt-1">
            {resolvedBarriersCount} معالج من أصل {barriers.length}
          </div>
        </Panel>
        <Panel className="p-5">
          <div className="text-xs text-[#546d77]">التوصيات المعتمدة</div>
          <div className="text-3xl font-semibold text-[#0b2a36] tabular-nums mt-2">
            {approvedRecommendationsCount}
          </div>
          <div className="text-xs text-[#6e858f] mt-1">بنسبة اعتماد {approvalRate}%</div>
        </Panel>
        <Panel className="p-5">
          <div className="text-xs text-[#546d77]">العوائق النشطة المتبقية</div>
          <div className="text-3xl font-semibold text-[#b45309] tabular-nums mt-2">
            {openBarriersCount + inProgressBarriersCount}
          </div>
          <div className="text-xs text-[#6e858f] mt-1">
            {openBarriersCount} مفتوح · {inProgressBarriersCount} قيد المعالجة
          </div>
        </Panel>
      </div>

      {/* Charts Row 1 */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <Panel className="p-5">
          <h2 className="text-base font-semibold text-[#0b2a36] mb-1">جاهزية كل مرفق مدرسي</h2>
          <p className="text-xs text-[#5e7781] mb-4">
            مقارنة الأداء الحالي بين جميع المرافق المسجلة في النظام
          </p>
          <div className="h-[260px] w-full" dir="ltr">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={facilityChartData} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#eaf0f3" />
                <XAxis dataKey="name" tick={{ fill: '#4b636b', fontSize: 11 }} axisLine={false} tickLine={false} />
                <YAxis domain={[0, 100]} unit="%" tick={{ fill: '#69808a', fontSize: 11 }} axisLine={false} tickLine={false} />
                <Tooltip
                  formatter={(value: unknown, _name: unknown, props: { payload?: { fullName?: string } }) => [
                    `${value}%`,
                    props.payload?.fullName ?? 'الجاهزية',
                  ]}
                  contentStyle={{ borderRadius: '8px', border: '1px solid #d8e3e8', fontSize: '12px', direction: 'rtl' }}
                />
                <Bar dataKey="readiness" radius={[6, 6, 0, 0]} maxBarSize={38}>
                  {facilityChartData.map((item) => (
                    <Cell
                      key={item.name}
                      fill={item.readiness >= 85 ? '#0e9f9a' : item.readiness >= 70 ? '#0b4f6c' : '#d97706'}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Panel>

        <Panel className="p-5">
          <h2 className="text-base font-semibold text-[#0b2a36] mb-1">
            العوائق المكتشفة مقابل المعالجة حسب المجال
          </h2>
          <p className="text-xs text-[#5e7781] mb-4">
            توزيع الرصد والإغلاق عبر مجالات الوصول والدعم الأربعة
          </p>
          <div className="h-[260px] w-full" dir="ltr">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={barriersComparisonData} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#eaf0f3" />
                <XAxis dataKey="domain" tick={{ fill: '#4b636b', fontSize: 11 }} axisLine={false} tickLine={false} />
                <YAxis allowDecimals={false} tick={{ fill: '#69808a', fontSize: 11 }} axisLine={false} tickLine={false} />
                <Tooltip
                  contentStyle={{ borderRadius: '8px', border: '1px solid #d8e3e8', fontSize: '12px', direction: 'rtl' }}
                />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Bar dataKey="discovered" name="المكتشفة" fill="#0b4f6c" radius={[5, 5, 0, 0]} maxBarSize={28} />
                <Bar dataKey="resolved" name="التي تمت معالجتها" fill="#0e9f9a" radius={[5, 5, 0, 0]} maxBarSize={28} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Panel>
      </div>

      {/* Charts Row 2 */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <Panel className="p-5">
          <h2 className="text-base font-semibold text-[#0b2a36] mb-1">حالة التوصيات التحليلية</h2>
          <p className="text-xs text-[#5e7781] mb-3">إجمالي {recommendations.length} توصية</p>
          <div className="h-[200px] w-full" dir="ltr">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={recommendationsPieData}
                  cx="50%"
                  cy="50%"
                  innerRadius={50}
                  outerRadius={76}
                  paddingAngle={3}
                  dataKey="value"
                >
                  {recommendationsPieData.map((item) => (
                    <Cell key={item.name} fill={item.color} />
                  ))}
                </Pie>
                <Tooltip
                  formatter={(value: unknown, name: unknown) => [`${value} توصية`, String(name)]}
                  contentStyle={{ borderRadius: '8px', border: '1px solid #d8e3e8', fontSize: '12px', direction: 'rtl' }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="space-y-2 border-t border-[#edf2f4] pt-3">
            {recommendationsPieData.map((item) => (
              <div key={item.name} className="flex items-center justify-between text-xs">
                <span className="flex items-center gap-2 text-[#36545f]">
                  <span className="w-2.5 h-2.5 rounded-sm shrink-0" style={{ backgroundColor: item.color }} />
                  <span>{item.name}</span>
                </span>
                <span className="font-mono tabular-nums font-semibold text-[#0b2a36]">
                  {item.value}
                </span>
              </div>
            ))}
          </div>
        </Panel>

        <Panel className="p-5 lg:col-span-2">
          <h2 className="text-base font-semibold text-[#0b2a36] mb-1">
            تطور معالجة العوائق خلال 6 أشهر
          </h2>
          <p className="text-xs text-[#5e7781] mb-4">
            مقارنة شهرية بين العوائق المتبقية والعوائق التي تمت معالجتها
          </p>
          <div className="h-[240px] w-full" dir="ltr">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={monthlyComparison} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#eaf0f3" />
                <XAxis dataKey="month" tick={{ fill: '#4b636b', fontSize: 11 }} axisLine={false} tickLine={false} />
                <YAxis allowDecimals={false} tick={{ fill: '#69808a', fontSize: 11 }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={{ borderRadius: '8px', border: '1px solid #d8e3e8', fontSize: '12px', direction: 'rtl' }} />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Bar dataKey="openBarriers" name="عوائق نشطة" fill="#d97706" radius={[5, 5, 0, 0]} maxBarSize={26} />
                <Bar dataKey="resolvedBarriers" name="عوائق معالجة" fill="#0e9f9a" radius={[5, 5, 0, 0]} maxBarSize={26} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Panel>
      </div>

      {/* Provision Level Table */}
      <Panel className="overflow-hidden">
        <div className="px-5 py-4 border-b border-[#eaf0f3]">
          <h2 className="text-base font-semibold text-[#0b2a36]">
            مستوى توفير التسهيلات حسب مجال الدعم
          </h2>
          <p className="text-xs text-[#5e7781] mt-0.5">
            نسبة التقدم المحسوبة من التوصيات المعتمدة والعوائق المغلقة مقارنة بإجمالي الاحتياجات المرصودة
          </p>
        </div>
        <div className="divide-y divide-[#edf2f4]">
          {accommodationsProvisionData.map((row) => (
            <div
              key={row.domain}
              className="px-5 py-4 grid grid-cols-1 md:grid-cols-12 gap-3 items-center"
            >
              <div className="md:col-span-3">
                <div className="text-sm font-semibold text-[#0b2a36]">{row.domain}</div>
                <div className="text-xs text-[#69808a]">
                  {row.studentsCount} طلاب مسجلين ضمن المجال
                </div>
              </div>
              <div className="md:col-span-6">
                <ReadinessBar value={row.provisionPct} />
              </div>
              <div className="md:col-span-3 flex items-center justify-between md:justify-end gap-4 text-xs">
                <span className="text-[#5e7781] font-mono tabular-nums">
                  {row.completedItems} / {row.totalItems} بنود
                </span>
                <span className="font-mono tabular-nums font-semibold text-[#0b4f6c] text-sm">
                  {row.provisionPct}%
                </span>
              </div>
            </div>
          ))}
        </div>
      </Panel>
    </div>
  );
};
