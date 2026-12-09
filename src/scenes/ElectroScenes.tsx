import React from 'react';
import {interpolate, random, spring, useCurrentFrame, useVideoConfig} from 'remotion';
import {C, FONT} from '../theme';
import {SceneProps} from '../types';
import {useStage} from '../components/stage';

const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;
const at = (lineStarts: number[], i: number) => lineStarts[Math.min(Math.max(i, 0), lineStarts.length - 1)] ?? 0;
const ZN = '#aeb7c4';
const CU = '#d9824a';
const CUSOL = '#2f6fd6';
const ZNSOL = '#cfd8e8';

// A point at fraction t (0..1) along a polyline.
const along = (pts: [number, number][], t: number): [number, number] => {
  const seg = pts.slice(1).map((p, i) => Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1]));
  const total = seg.reduce((a, b) => a + b, 0);
  let d = ((t % 1) + 1) % 1 * total;
  for (let i = 0; i < seg.length; i++) {
    if (d <= seg[i]) {
      const k = d / seg[i];
      return [pts[i][0] + (pts[i + 1][0] - pts[i][0]) * k, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * k];
    }
    d -= seg[i];
  }
  return pts[pts.length - 1];
};

type Beaker = {x: number; y: number; w: number; h: number; sol: string; solOpacity: number};
const BeakerShape: React.FC<{b: Beaker; level?: number}> = ({b, level = 0.22}) => (
  <g>
    <rect x={b.x} y={b.y + b.h * level} width={b.w} height={b.h * (1 - level)} fill={b.sol} opacity={b.solOpacity} />
    <path d={`M ${b.x} ${b.y} L ${b.x} ${b.y + b.h} L ${b.x + b.w} ${b.y + b.h} L ${b.x + b.w} ${b.y}`} stroke="#ffffffaa" strokeWidth={5} fill="none" />
  </g>
);

