import React from 'react';
import {interpolate, spring, useCurrentFrame, useVideoConfig} from 'remotion';
import {C, FONT} from '../theme';
import {SceneProps} from '../types';
import {useStage} from '../components/stage';

// Chemical kinetics diagrams (all schematic: shapes follow the textbook figures, numbers are not to scale).

const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;
const at = (lineStarts: number[], i: number) => lineStarts[Math.min(Math.max(i, 0), lineStarts.length - 1)] ?? 0;
// Start frame of a reveal index; an index past the last line (e.g. 99) means "never".
const when = (lineStarts: number[], i: number | undefined) => (i === undefined || i >= lineStarts.length ? 1e9 : at(lineStarts, i));
const AX = '#ffffffcc';

const Svg: React.FC<{children: React.ReactNode}> = ({children}) => (
  <svg style={{position: 'absolute', left: 0, top: 0}} width="100%" height="100%" fontFamily={FONT}>
    {children}
  </svg>
);

// Graph box shared by the plots.
const useGraph = (wide = 0.56) => {
  const s = useStage();
  const v = s.vertical;
  const gw = v ? s.w * 0.8 : s.w * wide;
  const gh = v ? s.h * 0.7 : s.h * 0.76;
  const gx = v ? s.x + s.w * 0.14 : s.x + (s.w - gw) / 2 + s.w * 0.02;
  const gy = s.y + (v ? s.h * 0.06 : s.h * 0.04);
  return {v, gw, gh, gx, gy, X: (u: number) => gx + u * gw, Y: (u: number) => gy + gh - u * gh, fs: v ? 30 : 32};
};

const Axes: React.FC<{g: ReturnType<typeof useGraph>; xl: string; yl: string; xlDy?: number}> = ({g, xl, yl, xlDy = 56}) => (
  <g>
    <line x1={g.gx} y1={g.gy} x2={g.gx} y2={g.gy + g.gh} stroke={AX} strokeWidth={4} />
    <line x1={g.gx} y1={g.gy + g.gh} x2={g.gx + g.gw} y2={g.gy + g.gh} stroke={AX} strokeWidth={4} />
    <text x={g.gx + g.gw / 2} y={g.gy + g.gh + xlDy} fontSize={g.fs} fontWeight={700} textAnchor="middle" fill={AX}>{xl}</text>
    <text x={g.gx - 30} y={g.gy + g.gh / 2} fontSize={g.fs} fontWeight={700} textAnchor="middle" fill={AX}
      transform={`rotate(-90 ${g.gx - 30} ${g.gy + g.gh / 2})`}>{yl}</text>
  </g>
);

const curve = (g: ReturnType<typeof useGraph>, f: (u: number) => number, from: number, to: number, k: number, N = 60) =>
  new Array(N + 1).fill(0).map((_, i) => {
    const u = from + ((to - from) * i * Math.max(k, 0.001)) / N;
    return `${i ? 'L' : 'M'} ${g.X(u)} ${g.Y(f(u))}`;
  }).join(' ');

