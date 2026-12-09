import React from 'react';
import {interpolate, random, spring, useCurrentFrame, useVideoConfig} from 'remotion';
import {C, FONT} from '../theme';
import {SceneProps} from '../types';
import {useStage} from '../components/stage';

const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;
const at = (lineStarts: number[], i: number) => lineStarts[Math.min(Math.max(i, 0), lineStarts.length - 1)] ?? 0;
const CU = '#d9824a';
const CUSOL = '#2f6fd6';
const PB = '#8a93a6';
const PBO2 = '#5a3b2e';
const PBSO4 = '#f2f2f2';
const IRON = '#7d8794';
const RUST = '#b5532a';

const Svg: React.FC<{children: React.ReactNode; opacity?: number}> = ({children, opacity = 1}) => (
  <svg style={{position: 'absolute', left: 0, top: 0}} width="100%" height="100%" fontFamily={FONT} opacity={opacity}>
    {children}
  </svg>
);

// ---------------------------------------------------------------------------
// Molar conductivity vs c½ (NCERT Fig. 2.6), schematic: KCl (strong) nearly straight, slow rise on dilution;
// acetic acid (weak) rises steeply near zero concentration.
// data: {reveal?: [kclLine, acidLine, extrapLine]}
export const LambdaGraph: React.FC<SceneProps> = ({scene, lineStarts}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const s = useStage();
  const v = s.vertical;
  const rv = (scene.data?.reveal as number[]) ?? [0, 1, 2];
  const draw = (i: number) => interpolate(frame - at(lineStarts, rv[i]), [0, 40], [0, 1], clamp);
  const lab = (i: number) => spring({frame: frame - at(lineStarts, rv[i]) - 30, fps, config: {damping: 14}});
  const gw = v ? s.w * 0.8 : s.w * 0.56;
  const gh = v ? s.h * 0.66 : s.h * 0.76;
  const gx = v ? s.x + s.w * 0.14 : s.x + s.w * 0.22;
  const gy = s.y + (v ? s.h * 0.08 : s.h * 0.06);
  const X = (u: number) => gx + u * gw;
  const Y = (u: number) => gy + gh - u * gh;
  const fs = v ? 28 : 32;
  const N = 40;
  const kcl = (u: number) => 0.86 - 0.22 * u; // Λm = Λ°m − A c½
  const acid = (u: number) => 0.05 + 0.6 * Math.exp(-u / 0.06); // steep near zero
  const path = (f: (u: number) => number, from: number, to: number, k: number) =>
    new Array(N + 1).fill(0).map((_, i) => {
      const u = from + ((to - from) * i * k) / N;
      return `${i ? 'L' : 'M'} ${X(u)} ${Y(f(u))}`;
    }).join(' ');
  return (
    <Svg>
      <line x1={gx} y1={gy} x2={gx} y2={gy + gh} stroke="#ffffffcc" strokeWidth={4} />
      <line x1={gx} y1={gy + gh} x2={gx + gw} y2={gy + gh} stroke="#ffffffcc" strokeWidth={4} />
      <text x={gx + gw / 2} y={gy + gh + 56} fontSize={fs} fontWeight={700} textAnchor="middle" fill="#ffffffcc">c½ (mol L⁻¹)½ →</text>
      <text x={gx - 30} y={gy + gh / 2} fontSize={fs} fontWeight={700} textAnchor="middle" fill="#ffffffcc" transform={`rotate(-90 ${gx - 30} ${gy + gh / 2})`}>Λm (S cm² mol⁻¹) →</text>
      <path d={path(kcl, 0.04, 1, draw(0))} stroke={C.cyan} strokeWidth={7} fill="none" />
      <path d={path(acid, 0.012, 1, draw(1))} stroke={C.accent} strokeWidth={7} fill="none" />
      <line x1={X(0)} y1={Y(kcl(0))} x2={X(0.04)} y2={Y(kcl(0.04))} stroke={C.cyan} strokeWidth={5} strokeDasharray="10 8" opacity={draw(2)} />
      <circle cx={X(0)} cy={Y(kcl(0))} r={10} fill={C.cyan} opacity={draw(2)} />
      <g fontWeight={800}>
        <text x={X(0.62)} y={Y(kcl(0.62)) - 22} fontSize={fs} fill={C.cyan} opacity={lab(0)}>KCl (strong)</text>
        <text x={X(0.2)} y={Y(acid(0.2)) - 24} fontSize={fs} fill={C.accent} opacity={lab(1)}>CH₃COOH (weak)</text>
        <text x={X(0) + 22} y={Y(kcl(0)) - 18} fontSize={fs} fill={C.cyan} opacity={lab(2)}>Λ°m</text>
      </g>
      <text x={gx + gw} y={gy + 10} fontSize={fs * 0.7} textAnchor="end" fill="#ffffff88">schematic (NCERT Fig. 2.6)</text>
    </Svg>
  );
};

