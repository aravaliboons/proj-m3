import React from 'react';
import {interpolate, random, spring, useCurrentFrame, useVideoConfig} from 'remotion';
import {C, FONT} from '../theme';
import {SceneProps} from '../types';
import {useStage} from '../components/stage';

const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;
const at = (lineStarts: number[], i: number) => lineStarts[Math.min(Math.max(i, 0), lineStarts.length - 1)] ?? 0;

// ---------------------------------------------------------------------------
// Closed vessel with a binary solution of two volatile liquids (A and B).
// Molecules of both leave the surface and return: liquid-vapour equilibrium.
// data: {labelLines?: [p1Line, p2Line, totalLine]}
export const VapourEquilibrium: React.FC<SceneProps> = ({scene, lineStarts}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const s = useStage();
  const ll = (scene.data?.labelLines as number[]) ?? [1, 1, 2];
  const w = s.vertical ? s.w * 0.8 : s.w * 0.45;
  const h = s.vertical ? s.h * 0.75 : s.h * 0.92;
  const x = s.vertical ? s.x + (s.w - w) / 2 : s.x + s.w * 0.05;
  const y = s.vertical ? s.y + s.h * 0.2 : s.y + (s.h - h) / 2;
  const surface = y + h * 0.5;
  const r = 15;
  const col = (i: number) => (i % 2 ? C.na : C.cyan);
  // liquid molecules
  const liquid = new Array(34).fill(0).map((_, i) => (
    <circle key={`l${i}`} cx={x + 25 + random(`lx${i}`) * (w - 50) + Math.sin(frame / 8 + i) * 6} cy={surface + 25 + random(`ly${i}`) * (y + h - surface - 50) + Math.cos(frame / 9 + i) * 6} r={r} fill={col(i)} />
  ));
  // vapour molecules: rise from the surface, wander, come back (cycle length differs per molecule)
  const vapour = new Array(14).fill(0).map((_, i) => {
    const period = 150 + Math.floor(random(`vp${i}`) * 90);
    const ph = ((frame + random(`vo${i}`) * period) % period) / period; // 0..1
    const up = Math.sin(ph * Math.PI); // 0 at surface, 1 at top
    const vx = x + 25 + random(`vx${i}`) * (w - 50) + Math.sin(frame / 15 + i) * 30;
    const vy = surface - 10 - up * (surface - y - 50) * (0.4 + 0.6 * random(`vh${i}`));
    return <circle key={`v${i}`} cx={vx} cy={vy} r={r} fill={col(i)} opacity={0.95} />;
  });
  const show = (i: number) => spring({frame: frame - at(lineStarts, ll[i]), fps, config: {damping: 14}});
  const tx = s.vertical ? s.x + s.w / 2 : x + w + (s.x + s.w - x - w) / 2;
  const ty = s.vertical ? s.y + 30 : s.y + s.h * 0.3;
  const gap = s.vertical ? 0 : 95;
  return (
    <svg style={{position: 'absolute', left: 0, top: 0}} width="100%" height="100%" fontFamily={FONT}>
      <rect x={x} y={surface} width={w} height={y + h - surface} fill={C.water} opacity={0.22} />
      <rect x={x} y={y} width={w} height={h} rx={18} stroke="#ffffffaa" strokeWidth={5} fill="none" />
      <rect x={x - 12} y={y - 26} width={w + 24} height={26} rx={8} fill="#c9d2ff" />
      <text x={x + 20} y={y + 50} fontSize={34} fill="#ffffffaa" fontWeight={700}>vapour</text>
      <text x={x + 20} y={surface + 50} fontSize={34} fill="#ffffffaa" fontWeight={700}>liquid</text>
      {liquid}
      {vapour}
      {!s.vertical ? (
        <g fontWeight={800} textAnchor="middle" fontSize={50}>
          <text x={tx} y={ty} opacity={show(0)} fill={C.cyan}>● A → p₁</text>
          <text x={tx} y={ty + gap} opacity={show(1)} fill={C.na}>● B → p₂</text>
          <text x={tx} y={ty + gap * 2.2} opacity={show(2)} fill={C.accent}>p(total) = p₁ + p₂</text>
        </g>
      ) : (
        <text x={tx} y={ty} textAnchor="middle" fontWeight={800} fontSize={48} opacity={show(2)} fill={C.accent}>p(total) = p₁ + p₂</text>
      )}
    </svg>
  );
};

