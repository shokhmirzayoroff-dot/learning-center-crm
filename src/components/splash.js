import { BRAND } from "@/config/brand";

// Animated start screen: logo tile pops in, a ring draws around it, the letters rise,
// then the whole screen fades away (about 2.5 s). Pure CSS, see globals.css.
// It shows once per app start: SPLASH_SCRIPT (in <head>) sets data-splash on <html>
// only when this tab/app has not shown it yet. The public /site page has none.
export const SPLASH_SCRIPT = `try{if(!location.pathname.startsWith("/site")&&!sessionStorage.getItem("splashShown")){sessionStorage.setItem("splashShown","1");document.documentElement.setAttribute("data-splash","")}}catch(e){}`;

export default function Splash({ name }) {
  const letters = [...BRAND.mark];
  return (
    <div
      aria-hidden="true"
      className="splash hero-bg pointer-events-none fixed inset-0 z-50 flex-col items-center justify-center gap-6 text-white"
    >
      <div className="relative flex h-36 w-36 items-center justify-center">
        <svg viewBox="0 0 120 120" className="absolute inset-0 h-full w-full -rotate-90">
          <defs>
            <linearGradient id="splash-ring" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#5eead4" />
              <stop offset="100%" stopColor="#fbbf24" />
            </linearGradient>
          </defs>
          <circle cx="60" cy="60" r="54" fill="none" stroke="rgb(255 255 255 / 0.12)" strokeWidth="3" />
          <circle
            className="splash-ring"
            cx="60"
            cy="60"
            r="54"
            fill="none"
            stroke="url(#splash-ring)"
            strokeWidth="3.5"
            strokeLinecap="round"
          />
        </svg>
        <div className="splash-tile flex h-24 w-24 items-center justify-center overflow-hidden rounded-[1.75rem] bg-white/15 text-4xl font-extrabold tracking-tight shadow-2xl ring-1 ring-white/40 backdrop-blur-sm">
          {letters.map((letter, i) => (
            <span key={i} className="splash-letter" style={{ animationDelay: `${0.45 + i * 0.12}s` }}>
              {letter}
            </span>
          ))}
        </div>
      </div>
      <div className="splash-text flex flex-col items-center gap-3">
        <p className="text-lg font-semibold tracking-wide">{name}</p>
        <div className="flex gap-1.5">
          {["bg-teal-300", "bg-white", "bg-amber-300"].map((color, i) => (
            <span key={color} className={`splash-dot h-2 w-2 rounded-full ${color}`} style={{ animationDelay: `${i * 0.15}s` }} />
          ))}
        </div>
      </div>
    </div>
  );
}