// ---------------------------------------------------------------------------
// Electrolytic cell: two copper strips in CuSO₄ with a DC source (NCERT 2.5).
// Cu²⁺ moves to the cathode (−) and deposits; the anode (+) copper dissolves.
// data: {flowLine?: 1}
export const Electrolysis: React.FC<SceneProps> = ({scene, lineStarts}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const s = useStage();
  const v = s.vertical;
  const t0 = at(lineStarts, (scene.data?.flowLine as number) ?? 1);
  const show = spring({frame, fps, config: {damping: 16}});
  const on = interpolate(frame - t0, [0, 12], [0, 1], clamp);
  const grow = interpolate(frame - t0, [0, 400], [0, 1], clamp);
  const bw = v ? s.w * 0.84 : s.w * 0.46;
  const bh = v ? s.h * 0.5 : s.h * 0.56;
  const bx = s.x + (s.w - bw) / 2;
  const by = s.y + s.h - bh - (v ? 110 : 90);
  const liq = by + bh * 0.18;
  const ax = bx + bw * 0.2; // anode (+) left
  const cx = bx + bw * 0.8; // cathode (−) right
  const rodTop = by - bh * 0.32;
  const rodBot = by + bh * 0.85;
  const rw = v ? 26 : 32;
  const wireY = s.y + (v ? s.h * 0.08 : s.h * 0.04);
  const fs = v ? 32 : 34;
  const anodeW = rw * (1 - 0.35 * grow);
  const cathW = rw * (1 + 0.6 * grow);
  const ions = new Array(9).fill(0).map((_, i) => {
    const cyc = ((frame + i * 21) % 90) / 90;
    const y = liq + 40 + random(`e${i}`) * (rodBot - liq - 60);
    const x = interpolate(cyc, [0, 1], [ax + 30, cx - cathW / 2 - 8]);
    return <circle key={i} cx={x} cy={y} r={v ? 11 : 13} fill="#7fb3ff" opacity={on * (1 - cyc * 0.5)} />;
  });
  const electrons = new Array(6).fill(0).map((_, i) => {
    // from anode up, across through the source, down to cathode
    const cyc = ((frame / 60 + i / 6) % 1);
    const pts: [number, number][] = [[ax, rodTop], [ax, wireY], [cx, wireY], [cx, rodTop]];
    const seg = [rodTop - wireY, cx - ax, rodTop - wireY];
    let d = cyc * (seg[0] + seg[1] + seg[2]);
    let p: [number, number] = pts[0];
    for (let k = 0; k < 3; k++) {
      if (d <= seg[k]) {
        const f = d / seg[k];
        p = [pts[k][0] + (pts[k + 1][0] - pts[k][0]) * f, pts[k][1] + (pts[k + 1][1] - pts[k][1]) * f];
        break;
      }
      d -= seg[k];
    }
    return <circle key={i} cx={p[0]} cy={p[1]} r={v ? 9 : 11} fill={C.accent} opacity={on} />;
  });
  return (
    <Svg opacity={show}>
      <rect x={bx} y={liq} width={bw} height={by + bh - liq} fill={CUSOL} opacity={0.42} />
      <path d={`M ${bx} ${by} L ${bx} ${by + bh} L ${bx + bw} ${by + bh} L ${bx + bw} ${by}`} stroke="#ffffffaa" strokeWidth={5} fill="none" />
      <path d={`M ${ax} ${rodTop} L ${ax} ${wireY} L ${cx} ${wireY} L ${cx} ${rodTop}`} stroke="#ffffffcc" strokeWidth={5} fill="none" />
      <rect x={ax - anodeW / 2} y={rodTop} width={anodeW} height={rodBot - rodTop} rx={4} fill={CU} />
      <rect x={cx - cathW / 2} y={rodTop} width={cathW} height={rodBot - rodTop} rx={4} fill={CU} />
      {ions}
      {electrons}
      {/* DC source (drawn over the electrons so its label stays readable) */}
      <rect x={(ax + cx) / 2 - (v ? 80 : 100)} y={wireY - 40} width={v ? 160 : 200} height={80} rx={16} fill="#1b2350" stroke={C.accent} strokeWidth={4} />
      <text x={(ax + cx) / 2} y={wireY + 12} fontSize={fs} fontWeight={800} textAnchor="middle" fill={C.accent}>DC</text>
      <g fontWeight={800} textAnchor="middle">
        <text x={ax} y={by + bh + 44} fontSize={fs} fill={C.cyan}>anode (+)</text>
        <text x={cx} y={by + bh + 44} fontSize={fs} fill={C.accent}>cathode (−)</text>
        <text x={ax} y={by + bh + 86} fontSize={fs * 0.8} fill="#ffffffcc" opacity={on}>Cu → Cu²⁺ + 2e⁻</text>
        <text x={cx} y={by + bh + 86} fontSize={fs * 0.8} fill="#ffffffcc" opacity={on}>Cu²⁺ + 2e⁻ → Cu</text>
        <text x={(ax + cx) / 2} y={liq + 50} fontSize={fs * 0.85} fill="#ffffff">CuSO₄ (aq)</text>
      </g>
    </Svg>
  );
};

