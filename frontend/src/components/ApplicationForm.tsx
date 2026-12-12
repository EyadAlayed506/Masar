import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import { ApiError } from "../api";
import { usePrefs } from "../i18n";
import {
  EMPLOYMENT_TYPES, STATUSES, WORK_MODES,
  type Application, type ApplicationInput, type EmploymentType, type Status, type WorkMode,
} from "../types";

interface Props {
  /** Present when editing; absent when creating. */
  initial?: Application;
  onSubmit: (values: ApplicationInput) => Promise<void>;
  onCancel: () => void;
}

const toDateInput = (iso: string | null) => (iso ? iso.slice(0, 10) : "");
const fromDateInput = (d: string) => (d ? `${d}T00:00:00Z` : null);

export default function ApplicationForm({ initial, onSubmit, onCancel }: Props) {
  const { t } = usePrefs();
  const uid = useId();
  const firstField = useRef<HTMLInputElement>(null);
  const [company, setCompany] = useState(initial?.company_name ?? "");
  const [position, setPosition] = useState(initial?.position ?? "");
  const [status, setStatus] = useState<Status>(initial?.status ?? "applied");
  const [employmentType, setEmploymentType] = useState<EmploymentType | "">(initial?.employment_type ?? "");
  const [workMode, setWorkMode] = useState<WorkMode | "">(initial?.work_mode ?? "");
  const [appliedAt, setAppliedAt] = useState(toDateInput(initial?.applied_at ?? null));
  const [touched, setTouched] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => { firstField.current?.focus(); }, []);

  const companyMissing = company.trim() === "";
  const positionMissing = position.trim() === "";

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setTouched(true);
    if (companyMissing || positionMissing) {
      (companyMissing ? document.getElementById(`${uid}-company`) : document.getElementById(`${uid}-position`))?.focus();
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await onSubmit({
        company_name: company.trim(),
        position: position.trim(),
        status,
        employment_type: employmentType || null,
        work_mode: workMode || null,
        applied_at: fromDateInput(appliedAt),
      });
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) return; // signed out by App
      setError(err instanceof ApiError && err.status === 0 ? t.networkError : String((err as Error).message));
      setBusy(false);
    }
  }

  const fieldError = (missing: boolean, id: string) =>
    touched && missing ? <p id={id} className="field-error">{t.required}</p> : null;

  return (
    <form
      className="app-form"
      onSubmit={handleSubmit}
      onKeyDown={(e) => { if (e.key === "Escape") { e.stopPropagation(); onCancel(); } }}
      noValidate
    >
      <div className="form-grid">
        <div className="field">
          <label htmlFor={`${uid}-company`}>{t.company}</label>
          <input ref={firstField} id={`${uid}-company`} className="input" dir="auto" maxLength={200} required
            aria-invalid={touched && companyMissing} aria-describedby={touched && companyMissing ? `${uid}-company-err` : undefined}
            value={company} onChange={(e) => setCompany(e.target.value)} />
          {fieldError(companyMissing, `${uid}-company-err`)}
        </div>
        <div className="field">
          <label htmlFor={`${uid}-position`}>{t.position}</label>
          <input id={`${uid}-position`} className="input" dir="auto" maxLength={200} required
            aria-invalid={touched && positionMissing} aria-describedby={touched && positionMissing ? `${uid}-position-err` : undefined}
            value={position} onChange={(e) => setPosition(e.target.value)} />
          {fieldError(positionMissing, `${uid}-position-err`)}
        </div>
        <div className="field">
          <label htmlFor={`${uid}-status`}>{t.status}</label>
          <select id={`${uid}-status`} className="input" value={status} onChange={(e) => setStatus(e.target.value as Status)}>
            {STATUSES.map((s) => <option key={s} value={s}>{t.statuses[s]}</option>)}
          </select>
        </div>
        <div className="field">
          <label htmlFor={`${uid}-applied`}>{t.appliedOn}</label>
          <input id={`${uid}-applied`} className="input" type="date" value={appliedAt} onChange={(e) => setAppliedAt(e.target.value)} />
        </div>
        <div className="field">
          <label htmlFor={`${uid}-type`}>{t.employmentType}</label>
          <select id={`${uid}-type`} className="input" value={employmentType} onChange={(e) => setEmploymentType(e.target.value as EmploymentType | "")}>
            <option value="">{t.notSet}</option>
            {EMPLOYMENT_TYPES.map((v) => <option key={v} value={v}>{t.employmentTypes[v]}</option>)}
          </select>
        </div>
        <div className="field">
          <label htmlFor={`${uid}-mode`}>{t.workMode}</label>
          <select id={`${uid}-mode`} className="input" value={workMode} onChange={(e) => setWorkMode(e.target.value as WorkMode | "")}>
            <option value="">{t.notSet}</option>
            {WORK_MODES.map((v) => <option key={v} value={v}>{t.workModes[v]}</option>)}
          </select>
        </div>
      </div>
      {error && <p className="form-error" role="alert">{error}</p>}
      <div className="form-actions">
        <button className="btn btn-primary" type="submit" disabled={busy}>
          {busy ? t.saving : initial ? t.saveChanges : t.addApplication}
        </button>
        <button className="btn btn-secondary" type="button" onClick={onCancel}>{t.cancel}</button>
      </div>
    </form>
  );
}

/** Only the fields that changed, so PATCH never sends an empty or redundant body. */
export function diffInput(before: Application, after: ApplicationInput): Partial<ApplicationInput> {
  const patch: Partial<ApplicationInput> = {};
  if (after.company_name !== before.company_name) patch.company_name = after.company_name;
  if (after.position !== before.position) patch.position = after.position;
  if (after.status !== before.status) patch.status = after.status;
  if (after.employment_type !== before.employment_type) patch.employment_type = after.employment_type;
  if (after.work_mode !== before.work_mode) patch.work_mode = after.work_mode;
  if (toDateInput(after.applied_at) !== toDateInput(before.applied_at)) patch.applied_at = after.applied_at;
  return patch;
}
