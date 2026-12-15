import { useEffect, useRef, useState } from "react";
import { usePrefs } from "../i18n";
import { COMPANY_LOGOS, type CompanyLogo } from "./companyLogos";

// The stops along the route: which logo, and how far along it sits (0 = start, 1 = end).
const STOPS: [CompanyLogo, number][] = [
  ["stc", 0.05], ["alrajhi", 0.155], ["saudia", 0.26], ["sabic", 0.37], ["neom", 0.455],
  ["aramco", 0.66], ["mobily", 0.745], ["pif", 0.83], ["riyadhair", 0.91],
];

/** The dotted route as an SVG path, mirrored for Arabic so it runs right to left. */
function routePath(w: number, h: number, rtl: boolean) {
  const p = (x: number, y: number) => `${(rtl ? 1 - x : x) * w} ${y * h}`;
  return `M${p(-0.03, 0.9)}C${p(0.16, 1)} ${p(0.3, 0.82)} ${p(0.2, 0.62)}S${p(-0.02, 0.42)} ${p(0.1, 0.24)}`
    + `S${p(0.36, 0.06)} ${p(0.5, 0.3)}S${p(0.62, 0.94)} ${p(0.78, 0.86)}`
    + `S${p(0.98, 0.62)} ${p(0.83, 0.47)}S${p(0.74, 0.2)} ${p(0.9, 0.17)}`;
}

/** Decoration behind the sign-in card: a route past company logos to a flag (Masar means "path"). */
export default function AuthBackground() {
  const { lang } = usePrefs();
  const svgRef = useRef<SVGSVGElement>(null);
  const [{ w, h }, setSize] = useState({ w: 0, h: 0 });

  useEffect(() => {
    const svg = svgRef.current;
    if (!svg) return;
    const observer = new ResizeObserver(() => setSize({ w: svg.clientWidth, h: svg.clientHeight }));
    observer.observe(svg);
    return () => observer.disconnect();
  }, []);

  return (
    <svg ref={svgRef} className="auth-art" aria-hidden="true">
      {w > 0 && h > 0 && <Route w={w} h={h} rtl={lang === "ar"} />}
    </svg>
  );
}

function Route({ w, h, rtl }: { w: number; h: number; rtl: boolean }) {
  const d = routePath(w, h, rtl);
  const size = Math.max(54, Math.min(104, w * 0.07));

  // Never added to the page: only used to ask the browser where each stop falls on the curve.
  const line = document.createElementNS("http://www.w3.org/2000/svg", "path");
  line.setAttribute("d", d);
  const length = line.getTotalLength();
  const flag = line.getPointAtLength(length);

  return (
    <>
      <path className="auth-art-route" d={d} />
      {STOPS.map(([name, at], i) => {
        const { x, y } = line.getPointAtLength(length * at);
        const logo = COMPANY_LOGOS[name];
        // Same visual area for every logo, but cap the width of the long ones.
        const scale = Math.min((size * 0.86) / Math.sqrt(logo.width * logo.height), (size * 1.65) / logo.width);
        return (
          <g key={name}>
            <circle className="auth-art-gap" cx={x} cy={y} r={size * 0.88} />
            <path className="auth-art-logo" d={logo.path} fillRule="evenodd"
              transform={`translate(${x} ${y}) rotate(${i % 2 ? 7 : -7}) scale(${scale}) translate(${-logo.width / 2} ${-logo.height / 2})`} />
          </g>
        );
      })}
      <circle className="auth-art-gap" cx={flag.x} cy={flag.y} r={size * 0.88} />
      <g className="auth-art-flag" transform={`translate(${flag.x} ${flag.y}) rotate(7) scale(${size / 85}) translate(-50 -50)`}>
        <path className="auth-art-flag-cloth" d="M30 14h46l-11 16 11 16H30z" />
        <path d="M30 8v82M18 90h24" />
      </g>
    </>
  );
}