// ---------------------------------------------------------------------------
// Daniell cell, NCERT Fig. 2.1 / 2.2.
// data: {mode?: 'cell' | 'lt' | 'eq' | 'gt', reading?: '1.10 V', labelsLine?: 0, flowLine?: 1, ionsLine?: 2}
//  cell: galvanic cell with a voltmeter; electrons Zn -> Cu
//  lt  : external voltage Eext < 1.1 V (same direction as cell)
//  eq  : Eext = 1.1 V, no current, no reaction
//  gt  : Eext > 1.1 V, electrons Cu -> Zn, Zn deposits, Cu dissolves (electrolytic cell)
export const DaniellCell: React.FC<SceneProps> = ({scene, lineStarts}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const s = useStage();
  const d = scene.data ?? {};
  const mode = (d.mode as string) ?? 'cell';
  const labelsAt = at(lineStarts, (d.labelsLine as number) ?? 0);
  const flowAt = at(lineStarts, (d.flowLine as number) ?? 1);
  const ionsAt = at(lineStarts, (d.ionsLine as number) ?? 2);
  const show = spring({frame, fps, config: {damping: 16}});
  const labels = spring({frame: frame - labelsAt, fps, config: {damping: 14}});
  const flow = interpolate(frame - flowAt, [0, 12], [0, 1], clamp);
  const ions = interpolate(frame - ionsAt, [0, 15], [0, 1], clamp);
  const v = s.vertical;

  const aw = v ? s.w : Math.min(s.w * 0.82, 1400);
  const ah = v ? s.h * 0.92 : s.h * 0.86;
  const ax = s.x + (s.w - aw) / 2;
  const ay = s.y + (v ? s.h * 0.04 : 0);
  const bw = aw * 0.34;
  const bh = ah * 0.5;
  const by = ay + ah - bh - (v ? 70 : 80);
  const L: Beaker = {x: ax + aw * 0.04, y: by, w: bw, h: bh, sol: ZNSOL, solOpacity: 0.25};
  const R: Beaker = {x: ax + aw * 0.62, y: by, w: bw, h: bh, sol: CUSOL, solOpacity: 0.45};
  const lc = L.x + bw / 2;
  const rc = R.x + bw / 2;
  const rodTop = ay + ah * 0.2;
  const rodBot = by + bh * 0.82;
  const rodW = v ? 22 : 30;
  const wireY = ay + ah * 0.04;
  const liq = by + bh * 0.22;
  const bridgeTop = by - (v ? 30 : 46);
  const bx1 = L.x + bw * 0.82;
  const bx2 = R.x + bw * 0.18;
  const mx = (lc + rc) / 2;
  const fs = v ? 32 : 34;

  const dirBase = mode === 'gt' ? -1 : mode === 'eq' ? 0 : 1; // +1: electrons Zn -> Cu
  const dir = d.decay && interpolate(frame - flowAt, [0, (d.decayFrames as number) ?? 300], [0, 1], clamp) > 0.99 ? 0 : dirBase;
  const path: [number, number][] = [[lc, rodTop], [lc, wireY], [rc, wireY], [rc, rodTop]];
  const electrons = dir === 0 ? null : new Array(7).fill(0).map((_, i) => {
    const t = ((frame / 70 + i / 7) % 1) * dir;
    const [ex, ey] = along(path, t);
    return (
      <g key={i} opacity={flow}>
        <circle cx={ex} cy={ey} r={v ? 11 : 14} fill={C.accent} />
        <text x={ex} y={ey + 5} fontSize={v ? 13 : 16} fontWeight={800} textAnchor="middle" fill="#0b1026">e⁻</text>
      </g>
    );
  });
  // ion movement at the electrodes (cell / lt modes only)
  const ionDots = dir === 1 ? new Array(6).fill(0).map((_, i) => {
    const cyc = ((frame + i * 23) % 80) / 80;
    const zy = liq + 30 + (i / 6) * (rodBot - liq - 40);
    const zx = lc + rodW / 2 + 6 + cyc * bw * 0.32;
    const cx2 = rc - rodW / 2 - 6 - (1 - cyc) * bw * 0.32;
    return (
      <g key={i} opacity={ions}>
        <circle cx={zx} cy={zy} r={v ? 10 : 13} fill={ZN} opacity={1 - cyc * 0.6} />
        <circle cx={cx2} cy={zy} r={v ? 10 : 13} fill="#7fb3ff" opacity={0.4 + cyc * 0.6} />
      </g>
    );
  }) : null;

  // decay: voltmeter falls from 1.10 V to 0 over `decayFrames` after flowLine (cell reaches equilibrium)
  const decayK = d.decay ? interpolate(frame - flowAt, [0, (d.decayFrames as number) ?? 300], [0, 1], clamp) : 0;
  const meter = mode === 'cell'
    ? {label: 'V', value: d.decay ? `${(1.1 * (1 - decayK)).toFixed(2)} V` : (d.reading as string) ?? '1.10 V', color: decayK > 0.99 ? C.danger : '#ffffff'}
    : {label: 'Eext', value: mode === 'lt' ? '< 1.1 V' : mode === 'eq' ? '= 1.1 V' : '> 1.1 V', color: mode === 'gt' ? C.danger : C.accent};
  const leftNote = mode === 'gt' ? 'Zn deposits' : mode === 'eq' ? 'no reaction' : 'Zn → Zn²⁺ + 2e⁻';
  const rightNote = mode === 'gt' ? 'Cu dissolves' : mode === 'eq' ? 'no reaction' : 'Cu²⁺ + 2e⁻ → Cu';
  const leftRole = mode === 'gt' ? 'Zn electrode' : 'anode (−)';
  const rightRole = mode === 'gt' ? 'Cu electrode' : 'cathode (+)';

  return (
    <svg style={{position: 'absolute', left: 0, top: 0}} width="100%" height="100%" fontFamily={FONT} opacity={show}>
      {/* salt bridge */}
      <path d={`M ${bx1} ${liq + bh * 0.3} L ${bx1} ${bridgeTop} L ${bx2} ${bridgeTop} L ${bx2} ${liq + bh * 0.3}`} stroke="#ffffff55" strokeWidth={v ? 30 : 40} fill="none" strokeLinejoin="round" />
      <path d={`M ${bx1} ${liq + bh * 0.3} L ${bx1} ${bridgeTop} L ${bx2} ${bridgeTop} L ${bx2} ${liq + bh * 0.3}`} stroke="#0b1026" strokeWidth={v ? 20 : 28} fill="none" strokeLinejoin="round" opacity={0.75} />
      <text x={mx} y={bridgeTop + (v ? 46 : 60)} fontSize={fs * 0.8} fontWeight={700} textAnchor="middle" fill="#ffffffcc">salt bridge</text>
      <BeakerShape b={L} />
      <BeakerShape b={R} />
      {/* wire */}
      <path d={`M ${lc} ${rodTop} L ${lc} ${wireY} L ${rc} ${wireY} L ${rc} ${rodTop}`} stroke="#ffffffcc" strokeWidth={5} fill="none" />
      {/* rods */}
      <rect x={lc - rodW / 2} y={rodTop} width={rodW} height={rodBot - rodTop} rx={4} fill={ZN} />
      <rect x={rc - rodW / 2} y={rodTop} width={rodW} height={rodBot - rodTop} rx={4} fill={CU} />
      {ionDots}
      {electrons}
      {/* meter */}
      <g>
        <rect x={mx - (v ? 95 : 130)} y={wireY - (v ? 44 : 56)} width={v ? 190 : 260} height={v ? 88 : 112} rx={18} fill="#1b2350" stroke={meter.color} strokeWidth={4} />
        <text x={mx} y={wireY - (v ? 10 : 12)} fontSize={fs * 0.75} fontWeight={700} textAnchor="middle" fill="#ffffffaa">{meter.label}</text>
        <text x={mx} y={wireY + (v ? 30 : 38)} fontSize={fs * 1.1} fontWeight={800} textAnchor="middle" fill={meter.color}>{meter.value}</text>
      </g>
      {mode === 'eq' || (d.decay && dir === 0) ? (
        <text x={mx} y={wireY + (v ? 90 : 110)} fontSize={fs * 1.1} fontWeight={800} textAnchor="middle" fill={C.danger}>I = 0</text>
      ) : null}
      {/* labels */}
      <g opacity={labels} textAnchor="middle" fontWeight={800}>
        <text x={lc} y={by + bh + (v ? 34 : 44)} fontSize={fs} fill="#ffffff">Zn | ZnSO₄</text>
        <text x={rc} y={by + bh + (v ? 34 : 44)} fontSize={fs} fill="#ffffff">Cu | CuSO₄</text>
        <text x={lc} y={by + bh + (v ? 68 : 86)} fontSize={fs * 0.85} fill={C.cyan}>{leftRole}</text>
        <text x={rc} y={by + bh + (v ? 68 : 86)} fontSize={fs * 0.85} fill={C.accent}>{rightRole}</text>
        <text x={L.x + (v ? 0 : -10)} y={rodTop + 10} fontSize={fs * 0.75} textAnchor="end" fill="#ffffffcc" opacity={v ? 0 : 1}>{leftNote}</text>
        <text x={R.x + bw + 10} y={rodTop + 10} fontSize={fs * 0.75} textAnchor="start" fill="#ffffffcc" opacity={v ? 0 : 1}>{rightNote}</text>
      </g>
    </svg>
  );
};