// ---------------------------------------------------------------------------
// Concentration vs time: [R] falls, [P] rises; a secant shows the average rate and a tangent the instantaneous rate.
// data: {reveal?: [curves, secant, tangent]}
export const ConcTime: React.FC<SceneProps> = ({scene, lineStarts}) => {
  const frame = useCurrentFrame();
  const g = useGraph();
  const rv = (scene.data?.reveal as number[]) ?? [0, 1, 2];
  const draw = (i: number) => interpolate(frame - at(lineStarts, rv[i]), [0, 40], [0, 1], clamp);
  const R = (u: number) => 0.06 + 0.84 * Math.exp(-2.4 * u);
  const P = (u: number) => 0.9 - R(u) + 0.04;
  const dR = (u: number) => -2.4 * 0.84 * Math.exp(-2.4 * u);
  const a = 0.12, b = 0.52, t0 = 0.34, w = 0.2;
  const sx = draw(1), tx = draw(2);
  return (
    <Svg>
      <Axes g={g} xl="Time →" yl="Concentration →" />
      <path d={curve(g, R, 0, 1, draw(0))} stroke={C.cyan} strokeWidth={7} fill="none" />
      <path d={curve(g, P, 0, 1, draw(0))} stroke={C.cl} strokeWidth={7} fill="none" />
      <g fontWeight={800} fontSize={g.fs} opacity={draw(0)}>
        <text x={g.X(0.86)} y={g.Y(R(0.86)) - 22} fill={C.cyan}>[R]</text>
        <text x={g.X(0.86)} y={g.Y(P(0.86)) - 22} fill={C.cl}>[P]</text>
      </g>
      <g opacity={sx}>
        <line x1={g.X(a)} y1={g.Y(R(a))} x2={g.X(b)} y2={g.Y(R(b))} stroke={C.accent} strokeWidth={5} strokeDasharray="12 9" />
        <line x1={g.X(a)} y1={g.Y(R(a))} x2={g.X(b)} y2={g.Y(R(a))} stroke={C.accent} strokeWidth={3} opacity={0.7} />
        <line x1={g.X(b)} y1={g.Y(R(a))} x2={g.X(b)} y2={g.Y(R(b))} stroke={C.accent} strokeWidth={3} opacity={0.7} />
        <text x={(g.X(a) + g.X(b)) / 2} y={g.Y(R(a)) - 14} fontSize={g.fs * 0.85} fontWeight={700} textAnchor="middle" fill={C.accent}>Δt</text>
        <text x={g.X(b) + 14} y={(g.Y(R(a)) + g.Y(R(b))) / 2} fontSize={g.fs * 0.85} fontWeight={700} fill={C.accent}>Δ[R]</text>
        <circle cx={g.X(a)} cy={g.Y(R(a))} r={9} fill={C.accent} />
        <circle cx={g.X(b)} cy={g.Y(R(b))} r={9} fill={C.accent} />
      </g>
      <g opacity={tx}>
        <line x1={g.X(t0 - w)} y1={g.Y(R(t0) - dR(t0) * w)} x2={g.X(t0 + w * 1.4)} y2={g.Y(R(t0) + dR(t0) * w * 1.4)}
          stroke={C.danger} strokeWidth={5} />
        <circle cx={g.X(t0)} cy={g.Y(R(t0))} r={11} fill={C.danger} />
        <text x={g.X(t0 + w * 1.4) + 12} y={g.Y(R(t0) + dR(t0) * w * 1.4) + 34} fontSize={g.fs * 0.85} fontWeight={800} fill={C.danger}>tangent at t</text>
      </g>
      <g fontSize={g.fs * 0.8} fontWeight={700} textAnchor="end">
        <text x={g.gx + g.gw} y={g.gy + 20} fill={C.accent} opacity={sx}>average rate = −Δ[R]/Δt</text>
        <text x={g.gx + g.gw} y={g.gy + 20 + g.fs * 1.2} fill={C.danger} opacity={tx}>instantaneous rate = −(slope)</text>
      </g>
    </Svg>
  );
};

