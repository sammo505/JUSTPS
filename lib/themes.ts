// Visitor-selectable colour themes. "midnight" is the site default (:root in globals.css);
// the others override the palette CSS variables on <body>.

export type ThemeId = "midnight" | "emerald" | "ivory";

export type ThemeDef = {
  id: ThemeId;
  name: string;
  note: string;
  swatch: [string, string, string]; // background, surface, accent
  vars: Record<string, string>;
};

export const DEFAULT_THEME: ThemeId = "midnight";

export const THEMES: ThemeDef[] = [
  {
    id: "emerald",
    name: "Emerald Film",
    note: "Deep green with mint highlights",
    swatch: ["#07110e", "#16302a", "#6edeaa"],
    vars: {
      "color-scheme": "dark",
      "--c-bg": "7 17 14",
      "--c-bg2": "10 23 19",
      "--c-surface": "15 31 26",
      "--c-line": "220 240 230",
      "--c-ink": "228 241 234",
      "--c-muted": "146 173 160",
      "--c-dim": "96 122 110",
      "--c-accent": "110 222 170",
      "--c-accent-deep": "52 170 122",
      "--c-on-accent": "6 26 18",
    },
  },
  {
    id: "midnight",
    name: "Midnight Blue",
    note: "Night-sky navy, soft periwinkle",
    swatch: ["#080b18", "#1a2140", "#8aa4ff"],
    vars: {}, // the site default (see :root in globals.css)
  },
  {
    id: "ivory",
    name: "Ivory Print",
    note: "Light paper with crimson ink",
    swatch: ["#f6f2e9", "#e6ddcc", "#a82634"],
    vars: {
      "color-scheme": "light",
      "--c-bg": "246 242 233",
      "--c-bg2": "236 230 218",
      "--c-surface": "255 253 248",
      "--c-line": "40 32 24",
      "--c-ink": "28 22 18",
      "--c-muted": "92 82 70",
      "--c-dim": "128 117 102",
      "--c-accent": "168 38 52",
      "--c-accent-deep": "128 24 36",
      "--c-on-accent": "255 250 245",
    },
  },
];

export const THEME_KEY = "justps-theme";

/** Every property any theme may set — cleared before applying a new theme. */
export const ALL_THEME_PROPS: string[] = Array.from(new Set(THEMES.flatMap((t) => Object.keys(t.vars))));

/** Runs before first paint: flags JS (for scroll reveals), skips the loader after the first visit,
 *  and applies the visitor's saved theme so there is no colour flash. */
export function themeInitScript(): string {
  const map = Object.fromEntries(THEMES.map((t) => [t.id, t.vars]));
  return `(function(){try{var d=document.documentElement;d.classList.add('js');var id=localStorage.getItem('${THEME_KEY}');var m=${JSON.stringify(map)};var v=id&&m[id];if(v){for(var k in v)document.body.style.setProperty(k,v[k]);document.body.setAttribute('data-theme',id);}}catch(e){}})();`;
}
