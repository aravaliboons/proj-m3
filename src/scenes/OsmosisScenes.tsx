import React from 'react';
import {interpolate, random, spring, useCurrentFrame, useVideoConfig} from 'remotion';
import {C, FONT} from '../theme';
import {SceneProps} from '../types';
import {useStage} from '../components/stage';

const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;
const at = (lineStarts: number[], i: number) => lineStarts[Math.min(Math.max(i, 0), lineStarts.length - 1)] ?? 0;

// ---------------------------------------------------------------------------
// Tank split by a semipermeable membrane (NCERT Fig. 1.9 - 1.11).
// Left: pure solvent. Right: solution (solute = yellow squares).
// data: {mode: 'osmosis' | 'pressure' | 'reverse', actionLine?: 1}
//  osmosis : solvent crosses left -> right, right level rises
//  pressure: piston on the solution side; flow stops (osmotic pressure Π)
//  reverse : piston pushes harder than Π; pure solvent flows right -> left
export const OsmosisTank: React.FC<SceneProps> = ({scene, lineStarts}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const s = useStage();
  const mode = (scene.data?.mode as string) ?? 'osmosis';
  const actAt = at(lineStarts, (scene.data?.actionLine as number) ?? 1);
  const act = spring({frame: frame - actAt, fps, config: {damping: 30, mass: 4}});
  const w = s.vertical ? s.w * 0.9 : s.w * 0.56;
  const h = s.vertical ? s.h * 0.72 : s.h * 0.84;
  const x = s.vertical ? s.x + (s.w - w) / 2 : s.x + s.w * 0.04;
  const y = s.vertical ? s.y + s.h * 0.2 : s.y + s.h * 0.08;
  const mid = x + w / 2;
  const base = y + h * 0.45; // starting liquid level
  const shift = h * 0.14;
  // levels: osmosis -> right rises; pressure -> stays level; reverse -> right falls
  const leftTop = mode === 'osmosis' ? base + shift * act : mode === 'reverse' ? base - shift * act : base;
  const rightTop = mode === 'osmosis' ? base - shift * act : mode === 'reverse' ? base + shift * act : base;
  const flowDir = mode === 'reverse' ? -1 : mode === 'osmosis' ? 1 : 0; // +1 = left -> right
  const flowOn = mode === 'pressure' ? 0 : interpolate(frame - actAt, [0, 10], [0, 1], clamp);
  const r = s.vertical ? 11 : 13;
  // solvent molecules drifting in each side
  const water = (side: 0 | 1) =>
    new Array(18).fill(0).map((_, i) => {
      const top = side === 0 ? leftTop : rightTop;
      const px = (side === 0 ? x : mid) + 20 + random(`w${side}x${i}`) * (w / 2 - 40) + Math.sin(frame / 9 + i) * 6;
      const py = top + 20 + random(`w${side}y${i}`) * (y + h - top - 40) + Math.cos(frame / 10 + i) * 6;
      return <circle key={`w${side}${i}`} cx={px} cy={py} r={r} fill={C.water} />;
    });
  const solute = new Array(10).fill(0).map((_, i) => {
    const px = mid + 30 + random(`sx${i}`) * (w / 2 - 70) + Math.sin(frame / 11 + i) * 5;
    const py = rightTop + 25 + random(`sy${i}`) * (y + h - rightTop - 55);
    return <rect key={`s${i}`} x={px - r * 1.3} y={py - r * 1.3} width={r * 2.6} height={r * 2.6} rx={6} fill={C.accent} />;
  });
  // molecules crossing the membrane
  const crossers = new Array(6).fill(0).map((_, i) => {
    const ph = ((frame + i * 17) % 60) / 60;
    const cy = y + h * 0.62 + i * h * 0.055;
    const dx = interpolate(ph, [0, 1], [-70, 70]) * flowDir;
    return <circle key={`c${i}`} cx={mid + dx} cy={cy} r={r} fill={C.cyan} opacity={flowOn * (flowDir ? 1 : 0)} />;
  });
  const pistonOn = mode === 'osmosis' ? 0 : 1;
  const pistonY = rightTop - 22;
  const push = mode === 'reverse' ? 'P > Π' : 'Π';
  const tx = s.vertical ? s.x + s.w / 2 : x + w + (s.x + s.w - x - w) / 2;
  const caption =
    mode === 'osmosis' ? ['Solvent flows →', 'into the solution', '= OSMOSIS'] : mode === 'pressure' ? ['Extra pressure', 'stops the flow', '= OSMOTIC PRESSURE Π'] : ['Pressure > Π', 'pure solvent flows out', '= REVERSE OSMOSIS'];
  return (
    <svg style={{position: 'absolute', left: 0, top: 0}} width="100%" height="100%" fontFamily={FONT}>
      <rect x={x} y={leftTop} width={w / 2} height={y + h - leftTop} fill={C.water} opacity={0.18} />
      <rect x={mid} y={rightTop} width={w / 2} height={y + h - rightTop} fill={C.accent} opacity={0.12} />
      <path d={`M ${x} ${y} L ${x} ${y + h} L ${x + w} ${y + h} L ${x + w} ${y}`} stroke="#ffffffaa" strokeWidth={6} fill="none" />
      <line x1={mid} x2={mid} y1={y + 10} y2={y + h} stroke="#ffffff" strokeWidth={5} strokeDasharray="14 10" />
      {water(0)}
      {water(1)}
      {solute}
      {crossers}
      {pistonOn ? (
        <g opacity={act}>
          <rect x={mid + 8} y={pistonY} width={w / 2 - 16} height={20} fill="#c9d2ff" />
          <rect x={mid + w / 4 - 10} y={y - 70} width={20} height={pistonY - y + 70} fill="#c9d2ff" />
          <text x={mid + w / 4 + 30} y={y - 20} fontSize={44} fontWeight={800} fill={mode === 'reverse' ? C.danger : C.accent}>
            ↓ {push}
          </text>
        </g>
      ) : null}
      {mode === 'pressure' ? (
        <text x={mid} y={y + h * 0.7} fontSize={64} fontWeight={800} textAnchor="middle" fill={C.danger} opacity={act}>✕</text>
      ) : null}
      <g fontSize={s.vertical ? 30 : 34} fontWeight={800} textAnchor="middle">
        <text x={x + w / 4} y={y + h + 50} fill={C.water}>pure solvent</text>
        <text x={mid + w / 4} y={y + h + 50} fill={C.accent}>solution</text>
        <text x={mid} y={y - 16} fill="#fff" fontSize={28}>SPM</text>
      </g>
      {!s.vertical ? (
        <g textAnchor="middle" fontWeight={800} opacity={interpolate(frame - actAt, [10, 30], [0, 1], clamp)}>
          <text x={tx} y={y + h * 0.3} fontSize={42} fill="#fff">{caption[0]}</text>
          <text x={tx} y={y + h * 0.3 + 60} fontSize={42} fill="#fff">{caption[1]}</text>
          <text x={tx} y={y + h * 0.3 + 140} fontSize={46} fill={C.accent}>{caption[2]}</text>
        </g>
      ) : null}
    </svg>
  );
};