// ---------------------------------------------------------------------------
// Vapour pressure vs mole fraction (NCERT Fig. 1.3 / 1.6).
// data: {mode: 'ideal'|'positive'|'negative', reveal?: [line for p1, line for p2, line for total]}
// Component 1 is the less volatile one (p1° < p2°), as in NCERT.
export const RaoultGraph: React.FC<SceneProps> = ({scene, lineStarts}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const s = useStage();
  const mode = (scene.data?.mode as string) ?? 'ideal';
  const reveal = (scene.data?.reveal as number[]) ?? [0, 0, 0];
  const gw = s.vertical ? s.w * 0.78 : s.w * 0.5;
  const gh = s.vertical ? s.h * 0.62 : s.h * 0.72;
  const gx = s.vertical ? s.x + s.w * 0.14 : s.x + s.w * 0.1;
  const gy = s.vertical ? s.y + s.h * 0.12 : s.y + s.h * 0.08;
  const X = (x2: number) => gx + x2 * gw;
  const Y = (p: number) => gy + gh - p * gh; // p in 0..1 of axis height
  const p1o = 0.42;
  const p2o = 0.78;
  const bow = mode === 'positive' ? 0.22 : mode === 'negative' ? -0.2 : 0;
  const prog = (i: number) => interpolate(frame - at(lineStarts, reveal[i]) - i * 12, [0, 40], [0, 1], clamp);
  // straight or bowed curve through two points: quadratic bezier with the control point shifted by `b`
  const curve = (x0: number, p0: number, x1: number, p1: number, b: number) =>
    `M ${X(x0)} ${Y(p0)} Q ${(X(x0) + X(x1)) / 2} ${Y((p0 + p1) / 2 + b)} ${X(x1)} ${Y(p1)}`;
  const lines = [
    {d: curve(0, p1o, 1, 0, bow * 0.55), color: C.cyan, label: 'p₁', lx: 0.12, lp: p1o * 0.88 + bow * 0.3, width: 6},
    {d: curve(0, 0, 1, p2o, bow * 0.55), color: C.na, label: 'p₂', lx: 0.86, lp: p2o * 0.86 + bow * 0.3, width: 6},
    {d: curve(0, p1o, 1, p2o, bow), color: C.accent, label: 'p(total)', lx: 0.5, lp: (p1o + p2o) / 2 + bow * 0.5 + 0.07, width: 9},
  ];
  const ideal = [curve(0, p1o, 1, 0, 0), curve(0, 0, 1, p2o, 0), curve(0, p1o, 1, p2o, 0)];
  const title = mode === 'ideal' ? 'Ideal solution (obeys Raoult’s law)' : mode === 'positive' ? 'Positive deviation' : 'Negative deviation';
  const titleP = spring({frame, fps, config: {damping: 14}});
  const tx = s.vertical ? s.x + s.w / 2 : gx + gw + (s.x + s.w - gx - gw) / 2;
  return (
    <svg style={{position: 'absolute', left: 0, top: 0}} width="100%" height="100%" fontFamily={FONT}>
      {/* axes */}
      <line x1={gx} y1={gy - 10} x2={gx} y2={gy + gh} stroke="#fff" strokeWidth={4} />
      <line x1={gx} y1={gy + gh} x2={gx + gw} y2={gy + gh} stroke="#fff" strokeWidth={4} />
      <line x1={gx + gw} y1={gy - 10} x2={gx + gw} y2={gy + gh} stroke="#ffffff66" strokeWidth={3} />
      <g fontSize={s.vertical ? 30 : 30} fill="#ffffffcc" fontWeight={600}>
        <text x={gx} y={gy + gh + 42} textAnchor="middle">x₁ = 1</text>
        <text x={gx} y={gy + gh + 80} textAnchor="middle">x₂ = 0</text>
        <text x={gx + gw} y={gy + gh + 42} textAnchor="middle">x₁ = 0</text>
        <text x={gx + gw} y={gy + gh + 80} textAnchor="middle">x₂ = 1</text>
        <text x={gx + gw / 2} y={gy + gh + 62} textAnchor="middle" fill="#fff">Mole fraction →</text>
        <text transform={`translate(${gx - 85} ${gy + gh / 2}) rotate(-90)`} textAnchor="middle" fill="#fff">Vapour pressure</text>
        <text x={gx - 14} y={Y(p1o) + 10} textAnchor="end" fill={C.cyan}>p₁°</text>
        <text x={gx + gw + 14} y={Y(p2o) + 10} fill={C.na}>p₂°</text>
      </g>
      {/* Raoult's law reference lines in the deviation plots */}
      {mode !== 'ideal' ? ideal.map((d, i) => <path key={`r${i}`} d={d} stroke="#ffffff55" strokeWidth={3} strokeDasharray="12 10" fill="none" />) : null}
      {lines.map((l, i) => (
        <g key={i}>
          <path d={l.d} stroke={l.color} strokeWidth={l.width} fill="none" pathLength={1} strokeDasharray={1} strokeDashoffset={1 - prog(i)} strokeLinecap="round" />
          <text x={X(l.lx)} y={Y(l.lp) - 12} fontSize={36} fontWeight={800} fill={l.color} textAnchor="middle" opacity={interpolate(prog(i), [0.7, 1], [0, 1], clamp)}>
            {l.label}
          </text>
        </g>
      ))}
      {!s.vertical ? (
        <g textAnchor="middle" fontWeight={800}>
          <text x={tx} y={gy + 60} fontSize={44} fill={C.accent} opacity={titleP}>{title.split(' (')[0]}</text>
          {mode === 'ideal' ? <text x={tx} y={gy + 120} fontSize={34} fill="#fff" opacity={titleP}>all three lines straight</text> : null}
          {mode !== 'ideal' ? (
            <>
              <text x={tx} y={gy + 120} fontSize={34} fill="#fff" opacity={titleP}>dashed = Raoult’s law</text>
              <text x={tx} y={gy + 175} fontSize={36} fill={mode === 'positive' ? C.danger : C.cl} opacity={prog(2)}>
                {mode === 'positive' ? 'p higher than Raoult ↑' : 'p lower than Raoult ↓'}
              </text>
            </>
          ) : null}
        </g>
      ) : (
        <text x={tx} y={s.y} textAnchor="middle" fontWeight={800} fontSize={44} fill={C.accent} opacity={titleP}>{title.split(' (')[0]}</text>
      )}
    </svg>
  );
};

