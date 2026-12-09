import React from 'react';
import {interpolate, spring, useCurrentFrame, useVideoConfig} from 'remotion';
import {C, FONT} from '../theme';
import {SceneProps} from '../types';
import {useStage} from '../components/stage';

const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;
const at = (lineStarts: number[], i: number) => lineStarts[Math.min(Math.max(i, 0), lineStarts.length - 1)] ?? 0;

// Vapour pressure vs temperature (NCERT Fig. 1.7 and Fig. 1.8). Shapes are schematic, not to scale.
// data: {mode: 'bp' | 'fp', reveal?: [pure line, solution line, marks line]}
//  bp: pure solvent and solution curves meet the 1.013 bar line at Tb° and Tb  -> ΔTb
//  fp: solid solvent curve meets the pure-liquid curve at Tf° and the solution curve at Tf -> ΔTf
export const VpCurves: React.FC<SceneProps> = ({scene, lineStarts}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const s = useStage();
  const mode = (scene.data?.mode as string) ?? 'bp';
  const reveal = (scene.data?.reveal as number[]) ?? [0, 1, 2];
  const gw = s.vertical ? s.w * 0.8 : s.w * 0.52;
  const gh = s.vertical ? s.h * 0.62 : s.h * 0.74;
  const gx = s.vertical ? s.x + s.w * 0.14 : s.x + s.w * 0.1;
  const gy = s.vertical ? s.y + s.h * 0.12 : s.y + s.h * 0.06;
  const ymax = mode === 'bp' ? 1 : 0.7;
  const X = (x: number) => gx + x * gw;
  const Y = (p: number) => gy + gh - (p / ymax) * gh;
  const pure = (x: number) => (mode === 'bp' ? 0.07 * Math.exp(2.7 * x) : 0.15 * Math.exp(1.2 * x));
  const sol = (x: number) => 0.75 * pure(x);
  const solid = (x: number) => 0.02 * Math.exp(4.5 * x);
  const path = (f: (x: number) => number, x0: number, x1: number) => {
    const pts: string[] = [];
    for (let i = 0; i <= 60; i++) {
      const x = x0 + ((x1 - x0) * i) / 60;
      const p = Math.min(f(x), ymax);
      pts.push(`${i ? 'L' : 'M'} ${X(x).toFixed(1)} ${Y(p).toFixed(1)}`);
    }
    return pts.join(' ');
  };
  const prog = (i: number) => interpolate(frame - at(lineStarts, reveal[i]), [0, 45], [0, 1], clamp);
  const marks = spring({frame: frame - at(lineStarts, reveal[2]), fps, config: {damping: 14}});
  // where the curves cross (worked out from the formulas above)
  const atm = 0.6;
  const xa = mode === 'bp' ? Math.log(atm / 0.07) / 2.7 : Math.log(7.5) / 3.3; // pure solvent: Tb° or Tf°
  const xb = mode === 'bp' ? Math.log(atm / (0.07 * 0.75)) / 2.7 : Math.log(5.625) / 3.3; // solution: Tb or Tf
  const ya = mode === 'bp' ? atm : pure(xa);
  const yb = mode === 'bp' ? atm : sol(xb);
  const lo = Math.min(xa, xb);
  const hi = Math.max(xa, xb);
  const label0 = mode === 'bp' ? 'T°b' : 'T°f';
  const label1 = mode === 'bp' ? 'Tb' : 'Tf';
  const delta = mode === 'bp' ? 'ΔTb' : 'ΔTf';
  const tx = s.vertical ? s.x + s.w / 2 : gx + gw + (s.x + s.w - gx - gw) / 2;
  return (
    <svg style={{position: 'absolute', left: 0, top: 0}} width="100%" height="100%" fontFamily={FONT}>
      <line x1={gx} y1={gy - 10} x2={gx} y2={gy + gh} stroke="#fff" strokeWidth={4} />
      <line x1={gx} y1={gy + gh} x2={gx + gw + 10} y2={gy + gh} stroke="#fff" strokeWidth={4} />
      <g fontSize={30} fontWeight={600} fill="#fff">
        <text x={gx + gw / 2} y={gy + gh + 95} textAnchor="middle">Temperature / K →</text>
        <text transform={`translate(${gx - 40} ${gy + gh / 2}) rotate(-90)`} textAnchor="middle">Vapour pressure →</text>
      </g>
      {mode === 'bp' ? (
        <g opacity={prog(0)}>
          <line x1={gx} x2={gx + gw} y1={Y(atm)} y2={Y(atm)} stroke="#ffffff88" strokeDasharray="12 10" strokeWidth={3} />
          <text x={gx + 12} y={Y(atm) - 14} fontSize={30} fontWeight={700} fill="#ffffffcc">1.013 bar (1 atm)</text>
        </g>
      ) : (
        <path d={path(solid, 0, 0.78)} stroke={C.cyan} strokeWidth={7} fill="none" pathLength={1} strokeDasharray={1} strokeDashoffset={1 - prog(0)} />
      )}
      <path d={path(pure, 0, 1)} stroke={C.water} strokeWidth={7} fill="none" pathLength={1} strokeDasharray={1} strokeDashoffset={1 - prog(0)} strokeLinecap="round" />
      <path d={path(sol, 0, 1)} stroke={C.accent} strokeWidth={7} fill="none" pathLength={1} strokeDasharray={1} strokeDashoffset={1 - prog(1)} strokeLinecap="round" />
      <g fontSize={32} fontWeight={800}>
        <text x={X(0.98)} y={Y(Math.min(pure(0.98), ymax)) - 14} textAnchor="end" fill={C.water} opacity={prog(0)}>
          {mode === 'bp' ? 'pure solvent' : 'pure liquid'}
        </text>
        <text x={X(0.98)} y={Y(sol(0.98)) + 44} textAnchor="end" fill={C.accent} opacity={prog(1)}>solution</text>
        {mode === 'fp' ? (
          <text x={X(0.5)} y={Y(solid(0.5)) + 50} textAnchor="end" fill={C.cyan} opacity={prog(0)}>solid solvent</text>
        ) : null}
      </g>
      <g opacity={marks}>
        <line x1={X(xa)} x2={X(xa)} y1={Y(ya)} y2={gy + gh} stroke={C.water} strokeDasharray="8 8" strokeWidth={3} />
        <line x1={X(xb)} x2={X(xb)} y1={Y(yb)} y2={gy + gh} stroke={C.accent} strokeDasharray="8 8" strokeWidth={3} />
        <circle cx={X(xa)} cy={Y(ya)} r={10} fill={C.water} />
        <circle cx={X(xb)} cy={Y(yb)} r={10} fill={C.accent} />
        <g fontSize={32} fontWeight={800} textAnchor="middle">
          <text x={X(xa)} y={gy + gh + 42} fill={C.water}>{label0}</text>
          <text x={X(xb)} y={gy + gh + 42} fill={C.accent}>{label1}</text>
        </g>
        <line x1={X(lo)} x2={X(hi)} y1={gy + gh - 40} y2={gy + gh - 40} stroke={C.danger} strokeWidth={5} markerEnd="url(#arr)" markerStart="url(#arr)" />
        <text x={(X(lo) + X(hi)) / 2} y={gy + gh - 56} fontSize={34} fontWeight={800} fill={C.danger} textAnchor="middle">{delta}</text>
      </g>
      <defs>
        <marker id="arr" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="4" markerHeight="4" orient="auto-start-reverse">
          <path d="M 0 0 L 10 5 L 0 10 z" fill={C.danger} />
        </marker>
      </defs>
      {!s.vertical ? (
        <g textAnchor="middle" fontWeight={800} opacity={marks}>
          <text x={tx} y={gy + gh * 0.35} fontSize={44} fill={C.accent}>
            {mode === 'bp' ? 'Tb > T°b' : 'Tf < T°f'}
          </text>
          <text x={tx} y={gy + gh * 0.35 + 70} fontSize={36} fill="#fff">
            {mode === 'bp' ? 'boiling point rises' : 'freezing point falls'}
          </text>
          <text x={tx} y={gy + gh * 0.35 + 130} fontSize={28} fill="#ffffff99">(schematic, not to scale)</text>
        </g>
      ) : null}
    </svg>
  );
};
