import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from "react";
import { usePrefs } from "../i18n";
import { COMPANY_LOGOS, type CompanyLogo, type CompanyName } from "./companyLogos";

/** Seconds for the ball to roll from the start of the route into the hole. */
const TRIP = 29.3;

// Wide screens: where each logo sits along the route (0 = start, 1 = the hole).
const DESKTOP_STOPS: [CompanyName, number][] = [
  ["stc", 0.05], ["alrajhi", 0.155], ["saudia", 0.26], ["sabic", 0.37], ["neom", 0.455],
  ["aramco", 0.66], ["mobily", 0.745], ["pif", 0.83], ["riyadhair", 0.91],
];
// Phones: the form covers the middle, so three logos sit above and below it (x, y as parts of the screen).
const PHONE_SPOTS: [CompanyName, number, number][] = [["stc", 0.2, 0.84], ["saudia", 0.75, 0.89], ["aramco", 0.25, 0.16]];

/** The route as an SVG path, mirrored for Arabic so it runs right to left. */
function routePath(w: number, h: number, rtl: boolean, phone: boolean) {
  const p = (x: number, y: number) => `${((rtl ? 1 - x : x) * w).toFixed(1)} ${(y * h).toFixed(1)}`;
  if (phone) {
    return `M${p(-0.05, 0.8)}C${p(0.05, 0.86)} ${p(0.12, 0.86)} ${p(0.2, 0.84)}S${p(0.55, 0.9)} ${p(0.75, 0.89)}`
      + `S${p(1, 0.7)} ${p(0.95, 0.5)}S${p(0.4, 0.08)} ${p(0.25, 0.16)}S${p(0.4, 0.3)} ${p(0.72, 0.26)}`;
  }
  return `M${p(-0.03, 0.9)}C${p(0.16, 1)} ${p(0.3, 0.82)} ${p(0.2, 0.62)}S${p(-0.02, 0.42)} ${p(0.1, 0.24)}`
    + `S${p(0.36, 0.06)} ${p(0.5, 0.3)}S${p(0.62, 0.94)} ${p(0.78, 0.86)}`
    + `S${p(0.98, 0.62)} ${p(0.83, 0.47)}S${p(0.74, 0.27)} ${p(0.9, 0.28)}`;
}

/**
 * Decoration behind the sign-in card: a route past company logos, each with an application status,
 * to a golf hole whose flag says Offer. A ball rolls along the route and drops into the hole.
 * Masar means "path". Everything stops while `paused` is true.
 */
export default function AuthBackground({ paused }: { paused: boolean }) {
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

  // The ball, ripple and flag use SVG animations, which CSS can't pause.
  useEffect(() => {
    const svg = svgRef.current;
    if (paused) svg?.pauseAnimations(); else svg?.unpauseAnimations();
  }, [paused, w, h, lang]);

  // Fit each status label's background to its text, and shrink the Offer text if it is wider than the flag.
  useLayoutEffect(() => {
    const svg = svgRef.current;
    if (!svg) return;
    for (const tag of svg.querySelectorAll<SVGGElement>(".auth-art-tag")) {
      const box = tag.querySelector("text")!.getBBox(), rect = tag.querySelector("rect")!;
      rect.setAttribute("x", String(box.x - 8));
      rect.setAttribute("y", String(box.y - 3));
      rect.setAttribute("width", String(box.width + 16));
      rect.setAttribute("height", String(box.height + 6));
    }
    const offer = svg.querySelector<SVGTextElement>(".auth-art-offer");
    if (offer) {
      const room = Number(offer.dataset.room), width = offer.getBBox().width;
      if (width > room) offer.setAttribute("font-size", String((Number(offer.getAttribute("font-size")) * room) / width));
    }
  }, [w, h, lang]);

  return (
    <svg ref={svgRef} className="auth-art" aria-hidden="true">
      <defs>
        {Object.entries(COMPANY_LOGOS).map(([name, logo]: [string, CompanyLogo]) => (
          <g key={name}>
            <image id={`auth-logo-${name}`} href={logo.src} width={logo.width} height={logo.height} />
            {logo.darkSrc && <image id={`auth-logo-${name}-dark`} href={logo.darkSrc} width={logo.width} height={logo.height} />}
          </g>
        ))}
        <radialGradient id="auth-ball" cx="0.35" cy="0.3" r="0.75">
          <stop offset="0" stopColor="#FFFFFF" />
          <stop offset="0.6" stopColor="#F1F3F5" />
          <stop offset="1" stopColor="#C9CED6" />
        </radialGradient>
      </defs>
      {w > 0 && h > 0 && <Scene w={w} h={h} rtl={lang === "ar"} />}
    </svg>
  );
}

