import { useEffect } from "react";
import { usePrefs } from "../i18n";
import { Close } from "./Icons";

/** One short confirmation at a time; disappears after a few seconds. */
export default function Toast({ message, onDone }: { message: string | null; onDone: () => void }) {
  const { t } = usePrefs();
  useEffect(() => {
    if (!message) return;
    const id = setTimeout(onDone, 5000);
    return () => clearTimeout(id);
  }, [message, onDone]);

  return (
    <div className={`toast${message ? "" : " is-hidden"}`} role="status" aria-live="polite">
      <span>{message}</span>
      {message && (
        <button className="icon-btn toast-close" type="button" aria-label={t.dismiss} onClick={onDone}>
          <Close />
        </button>
      )}
    </div>
  );
}
