import { INITIAL_SALEM_DATA } from '../data/mockData';
import { SalemDatabaseState } from '../types';

const STORAGE_KEY = 'salem_platform_state_v1';

/**
 * Data Repository Layer — Currently backed by localStorage for zero-config demo mode.
 * Designed so each entity can be swapped to Supabase JS Client calls
 * (e.g., supabase.from('students').select('*')) without changing UI components.
 */
export interface ISalemRepository {
  loadState(): SalemDatabaseState;
  saveState(state: SalemDatabaseState): void;
  resetState(): SalemDatabaseState;
}

class LocalStorageSalemRepository implements ISalemRepository {
  loadState(): SalemDatabaseState {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) return structuredClone(INITIAL_SALEM_DATA);
      const parsed = JSON.parse(raw) as Partial<SalemDatabaseState>;
      // Merge with defaults to ensure schema resilience
      return {
        students: Array.isArray(parsed.students) ? parsed.students : INITIAL_SALEM_DATA.students,
        facilities: Array.isArray(parsed.facilities) ? parsed.facilities : INITIAL_SALEM_DATA.facilities,
        barriers: Array.isArray(parsed.barriers) ? parsed.barriers : INITIAL_SALEM_DATA.barriers,
        recommendations: Array.isArray(parsed.recommendations)
          ? parsed.recommendations
          : INITIAL_SALEM_DATA.recommendations,
        activities: Array.isArray(parsed.activities) ? parsed.activities : INITIAL_SALEM_DATA.activities,
        users: Array.isArray(parsed.users) ? parsed.users : INITIAL_SALEM_DATA.users,
        currentRole: parsed.currentRole || INITIAL_SALEM_DATA.currentRole,
        monthlyHistory: Array.isArray(parsed.monthlyHistory)
          ? parsed.monthlyHistory
          : INITIAL_SALEM_DATA.monthlyHistory,
      };
    } catch {
      return structuredClone(INITIAL_SALEM_DATA);
    }
  }

  saveState(state: SalemDatabaseState): void {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore quota errors gracefully in demo mode (e.g., very large uploaded images)
    }
  }

  resetState(): SalemDatabaseState {
    const fresh = structuredClone(INITIAL_SALEM_DATA);
    this.saveState(fresh);
    return fresh;
  }
}

export const salemRepository: ISalemRepository = new LocalStorageSalemRepository();

/**
 * Planned Supabase PostgreSQL schema reference (for future integration).
 */
export const SUPABASE_SCHEMA_PREVIEW = `-- جداول قاعدة البيانات المقترحة للربط المستقبلي مع Supabase
create table facilities (
  id uuid primary key default gen_random_uuid(),
  code text unique not null,
  name text not null,
  category text not null,
  building text not null,
  floor text not null,
  image_url text,
  base_readiness_score integer default 90,
  features text[] default '{}',
  last_inspected_at date default current_date
);

create table students (
  id uuid primary key default gen_random_uuid(),
  code text unique not null,
  display_name text not null,
  grade text not null,
  classroom_id uuid references facilities(id),
  mobility_needs text,
  communication_needs text,
  sensory_needs text,
  learning_needs text,
  required_accommodations text[] default '{}',
  support_domains text[] default '{}',
  updated_at timestamptz default now()
);

create table barriers (
  id uuid primary key default gen_random_uuid(),
  facility_id uuid references facilities(id) on delete cascade,
  title text not null,
  location text not null,
  domain text not null,
  severity text check (severity in ('high','medium','low')),
  status text check (status in ('open','in_progress','resolved')),
  reported_date date default current_date,
  resolved_date date
);

create table recommendations (
  id uuid primary key default gen_random_uuid(),
  student_id uuid references students(id) on delete cascade,
  facility_ids uuid[] default '{}',
  barrier_ids uuid[] default '{}',
  title text not null,
  priority text not null,
  status text default 'pending',
  suggested_accommodations text[] default '{}',
  rationale text not null,
  reviewed_by text,
  reviewed_at timestamptz
);`;

/**
 * Exports a UTF-8 BOM CSV file so Microsoft Excel renders Arabic text accurately.
 */
export function downloadArabicCsv(filename: string, headers: string[], rows: (string | number)[][]): void {
  const escapeCell = (cell: string | number) => {
    const str = String(cell ?? '').replace(/"/g, '""');
    return `"${str}"`;
  };
  const csvContent = [headers.map(escapeCell).join(','), ...rows.map((r) => r.map(escapeCell).join(','))].join('\n');
  const blob = new Blob(['\uFEFF' + csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
