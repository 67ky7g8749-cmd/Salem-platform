import React, { useState } from 'react';
import {
  BarChart3,
  BrainCircuit,
  Building2,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Info,
  LayoutDashboard,
  Menu,
  MessageSquareText,
  Settings,
  ShieldCheck,
  Users,
  X,
} from 'lucide-react';
import { useSalem } from '../../context/SalemContext';
import { NavigationPage, ROLE_LABELS, UserRole } from '../../types';

const NAV_ITEMS: Array<{
  id: NavigationPage;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'dashboard', label: 'لوحة التحكم', icon: LayoutDashboard },
  { id: 'students', label: 'ملفات الأطفال', icon: Users },
  { id: 'environment', label: 'البيئة المدرسية', icon: Building2 },
  { id: 'analysis', label: 'التحليل الذكي', icon: BrainCircuit },
  { id: 'learning', label: 'التعلم والتواصل', icon: MessageSquareText },
  { id: 'reports', label: 'التقارير', icon: BarChart3 },
  { id: 'settings', label: 'الإعدادات', icon: Settings },
];

export const SalemLogo: React.FC<{ collapsed?: boolean }> = ({ collapsed = false }) => (
  <div className="flex items-center gap-3 min-w-0">
    <svg
      width="36"
      height="36"
      viewBox="0 0 36 36"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="shrink-0"
      aria-hidden="true"
    >
      <rect width="36" height="36" rx="9" fill="#0B4F6C" />
      <path
        d="M9 24.5C12.2 21.3 15.1 19.7 18.2 19.7C21.3 19.7 23.6 21.5 27 24.5"
        stroke="#14B8A6"
        strokeWidth="2.6"
        strokeLinecap="round"
      />
      <path
        d="M12.5 14.5C12.5 11.4624 14.9624 9 18 9C21.0376 9 23.5 11.4624 23.5 14.5C23.5 16.4 22.5 17.6 20.6 17.6H15.4C13.5 17.6 12.5 16.4 12.5 14.5Z"
        stroke="#FFFFFF"
        strokeWidth="2.1"
      />
      <circle cx="18" cy="14.2" r="2" fill="#14B8A6" />
    </svg>
    {!collapsed && (
      <div className="min-w-0 leading-tight">
        <div className="flex items-baseline gap-1.5 whitespace-nowrap">
          <span className="text-base font-bold tracking-tight text-white">SALEM</span>
          <span className="text-sm font-medium text-[#7ddcd4]">سالم</span>
        </div>
        <p className="text-[11px] text-[#a7c8d6] truncate">جاهزية البيئة المدرسية</p>
      </div>
    )}
  </div>
);