// ---------------------------------------------------------------------------
// Red blood cells in isotonic (0.9% NaCl), hypertonic (> 0.9%) and hypotonic (< 0.9%) solutions.
// data: {lines?: [iso, hyper, hypo]} each panel appears on its line
export const CellTonicity: React.FC<SceneProps> = ({scene, lineStarts}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const s = useStage();
  const ls = (scene.data?.lines as number[]) ?? [0, 1, 2];
  const panels = [
    {title: 'Isotonic', sub: '0.9% NaCl (normal saline)', scale: 1, color: C.cl, note: 'no net flow'},
    {title: 'Hypertonic', sub: '> 0.9% NaCl', scale: 0.62, color: C.danger, note: 'water out → shrinks'},
    {title: 'Hypotonic', sub: '< 0.9% NaCl', scale: 1.32, color: C.cyan, note: 'water in → swells'},
  ];
  const gap = 40;
  const pw = (s.w - gap * 2) / 3;
  const ph = s.h * (s.vertical ? 0.6 : 0.8);
  const py = s.y + (s.h - ph) / 2;
  return (
    <svg style={{position: 'absolute', left: 0, top: 0}} width="100%" height="100%" fontFamily={FONT}>
      {panels.map((p, i) => {
        const show = spring({frame: frame - at(lineStarts, ls[i]), fps, config: {damping: 14}});
        const change = spring({frame: frame - at(lineStarts, ls[i]) - 20, fps, config: {damping: 30, mass: 3}});
        const k = interpolate(change, [0, 1], [1, p.scale]);
        const px = s.x + i * (pw + gap);
        const cx = px + pw / 2;
        const cy = py + ph * 0.52;
        const R = Math.min(pw, ph) * 0.2;
        const arrows = i === 0 ? [] : [0, 1, 2, 3, 4, 5].map((a) => {
          const ang = (a / 6) * Math.PI * 2;
          const cyc = ((frame + a * 10) % 50) / 50;
          const d0 = i === 1 ? R * k + 10 : R * k + 90;
          const d1 = i === 1 ? R * k + 90 : R * k + 10;
          const d = interpolate(cyc, [0, 1], [d0, d1]);
          return <circle key={a} cx={cx + Math.cos(ang) * d} cy={cy + Math.sin(ang) * d} r={8} fill={C.water} opacity={(1 - cyc) * change} />;
        });
        return (
          <g key={i} opacity={show}>
            <rect x={px} y={py} width={pw} height={ph} rx={24} fill="#4fa8ff14" stroke={p.color} strokeWidth={4} />
            <text x={cx} y={py + 56} textAnchor="middle" fontSize={s.vertical ? 32 : 44} fontWeight={800} fill={p.color}>{p.title}</text>
            <text x={cx} y={py + 100} textAnchor="middle" fontSize={s.vertical ? 22 : 30} fontWeight={600} fill="#fff">{p.sub}</text>
            <ellipse cx={cx} cy={cy} rx={R * k * 1.15} ry={R * k} fill="#e0435e" stroke="#ff9aaa" strokeWidth={5} />
            <ellipse cx={cx} cy={cy} rx={R * k * 0.5} ry={R * k * 0.35} fill="#b8324a" />
            {arrows}
            <text x={cx} y={py + ph - 36} textAnchor="middle" fontSize={s.vertical ? 22 : 32} fontWeight={700} fill="#ffffffdd">{p.note}</text>
          </g>
        );
      })}
    </svg>
  );
};