// ---------------------------------------------------------------------------
// Copper sulphate solution in a zinc pot (NCERT Intext 2.2): zinc reduces Cu²⁺.
// Copper deposits on the zinc wall, Zn²⁺ ions go into the solution.
// data: {reactLine?: 1}
export const ZincPot: React.FC<SceneProps> = ({scene, lineStarts}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const s = useStage();
  const v = s.vertical;
  const t0 = at(lineStarts, (scene.data?.reactLine as number) ?? 1);
  const show = spring({frame, fps, config: {damping: 16}});
  const k = interpolate(frame - t0, [0, 240], [0, 1], clamp);
  const pw = v ? s.w * 0.78 : s.w * 0.42;
  const ph = v ? s.h * 0.62 : s.h * 0.66;
  const px = s.x + (s.w - pw) / 2;
  const py = s.y + (v ? s.h * 0.12 : s.h * 0.1);
  const wall = v ? 22 : 28;
  const liq = py + ph * 0.18;
  const fs = v ? 34 : 34;
  // Cu atoms deposited along the inner walls and bottom
  const sites = new Array(36).fill(0).map((_, i) => {
    const side = i % 3;
    const f = random(`cu${i}`);
    if (side === 0) return [px + wall + 8, liq + 20 + f * (py + ph - wall - liq - 30)];
    if (side === 1) return [px + pw - wall - 8, liq + 20 + f * (py + ph - wall - liq - 30)];
    return [px + wall + 20 + f * (pw - 2 * wall - 40), py + ph - wall - 8];
  });
  const cuDots = sites.map(([x, y], i) => (
    <circle key={`d${i}`} cx={x} cy={y} r={v ? 8 : 10} fill={CU} opacity={interpolate(k, [i / 40, i / 40 + 0.08], [0, 1], clamp)} />
  ));
  // Cu²⁺ ions moving to the wall, Zn²⁺ ions moving out
  const ions = new Array(10).fill(0).map((_, i) => {
    const cyc = ((frame + i * 19) % 90) / 90;
    const toLeft = i % 2 === 0;
    const y = liq + 40 + random(`iy${i}`) * (py + ph - wall - liq - 80);
    const cx = px + pw / 2;
    const wallX = toLeft ? px + wall + 14 : px + pw - wall - 14;
    const cuX = interpolate(cyc, [0, 1], [cx + (toLeft ? -30 : 30), wallX]);
    const znX = interpolate(cyc, [0, 1], [wallX, cx + (toLeft ? -60 : 60)]);
    return (
      <g key={`i${i}`} opacity={k > 0 ? 1 : 0}>
        <circle cx={cuX} cy={y} r={v ? 11 : 13} fill="#7fb3ff" opacity={1 - cyc} />
        <circle cx={znX} cy={y + 18} r={v ? 11 : 13} fill={ZN} opacity={cyc} />
      </g>
    );
  });
  return (
    <svg style={{position: 'absolute', left: 0, top: 0}} width="100%" height="100%" fontFamily={FONT} opacity={show}>
      <rect x={px + wall} y={liq} width={pw - 2 * wall} height={py + ph - wall - liq} fill={CUSOL} opacity={0.45} />
      <path d={`M ${px} ${py} L ${px} ${py + ph} L ${px + pw} ${py + ph} L ${px + pw} ${py}`} stroke={ZN} strokeWidth={wall * 2} fill="none" strokeLinejoin="round" />
      {cuDots}
      {ions}
      <g fontWeight={800} textAnchor="middle">
        <text x={px + pw / 2} y={py - 24} fontSize={fs} fill={ZN}>zinc pot</text>
        <text x={px + pw / 2} y={liq + 60} fontSize={fs} fill="#ffffff">CuSO₄ solution</text>
        <g opacity={k > 0 ? 1 : 0}>
          <text x={px + pw / 2} y={py + ph + (v ? 50 : 60)} fontSize={fs * 0.9} fill={CU}>Cu deposits on the pot</text>
          <text x={px + pw / 2} y={py + ph + (v ? 92 : 108)} fontSize={fs * 0.9} fill={ZN}>Zn²⁺ goes into solution</text>
        </g>
      </g>
    </svg>
  );
};

