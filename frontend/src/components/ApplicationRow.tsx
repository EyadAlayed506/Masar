import { useState } from "react";
import { hasArabic, usePrefs } from "../i18n";
import type { Application, ApplicationInput } from "../types";
import ApplicationForm from "./ApplicationForm";
import { ChevronDown } from "./Icons";

interface Props {
  app: Application;
  expanded: boolean;
  highlighted: boolean;
  onToggle: () => void;
  onSave: (values: ApplicationInput) => Promise<void>;
  onDelete: () => Promise<void>;
}

type Mode = "view" | "edit" | "confirmDelete";

export function Name({ text }: { text: string }) {
  return <bdi lang={hasArabic(text) ? "ar" : undefined}>{text}</bdi>;
}

export default function ApplicationRow({ app, expanded, highlighted, onToggle, onSave, onDelete }: Props) {
  const { t, formatDate } = usePrefs();
  const [mode, setMode] = useState<Mode>("view");
  const [deleting, setDeleting] = useState(false);
  const detailId = `app-${app.id}-detail`;

  const toggle = () => {
    setMode("view");
    onToggle();
  };

  return (
    <li className={`arow-item${expanded ? " is-open" : ""}${highlighted ? " is-new" : ""}`} data-id={app.id}>
      <div className="arow" onClick={(e) => { if (!(e.target as HTMLElement).closest("button")) toggle(); }}>
        <span className="arow-name">
          <button className="icon-btn expand" type="button" aria-expanded={expanded} aria-controls={detailId}
            aria-label={t.details(app.company_name)} onClick={toggle}>
            <ChevronDown />
          </button>
          <span className="company"><Name text={app.company_name} /></span>
          <span className="role"><Name text={app.position} /></span>
        </span>
        <span><span className="chip" data-status={app.status}>{t.statuses[app.status]}</span></span>
        <span className="arow-date num">
          <span className="visually-hidden">{t.colChanged} </span>
          <time dateTime={app.status_updated_at}>{formatDate(app.status_updated_at)}</time>
        </span>
      </div>

      {expanded && (
        <div className="arow-detail" id={detailId}>
          {mode === "edit" ? (
            <ApplicationForm
              initial={app}
              onCancel={() => setMode("view")}
              onSubmit={async (values) => { await onSave(values); setMode("view"); }}
            />
          ) : (
            <>
              <dl className="facts">
                <div><dt>{t.employmentType}</dt><dd>{app.employment_type ? t.employmentTypes[app.employment_type] : <span className="muted">{t.notSet}</span>}</dd></div>
                <div><dt>{t.workMode}</dt><dd>{app.work_mode ? t.workModes[app.work_mode] : <span className="muted">{t.notSet}</span>}</dd></div>
                <div><dt>{t.appliedOn}</dt><dd className="num">{app.applied_at ? formatDate(app.applied_at) : <span className="muted">{t.notSet}</span>}</dd></div>
                <div><dt>{t.statusChanged}</dt><dd className="num">{formatDate(app.status_updated_at)}</dd></div>
              </dl>
              {mode === "confirmDelete" ? (
                <div className="confirm" role="group" aria-labelledby={`${detailId}-confirm`}>
                  <p id={`${detailId}-confirm`}>{t.deleteConfirm(app.company_name)}</p>
                  <div className="form-actions">
                    <button className="btn btn-danger btn-sm" type="button" disabled={deleting} autoFocus
                      onClick={async () => { setDeleting(true); try { await onDelete(); } catch { setDeleting(false); } }}>
                      {t.deleteApplication}
                    </button>
                    <button className="btn btn-secondary btn-sm" type="button" onClick={() => setMode("view")}>{t.cancel}</button>
                  </div>
                </div>
              ) : (
                <div className="form-actions">
                  <button className="btn btn-secondary btn-sm" type="button" onClick={() => setMode("edit")}>{t.edit}</button>
                  <button className="btn btn-ghost btn-sm danger-text" type="button" onClick={() => setMode("confirmDelete")}>{t.delete}</button>
                </div>
              )}
            </>
          )}
        </div>
      )}
    </li>
  );
}
