import React from 'react';
import {interpolate, random, spring, useCurrentFrame, useVideoConfig} from 'remotion';
import {C, FONT} from '../theme';
import {SceneProps} from '../types';
import {useStage} from '../components/stage';

const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;

// Beaker drawn inside a box; returns geometry used by both scenes.
const useBeaker = () => {
  const s = useStage();
  const w = Math.min(s.w * (s.vertical ? 0.85 : 0.5), s.h * 0.95);
  const h = s.h * 0.9;
  const x = s.x + (s.vertical ? (s.w - w) / 2 : s.w * 0.08);
  const y = s.y + (s.h - h) / 2;
  return {s, x, y, w, h};
};

// Dissolution <-> crystallisation equilibrium. Line 0: particles leave the crystal.
// Line 1: some return; label "rate dissolution = rate crystallisation" (saturated).
export const Dissolve: React.FC<SceneProps> = ({lineStarts}) => {
  const frame = useCurrentFrame();
  const {x, y, w, h, s} = useBeaker();
  const l1 = lineStarts[1] ?? 120;
  const liquidTop = y + h * 0.18;
  const cell = w / 16;
  const crystal = {x: x + w * 0.3, y: y + h - cell * 4.2, cols: 7, rows: 4};
  const n = 26;
  const particles = new Array(n).fill(0).map((_, i) => {
    const home = {x: crystal.x + (i % crystal.cols) * cell + cell / 2, y: crystal.y + Math.floor(i / crystal.cols) * cell + cell / 2};
    const away = {x: x + cell + random(`ax${i}`) * (w - 2 * cell), y: liquidTop + cell + random(`ay${i}`) * (h * 0.55)};
    const leaveAt = 10 + i * 6;
    const out = interpolate(frame, [leaveAt, leaveAt + 40], [0, 1], clamp);
    // after l1, half of them cycle back and forth (dynamic equilibrium)
    const cycle = frame > l1 && i % 2 === 0 ? (Math.sin((frame - l1) / 25 + i) + 1) / 2 : 1;
    const t = out * cycle;
    const jig = t * cell * 0.3;
    return {
      x: interpolate(t, [0, 1], [home.x, away.x]) + Math.sin(frame / 7 + i) * jig,
      y: interpolate(t, [0, 1], [home.y, away.y]) + Math.cos(frame / 8 + i) * jig,
    };
  });
  const label = interpolate(frame, [l1 + 20, l1 + 35], [0, 1], clamp);
  const tx = s.vertical ? s.x + s.w / 2 : x + w + (s.x + s.w - x - w) / 2;
  return (
    <svg style={{position: 'absolute', left: 0, top: 0}} width="100%" height="100%" fontFamily={FONT}>
      <rect x={x} y={liquidTop} width={w} height={y + h - liquidTop} fill={C.water} opacity={0.18} rx={20} />
      <path d={`M ${x} ${y} L ${x} ${y + h} L ${x + w} ${y + h} L ${x + w} ${y}`} stroke="#ffffffaa" strokeWidth={5} fill="none" />
      {new Array(crystal.cols * crystal.rows).fill(0).map((_, i) => (
        <rect key={`c${i}`} x={crystal.x + (i % crystal.cols) * cell + 3} y={crystal.y + Math.floor(i / crystal.cols) * cell + 3} width={cell - 6} height={cell - 6} rx={6} fill="#ffffff10" stroke="#ffffff30" />
      ))}
      {particles.map((p, i) => (
        <rect key={i} x={p.x - cell * 0.38} y={p.y - cell * 0.38} width={cell * 0.76} height={cell * 0.76} rx={6} fill={C.accent} />
      ))}
      {!s.vertical ? (
        <g textAnchor="middle" fontWeight={800}>
          <text x={tx} y={y + h * 0.32} fontSize={46} fill={C.cyan}>Dissolution →</text>
          <text x={tx} y={y + h * 0.44} fontSize={46} fill={C.danger}>← Crystallisation</text>
          <text x={tx} y={y + h * 0.62} fontSize={40} fill={C.accent} opacity={label}>Both rates equal</text>
          <text x={tx} y={y + h * 0.72} fontSize={40} fill={C.accent} opacity={label}>= SATURATED solution</text>
        </g>
      ) : (
        <text x={tx} y={y - 10} textAnchor="middle" fontWeight={800} fontSize={44} fill={C.accent} opacity={label}>
          Saturated: rates equal
        </text>
      )}
    </svg>
  );
};

// Henry's law: compressing the gas above a liquid pushes more gas molecules into solution.
// Line 0: equilibrium at pressure p. Line 1: piston moves down, more molecules dissolve.
export const Henry: React.FC<SceneProps> = ({lineStarts}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const {x, y, w, h, s} = useBeaker();
  const l1 = lineStarts[1] ?? 120;
  const press = spring({frame: frame - l1, fps, config: {damping: 20, mass: 1.5}});
  const liquidTop = y + h * 0.62;
  const pistonY = interpolate(press, [0, 1], [y + h * 0.04, y + h * 0.36]);
  const gasH = liquidTop - pistonY - 18;
  const r = w / 45;
  const gas = new Array(22).fill(0).map((_, i) => {
    const gx = x + r * 2 + random(`gx${i}`) * (w - r * 4) + Math.sin(frame / 5 + i) * r;
    const gy = pistonY + 18 + r + random(`gy${i}`) * Math.max(gasH - 2 * r, 1) + Math.cos(frame / 6 + i) * r;
    return <circle key={`g${i}`} cx={gx} cy={gy} r={r} fill={C.accent} />;
  });
  const dissolvedCount = Math.round(interpolate(press, [0, 1], [6, 16]));
  const dissolved = new Array(16).fill(0).map((_, i) => {
    const dx = x + r * 2 + random(`dx${i}`) * (w - r * 4) + Math.sin(frame / 9 + i) * r * 0.6;
    const dy = liquidTop + r * 2 + random(`dy${i}`) * (y + h - liquidTop - r * 4);
    const appear = i < dissolvedCount ? 1 : 0;
    return <circle key={`d${i}`} cx={dx} cy={dy} r={r} fill={C.accent} opacity={appear} stroke="#fff" strokeWidth={2} />;
  });
  const tx = s.vertical ? s.x + s.w / 2 : x + w + (s.x + s.w - x - w) / 2;
  return (
    <svg style={{position: 'absolute', left: 0, top: 0}} width="100%" height="100%" fontFamily={FONT}>
      <rect x={x} y={liquidTop} width={w} height={y + h - liquidTop} fill={C.water} opacity={0.3} />
      <rect x={x} y={pistonY} width={w} height={18} fill="#c9d2ff" />
      <rect x={x + w / 2 - 12} y={y - 60} width={24} height={pistonY - y + 60} fill="#c9d2ff" />
      <path d={`M ${x} ${y - 20} L ${x} ${y + h} L ${x + w} ${y + h} L ${x + w} ${y - 20}`} stroke="#ffffffaa" strokeWidth={5} fill="none" />
      {gas}
      {dissolved}
      <g textAnchor="middle" fontWeight={800} fontSize={s.vertical ? 46 : 48}>
        <text x={tx} y={s.vertical ? y - 80 : y + h * 0.3} fill="#fff">
          Pressure: {press > 0.5 ? 'HIGH' : 'p'}
        </text>
        {!s.vertical ? (
          <text x={tx} y={y + h * 0.45} fill={C.accent}>
            Dissolved gas: {dissolvedCount}
          </text>
        ) : null}
      </g>
    </svg>
  );
};
