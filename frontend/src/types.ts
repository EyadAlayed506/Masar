// Mirrors src/applications/enums.py and schemas.py in the backend.

export const STATUSES = ["applied", "assessment", "interview", "offer", "rejected", "withdrawn"] as const;
export type Status = (typeof STATUSES)[number];

export const EMPLOYMENT_TYPES = ["internship", "full_time", "part_time", "coop"] as const;
export type EmploymentType = (typeof EMPLOYMENT_TYPES)[number];

export const WORK_MODES = ["on_site", "remote", "hybrid"] as const;
export type WorkMode = (typeof WORK_MODES)[number];

/** ApplicationRead */
export interface Application {
  id: number;
  company_name: string;
  position: string;
  employment_type: EmploymentType | null;
  work_mode: WorkMode | null;
  status: Status;
  applied_at: string | null;
  status_updated_at: string;
}

/** ApplicationCreate (PATCH sends a partial of this) */
export interface ApplicationInput {
  company_name: string;
  position: string;
  employment_type: EmploymentType | null;
  work_mode: WorkMode | null;
  status: Status;
  applied_at: string | null;
}

/** Same order as GET /applications/: newest status change first, then newest id. */
export function byNewestChange(a: Application, b: Application): number {
  const t = Date.parse(b.status_updated_at) - Date.parse(a.status_updated_at);
  return t !== 0 ? t : b.id - a.id;
}
