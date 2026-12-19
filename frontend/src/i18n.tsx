import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import type { EmploymentType, Status, WorkMode } from "./types";

export type Lang = "en" | "ar";
export type Theme = "system" | "light" | "dark";

const en = {
  appName: "Masar",
  pauseMotion: "Pause motion",
  playMotion: "Play motion",
  // auth
  signIn: "Sign in",
  createAccount: "Create account",
  fullName: "Full name",
  email: "Email",
  password: "Password",
  passwordHint: "At least 8 characters.",
  noAccount: "No account yet?",
  haveAccount: "Already have an account?",
  signingIn: "Signing in…",
  creatingAccount: "Creating account…",
  badLogin: "Email or password is incorrect.",
  emailTaken: "An account with this email already exists. Sign in instead.",
  sessionExpired: "Your session expired. Sign in again.",
  networkError: "Can't reach the server. Check that the API is running on port 8000.",
  signOut: "Sign out",
  // settings
  themeLabel: (t: Theme) => `Theme: ${({ system: "System", light: "Light", dark: "Dark" } as const)[t]}`,
  otherLanguage: "العربية",
  // list
  applications: "Applications",
  newApplication: "New application",
  search: "Search company or role",
  searchLabel: "Search applications",
  filterByStatus: "Filter by status",
  all: "All",
  newestFirst: "Newest change first",
  loading: "Loading applications…",
  emptyList: "No applications yet. Add your first one to start tracking.",
  noMatches: "No applications match your search.",
  clearFilters: "Clear search and filter",
  colCompany: "Company",
  colStatus: "Status",
  colChanged: "Last change",
  details: (company: string) => `Details for ${company}`,
  // detail
  employmentType: "Employment type",
  workMode: "Work mode",
  appliedOn: "Applied on",
  statusChanged: "Status changed",
  notSet: "Not set",
  edit: "Edit",
  delete: "Delete",
  deleteConfirm: (company: string) => `Delete the ${company} application? This can't be undone.`,
  deleteApplication: "Delete application",
  cancel: "Cancel",
  // form
  company: "Company",
  position: "Role",
  status: "Status",
  addApplication: "Add application",
  saveChanges: "Save changes",
  saving: "Saving…",
  required: "Required.",
  // toasts
  added: (c: string) => `Added: ${c}`,
  saved: (c: string) => `Saved: ${c}`,
  deleted: (c: string) => `Deleted: ${c}`,
  dismiss: "Dismiss",
  // enums
  statuses: { applied: "Applied", assessment: "Assessment", interview: "Interview", offer: "Offer", rejected: "Rejected", withdrawn: "Withdrawn" } as Record<Status, string>,
  employmentTypes: { internship: "Internship", full_time: "Full-time", part_time: "Part-time", coop: "Co-op" } as Record<EmploymentType, string>,
  workModes: { on_site: "On-site", remote: "Remote", hybrid: "Hybrid" } as Record<WorkMode, string>,
};

export type Strings = typeof en;

