import css from "./bridge-scene.module.css";
import { getT } from "@/lib/i18n/server";

const TOWERS = [200, 440];
const SIGNS = [
  { x: 100, label: "project.contracts", tick: css.tick1 },
  { x: 320, label: "login.sceneAcceptance", tick: css.tick2 },
  { x: 540, label: "login.sceneSettlement", tick: css.tick3 },
] as const;

/** Height of the main cable at x; matches the curves of the cable path below. */
function cableY(x: number) {
  if (x > 200 && x < 440) {
    const t = (x - 200) / 240;
    return 90 + 720 * t * (1 - t);
  }
  const u = (x <= 200 ? 200 - x : x - 440) / 200;
  return 90 + 195 * (1 - (1 - u) ** 2);
}

const hangers = Array.from({ length: 31 }, (_, i) => 20 + i * 20).filter((x) => !TOWERS.includes(x));

/** Decoration for the login page: the logo's bridge, with a truck taking the dossier from contract to settlement. */
export async function BridgeScene() {
  const t = await getT();
  return (
    <svg viewBox="0 0 640 480" fill="none" aria-hidden className="w-full">
      {/* Tower crane, behind the bridge */}
      <g className="stroke-slate-600" strokeWidth="2">
        <path d="M552 410V44M568 410V44M552 410l16-24-16-24 16-24-16-24 16-24-16-24 16-24-16-24 16-24-16-24 16-24-16-24 16-24-16-24 16-24" />
        <path d="M290 58H620M290 58l270-14 60 14M560 44V22M560 22 400 52M560 22l50 34" />
        <rect x="596" y="58" width="22" height="20" className="fill-slate-600" />
      </g>
      <g className={css.trolley}>
        <path d="M350 58V112M350 112l-24 14M350 112l24 14" className="stroke-slate-400" strokeWidth="1.5" />
        <rect x="342" y="55" width="16" height="7" rx="2" className="fill-slate-400" />
        <rect x="322" y="126" width="56" height="9" rx="1.5" className="fill-sidebar-primary" />
      </g>

      {/* Bridge */}
      <g className="stroke-slate-500" strokeWidth="1.5">
        {hangers.map((x) => (
          <path key={x} d={`M${x} ${cableY(x).toFixed(1)}V300`} className={css.hanger} style={{ animationDelay: `${600 + x}ms` }} />
        ))}
      </g>
      <path
        d="M0 285Q100 285 200 90Q320 450 440 90Q540 285 640 285"
        pathLength="1"
        className={`stroke-slate-200 ${css.cable}`}
        strokeWidth="4"
      />
      {TOWERS.map((x) => (
        <g key={x}>
          <rect x={x - 8} y="84" width="16" height="326" rx="3" className="fill-slate-200" />
          <rect x={x - 18} y="402" width="36" height="14" rx="3" className="fill-slate-400" />
          <circle cx={x} cy="76" r="4" className={`fill-sidebar-primary ${css.beacon}`} />
        </g>
      ))}

      <g className={css.truck}>
        <rect x="282" y="268" width="46" height="26" rx="3" className="fill-sidebar-primary" />
        <path d="M296 275h18M296 281h18M296 287h10" className="stroke-sidebar" strokeWidth="2" strokeLinecap="round" />
        <path d="M331 274h12l9 11v9h-21z" className="fill-white" />
        <path d="M336 278h5l5 7h-10z" className="fill-sidebar" />
        <g className="fill-sidebar stroke-slate-300" strokeWidth="2.5">
          <circle cx="294" cy="295" r="4.5" />
          <circle cx="316" cy="295" r="4.5" />
          <circle cx="342" cy="295" r="4.5" />
        </g>
      </g>
      <rect y="300" width="640" height="11" className="fill-sidebar-primary" />

      {/* Signs under the deck: each one is ticked as the truck passes over it */}
      {SIGNS.map(({ x, label, tick }) => (
        <g key={label}>
          <path d={`M${x - 45} 311v18M${x + 45} 311v18`} className="stroke-slate-500" strokeWidth="2" />
          <rect x={x - 74} y="329" width="148" height="38" rx="8" className="fill-sidebar-accent stroke-slate-600" strokeWidth="1.5" />
          <circle cx={x - 48} cy="348" r="9" className="stroke-slate-500" strokeWidth="1.5" />
          <g className={tick}>
            <circle cx={x - 48} cy="348" r="10" className="fill-emerald-400" />
            <path d={`M${x - 52.5} 348l3.2 3.4 6-6.4`} className="stroke-sidebar" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
          </g>
          <text x={x - 34} y="353.5" fontSize="16" fontWeight="500" className="fill-slate-100">
            {t(label)}
          </text>
        </g>
      ))}

      {/* Water */}
      <g className="stroke-slate-600" strokeWidth="2" strokeLinecap="round">
        <path d="M-120 428H760" strokeDasharray="70 24 26 40" className={css.water} />
        <path d="M-120 444H760" strokeDasharray="34 60 50 16" className={`${css.water} ${css.waterBack}`} />
        <path d="M-120 460H760" strokeDasharray="20 80 40 20" className={css.water} />
      </g>
    </svg>
  );
}