// ---------------------------------------------------------------------------
// Lead storage battery (NCERT 2.6.2, Fig. 2.10): Pb anode, PbO₂ cathode, 38% H₂SO₄.
// data: {mode?: 'discharge' | 'charge', actLine?: 1}
//  discharge: PbSO₄ forms on both plates, electrons Pb -> PbO₂ through a bulb
//  charge   : external charger reverses it, PbSO₄ turns back into Pb and PbO₂
export const LeadBattery: React.FC<SceneProps> = ({scene, lineStarts}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const s = useStage();
  const v = s.vertical;
  const mode = (scene.data?.mode as string) ?? 'discharge';
  const t0 = at(lineStarts, (scene.data?.actLine as number) ?? 1);
  const show = spring({frame, fps, config: {damping: 16}});
  const p = interpolate(frame - t0, [0, 300], [0, 1], clamp);
  const cover = mode === 'discharge' ? p : 1 - p; // PbSO₄ coverage
  const on = interpolate(frame - t0, [0, 12], [0, 1], clamp);
  const bw = v ? s.w * 0.8 : s.w * 0.44;
  const bh = v ? s.h * 0.52 : s.h * 0.58;
  const bx = s.x + (s.w - bw) / 2;
  const by = s.y + s.h - bh - (v ? 110 : 90);
  const liq = by + bh * 0.14;
  const pw = bw * 0.14;
  const ph = bh * 0.7;
  const py = by + bh * 0.2;
  const lx = bx + bw * 0.24 - pw / 2; // Pb
  const rx = bx + bw * 0.76 - pw / 2; // PbO₂
  const top = s.y + (v ? s.h * 0.08 : s.h * 0.04);
  const fs = v ? 32 : 34;
  const dots = (x: number) =>
    new Array(14).fill(0).map((_, i) => (
      <circle key={`${x}${i}`} cx={x + random(`px${x}${i}`) * pw} cy={py + random(`py${x}${i}`) * ph} r={v ? 9 : 11} fill={PBSO4} opacity={interpolate(cover, [i / 16, i / 16 + 0.1], [0, 0.95], clamp)} />
    ));
  const dir = mode === 'discharge' ? 1 : -1;
  const elec = new Array(5).fill(0).map((_, i) => {
    const cyc = (frame / 55 + i / 5) % 1;
    const t = dir > 0 ? cyc : 1 - cyc;
    const x1 = lx + pw / 2;
    const x2 = rx + pw / 2;
    const segs = [py - top, x2 - x1, py - top];
    let d = t * (segs[0] + segs[1] + segs[2]);
    let pt: [number, number] = [x1, py];
    if (d <= segs[0]) pt = [x1, py - d];
    else if ((d -= segs[0]) <= segs[1]) pt = [x1 + d, top];
    else pt = [x2, top + (d - segs[1])];
    return <circle key={i} cx={pt[0]} cy={pt[1]} r={v ? 9 : 11} fill={C.accent} opacity={on} />;
  });
  const mid = (lx + rx + pw) / 2;
  return (
    <Svg opacity={show}>
      <rect x={bx} y={liq} width={bw} height={by + bh - liq} fill="#9fd3ff" opacity={0.18} />
      <rect x={bx} y={by} width={bw} height={bh} rx={10} stroke="#ffffffaa" strokeWidth={5} fill="none" />
      <path d={`M ${lx + pw / 2} ${py} L ${lx + pw / 2} ${top} L ${rx + pw / 2} ${top} L ${rx + pw / 2} ${py}`} stroke="#ffffffcc" strokeWidth={5} fill="none" />
      {elec}
      {mode === 'discharge' ? (
        <g>
          <circle cx={mid} cy={top} r={v ? 34 : 40} fill={C.accent} opacity={0.25 + 0.6 * (1 - p) * on} />
          <text x={mid} y={top + 12} fontSize={fs} textAnchor="middle">💡</text>
        </g>
      ) : (
        <g>
          <rect x={mid - (v ? 90 : 110)} y={top - 38} width={v ? 180 : 220} height={76} rx={14} fill="#1b2350" stroke={C.cl} strokeWidth={4} />
          <text x={mid} y={top + 12} fontSize={fs * 0.9} fontWeight={800} textAnchor="middle" fill={C.cl}>charger</text>
        </g>
      )}
      <rect x={lx} y={py} width={pw} height={ph} rx={6} fill={PB} />
      <rect x={rx} y={py} width={pw} height={ph} rx={6} fill={PBO2} />
      {dots(lx)}
      {dots(rx)}
      <g fontWeight={800} textAnchor="middle">
        <text x={lx + pw / 2} y={by + bh + 44} fontSize={fs} fill={C.cyan}>Pb (anode)</text>
        <text x={rx + pw / 2} y={by + bh + 44} fontSize={fs} fill={C.accent}>PbO₂ (cathode)</text>
        <text x={mid} y={by + bh * 0.95} fontSize={fs * 0.8} fill="#ffffffcc">38% H₂SO₄</text>
        <text x={mid} y={by + bh + 90} fontSize={fs * 0.85} fill={PBSO4} opacity={on}>
          {mode === 'discharge' ? 'PbSO₄ forms on both plates' : 'PbSO₄ → Pb and PbO₂'}
        </text>
      </g>
    </Svg>
  );
};