const ar: Strings = {
  appName: "مسار",
  pauseMotion: "إيقاف الحركة",
  playMotion: "تشغيل الحركة",
  signIn: "تسجيل الدخول",
  createAccount: "إنشاء حساب",
  fullName: "الاسم الكامل",
  email: "البريد الإلكتروني",
  password: "كلمة المرور",
  passwordHint: "8 أحرف على الأقل.",
  noAccount: "ليس لديك حساب؟",
  haveAccount: "لديك حساب بالفعل؟",
  signingIn: "جارٍ تسجيل الدخول…",
  creatingAccount: "جارٍ إنشاء الحساب…",
  badLogin: "البريد الإلكتروني أو كلمة المرور غير صحيحة.",
  emailTaken: "يوجد حساب بهذا البريد الإلكتروني. سجّل الدخول بدلاً من ذلك.",
  sessionExpired: "انتهت جلستك. سجّل الدخول مرة أخرى.",
  networkError: "تعذّر الوصول إلى الخادم. تأكد من تشغيل الواجهة البرمجية على المنفذ 8000.",
  signOut: "تسجيل الخروج",
  themeLabel: (t: Theme) => `المظهر: ${({ system: "النظام", light: "فاتح", dark: "داكن" } as const)[t]}`,
  otherLanguage: "English",
  applications: "الطلبات",
  newApplication: "طلب جديد",
  search: "ابحث باسم الشركة أو الوظيفة",
  searchLabel: "البحث في الطلبات",
  filterByStatus: "التصفية حسب الحالة",
  all: "الكل",
  newestFirst: "الأحدث تغييراً أولاً",
  loading: "جارٍ تحميل الطلبات…",
  emptyList: "لا توجد طلبات بعد. أضف أول طلب لتبدأ المتابعة.",
  noMatches: "لا توجد طلبات تطابق بحثك.",
  clearFilters: "مسح البحث والتصفية",
  colCompany: "الشركة",
  colStatus: "الحالة",
  colChanged: "آخر تغيير",
  details: (company: string) => `تفاصيل ${company}`,
  employmentType: "نوع التوظيف",
  workMode: "طريقة العمل",
  appliedOn: "تاريخ التقديم",
  statusChanged: "تغيّرت الحالة",
  notSet: "غير محدد",
  edit: "تعديل",
  delete: "حذف",
  deleteConfirm: (company: string) => `حذف طلب ${company}؟ لا يمكن التراجع عن ذلك.`,
  deleteApplication: "حذف الطلب",
  cancel: "إلغاء",
  company: "الشركة",
  position: "الوظيفة",
  status: "الحالة",
  addApplication: "إضافة الطلب",
  saveChanges: "حفظ التغييرات",
  saving: "جارٍ الحفظ…",
  required: "مطلوب.",
  added: (c: string) => `تمت الإضافة: ${c}`,
  saved: (c: string) => `تم الحفظ: ${c}`,
  deleted: (c: string) => `تم الحذف: ${c}`,
  dismiss: "إغلاق",
  statuses: { applied: "تم التقديم", assessment: "تقييم", interview: "مقابلة", offer: "عرض وظيفي", rejected: "مرفوض", withdrawn: "منسحب" },
  employmentTypes: { internship: "تدريب", full_time: "دوام كامل", part_time: "دوام جزئي", coop: "تدريب تعاوني" },
  workModes: { on_site: "حضوري", remote: "عن بُعد", hybrid: "هجين" },
};

const STRINGS: Record<Lang, Strings> = { en, ar };

function readPref<T extends string>(key: string, allowed: readonly T[], fallback: T): T {
  try {
    const v = localStorage.getItem(key);
    return v && (allowed as readonly string[]).includes(v) ? (v as T) : fallback;
  } catch {
    return fallback;
  }
}
function writePref(key: string, value: string) {
  try { localStorage.setItem(key, value); } catch { /* ignore */ }
}

interface Prefs {
  lang: Lang;
  t: Strings;
  setLang: (l: Lang) => void;
  theme: Theme;
  setTheme: (t: Theme) => void;
  formatDate: (iso: string) => string;
}

const PrefsContext = createContext<Prefs | null>(null);

export function PrefsProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>(() => readPref("jobTracker.lang", ["en", "ar"] as const, "en"));
  const [theme, setThemeState] = useState<Theme>(() => readPref("jobTracker.theme", ["system", "light", "dark"] as const, "system"));

  useEffect(() => {
    const root = document.documentElement;
    root.lang = lang;
    root.dir = lang === "ar" ? "rtl" : "ltr";
    document.title = STRINGS[lang].appName;
  }, [lang]);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === "system") delete root.dataset.theme;
    else root.dataset.theme = theme;
  }, [theme]);

  const value = useMemo<Prefs>(() => {
    // Gregorian calendar and Western digits in Arabic too (see design/DIRECTION.md).
    const fmt = new Intl.DateTimeFormat(lang === "ar" ? "ar-SA-u-nu-latn-ca-gregory" : "en-GB", {
      day: "numeric",
      month: "short",
      year: "numeric",
      timeZone: "UTC",
    });
    return {
      lang,
      t: STRINGS[lang],
      setLang: (l) => { setLangState(l); writePref("jobTracker.lang", l); },
      theme,
      setTheme: (t) => { setThemeState(t); writePref("jobTracker.theme", t); },
      formatDate: (iso) => fmt.format(new Date(iso)),
    };
  }, [lang, theme]);

  return <PrefsContext.Provider value={value}>{children}</PrefsContext.Provider>;
}

export function usePrefs(): Prefs {
  const ctx = useContext(PrefsContext);
  if (!ctx) throw new Error("usePrefs must be used inside PrefsProvider");
  return ctx;
}

/** Wrap user-entered text (company names etc.) so mixed Arabic/English never scrambles. */
export const hasArabic = (s: string) => /[؀-ۿ]/.test(s);
