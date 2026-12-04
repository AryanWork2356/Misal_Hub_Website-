/** Hand-drawn style line art for the Jain menu page: ornaments, small row icons and dish illustrations. Decorative only. */

const line = { fill: 'none', stroke: 'currentColor', strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };

/** rangoli-inspired circular motif */
export function Rangoli({ className }: { className?: string }) {
  const ring = (n: number) => Array.from({ length: n }, (_, i) => (360 / n) * i);
  return (
    <svg className={className} viewBox="-100 -100 200 200" aria-hidden="true">
      <g {...line} strokeWidth="1">
        <circle r="96" strokeDasharray="1 7" />
        <circle r="84" />
        <circle r="46" />
        <circle r="14" />
        {ring(16).map((a) => <path key={a} d="M0 -84 C13 -70 13 -58 0 -46 C-13 -58 -13 -70 0 -84Z" transform={`rotate(${a})`} />)}
        {ring(8).map((a) => <path key={a} d="M0 -46 C15 -34 13 -22 0 -14 C-13 -22 -15 -34 0 -46Z" transform={`rotate(${a})`} />)}
      </g>
      <g fill="currentColor">{ring(16).map((a) => <circle key={a} cy="-90" r="1.8" transform={`rotate(${a + 11.25})`} />)}</g>
    </svg>
  );
}

/** lotus divider between a section label and its heading */
export function Divider({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 240 24" aria-hidden="true">
      <g {...line} strokeWidth="1.4">
        <path d="M2 12 H84 M156 12 H238" />
        <path d="M120 3 C127 9 127 15 120 21 C113 15 113 9 120 3Z" />
        <path d="M117 19 C106 19 100 14 99 7 C108 7 114 11 117 19Z M123 19 C134 19 140 14 141 7 C132 7 126 11 123 19Z" />
      </g>
      <g fill="currentColor"><circle cx="90" cy="12" r="2" /><circle cx="150" cy="12" r="2" /></g>
    </svg>
  );
}

export type IconKind = 'pav' | 'bowl' | 'dahi' | 'cheese' | 'flame' | 'pot';

const ICONS: Record<IconKind, React.ReactNode> = {
  pav: <><path d="M4 15c0-5 3.6-8 8-8s8 3 8 8c0 1.4-1 2-2.5 2h-11C5 17 4 16.4 4 15Z" /><path d="M9 10.5c.6-.8 1.5-1.2 2.4-1.3" /></>,
  bowl: <><path d="M3.5 11h17c0 5-3.8 8-8.5 8s-8.5-3-8.5-8Z" /><path d="M9 8c-1-1.4 1-2.2 0-3.8M14 8c-1-1.4 1-2.2 0-3.8" /></>,
  dahi: <path d="M12 3.5c3.6 4.6 6 7.7 6 10.8a6 6 0 0 1-12 0c0-3.1 2.4-6.2 6-10.8Z" />,
  cheese: <><path d="M3.5 11 17 5.5l3.5 5.5v7.5h-17Z" /><path d="M3.5 11h17" /><circle cx="9" cy="15" r="1.4" /><circle cx="15.5" cy="14.2" r="1" /></>,
  flame: <path d="M12.5 3c.8 4-5.5 6-5.5 11a5 5 0 0 0 10 0c0-2-1-3.4-2.2-4.6-.1 1.500-.8 2.400-1.800 2.8.8-3.1.4-6.7-.5-9.200Z" />,
  pot: <><path d="M8 7h8M7 7c-2.5 2-3.5 4-3.5 6.5C3.500 17.500 7 20 12 20s8.500-2.500 8.500-6.500C20.500 11 19.500 9 17 7" /><path d="M10 4.500c-.8-1 .8-1.500 0-2.500M14 4.500c-.8-1 .8-1.500 0-2.500" /></>,
};

export function Icon({ kind, className }: { kind: IconKind; className?: string }) {
  return <svg className={className} viewBox="0 0 24 24" aria-hidden="true"><g {...line} strokeWidth="1.5">{ICONS[kind]}</g></svg>;
}

export function UpmaArt() {
  return (
    <svg viewBox="0 0 240 180" aria-hidden="true">
      <g {...line} strokeWidth="2.200">
        <path d="M40 96h160c0 36-34 58-80 58S40 132 40 96Z" />
        <path d="M58 124c18 8 106 8 124 0" strokeDasharray="2 8" />
        <path d="M52 96c4-26 30-44 68-44s64 18 68 44" />
        <path d="M92 78c8-12 22-12 26-4-8 10-18 12-26 4Zm34-12c10-8 22-4 22 6-10 6-18 4-22-6Z" />
        <path d="M94 77l20-4M128 67l16 4" />
        <path d="M156 84c10-2 18 2 20 8M68 88c3-7 9-10 15-10" />
        <path d="M100 38c-8-10 8-14 0-26M126 38c-8-10 8-14 0-26" opacity=".6" />
      </g>
      <g fill="currentColor">{[[84, 90], [104, 68], [112, 88], [138, 86], [160, 74], [124, 76], [150, 92], [74, 80]].map(([x, y]) => <circle key={`${x}-${y}`} cx={x} cy={y} r="2.600" />)}</g>
    </svg>
  );
}

export function CholePuriArt() {
  return (
    <svg viewBox="0 0 240 180" aria-hidden="true">
      <g {...line} strokeWidth="2.200">
        <path d="M18 112c0-24 22-40 52-40s52 16 52 40c0 12-22 20-52 20s-52-8-52-20Z" />
        <path d="M34 100c8-12 22-18 36-18" />
        <path d="M40 130c6 14 22 22 44 22 24 0 42-9 46-24" />
        <path d="M128 98h96c0 30-20 46-48 46s-48-16-48-46Z" />
        <ellipse cx="176" cy="98" rx="48" ry="13" />
        <path d="M150 66c-8-10 8-14 0-26M182 62c-8-10 8-14 0-26" opacity=".6" />
        <path d="M188 92c8-16 22-18 28-12-6 12-16 16-28 12Z" />
      </g>
      <g {...line} strokeWidth="2">{[[150, 96], [164, 101], [166, 90], [180, 97], [195, 103], [141, 102]].map(([x, y]) => <circle key={`${x}-${y}`} cx={x} cy={y} r="5" />)}</g>
    </svg>
  );
}

export function SandwichArt() {
  return (
    <svg viewBox="0 0 320 220" aria-hidden="true">
      <g {...line} strokeWidth="2.600">
        <path d="M36 118 150 30c4-3 9-3 13 0l121 88Z" />
        <path d="M36 118v16h248v-16" />
        <path d="M40 134c12 14 24-6 38 6s26-8 40 4 28-10 42 2 28-8 42 4 24-12 42-2 26-8 38-14" />
        <path d="M44 150h232v18c0 4-3 6-7 6H51c-4 0-7-2-7-6Z" />
        <path d="M104 100 160 56M136 104l52-42M172 104l32-26M92 78l22-18" opacity=".75" />
        <path d="M20 192h280" />
        <path d="M122 16c-8-8 8-10 0-18M196 22c-8-10 8-12 0-20" opacity=".6" />
      </g>
    </svg>
  );
}
