import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { api, ApiError } from "../api";
import { usePrefs } from "../i18n";
import { byNewestChange, STATUSES, type Application, type ApplicationInput, type Status } from "../types";
import ApplicationForm, { diffInput } from "./ApplicationForm";
import ApplicationRow from "./ApplicationRow";
import { Plus, Search, SignOut } from "./Icons";
import Settings from "./Settings";
import Toast from "./Toast";

type Load = { state: "loading" } | { state: "error"; message: string } | { state: "ready" };

export default function Home({ onSignOut }: { onSignOut: () => void }) {
  const { t } = usePrefs();
  const [apps, setApps] = useState<Application[]>([]);
  const [load, setLoad] = useState<Load>({ state: "loading" });
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<Status | null>(null);
  const [creating, setCreating] = useState(false);
  const [expandedId, setExpandedId] = useState<number | null>(null);
  const [highlightId, setHighlightId] = useState<number | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const newButtonRef = useRef<HTMLButtonElement>(null);

  const errorText = useCallback(
    (err: unknown) => (err instanceof ApiError && err.status === 0 ? t.networkError : (err as Error).message),
    [t],
  );

  useEffect(() => {
    let cancelled = false;
    api.listApplications()
      .then((list) => { if (!cancelled) { setApps(list.sort(byNewestChange)); setLoad({ state: "ready" }); } })
      .catch((err) => { if (!cancelled && !(err instanceof ApiError && err.status === 401)) setLoad({ state: "error", message: errorText(err) }); });
    return () => { cancelled = true; };
  }, [errorText]);

  // Flash the row that just changed, then let it settle.
  useEffect(() => {
    if (highlightId === null) return;
    const id = setTimeout(() => setHighlightId(null), 2000);
    return () => clearTimeout(id);
  }, [highlightId]);

  const counts = useMemo(() => {
    const c = Object.fromEntries(STATUSES.map((s) => [s, 0])) as Record<Status, number>;
    apps.forEach((a) => { c[a.status] += 1; });
    return c;
  }, [apps]);

  const visible = useMemo(() => {
    const q = query.trim().toLocaleLowerCase();
    return apps.filter((a) =>
      (!statusFilter || a.status === statusFilter) &&
      (!q || a.company_name.toLocaleLowerCase().includes(q) || a.position.toLocaleLowerCase().includes(q)),
    );
  }, [apps, query, statusFilter]);

  const upsert = (saved: Application) => {
    setApps((prev) => [saved, ...prev.filter((a) => a.id !== saved.id)].sort(byNewestChange));
    setHighlightId(saved.id);
  };

  async function handleCreate(values: ApplicationInput) {
    const created = await api.createApplication(values);
    upsert(created);
    setCreating(false);
    setToast(t.added(created.company_name));
    newButtonRef.current?.focus();
  }

  async function handleSave(app: Application, values: ApplicationInput) {
    const patch = diffInput(app, values);
    if (Object.keys(patch).length === 0) return; // nothing changed: PATCH {} would be a 422
    const saved = await api.updateApplication(app.id, patch);
    upsert(saved);
    setToast(t.saved(saved.company_name));
  }

  async function handleDelete(app: Application) {
    try {
      await api.deleteApplication(app.id);
    } catch (err) {
      if (!(err instanceof ApiError && err.status === 401)) setToast(errorText(err));
      throw err;
    }
    setApps((prev) => prev.filter((a) => a.id !== app.id));
    setExpandedId(null);
    setToast(t.deleted(app.company_name));
    headingRef.current?.focus();
  }

  const clearToast = useCallback(() => setToast(null), []);

  return (
    <div className="shell">
      <header className="topbar">
        <span className="wordmark">{t.appName}</span>
        <div className="topbar-tools">
          <Settings />
          <button type="button" className="btn btn-ghost btn-sm" onClick={onSignOut}>
            <SignOut />
            {t.signOut}
          </button>
        </div>
      </header>

      <main className="main">
        <div className="main-head">
          <h1 ref={headingRef} tabIndex={-1}>
            {t.applications} <span className="count num">{apps.length}</span>
          </h1>
          <button ref={newButtonRef} type="button" className="btn btn-primary" aria-expanded={creating}
            onClick={() => setCreating((v) => !v)}>
            <Plus />
            {t.newApplication}
          </button>
        </div>

        {creating && (
          <section className="panel" aria-label={t.newApplication}>
            <ApplicationForm onSubmit={handleCreate} onCancel={() => { setCreating(false); newButtonRef.current?.focus(); }} />
          </section>
        )}

        <div className="filters">
          <div className="search">
            <Search />
            <label className="visually-hidden" htmlFor="search">{t.searchLabel}</label>
            <input id="search" className="input" type="search" dir="auto" autoComplete="off"
              placeholder={t.search} value={query} onChange={(e) => setQuery(e.target.value)} />
          </div>
          <div className="status-filter" role="group" aria-label={t.filterByStatus}>
            <button type="button" className="filter-chip" aria-pressed={statusFilter === null} onClick={() => setStatusFilter(null)}>
              {t.all} <span className="num">{apps.length}</span>
            </button>
            {STATUSES.map((s) => (
              <button key={s} type="button" className="filter-chip" data-status={s} aria-pressed={statusFilter === s}
                onClick={() => setStatusFilter(statusFilter === s ? null : s)}>
                {t.statuses[s]} <span className="num">{counts[s]}</span>
              </button>
            ))}
          </div>
        </div>

        <section aria-labelledby="list-title" className="block">
          <div className="section-head">
            <h2 id="list-title" className="visually-hidden">{t.applications}</h2>
            <p className="muted xs">{t.newestFirst}</p>
          </div>

          {load.state === "loading" && <p className="list-note" role="status">{t.loading}</p>}
          {load.state === "error" && <p className="form-error" role="alert">{load.message}</p>}
          {load.state === "ready" && apps.length === 0 && !creating && <p className="list-note">{t.emptyList}</p>}
          {load.state === "ready" && apps.length > 0 && visible.length === 0 && (
            <p className="list-note">
              {t.noMatches}{" "}
              <button type="button" className="btn-link" onClick={() => { setQuery(""); setStatusFilter(null); }}>{t.clearFilters}</button>
            </p>
          )}

          {visible.length > 0 && (
            <ol className="apps">
              <li className="arow arow-head" aria-hidden="true">
                <span>{t.colCompany}</span><span>{t.colStatus}</span><span>{t.colChanged}</span>
              </li>
              {visible.map((app) => (
                <ApplicationRow
                  key={app.id}
                  app={app}
                  expanded={expandedId === app.id}
                  highlighted={highlightId === app.id}
                  onToggle={() => setExpandedId(expandedId === app.id ? null : app.id)}
                  onSave={(values) => handleSave(app, values)}
                  onDelete={() => handleDelete(app)}
                />
              ))}
            </ol>
          )}
        </section>
      </main>

      <Toast message={toast} onDone={clearToast} />
    </div>
  );
}