export const AppShell: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const {
    activePage,
    setActivePage,
    currentRole,
    setCurrentRole,
    pendingRecommendationsCount,
    openBarriersCount,
    toasts,
    dismissToast,
  } = useSalem();

  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  const activeNav = NAV_ITEMS.find((n) => n.id === activePage) ?? NAV_ITEMS[0];

  const handleNavigate = (page: NavigationPage) => {
    setActivePage(page);
    setMobileOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen flex bg-[#f4f7f8] text-[#0f242b]">
      {/* Mobile backdrop */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-[#072c3c]/45 lg:hidden"
          onClick={() => setMobileOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* Sidebar (RTL: anchored right) */}
      <aside
        className={`fixed top-0 bottom-0 right-0 z-50 lg:sticky lg:top-0 lg:h-screen flex flex-col bg-[#08384c] text-white border-l border-[#0b4a63] transition-transform duration-200 lg:transition-none shrink-0 ${
          collapsed ? 'lg:w-[78px]' : 'lg:w-[252px]'
        } w-[264px] ${mobileOpen ? 'translate-x-0' : 'translate-x-full lg:translate-x-0'}`}
      >
        {/* Brand header */}
        <div className="h-16 px-4 flex items-center justify-between border-b border-white/10 shrink-0">
          <button
            type="button"
            onClick={() => handleNavigate('dashboard')}
            className="text-right cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#14b8a6] rounded-lg"
          >
            <SalemLogo collapsed={collapsed} />
          </button>
          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            className="lg:hidden p-1.5 rounded-lg text-[#b7d3de] hover:text-white hover:bg-white/10 cursor-pointer"
            aria-label="إغلاق القائمة"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Navigation links */}
        <nav className="flex-1 py-4 px-2.5 space-y-1 overflow-y-auto" aria-label="التنقل الرئيسي">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activePage === item.id;
            const countHint =
              item.id === 'analysis' && pendingRecommendationsCount > 0
                ? pendingRecommendationsCount
                : item.id === 'environment' && openBarriersCount > 0
                  ? openBarriersCount
                  : null;

            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNavigate(item.id)}
                title={collapsed ? item.label : undefined}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  isActive
                    ? 'bg-[#0e9f9a] text-white'
                    : 'text-[#cfe3eb] hover:bg-white/10 hover:text-white'
                } ${collapsed ? 'justify-center' : 'justify-between'}`}
              >
                <span className="flex items-center gap-3 min-w-0">
                  <Icon className="w-[18px] h-[18px] shrink-0" />
                  {!collapsed && <span className="truncate">{item.label}</span>}
                </span>
                {!collapsed && countHint !== null && (
                  <span
                    className={`text-xs font-mono tabular-nums ${
                      isActive ? 'text-white/90' : 'text-[#89d6cf]'
                    }`}
                  >
                    {countHint}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Footer collapse toggle */}
        <div className="p-3 border-t border-white/10 shrink-0 hidden lg:block">
          <button
            type="button"
            onClick={() => setCollapsed((c) => !c)}
            className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium text-[#b5d2dd] hover:text-white hover:bg-white/10 transition-colors cursor-pointer ${
              collapsed ? 'justify-center' : ''
            }`}
            aria-label={collapsed ? 'توسيع القائمة الجانبية' : 'طي القائمة الجانبية'}
          >
            {collapsed ? (
              <ChevronLeft className="w-4 h-4 shrink-0" />
            ) : (
              <>
                <ChevronRight className="w-4 h-4 shrink-0" />
                <span>طي القائمة الجانبية</span>
              </>
            )}
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Bar */}
        <header className="sticky top-0 z-30 h-16 bg-white border-b border-[#e1e8ec] px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="lg:hidden p-2 rounded-lg text-[#36545f] hover:bg-[#eff4f6] cursor-pointer"
              aria-label="فتح القائمة الجانبية"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 text-sm min-w-0">
              <span className="text-[#69808a] hidden sm:inline whitespace-nowrap">سالم</span>
              <span className="text-[#b8c7ce] hidden sm:inline" aria-hidden="true">
                /
              </span>
              <span className="font-semibold text-[#0b2a36] truncate whitespace-nowrap">
                {activeNav.label}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <label className="flex items-center gap-2 text-xs text-[#4b636b] whitespace-nowrap">
              <ShieldCheck className="w-4 h-4 text-[#0e9f9a] shrink-0 hidden sm:block" />
              <span className="hidden md:inline">الدور النشط:</span>
              <select
                value={currentRole}
                onChange={(e) => setCurrentRole(e.target.value as UserRole)}
                aria-label="تغيير الدور النشط لتجربة الصلاحيات"
                className="rounded-lg border border-[#d1dfe5] bg-[#f7fafb] px-2.5 py-1.5 text-xs font-medium text-[#0b394d] focus:border-[#0e9f9a] focus:outline-none cursor-pointer"
              >
                {(['principal', 'accessibility_officer', 'teacher'] as UserRole[]).map((role) => (
                  <option key={role} value={role}>
                    {ROLE_LABELS[role]}
                  </option>
                ))}
              </select>
            </label>
          </div>
        </header>

        {/* Scrollable page body */}
        <main className="flex-1 w-full max-w-[1380px] mx-auto px-4 sm:px-6 lg:px-8 py-6">
          {children}
        </main>
      </div>

      {/* Toast Notifications */}
      <div className="fixed bottom-4 left-4 z-50 flex flex-col gap-2 max-w-sm w-[calc(100vw-2rem)] pointer-events-none no-print">
        {toasts.map((toast) => (
          <div
            key={toast.id}
            className="pointer-events-auto flex items-center justify-between gap-3 bg-[#08384c] text-white px-4 py-3 rounded-lg shadow-lg border border-[#0f526d] text-xs font-medium"
          >
            <div className="flex items-center gap-2.5 min-w-0">
              {toast.type === 'success' ? (
                <CheckCircle2 className="w-4 h-4 text-[#14b8a6] shrink-0" />
              ) : (
                <Info className="w-4 h-4 text-[#7dd3fc] shrink-0" />
              )}
              <span className="leading-relaxed">{toast.message}</span>
            </div>
            <button
              type="button"
              onClick={() => dismissToast(toast.id)}
              className="text-white/70 hover:text-white cursor-pointer shrink-0"
              aria-label="إغلاق الإشعار"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
};