// ---------------------------------------------------------------------------
// H₂–O₂ fuel cell (NCERT 2.7, Fig. 2.12): porous carbon electrodes in conc. NaOH(aq).
// data: {runLine?: 0, waterLine?: 1}
export const FuelCell: React.FC<SceneProps> = ({scene, lineStarts}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const s = useStage();
  const v = s.vertical;
  const run = interpolate(frame - at(lineStarts, (scene.data?.runLine as number) ?? 0), [0, 15], [0, 1], clamp);
  const water = spring({frame: frame - at(lineStarts, (scene.data?.waterLine as number) ?? 1), fps, config: {damping: 14}});
  const show = spring({frame, fps, config: {damping: 16}});
  const bw = v ? s.w * 0.86 : s.w * 0.5;
  const bh = v ? s.h * 0.5 : s.h * 0.56;
  const bx = s.x + (s.w - bw) / 2;
  const by = s.y + s.h - bh - (v ? 120 : 100);
  const ew = bw * 0.1;
  const lx = bx + bw * 0.22;
  const rx = bx + bw * 0.78 - ew;
  const top = s.y + (v ? s.h * 0.08 : s.h * 0.04);
  const fs = v ? 30 : 32;
  const gas = (x: number, col: string, side: number) =>
    new Array(6).fill(0).map((_, i) => {
      const cyc = ((frame + i * 15) % 90) / 90;
      const gx = side < 0 ? interpolate(cyc, [0, 1], [bx - 60, lx + ew / 2]) : interpolate(cyc, [0, 1], [bx + bw + 60, rx + ew / 2]);
      const gy = by + bh * (0.3 + 0.1 * (i % 4));
      return <circle key={`${x}${i}`} cx={gx} cy={gy} r={v ? 10 : 12} fill={col} opacity={run * (1 - cyc * 0.4)} />;
    });
  const drops = new Array(5).fill(0).map((_, i) => {
    const cyc = ((frame + i * 18) % 90) / 90;
    return <text key={i} x={bx + bw / 2 + (i - 2) * 34} y={by + bh * 0.3 + cyc * bh * 0.5} fontSize={fs} textAnchor="middle" opacity={water * (1 - cyc)}>💧</text>;
  });
  const mid = bx + bw / 2;
  return (
    <Svg opacity={show}>
      <rect x={lx + ew} y={by + bh * 0.08} width={rx - lx - ew} height={bh * 0.9} fill="#9fd3ff" opacity={0.18} />
      <rect x={bx} y={by} width={bw} height={bh} rx={14} stroke="#ffffffaa" strokeWidth={5} fill="none" />
      <rect x={lx} y={by + 10} width={ew} height={bh - 20} fill="#3a3a3a" stroke="#888" strokeWidth={3} />
      <rect x={rx} y={by + 10} width={ew} height={bh - 20} fill="#3a3a3a" stroke="#888" strokeWidth={3} />
      {gas(lx, C.hydrogen, -1)}
      {gas(rx, '#ff8a8a', 1)}
      {drops}
      <path d={`M ${lx + ew / 2} ${by + 10} L ${lx + ew / 2} ${top} L ${rx + ew / 2} ${top} L ${rx + ew / 2} ${by + 10}`} stroke="#ffffffcc" strokeWidth={5} fill="none" />
      <circle cx={mid} cy={top} r={v ? 34 : 40} fill={C.accent} opacity={0.2 + 0.7 * run} />
      <text x={mid} y={top + 12} fontSize={fs} textAnchor="middle">💡</text>
      <g fontWeight={800} textAnchor="middle">
        <text x={bx - 10} y={by + bh * 0.2} fontSize={fs} textAnchor="end" fill={C.hydrogen} opacity={v ? 0 : 1}>H₂ →</text>
        <text x={bx + bw + 10} y={by + bh * 0.2} fontSize={fs} textAnchor="start" fill="#ff8a8a" opacity={v ? 0 : 1}>← O₂</text>
        <text x={lx + ew / 2} y={by + bh + 44} fontSize={fs} fill={C.hydrogen}>H₂ (anode)</text>
        <text x={rx + ew / 2} y={by + bh + 44} fontSize={fs} fill="#ff8a8a">O₂ (cathode)</text>
        <text x={mid} y={by + bh * 0.16} fontSize={fs * 0.8} fill="#ffffffcc">conc. NaOH (aq)</text>
        <text x={mid} y={by + bh + 90} fontSize={fs * 0.9} fill={C.cyan} opacity={water}>2H₂ + O₂ → 2H₂O</text>
      </g>
    </Svg>
  );
};

