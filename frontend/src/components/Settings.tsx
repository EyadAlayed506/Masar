import { usePrefs, type Theme } from "../i18n";
import { SunMoon } from "./Icons";

const NEXT_THEME: Record<Theme, Theme> = { system: "light", light: "dark", dark: "system" };

/** Language switch and theme cycle button, shown in the top bar and on the sign-in screen. */
export default function Settings() {
  const { t, lang, setLang, theme, setTheme } = usePrefs();
  return (
    <div className="settings">
      <button
        type="button"
        className="btn btn-ghost btn-sm"
        lang={lang === "en" ? "ar" : "en"}
        onClick={() => setLang(lang === "en" ? "ar" : "en")}
      >
        {t.otherLanguage}
      </button>
      <button
        type="button"
        className="icon-btn"
        aria-label={t.themeLabel(theme)}
        title={t.themeLabel(theme)}
        onClick={() => setTheme(NEXT_THEME[theme])}
      >
        <SunMoon />
      </button>
    </div>
  );
}