// ---------------------------------------------------------------------------
// Straight-line plots. data: {mode: 'zero' | 'first' | 'log' | 'arrhenius', reveal?: [line, labels]}
const MODES: Record<string, {x: string; y: string; up: boolean; icpt: string; slope: string}> = {
  zero: {x: 'Time (t) →', y: 'Concentration [R] →', up: false, icpt: '[R]₀', slope: 'slope = −k'},
  first: {x: 'Time (t) →', y: 'ln [R] →', up: false, icpt: 'ln [R]₀', slope: 'slope = −k'},
  log: {x: 'Time (t) →', y: 'log ([R]₀/[R]) →', up: true, icpt: '', slope: 'slope = k/2.303'},
  arrhenius: {x: '1/T →', y: 'ln k →', up: false, icpt: 'ln A', slope: 'slope = −Ea/R'},
};
export const LinePlot: React.FC<SceneProps> = ({scene, lineStarts}) => {
  const frame = useCurrentFrame();
  const g = useGraph(0.5);
  const m = MODES[(scene.data?.mode as string) ?? 'zero'] ?? MODES.zero;
  const rv = (scene.data?.reveal as number[]) ?? [0, 1];
  const draw = interpolate(frame - at(lineStarts, rv[0]), [0, 40], [0, 1], clamp);
  const lab = interpolate(frame - at(lineStarts, rv[1]), [0, 20], [0, 1], clamp);
  const f = m.up ? (u: number) => 0.04 + 0.86 * u : (u: number) => 0.86 - 0.84 * u;
  const end = 0.95;
  const um = 0.5;
  return (
    <Svg>
      <Axes g={g} xl={m.x} yl={m.y} />
      <path d={curve(g, f, 0, end, draw, 2)} stroke={C.cyan} strokeWidth={8} fill="none" />
      <g opacity={lab} fontWeight={800} fontSize={g.fs}>
        {m.icpt ? (
          <>
            <circle cx={g.X(0)} cy={g.Y(f(0))} r={11} fill={C.accent} />
            <text x={g.X(0) + 24} y={g.Y(f(0)) - 18} fill={C.accent}>intercept = {m.icpt}</text>
          </>
        ) : null}
        <line x1={g.X(um)} y1={g.Y(f(um))} x2={g.X(um + 0.18)} y2={g.Y(f(um))} stroke={C.danger} strokeWidth={4} />
        <line x1={g.X(um + 0.18)} y1={g.Y(f(um))} x2={g.X(um + 0.18)} y2={g.Y(f(um + 0.18))} stroke={C.danger} strokeWidth={4} />
        <text x={g.X(um + 0.22)} y={g.Y((f(um) + f(um + 0.18)) / 2) + 10} fill={C.danger}>{m.slope}</text>
      </g>
    </Svg>
  );
};

// ---------------------------------------------------------------------------
// First-order decay with half-life marks. data: {tlabel?: string (e.g. "5730 y"), mark?: number (0–1 fraction left),
//   markLabel?: string, reveal?: [curve, halves, mark]}
export const HalfLife: React.FC<SceneProps> = ({scene, lineStarts}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const g = useGraph(0.6);
  const rv = (scene.data?.reveal as number[]) ?? [0, 1, 2];
  const draw = interpolate(frame - at(lineStarts, rv[0]), [0, 45], [0, 1], clamp);
  const tl = scene.data?.tlabel as string | undefined;
  const mark = scene.data?.mark as number | undefined;
  const markLabel = (scene.data?.markLabel as string) ?? '';
  const T = 0.24; // width of one half-life on the x axis
  const f = (u: number) => 0.9 * Math.pow(0.5, u / T);
  const halves = [1, 2, 3];
  const pct = ['50%', '25%', '12.5%'];
  const mk = interpolate(frame - when(lineStarts, rv[2]), [0, 25], [0, 1], clamp);
  const mu = mark ? -T * Math.log2(mark) : 0;
  return (
    <Svg>
      <Axes g={g} xl="Time →" yl="Amount left →" xlDy={88} />
      <path d={curve(g, f, 0, 0.98, draw)} stroke={C.cyan} strokeWidth={7} fill="none" />
      <text x={g.X(0) + 20} y={g.Y(f(0)) - 16} fontSize={g.fs} fontWeight={800} fill={C.cyan} opacity={draw}>100%</text>
      {halves.map((n, i) => {
        const o = spring({frame: frame - at(lineStarts, rv[1]) - i * 14, fps, config: {damping: 14}});
        const u = n * T;
        return (
          <g key={n} opacity={o}>
            <line x1={g.X(u)} y1={g.Y(0)} x2={g.X(u)} y2={g.Y(f(u))} stroke={C.accent} strokeWidth={3} strokeDasharray="10 8" />
            <line x1={g.X(0)} y1={g.Y(f(u))} x2={g.X(u)} y2={g.Y(f(u))} stroke={C.accent} strokeWidth={3} strokeDasharray="10 8" />
            <circle cx={g.X(u)} cy={g.Y(f(u))} r={9} fill={C.accent} />
            <text x={g.X(u) + 14} y={g.Y(f(u)) - 14} fontSize={g.fs * 0.85} fontWeight={800} fill={C.accent}>{pct[i]}</text>
            <text x={g.X(u)} y={g.Y(0) + 30} fontSize={g.fs * 0.7} fontWeight={700} textAnchor="middle" fill={C.accent}>
              {tl ? (n === 1 ? tl : `${n}×`) : `${n === 1 ? '' : n}t½`}
            </text>
          </g>
        );
      })}
      {mark ? (
        <g opacity={mk}>
          <line x1={g.X(mu)} y1={g.Y(0)} x2={g.X(mu)} y2={g.Y(f(mu))} stroke={C.danger} strokeWidth={4} />
          <circle cx={g.X(mu)} cy={g.Y(f(mu))} r={12} fill={C.danger} />
          <text x={g.X(mu) + 22} y={g.Y(f(mu)) + 46} fontSize={g.fs * 0.9} fontWeight={800} fill={C.danger}>{markLabel}</text>
        </g>
      ) : null}
    </Svg>
  );
};