// ---------------------------------------------------------------------------
// Rusting of iron as an electrochemical cell (NCERT 2.8, Fig. 2.13).
// A water drop on an iron surface: anode spot (Fe → Fe²⁺) under the drop, electrons move through the metal
// to a cathode spot at the edge (O₂ + 4H⁺ + 4e⁻ → 2H₂O); Fe²⁺ is oxidised further to rust.
// data: {anodeLine?: 0, cathodeLine?: 1, rustLine?: 2, protect?: false}
export const Corrosion: React.FC<SceneProps> = ({scene, lineStarts}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const s = useStage();
  const v = s.vertical;
  const d = scene.data ?? {};
  const protect = Boolean(d.protect);
  // With a protective coating the drop never touches the iron, so no anode, cathode or rust appears.
  const off = protect ? 0 : 1;
  const an = off * spring({frame: frame - at(lineStarts, (d.anodeLine as number) ?? 0), fps, config: {damping: 14}});
  const ca = off * spring({frame: frame - at(lineStarts, (d.cathodeLine as number) ?? 1), fps, config: {damping: 14}});
  const ru = off * interpolate(frame - at(lineStarts, (d.rustLine as number) ?? 2), [0, 120], [0, 1], clamp);
  const coat = spring({frame: frame - at(lineStarts, 0), fps, config: {damping: 14}});
  const fs = v ? 30 : 32;
  const mx = s.x + s.w * 0.06;
  const mw = s.w * 0.88;
  const my = s.y + s.h * (v ? 0.55 : 0.58);
  const mh = s.h * 0.2;
  const dc = s.x + s.w / 2;
  const dw = v ? s.w * 0.6 : s.w * 0.4;
  const dh = s.h * 0.22;
  const anodeX = dc - dw * 0.05;
  const cathX = dc + dw * 0.42;
  const el = new Array(5).fill(0).map((_, i) => {
    const cyc = (frame / 50 + i / 5) % 1;
    return <circle key={i} cx={interpolate(cyc, [0, 1], [anodeX, cathX])} cy={my + mh * 0.45} r={v ? 9 : 11} fill={C.accent} opacity={ca} />;
  });
  return (
    <Svg>
      <rect x={mx} y={my} width={mw} height={mh} rx={8} fill={IRON} />
      {protect ? <rect x={mx} y={my - 16} width={mw * coat} height={16} fill="#c9d2dc" /> : null}
      {protect ? (
        <text x={dc} y={my + mh + 50} fontSize={fs} fontWeight={800} textAnchor="middle" fill="#c9d2dc" opacity={coat}>
          paint / coating: no contact with air and water
        </text>
      ) : null}
      <path d={`M ${dc - dw / 2} ${protect ? my - 16 : my} Q ${dc} ${(protect ? my - 16 : my) - dh * 2} ${dc + dw / 2} ${protect ? my - 16 : my} Z`} fill={C.water} opacity={0.45} stroke="#9fd3ff" strokeWidth={3} />
      <ellipse cx={anodeX} cy={my + 6} rx={dw * 0.14} ry={16} fill={RUST} opacity={ru * 0.9} />
      <circle cx={anodeX} cy={my + 4} r={v ? 18 : 22} fill="none" stroke={C.cyan} strokeWidth={5} opacity={an} />
      <circle cx={cathX} cy={my + 4} r={v ? 18 : 22} fill="none" stroke={C.accent} strokeWidth={5} opacity={ca} />
      {el}
      <g fontWeight={800} textAnchor="middle">
        <text x={anodeX} y={my + mh + 50} fontSize={fs} fill={C.cyan} opacity={an}>anode: Fe → Fe²⁺ + 2e⁻</text>
        <text x={cathX} y={my - dh - 30} fontSize={fs * 0.9} fill={C.accent} opacity={ca}>cathode: O₂ + 4H⁺ + 4e⁻ → 2H₂O</text>
        <text x={dc} y={my + mh + 100} fontSize={fs * 0.9} fill={RUST} opacity={ru}>Fe²⁺ → rust (Fe₂O₃·xH₂O)</text>
        <text x={mx + 20} y={my + mh / 2 + 12} fontSize={fs} textAnchor="start" fill="#ffffffcc">iron</text>
        <text x={dc - dw * 0.3} y={my - dh * 0.5} fontSize={fs * 0.8} fill="#ffffffdd">water drop</text>
      </g>
    </Svg>
  );
};
