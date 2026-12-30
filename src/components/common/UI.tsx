import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  Building2,
  CheckCircle2,
  Clock,
  Info,
  X,
  XCircle,
} from 'lucide-react';
import {
  BARRIER_STATUS_LABELS,
  BarrierSeverity,
  BarrierStatus,
  PRIORITY_LABELS,
  RECOMMENDATION_STATUS_LABELS,
  RecommendationPriority,
  RecommendationStatus,
  SEVERITY_LABELS,
} from '../../types';

export const Panel: React.FC<{
  children: React.ReactNode;
  className?: string;
}> = ({ children, className = '' }) => (
  <div className={`bg-white border border-[#e1e8ec] rounded-xl ${className}`}>{children}</div>
);

export const PageHeader: React.FC<{
  title: string;
  subtitle?: string;
  actions?: React.ReactNode;
}> = ({ title, subtitle, actions }) => (
  <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-[#e1e8ec] mb-6">
    <div className="min-w-0">
      <h1 className="text-2xl font-semibold text-[#0b2a36] tracking-tight">{title}</h1>
      {subtitle && <p className="text-sm text-[#546d77] mt-1 max-w-3xl leading-relaxed">{subtitle}</p>}
    </div>
    {actions && <div className="flex items-center gap-2.5 shrink-0 flex-wrap">{actions}</div>}
  </div>
);

export const Button: React.FC<
  React.ButtonHTMLAttributes<HTMLButtonElement> & {
    variant?: 'primary' | 'secondary' | 'outline' | 'danger' | 'ghost' | 'accent';
    size?: 'sm' | 'md';
  }
> = ({ variant = 'primary', size = 'md', className = '', type = 'button', ...props }) => {
  const base =
    'inline-flex items-center justify-center gap-2 font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0e9f9a] focus-visible:ring-offset-1 disabled:opacity-50 disabled:cursor-not-allowed';
  const sizes = {
    sm: 'text-xs px-3 py-1.5 min-h-[34px]',
    md: 'text-sm px-4 py-2 min-h-[40px]',
  };
  const variants = {
    primary: 'bg-[#0b4f6c] text-white hover:bg-[#093e55]',
    accent: 'bg-[#0e9f9a] text-white hover:bg-[#0b8580]',
    secondary: 'bg-[#eff5f7] text-[#0b4f6c] hover:bg-[#e1edf2]',
    outline: 'bg-white text-[#1e3c47] border border-[#cfdde3] hover:bg-[#f4f8fa]',
    danger: 'bg-[#b91c1c] text-white hover:bg-[#991b1b]',
    ghost: 'bg-transparent text-[#4b636b] hover:bg-[#eff4f6] hover:text-[#0b2a36]',
  };
  return <button type={type} className={`${base} ${sizes[size]} ${variants[variant]} ${className}`} {...props} />;
};

/**
 * Unboxed semantic status indicators — icon + clear Arabic text label, never color alone or pill capsules.
 */
export const BarrierStatusText: React.FC<{ status: BarrierStatus }> = ({ status }) => {
  const config = {
    open: { icon: AlertCircle, color: 'text-[#b91c1c]' },
    in_progress: { icon: Clock, color: 'text-[#b45309]' },
    resolved: { icon: CheckCircle2, color: 'text-[#15803d]' },
  }[status];
  const Icon = config.icon;
  return (
    <span className={`inline-flex items-center gap-1.5 text-xs font-medium whitespace-nowrap ${config.color}`}>
      <Icon className="w-3.5 h-3.5 shrink-0" />
      <span>{BARRIER_STATUS_LABELS[status]}</span>
    </span>
  );
};

export const SeverityText: React.FC<{ severity: BarrierSeverity }> = ({ severity }) => {
  const config = {
    high: { icon: AlertTriangle, color: 'text-[#b91c1c]' },
    medium: { icon: AlertCircle, color: 'text-[#b45309]' },
    low: { icon: Info, color: 'text-[#0b4f6c]' },
  }[severity];
  const Icon = config.icon;
  return (
    <span className={`inline-flex items-center gap-1 text-xs font-medium whitespace-nowrap ${config.color}`}>
      <Icon className="w-3.5 h-3.5 shrink-0" />
      <span>{SEVERITY_LABELS[severity]}</span>
    </span>
  );
};

export const PriorityText: React.FC<{ priority: RecommendationPriority }> = ({ priority }) => {
  const config = {
    high: { icon: AlertTriangle, color: 'text-[#b91c1c]' },
    medium: { icon: Clock, color: 'text-[#b45309]' },
    low: { icon: Info, color: 'text-[#0e9f9a]' },
  }[priority];
  const Icon = config.icon;
  return (
    <span className={`inline-flex items-center gap-1.5 text-xs font-semibold whitespace-nowrap ${config.color}`}>
      <Icon className="w-3.5 h-3.5 shrink-0" />
      <span>{PRIORITY_LABELS[priority]}</span>
    </span>
  );
};

export const RecommendationStatusText: React.FC<{ status: RecommendationStatus }> = ({ status }) => {
  const config = {
    pending: { icon: Clock, color: 'text-[#b45309]' },
    approved: { icon: CheckCircle2, color: 'text-[#15803d]' },
    rejected: { icon: XCircle, color: 'text-[#b91c1c]' },
  }[status];
  const Icon = config.icon;
  return (
    <span className={`inline-flex items-center gap-1.5 text-xs font-medium whitespace-nowrap ${config.color}`}>
      <Icon className="w-3.5 h-3.5 shrink-0" />
      <span>{RECOMMENDATION_STATUS_LABELS[status]}</span>
    </span>
  );
};

export const Modal: React.FC<{
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  size?: 'md' | 'lg' | 'xl';
  children: React.ReactNode;
}> = ({ open, onClose, title, subtitle, size = 'lg', children }) => {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const widths = {
    md: 'max-w-lg',
    lg: 'max-w-2xl',
    xl: 'max-w-4xl',
  }[size];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#072c3c]/40 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <div
        className={`w-full ${widths} bg-white rounded-xl border border-[#d8e3e8] shadow-xl max-h-[90vh] flex flex-col overflow-hidden`}
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
      >
        <div className="flex items-start justify-between gap-4 px-6 py-4 border-b border-[#e6edf0] shrink-0">
          <div>
            <h2 className="text-lg font-semibold text-[#0b2a36]">{title}</h2>
            {subtitle && <p className="text-xs text-[#546d77] mt-0.5">{subtitle}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق النافذة"
            className="p-1.5 rounded-lg text-[#546d77] hover:bg-[#eff4f6] hover:text-[#0b2a36] transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        <div className="p-6 overflow-y-auto flex-1">{children}</div>
      </div>
    </div>
  );
};

export const ConfirmDialog: React.FC<{
  open: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  description: string;
  confirmLabel?: string;
}> = ({ open, onClose, onConfirm, title, description, confirmLabel = 'تأكيد الحذف' }) => (
  <Modal open={open} onClose={onClose} title={title} size="md">
    <p className="text-sm text-[#3d5761] leading-relaxed mb-6">{description}</p>
    <div className="flex items-center justify-end gap-2.5">
      <Button variant="outline" onClick={onClose}>
        إلغاء
      </Button>
      <Button
        variant="danger"
        onClick={() => {
          onConfirm();
          onClose();
        }}
      >
        {confirmLabel}
      </Button>
    </div>
  </Modal>
);

export const EmptyState: React.FC<{
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  description: string;
  action?: React.ReactNode;
}> = ({ icon: Icon, title, description, action }) => (
  <div className="flex flex-col items-center justify-center text-center py-14 px-6">
    <div className="w-12 h-12 rounded-xl bg-[#f0f6f9] text-[#0b4f6c] flex items-center justify-center mb-3.5">
      <Icon className="w-6 h-6" />
    </div>
    <h3 className="text-base font-semibold text-[#0b2a36]">{title}</h3>
    <p className="text-sm text-[#5e7781] mt-1 max-w-md">{description}</p>
    {action && <div className="mt-5">{action}</div>}
  </div>
);

/**
 * Zero-broken-image resilient component for facility photographs.
 */
export const FacilityImage: React.FC<{
  src?: string;
  alt: string;
  className?: string;
}> = ({ src, alt, className = 'w-full h-44 object-cover' }) => {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        className={`flex flex-col items-center justify-center gap-2 bg-gradient-to-br from-[#eef5f8] to-[#e1f1ef] text-[#0b4f6c] ${className}`}
      >
        <Building2 className="w-8 h-8 opacity-60" />
        <span className="text-xs font-medium text-[#4b636b] px-3 text-center truncate max-w-full">
          {alt}
        </span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
};

export const ReadinessBar: React.FC<{ value: number; className?: string }> = ({ value, className = '' }) => {
  const clamped = Math.max(0, Math.min(100, value));
  const fillColor =
    clamped >= 85 ? 'bg-[#0e9f9a]' : clamped >= 65 ? 'bg-[#0b4f6c]' : 'bg-[#b45309]';
  return (
    <div className={`h-2 w-full bg-[#e6edf0] rounded-full overflow-hidden ${className}`}>
      <div
        className={`h-full rounded-full transition-all duration-300 ${fillColor}`}
        style={{ width: `${clamped}%` }}
      />
    </div>
  );
};

export const FieldLabel: React.FC<{ children: React.ReactNode; required?: boolean }> = ({
  children,
  required,
}) => (
  <label className="block text-xs font-medium text-[#2c4a55] mb-1.5">
    {children}
    {required && <span className="text-[#b91c1c] mr-1">*</span>}
  </label>
);

export const inputClassName =
  'w-full rounded-lg border border-[#cfdde3] bg-white px-3 py-2 text-sm text-[#0f242b] placeholder:text-[#849aa3] focus:border-[#0e9f9a] focus:outline-none focus:ring-2 focus:ring-[#0e9f9a]/20 transition-colors';