// ---------------------------------------------------------------------------
// Potential energy vs reaction coordinate. data: {catalyst?: boolean, reveal?: [curve, Ea, ΔH, catalyst]}
export const EnergyProfile: React.FC<SceneProps> = ({scene, lineStarts}) => {
  const frame = useCurrentFrame();
  const g = useGraph(0.62);
  const rv = (scene.data?.reveal as number[]) ?? [0, 1, 2, 3];
  const show = (i: number) => interpolate(frame - when(lineStarts, rv[i]), [0, 30], [0, 1], clamp);
  const cat = Boolean(scene.data?.catalyst);
  const r = 0.45, p = 0.18, pk = 0.88, pk2 = 0.64;
  const sig = (u: number) => 1 / (1 + Math.exp(-(u - 0.5) * 14));
  const E = (peak: number) => (u: number) => r + (p - r) * sig(u) + (peak - (r + p) / 2) * Math.exp(-(((u - 0.5) / 0.14) ** 2));
  const fs = g.fs;
  const ax = g.X(0.36);
  return (
    <Svg>
      <Axes g={g} xl="Reaction coordinate →" yl="Potential energy →" />
      <path d={curve(g, E(pk), 0, 1, show(0), 80)} stroke={C.cyan} strokeWidth={7} fill="none" />
      <g fontWeight={800} fontSize={fs} opacity={show(0)}>
        <text x={g.X(0.02)} y={g.Y(r) - 18} fill={C.text}>Reactants</text>
        <text x={g.X(0.98)} y={g.Y(p) + 46} fill={C.text} textAnchor="end">Products</text>
        <circle cx={g.X(0.5)} cy={g.Y(E(pk)(0.5))} r={10} fill={C.cyan} />
        <text x={g.X(0.5)} y={g.Y(E(pk)(0.5)) - 22} fill={C.cyan} textAnchor="middle">Activated complex</text>
      </g>
      <g opacity={show(1)}>
        <line x1={g.X(0.02)} y1={g.Y(r)} x2={g.X(0.5)} y2={g.Y(r)} stroke={AX} strokeWidth={3} strokeDasharray="8 8" />
        <line x1={ax} y1={g.Y(r)} x2={ax} y2={g.Y(pk) + 8} stroke={C.accent} strokeWidth={5} markerEnd="url(#ah)" />
        <text x={ax - 16} y={g.Y((r + pk) / 2) + 12} fontSize={fs * 1.1} fontWeight={800} fill={C.accent} textAnchor="end">Ea</text>
      </g>
      <g opacity={show(2)}>
        <line x1={g.X(0.62)} y1={g.Y(r)} x2={g.X(0.98)} y2={g.Y(r)} stroke={AX} strokeWidth={3} strokeDasharray="8 8" />
        <line x1={g.X(0.86)} y1={g.Y(r)} x2={g.X(0.86)} y2={g.Y(p) - 8} stroke={C.danger} strokeWidth={5} markerEnd="url(#ah2)" />
        <text x={g.X(0.86) + 16} y={g.Y((r + p) / 2) + 12} fontSize={fs} fontWeight={800} fill={C.danger}>energy released</text>
      </g>
      {cat ? (
        <g opacity={show(3)}>
          <path d={curve(g, E(pk2), 0, 1, 1, 80)} stroke={C.cl} strokeWidth={6} strokeDasharray="14 10" fill="none" />
          <line x1={g.X(0.44)} y1={g.Y(r)} x2={g.X(0.44)} y2={g.Y(pk2) + 8} stroke={C.cl} strokeWidth={5} markerEnd="url(#ah3)" />
          <text x={g.X(0.02)} y={g.Y(r) + 56} fontSize={fs * 0.9} fontWeight={800} fill={C.cl}>- - - with catalyst: lower Ea</text>
        </g>
      ) : null}
      <defs>
        <marker id="ah" markerWidth="8" markerHeight="8" refX="4" refY="4" orient="auto"><path d="M0,0 L8,4 L0,8 z" fill={C.accent} /></marker>
        <marker id="ah2" markerWidth="8" markerHeight="8" refX="4" refY="4" orient="auto"><path d="M0,0 L8,4 L0,8 z" fill={C.danger} /></marker>
        <marker id="ah3" markerWidth="8" markerHeight="8" refX="4" refY="4" orient="auto"><path d="M0,0 L8,4 L0,8 z" fill={C.cl} /></marker>
      </defs>
    </Svg>
  );
};

