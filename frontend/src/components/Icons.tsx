// Outline icons drawn with currentColor. Decorative unless given a label.

type Props = { label?: string; className?: string };

function Svg({ label, className = "", children }: Props & { children: React.ReactNode }) {
  return (
    <svg
      className={`icon ${className}`}
      viewBox="0 0 24 24"
      {...(label ? { role: "img", "aria-label": label } : { "aria-hidden": true })}
    >
      {children}
    </svg>
  );
}

export const ChevronDown = (p: Props) => <Svg {...p}><path d="m6 9 6 6 6-6" /></Svg>;
export const Plus = (p: Props) => <Svg {...p}><path d="M12 5v14M5 12h14" /></Svg>;
export const Search = (p: Props) => <Svg {...p}><circle cx="11" cy="11" r="7" /><path d="m20 20-4-4" /></Svg>;
export const Check = (p: Props) => <Svg {...p}><path d="m5 12 5 5 9-10" /></Svg>;
export const Close = (p: Props) => <Svg {...p}><path d="M6 6l12 12M18 6 6 18" /></Svg>;
export const Warning = (p: Props) => <Svg {...p}><path d="M12 3 2 20h20L12 3z" /><path d="M12 10v4" /><path d="M12 17h.01" /></Svg>;
export const Pause = (p: Props) => <Svg {...p}><path d="M9 5v14M15 5v14" /></Svg>;
export const Play = (p: Props) => <Svg {...p}><path d="M8 5l11 7-11 7z" /></Svg>;
export const SunMoon = (p: Props) => <Svg {...p}><circle cx="12" cy="12" r="4" /><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" /></Svg>;
export const SignOut = (p: Props) => <Svg {...p} className={`icon-directional ${p.className ?? ""}`}><path d="M9 4H5v16h4" /><path d="m16 8 4 4-4 4" /><path d="M20 12H10" /></Svg>;