// ---------------------------------------------------------------------------
// Standard hydrogen electrode, NCERT Fig. 2.3; optionally paired with a metal half-cell to measure E°.
// data: {labelsLine?: 0, zeroLine?: 1, pairLine?: n, right?: {metal, ion, reading, rod?, sol?}}
export const SHECell: React.FC<SceneProps> = ({scene, lineStarts}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const s = useStage();
  const d = scene.data ?? {};
  const v = s.vertical;
  const labels = spring({frame: frame - at(lineStarts, (d.labelsLine as number) ?? 0), fps, config: {damping: 14}});
  const zero = spring({frame: frame - at(lineStarts, (d.zeroLine as number) ?? 1), fps, config: {damping: 12}});
  const hasPair = d.pairLine !== undefined;
  const pair = hasPair ? spring({frame: frame - at(lineStarts, d.pairLine as number), fps, config: {damping: 20}}) : 0;
  const right = (d.right as {metal: string; ion: string; reading: string; rod?: string; sol?: string}) ?? {metal: 'Cu', ion: 'Cu²⁺ (1 M)', reading: '0.34 V'};
  const roles = (d.roles as string[]) ?? ['anode (left)', 'cathode (right)'];
  const fs = v ? 30 : 32;

  const bw = v ? s.w * 0.4 : s.w * 0.24;
  const bh = v ? s.h * 0.42 : s.h * 0.5;
  const by = s.y + s.h - bh - (v ? 90 : 110);
  const soloX = s.x + (s.w - bw) / 2;
  const pairX = v ? s.x + s.w * 0.04 : s.x + s.w * 0.16;
  const sx = interpolate(pair, [0, 1], [soloX, pairX]);
  const sc = sx + bw / 2;
  const liq = by + bh * 0.22;
  // inner glass tube
  const tw = bw * 0.36;
  const tTop = by - bh * 0.42;
  const tBot = by + bh * 0.62;
  const foilW = tw * 0.62;
  const foilH = bh * 0.14;
  const foilY = tBot - foilH - 18;
  const bubbles = new Array(10).fill(0).map((_, i) => {
    const cyc = ((frame + i * 13) % 70) / 70;
    const side = i % 2 ? 1 : -1;
    const bx = sc + side * (tw / 2 + 8 + cyc * bw * 0.14) + Math.sin(frame / 6 + i) * 3;
    const byy = tBot - cyc * (tBot - liq - 10);
    return <circle key={i} cx={bx} cy={byy} r={v ? 6 : 8} fill="none" stroke="#ffffffcc" strokeWidth={2} opacity={1 - cyc} />;
  });
  const inBubbles = new Array(5).fill(0).map((_, i) => {
    const cyc = ((frame + i * 14) % 70) / 70;
    return <circle key={i} cx={sc + (i - 2) * 8} cy={tTop + 40 + cyc * (foilY - tTop - 40)} r={v ? 5 : 7} fill="none" stroke="#ffffff99" strokeWidth={2} />;
  });

  // right half-cell
  const rx = v ? s.x + s.w * 0.56 : s.x + s.w * 0.6;
  const rc = rx + bw / 2;
  const rodTop = tTop + 20;
  const wireY = tTop - (v ? 60 : 70);
  const mx = (sc + rc) / 2;

  return (
    <svg style={{position: 'absolute', left: 0, top: 0}} width="100%" height="100%" fontFamily={FONT}>
      {/* SHE beaker */}
      <BeakerShape b={{x: sx, y: by, w: bw, h: bh, sol: C.water, solOpacity: 0.22}} />
      {bubbles}
      {/* glass tube */}
      <rect x={sc - tw / 2} y={tTop} width={tw} height={tBot - tTop} fill="#ffffff0c" stroke="#ffffffaa" strokeWidth={4} />
      {inBubbles}
      {/* H2 inlet */}
      <path d={`M ${sc + tw / 2} ${tTop + 40} L ${sc + tw / 2 + bw * 0.32} ${tTop + 40}`} stroke="#ffffffaa" strokeWidth={14} />
      <text x={sc + tw / 2 + bw * 0.34} y={tTop + 50} fontSize={fs * 0.9} fontWeight={800} fill={C.hydrogen} opacity={hasPair ? 1 - pair : 1}>← H₂ (g, 1 bar)</text>
      {/* Pt wire + foil */}
      <line x1={sc} x2={sc} y1={tTop - 30} y2={foilY} stroke="#d6d6d6" strokeWidth={4} />
      <rect x={sc - foilW / 2} y={foilY} width={foilW} height={foilH} fill="#1a1a1a" stroke="#888" strokeWidth={3} />
      <g opacity={labels} fontWeight={800}>
        <text x={sx - 14} y={foilY + foilH / 2 + 10} fontSize={fs * 0.8} textAnchor="end" fill="#ffffffdd" opacity={hasPair ? 1 - pair : 1}>Pt (platinum black) →</text>
        <text x={sc} y={by + bh + (v ? 36 : 46)} fontSize={fs} textAnchor="middle" fill="#ffffff">H⁺ (aq, 1 M)</text>
        <text x={sc} y={by + bh + (v ? 70 : 88)} fontSize={fs * 0.85} textAnchor="middle" fill={C.cyan}>{hasPair && pair > 0.5 ? `SHE • ${roles[0]}` : 'SHE'}</text>
      </g>
      <g opacity={zero} transform={`translate(${sc}, ${tTop - (v ? 70 : 80)}) scale(${0.6 + 0.4 * zero})`}>
        <rect x={v ? -90 : -120} y={-36} width={v ? 180 : 240} height={64} rx={16} fill="#1b2350" stroke={C.accent} strokeWidth={4} opacity={hasPair ? 1 - pair : 1} />
        <text x={0} y={10} fontSize={fs * 1.1} fontWeight={800} textAnchor="middle" fill={C.accent} opacity={hasPair ? 1 - pair : 1}>E° = 0 V</text>
      </g>
      {hasPair ? (
        <g opacity={pair}>
          <BeakerShape b={{x: rx, y: by, w: bw, h: bh, sol: right.sol ?? CUSOL, solOpacity: 0.4}} />
          <rect x={rc - (v ? 11 : 15)} y={rodTop} width={v ? 22 : 30} height={by + bh * 0.82 - rodTop} rx={4} fill={right.rod ?? CU} />
          <path d={`M ${sc} ${tTop - 30} L ${sc} ${wireY} L ${rc} ${wireY} L ${rc} ${rodTop}`} stroke="#ffffffcc" strokeWidth={5} fill="none" />
          <path d={`M ${sx + bw * 0.85} ${liq + bh * 0.3} L ${sx + bw * 0.85} ${by - 30} L ${rx + bw * 0.15} ${by - 30} L ${rx + bw * 0.15} ${liq + bh * 0.3}`} stroke="#ffffff55" strokeWidth={v ? 26 : 34} fill="none" strokeLinejoin="round" />
          <rect x={mx - (v ? 90 : 120)} y={wireY - 48} width={v ? 180 : 240} height={96} rx={18} fill="#1b2350" stroke={C.accent} strokeWidth={4} />
          <text x={mx} y={wireY - 12} fontSize={fs * 0.7} fontWeight={700} textAnchor="middle" fill="#ffffffaa">emf</text>
          <text x={mx} y={wireY + 32} fontSize={fs * 1.2} fontWeight={800} textAnchor="middle" fill={C.accent}>{right.reading}</text>
          <text x={rc} y={by + bh + (v ? 36 : 46)} fontSize={fs} fontWeight={800} textAnchor="middle" fill="#ffffff">{right.ion} | {right.metal}</text>
          <text x={rc} y={by + bh + (v ? 70 : 88)} fontSize={fs * 0.85} fontWeight={800} textAnchor="middle" fill={C.accent}>{roles[1]}</text>        </g>
      ) : null}
    </svg>
  );
};