// ---------------------------------------------------------------------------
// NCERT Fig. 1.4: pure solvent vs solution with a non-volatile solute.
// Solute particles take part of the surface, so fewer solvent molecules escape.
// data: {solutionLine?: 1}
export const SurfaceCompare: React.FC<SceneProps> = ({scene, lineStarts}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const s = useStage();
  const solAt = at(lineStarts, (scene.data?.solutionLine as number) ?? 1);
  const solP = spring({frame: frame - solAt, fps, config: {damping: 14}});
  const gap = s.vertical ? 40 : 120;
  const w = (s.w - gap) / 2;
  const h = s.vertical ? s.h * 0.7 : s.h * 0.78;
  const top = s.y + (s.vertical ? s.h * 0.15 : 70);
  const surface = top + h * 0.38;
  const r = s.vertical ? 13 : 16;
  const panel = (px: number, solution: boolean, p: number) => {
    const cols = s.vertical ? 8 : 11;
    const step = (w - 40) / cols;
    const mols: React.ReactNode[] = [];
    // grid of particles; in the solution every third surface spot and some inside are solute
    for (let row = 0; row < 5; row++) {
      for (let c = 0; c < cols; c++) {
        const cx = px + 20 + step * (c + 0.5) + Math.sin(frame / 9 + row * 3 + c) * 3;
        const cy = surface + 26 + row * (step * 0.95) + Math.cos(frame / 10 + row + c) * 3;
        const solute = solution && ((row === 0 && c % 3 === 1) || (row > 0 && (row * 7 + c * 5) % 6 === 0));
        mols.push(
          solute ? (
            <rect key={`${row}-${c}`} x={cx - r} y={cy - r} width={r * 2} height={r * 2} rx={5} fill={C.accent} opacity={p} />
          ) : (
            <circle key={`${row}-${c}`} cx={cx} cy={cy} r={r} fill={C.water} />
          ),
        );
      }
    }
    // escaping solvent molecules from the surface
    const escapes = solution ? [0, 2, 3, 5, 6, 8, 9].filter((c) => c < cols && c % 3 !== 1) : [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10].filter((c) => c < cols);
    const shown = solution ? escapes.slice(0, Math.ceil(escapes.length * 0.6)) : escapes;
    const esc = shown.map((c, i) => {
      const cyc = ((frame + i * 23) % 90) / 90;
      const cx = px + 20 + step * (c + 0.5);
      return <circle key={`e${c}`} cx={cx} cy={surface - 10 - cyc * (surface - top - 40)} r={r * 0.9} fill={C.water} opacity={(1 - cyc) * (solution ? p : 1)} />;
    });
    return (
      <g>
        <rect x={px} y={surface} width={w} height={top + h - surface} fill={C.water} opacity={0.12} />
        <path d={`M ${px} ${top} L ${px} ${top + h} L ${px + w} ${top + h} L ${px + w} ${top}`} stroke="#ffffffaa" strokeWidth={5} fill="none" />
        {esc}
        {mols}
      </g>
    );
  };
  const lx = s.x;
  const rx = s.x + w + gap;
  return (
    <svg style={{position: 'absolute', left: 0, top: 0}} width="100%" height="100%" fontFamily={FONT}>
      {panel(lx, false, 1)}
      <g opacity={solP}>{panel(rx, true, solP)}</g>
      <g textAnchor="middle" fontWeight={800} fontSize={s.vertical ? 34 : 44}>
        <text x={lx + w / 2} y={top - 30} fill={C.cyan}>Pure solvent: p₁°</text>
        <text x={rx + w / 2} y={top - 30} fill={C.accent} opacity={solP}>Solution: p₁ (lower)</text>
      </g>
    </svg>
  );
};