function Scene({ w, h, rtl }: { w: number; h: number; rtl: boolean }) {
  const { t } = usePrefs();
  const phone = w < 600;
  const d = routePath(w, h, rtl, phone);
  const size = Math.max(54, Math.min(104, w * 0.07));

  // Never added to the page: only used to ask the browser where points fall on the curve.
  const line = document.createElementNS("http://www.w3.org/2000/svg", "path");
  line.setAttribute("d", d);
  const length = line.getTotalLength();
  const end = line.getPointAtLength(length);

  // The point of the route nearest to (x, y), as a part of its length.
  const nearest = (x: number, y: number) => {
    const tx = (rtl ? 1 - x : x) * w, ty = y * h;
    let best = 0, bestDistance = Infinity;
    for (let k = 0; k <= 300; k++) {
      const q = line.getPointAtLength((length * k) / 300), distance = (q.x - tx) ** 2 + (q.y - ty) ** 2;
      if (distance < bestDistance) { bestDistance = distance; best = k / 300; }
    }
    return best;
  };
  const stops: [CompanyName, number][] = phone ? PHONE_SPOTS.map(([name, x, y]) => [name, nearest(x, y)]) : DESKTOP_STOPS;

  return (
    <>
      <path className="auth-art-route" d={d} />
      {stops.map(([name, along], i) => {
        const { x, y } = line.getPointAtLength(length * along);
        const logo: CompanyLogo = COMPANY_LOGOS[name];
        // Same visual area for every logo, but cap the width of the long ones.
        const scale = Math.min((size * 0.86) / Math.sqrt(logo.width * logo.height), (size * 1.65) / logo.width);
        const transform = `translate(${x} ${y}) rotate(${i % 2 ? 7 : -7}) scale(${scale}) translate(${-logo.width / 2} ${-logo.height / 2})`;
        const style = { "--c": logo.colour } as CSSProperties;
        // Labels go below the logo, or above it when there is no room at the bottom of the screen.
        const tagY = y + size * 0.66 + 14 > h ? y - size * 0.66 : y + size * 0.66;
        return (
          <g key={name}>
            <circle className="auth-art-gap" cx={x} cy={y} r={size * 0.88} />
            <use className={`auth-art-logo${logo.flipInDark ? " is-flip" : ""}${logo.darkSrc ? " only-light" : ""}`} style={style} href={`#auth-logo-${name}`} transform={transform} />
            {logo.darkSrc && <use className="auth-art-logo only-dark" style={style} href={`#auth-logo-${name}-dark`} transform={transform} />}
            <g className="auth-art-tag" data-status={logo.status} transform={`translate(${x} ${tagY})`}>
              <rect rx="4" />
              <text>{t.statuses[logo.status]}</text>
            </g>
          </g>
        );
      })}
      <Hole x={end.x} y={end.y} size={size} label={t.statuses.offer} route={d} />
    </>
  );
}

/** The goal: a hole on a small green with a flag that says Offer, and the ball that rolls into it. */
function Hole({ x, y, size: s, label, route }: { x: number; y: number; size: number; label: string; route: string }) {
  const top = y - s * 1.35, cw = s * 1.05, ch = s * 0.46;
  const wave = (k: number) => `M${x} ${top}C${x + cw * 0.3} ${top - k} ${x + cw * 0.6} ${top + k} ${x + cw} ${top + ch * 0.12}`
    + `L${x + cw * 0.97} ${top + ch * 0.88}C${x + cw * 0.6} ${top + ch + k} ${x + cw * 0.3} ${top + ch - k} ${x} ${top + ch}Z`;
  const r = Math.max(4.5, s * 0.075);
  const dur = `${TRIP}s`;
  const sink = "0;0.86;0.93;1"; // the ball rolls until 86% of the trip, then drops in
  const ripple = "0;0.93;0.99;1";
  return (
    <>
      <g className="auth-art-green">
        <ellipse className="auth-art-turf" cx={x} cy={y} rx={s * 0.95} ry={s * 0.3} />
        <ellipse className="auth-art-turf-inner" cx={x} cy={y} rx={s * 0.7} ry={s * 0.2} />
        <ellipse className="auth-art-cup" cx={x} cy={y} rx={s * 0.13} ry={s * 0.05} />
        <ellipse className="auth-art-ripple" cx={x} cy={y} rx="0" ry="0">
          <animate attributeName="rx" values={`0;0;${s * 0.3};${s * 0.3}`} keyTimes={ripple} dur={dur} repeatCount="indefinite" />
          <animate attributeName="ry" values={`0;0;${s * 0.1};${s * 0.1}`} keyTimes={ripple} dur={dur} repeatCount="indefinite" />
          <animate attributeName="opacity" values="0;0;0.7;0" keyTimes="0;0.93;0.95;0.99" dur={dur} repeatCount="indefinite" />
        </ellipse>
        <line className="auth-art-pole" x1={x} y1={y} x2={x} y2={top - s * 0.06} />
        <circle className="auth-art-pole-top" cx={x} cy={top - s * 0.06} r={s * 0.03} />
        <path className="auth-art-cloth" d={wave(s * 0.05)}>
          <animate attributeName="d" values={`${wave(s * 0.05)};${wave(-s * 0.05)};${wave(s * 0.05)}`} dur="2.6s" repeatCount="indefinite" />
        </path>
        <text className="auth-art-offer" x={x + cw * 0.47} y={top + ch * 0.52} fontSize={s * 0.22} data-room={cw * 0.8}>{label}</text>
      </g>
      <g className="auth-art-ball">
        <animateMotion path={route} dur={dur} repeatCount="indefinite" keyPoints="0;1;1" keyTimes="0;0.86;1" calcMode="spline" keySplines="0.35 0 0.45 1;0 0 1 1" />
        <g>
          <animateTransform attributeName="transform" type="scale" values="1;1;0;0" keyTimes={sink} dur={dur} repeatCount="indefinite" />
          <animate attributeName="opacity" values="1;1;0;0" keyTimes={sink} dur={dur} repeatCount="indefinite" />
          <ellipse className="auth-art-ball-shadow" cx={r * 0.3} cy={r * 0.9} rx={r * 0.95} ry={r * 0.35} />
          <circle className="auth-art-ball-body" r={r} />
          <circle className="auth-art-ball-shine" cx={-r * 0.35} cy={-r * 0.35} r={r * 0.3} />
        </g>
      </g>
    </>
  );
}