// ---------------------------------------------------------------------------
// Dissociation (KCl -> K+ + Cl-, more particles) and association (acetic acid dimers in benzene, fewer).
// data: {dissLine?: 0, assocLine?: 1}
export const Particles: React.FC<SceneProps> = ({scene, lineStarts}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const s = useStage();
  const dAt = at(lineStarts, (scene.data?.dissLine as number) ?? 0);
  const aAt = at(lineStarts, (scene.data?.assocLine as number) ?? 1);
  const d = spring({frame: frame - dAt - 20, fps, config: {damping: 20}});
  const a = spring({frame: frame - aAt - 20, fps, config: {damping: 20}});
  const dShow = spring({frame: frame - dAt, fps, config: {damping: 14}});
  const aShow = spring({frame: frame - aAt, fps, config: {damping: 14}});
  const gap = s.vertical ? 40 : 80;
  const pw = s.vertical ? s.w : (s.w - gap) / 2;
  const ph = s.vertical ? (s.h - gap) / 2 : s.h * 0.8;
  const p1 = {x: s.x, y: s.vertical ? s.y : s.y + s.h * 0.1};
  const p2 = s.vertical ? {x: s.x, y: s.y + ph + gap} : {x: s.x + pw + gap, y: s.y + s.h * 0.1};
  const r = s.vertical ? 20 : 26;
  const grid = (px: number, py: number, i: number) => ({
    x: px + pw * (0.2 + 0.6 * ((i % 3) / 2)),
    y: py + ph * (0.35 + 0.42 * Math.floor(i / 3) / 1),
  });
  const kcl = new Array(6).fill(0).map((_, i) => {
    const g = grid(p1.x, p1.y, i);
    const off = d * 55;
    return (
      <g key={`k${i}`}>
        <circle cx={g.x - off} cy={g.y} r={r} fill={C.na} />
        <text x={g.x - off} y={g.y + 9} fontSize={22} fontWeight={800} textAnchor="middle" fill="#fff">K⁺</text>
        <circle cx={g.x + off + (1 - d) * r * 1.6} cy={g.y} r={r * 1.15} fill={C.cl} />
        <text x={g.x + off + (1 - d) * r * 1.6} y={g.y + 9} fontSize={20} fontWeight={800} textAnchor="middle" fill="#0b1026">Cl⁻</text>
      </g>
    );
  });
  const acid = new Array(6).fill(0).map((_, i) => {
    const pair = Math.floor(i / 2);
    const g = grid(p2.x, p2.y, pair * 2 % 6);
    const home = grid(p2.x, p2.y, i);
    const tgt = {x: grid(p2.x, p2.y, pair).x + (i % 2 ? r * 1.1 : -r * 1.1), y: grid(p2.x, p2.y, pair).y};
    void g;
    return (
      <circle key={`a${i}`} cx={interpolate(a, [0, 1], [home.x, tgt.x])} cy={interpolate(a, [0, 1], [home.y, tgt.y])} r={r} fill={C.cyan} />
    );
  });
  return (
    <svg style={{position: 'absolute', left: 0, top: 0}} width="100%" height="100%" fontFamily={FONT}>
      <g opacity={dShow}>
        <rect x={p1.x} y={p1.y} width={pw} height={ph} rx={24} fill="#ffffff08" stroke={C.cl} strokeWidth={4} />
        <text x={p1.x + pw / 2} y={p1.y + 56} textAnchor="middle" fontSize={s.vertical ? 34 : 40} fontWeight={800} fill={C.cl}>Dissociation: KCl → K⁺ + Cl⁻</text>
        {kcl}
        <text x={p1.x + pw / 2} y={p1.y + ph - 30} textAnchor="middle" fontSize={s.vertical ? 30 : 36} fontWeight={800} fill={C.accent} opacity={d}>
          particles ×2 → i ≈ 2
        </text>
      </g>
      <g opacity={aShow}>
        <rect x={p2.x} y={p2.y} width={pw} height={ph} rx={24} fill="#ffffff08" stroke={C.cyan} strokeWidth={4} />
        <text x={p2.x + pw / 2} y={p2.y + 56} textAnchor="middle" fontSize={s.vertical ? 30 : 36} fontWeight={800} fill={C.cyan}>Association: acetic acid in benzene</text>
        {acid}
        <text x={p2.x + pw / 2} y={p2.y + ph - 30} textAnchor="middle" fontSize={s.vertical ? 30 : 36} fontWeight={800} fill={C.accent} opacity={a}>
          particles ÷2 → i ≈ 0.5
        </text>
      </g>
    </svg>
  );
};