// ---------------------------------------------------------------------------
// Distribution of kinetic energies at T and T + 10, with Ea and the shaded fraction E ≥ Ea.
// data: {reveal?: [T, T+10, Ea]}
export const Maxwell: React.FC<SceneProps> = ({scene, lineStarts}) => {
  const frame = useCurrentFrame();
  const g = useGraph(0.6);
  const rv = (scene.data?.reveal as number[]) ?? [0, 1, 2];
  const show = (i: number) => interpolate(frame - when(lineStarts, rv[i]), [0, 35], [0, 1], clamp);
  const mk = (a: number, h: number) => (u: number) => h * (u / a) * Math.exp(1 - u / a);
  const f1 = mk(0.2, 0.88);
  const f2 = mk(0.26, 0.88 * 0.2 / 0.26); // same area: a × height kept constant
  const ea = 0.66;
  const tail = (f: (u: number) => number) => {
    const pts = new Array(31).fill(0).map((_, i) => {
      const u = ea + ((1 - ea) * i) / 30;
      return `L ${g.X(u)} ${g.Y(f(u))}`;
    }).join(' ');
    return `M ${g.X(ea)} ${g.Y(0)} ${pts} L ${g.X(1)} ${g.Y(0)} Z`;
  };
  const fs = g.fs;
  return (
    <Svg>
      <Axes g={g} xl="Kinetic energy →" yl="Fraction of molecules →" />
      <path d={tail(f2)} fill={C.accent} opacity={0.35 * show(2) * show(1)} />
      <path d={tail(f1)} fill={C.cyan} opacity={0.55 * show(2)} />
      <path d={curve(g, f1, 0, 1, show(0), 80)} stroke={C.cyan} strokeWidth={7} fill="none" />
      <path d={curve(g, f2, 0, 1, show(1), 80)} stroke={C.accent} strokeWidth={7} fill="none" />
      <g fontWeight={800} fontSize={fs}>
        <text x={g.X(0.2)} y={g.Y(0.88) - 20} fill={C.cyan} textAnchor="middle" opacity={show(0)}>T</text>
        <text x={g.X(0.52)} y={g.Y(f2(0.52)) - 26} fill={C.accent} opacity={show(1)}>T + 10</text>
      </g>
      <g opacity={show(2)}>
        <line x1={g.X(ea)} y1={g.Y(0)} x2={g.X(ea)} y2={g.Y(0.82)} stroke={C.danger} strokeWidth={5} strokeDasharray="12 8" />
        <text x={g.X(ea)} y={g.Y(0.82) - 16} fontSize={fs * 1.1} fontWeight={800} fill={C.danger} textAnchor="middle">Ea</text>
        <text x={g.X(ea) + 20} y={g.Y(0.4)} fontSize={fs * 0.85} fontWeight={700} fill={C.text}>E ≥ Ea</text>
      </g>
    </Svg>
  );
};

