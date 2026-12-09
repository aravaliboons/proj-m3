import React from 'react';
import {interpolate, random, spring, useCurrentFrame, useVideoConfig} from 'remotion';
import {C, FONT} from '../theme';
import {SceneProps} from '../types';
import {useStage} from '../components/stage';

// Water molecules freezing into an ice lattice; with salt the lattice is disrupted and the
// freezing point drops. data: {mode: 'pure' | 'salt'}
const COLS = 6;
const ROWS = 5;
const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;

const Water: React.FC<{x: number; y: number; r: number; rot: number}> = ({x, y, r, rot}) => {
  const a = (rot * Math.PI) / 180;
  const h = (ang: number) => ({cx: x + Math.cos(a + ang) * r * 1.15, cy: y + Math.sin(a + ang) * r * 1.15});
  return (
    <g>
      <circle {...h(-0.91)} r={r * 0.5} fill={C.hydrogen} />
      <circle {...h(0.91)} r={r * 0.5} fill={C.hydrogen} />
      <circle cx={x} cy={y} r={r} fill={C.water} />
    </g>
  );
};

const Thermometer: React.FC<{x: number; y: number; h: number; temp: number}> = ({x, y, h, temp}) => {
  const level = interpolate(temp, [-5, 10], [0.1, 0.9], clamp);
  const tubeW = 34;
  const color = temp < 0 ? C.cyan : temp <= 0.05 ? C.sub : C.danger;
  return (
    <g fontFamily={FONT}>
      <rect x={x - tubeW / 2} y={y} width={tubeW} height={h} rx={tubeW / 2} fill="#ffffff22" stroke="#ffffff88" strokeWidth={3} />
      <rect x={x - tubeW / 2 + 7} y={y + h * (1 - level)} width={tubeW - 14} height={h * level} rx={8} fill={color} />
      <circle cx={x} cy={y + h + 26} r={34} fill={color} stroke="#ffffff88" strokeWidth={3} />
      <line x1={x + 24} x2={x + 44} y1={y + h * (1 - interpolate(0, [-5, 10], [0.1, 0.9]))} y2={y + h * (1 - interpolate(0, [-5, 10], [0.1, 0.9]))} stroke="#fff" strokeWidth={3} />
      <text x={x + 50} y={y + h * (1 - interpolate(0, [-5, 10], [0.1, 0.9])) + 10} fill="#fff" fontSize={28}>0 °C</text>
      <text x={x} y={y - 24} fill="#fff" fontSize={44} fontWeight={800} textAnchor="middle">
        {temp.toFixed(1)} °C
      </text>
    </g>
  );
};

export const FreezingDemo: React.FC<SceneProps> = ({scene, lineStarts}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const s = useStage();
  const salt = scene.data?.mode === 'salt';
  const l1 = lineStarts[1] ?? lineStarts[0] + 60;

  const boxW = s.w * 0.72;
  const boxH = s.h * 0.78;
  const boxX = s.x;
  const boxY = s.y + (s.h - boxH) / 2;
  const r = Math.min(boxW / COLS, boxH / ROWS) * 0.22;

  // 0 = liquid, 1 = perfect lattice
  const order = interpolate(frame, [l1, l1 + 45], [0, salt ? 0.45 : 1], clamp);
  const temp = salt
    ? interpolate(frame, [l1, l1 + 60], [0, -2], clamp)
    : interpolate(frame, [0, l1], [10, 0], clamp);

  const molecules = [];
  for (let i = 0; i < COLS * ROWS; i++) {
    const gx = boxX + ((i % COLS) + 0.5) * (boxW / COLS);
    const gy = boxY + (Math.floor(i / COLS) + 0.5) * (boxH / ROWS);
    const lx = boxX + r * 2 + random(`lx${i}`) * (boxW - r * 4);
    const ly = boxY + r * 2 + random(`ly${i}`) * (boxH - r * 4);
    const jig = (1 - order) * r * 1.2;
    const x = interpolate(order, [0, 1], [lx, gx]) + Math.sin(frame / (5 + (i % 4)) + i) * jig;
    const y = interpolate(order, [0, 1], [ly, gy]) + Math.cos(frame / (6 + (i % 3)) + i * 2) * jig;
    const rot = interpolate(order, [0, 1], [random(`rot${i}`) * 360 + frame * 3, 90]);
    molecules.push(<Water key={i} x={x} y={y} r={r} rot={rot} />);
  }

  const ions = salt
    ? new Array(8).fill(0).map((_, i) => {
        const drop = spring({frame: frame - i * 5, fps, config: {damping: 11}});
        const tx = boxX + boxW * (0.12 + 0.76 * random(`ix${i}`));
        const ty = boxY + boxH * (0.12 + 0.76 * random(`iy${i}`));
        const y = interpolate(drop, [0, 1], [boxY - 200, ty]) + Math.sin(frame / 5 + i) * r * 0.6;
        const na = i % 2 === 0;
        return (
          <g key={i} opacity={drop}>
            <circle cx={tx} cy={y} r={r * (na ? 0.9 : 1.2)} fill={na ? C.na : C.cl} stroke="#fff" strokeWidth={3} />
            <text x={tx} y={y + r * 0.35} fontSize={r * 0.9} fill="#fff" fontWeight={800} textAnchor="middle" fontFamily={FONT}>
              {na ? 'Na⁺' : 'Cl⁻'}
            </text>
          </g>
        );
      })
    : null;

  const label = interpolate(frame, [l1 + 40, l1 + 55], [0, 1], clamp);
  return (
    <svg style={{position: 'absolute', left: 0, top: 0}} width="100%" height="100%">
      <rect x={boxX} y={boxY} width={boxW} height={boxH} rx={30} fill="#ffffff0d" stroke="#ffffff33" strokeWidth={3} />
      {molecules}
      {ions}
      <Thermometer x={boxX + boxW + (s.w - boxW) / 2} y={boxY + 60} h={boxH - 170} temp={temp} />
      <text
        x={boxX + boxW / 2}
        y={boxY - 30}
        textAnchor="middle"
        fontFamily={FONT}
        fontWeight={800}
        fontSize={s.vertical ? 56 : 52}
        fill={salt ? C.cyan : C.accent}
        opacity={label}
      >
        {salt ? 'Freezes below 0 °C!' : 'ICE ❄ (ordered lattice)'}
      </text>
    </svg>
  );
};