// ---------------------------------------------------------------------------
// Collisions: wrong orientation bounces back, right orientation gives products.
// data: {reveal?: [wrongPanel, rightPanel]}
export const Collision: React.FC<SceneProps> = ({scene, lineStarts}) => {
  const frame = useCurrentFrame();
  const s = useStage();
  const v = s.vertical;
  const rv = (scene.data?.reveal as number[]) ?? [0, 1];
  const fs = v ? 34 : 36;
  const R = v ? 46 : 50;
  const panel = (i: number, good: boolean) => {
    const t0 = at(lineStarts, rv[i]);
    const t = frame - t0;
    const vis = interpolate(t, [0, 12], [0, 1], clamp);
    const pw = v ? s.w : s.w / 2 - 30;
    const ph = v ? s.h / 2 - 20 : s.h * 0.8;
    const px = v ? s.x : s.x + i * (s.w / 2 + 30);
    const py = v ? s.y + i * (s.h / 2 + 20) : s.y + s.h * 0.08;
    const cy = py + ph * 0.55;
    const cx = px + pw * 0.5;
    // AB + C -> A + BC. Good: B (grey) faces C, so C hits B and takes it away. Bad: A (red) faces C, C bounces back.
    const go = interpolate(t, [10, 45], [0, 1], clamp);
    const after = interpolate(t, [45, 85], [0, 1], clamp);
    const gap = 2 * R;
    const near = cx;           // atom facing C
    const far = cx - gap;      // atom on the far side
    const cStart = px + pw - R * 1.2;
    const cTouch = near + R * 1.75;
    const cIn = interpolate(go, [0, 1], [cStart, cTouch]);
    const aX0 = good ? far : near;
    const bX0 = good ? near : far;
    const aX = good ? aX0 - after * R * 0.8 : aX0;
    const drift = good ? after * R * 1.1 : 0;
    const bX = bX0 + drift;
    const cXf = good ? cIn + drift : (after > 0 ? interpolate(after, [0, 1], [cTouch, cStart]) : cIn);
    const flash = interpolate(t, [40, 47, 60], [0, good ? 1 : 0.6, 0], clamp);
    const res = interpolate(t, [80, 95], [0, 1], clamp);
    return (
      <g opacity={vis} key={i}>
        <rect x={px} y={py} width={pw} height={ph} rx={26} fill="#ffffff0d" stroke={good ? C.cl : C.danger} strokeWidth={3} />
        <text x={px + pw / 2} y={py + fs * 1.5} fontSize={fs} fontWeight={800} textAnchor="middle" fill={good ? C.cl : C.danger}>
          {good ? '✓ Proper orientation' : '✗ Improper orientation'}
        </text>
        <circle cx={near + R * 0.9} cy={cy} r={R * 1.3 * flash + 1} fill={C.accent} opacity={flash * 0.6} />
        <line x1={aX} y1={cy} x2={bX} y2={cy} stroke="#ffffffaa" strokeWidth={10} opacity={good ? 1 - after : 1} />
        {good ? <line x1={bX} y1={cy} x2={cXf} y2={cy} stroke="#ffffffaa" strokeWidth={10} opacity={after} /> : null}
        <circle cx={aX} cy={cy} r={R} fill={C.danger} />
        <circle cx={bX} cy={cy} r={R * 0.85} fill="#9aa3b5" />
        <circle cx={cXf} cy={cy} r={R * 0.8} fill={C.cl} />
        <text x={px + pw / 2} y={py + ph - fs * 0.8} fontSize={fs * 0.85} fontWeight={700} textAnchor="middle" fill={C.text} opacity={res}>
          {good ? 'bonds break and form → products' : 'bounce back → no product'}
        </text>
      </g>
    );
  };
  return (
    <Svg>
      {panel(0, false)}
      {panel(1, true)}
    </Svg>
  );
};
