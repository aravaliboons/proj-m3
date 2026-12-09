import React from 'react';
import {interpolate, random, spring, useCurrentFrame, useVideoConfig} from 'remotion';
import {C, FONT} from '../theme';
import {SceneProps} from '../types';
import {useStage} from '../components/stage';

const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;
const at = (lineStarts: number[], i: number) => lineStarts[Math.min(Math.max(i, 0), lineStarts.length - 1)] ?? 0;

// ---------------------------------------------------------------------------
// Heating a solution: volume grows, moles stay the same.
// Molarity (per litre of solution) goes down; molality (per kg of solvent) stays the same.
// data: {heatLine?: 2, molalityLine?: 3} ; box M shows with line 0, box m with line 1.
export const HeatBeaker: React.FC<SceneProps> = ({scene, lineStarts}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const s = useStage();
  const heatAt = at(lineStarts, (scene.data?.heatLine as number) ?? 2);
  const mAt = at(lineStarts, (scene.data?.molalityLine as number) ?? 3);
  const heat = spring({frame: frame - heatAt, fps, config: {damping: 30, mass: 4}});
  const boxM = spring({frame: frame - at(lineStarts, 0), fps, config: {damping: 14}});
  const boxm = spring({frame: frame - at(lineStarts, 1), fps, config: {damping: 14}});
  const mSame = spring({frame: frame - mAt, fps, config: {damping: 14}});

  // layout: boxes on top (vertical) or on the right (long)
  const boxW = s.vertical ? (s.w - 30) / 2 : s.w * 0.36;
  const boxH = s.vertical ? 230 : 250;
  const boxes = s.vertical
    ? [{x: s.x, y: s.y}, {x: s.x + boxW + 30, y: s.y}]
    : [{x: s.x + s.w - boxW, y: s.y + s.h * 0.08}, {x: s.x + s.w - boxW, y: s.y + s.h * 0.08 + boxH + 40}];
  const bw = s.vertical ? s.w * 0.6 : s.w * 0.36;
  const bh = s.vertical ? s.h - boxH - 200 : s.h * 0.78;
  const bx = s.vertical ? s.x + (s.w - bw) / 2 : s.x + s.w * 0.08;
  const by = s.vertical ? s.y + boxH + 50 : s.y + s.h * 0.04;
  const level = interpolate(heat, [0, 1], [0.5, 0.66]); // fraction of beaker filled
  const liquidTop = by + bh * (1 - level);
  const flame = interpolate(frame - heatAt, [0, 12], [0, 1], clamp);
  const dots = new Array(12).fill(0).map((_, i) => {
    const px = bx + 30 + random(`hx${i}`) * (bw - 60) + Math.sin(frame / 9 + i) * 8;
    const py = liquidTop + 25 + random(`hy${i}`) * (by + bh - liquidTop - 50) + Math.cos(frame / 10 + i) * 8;
    return <circle key={i} cx={px} cy={py} r={14} fill={C.accent} />;
  });

  const Box: React.FC<{i: number; p: number; title: string; formula: string; status: string; color: string; show: number}> = ({i, p, title, formula, status, color, show}) => (
    <div
      style={{
        position: 'absolute', left: boxes[i].x, top: boxes[i].y, width: boxW, height: boxH, boxSizing: 'border-box',
        border: `4px solid ${i === 0 ? C.cyan : C.cl}`, borderRadius: 24, background: '#ffffff0d',
        display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
        fontFamily: FONT, color: C.text, opacity: p, transform: `scale(${interpolate(p, [0, 1], [0.8, 1])})`,
      }}
    >
      <div style={{fontSize: s.vertical ? 40 : 40, fontWeight: 800, color: i === 0 ? C.cyan : C.cl}}>{title}</div>
      <div style={{fontSize: s.vertical ? 32 : 32, marginTop: 8}}>{formula}</div>
      <div style={{fontSize: s.vertical ? 46 : 48, fontWeight: 800, marginTop: 10, color, opacity: show, transform: `scale(${interpolate(show, [0, 1], [1.4, 1], clamp)})`}}>
        {status}
      </div>
    </div>
  );

  return (
    <>
      <svg style={{position: 'absolute', left: 0, top: 0}} width="100%" height="100%" fontFamily={FONT}>
        <rect x={bx} y={liquidTop} width={bw} height={by + bh - liquidTop} fill={C.water} opacity={0.3} />
        <path d={`M ${bx} ${by} L ${bx} ${by + bh} L ${bx + bw} ${by + bh} L ${bx + bw} ${by}`} stroke="#ffffffaa" strokeWidth={6} fill="none" />
        {dots}
        {/* volume mark */}
        <g opacity={heat} fontWeight={800}>
          <line x1={bx - 30} x2={bx + bw + 30} y1={by + bh * 0.5} y2={by + bh * 0.5} stroke="#ffffff55" strokeDasharray="10 10" strokeWidth={3} />
          <text x={bx + bw + 40} y={liquidTop + 14} fontSize={44} fill={C.accent}>V ↑</text>
        </g>
        <text x={bx + bw / 2} y={by + bh + 95} fontSize={90} textAnchor="middle" opacity={flame}>
          🔥🔥🔥
        </text>
        <text x={bx - 40} y={by + bh + 70} fontSize={44} fontWeight={800} textAnchor="end" fill={C.danger} opacity={flame}>
          T ↑
        </text>
      </svg>
      <Box i={0} p={boxM} title="Molarity (M)" formula="moles ÷ volume (L)" status="M ↓" color={C.danger} show={interpolate(heat, [0.4, 0.8], [0, 1], clamp)} />
      <Box i={1} p={boxm} title="Molality (m)" formula="moles ÷ solvent (kg)" status="m = same ✓" color={C.cl} show={mSame} />
    </>
  );
};

// ---------------------------------------------------------------------------
// Soda bottle: sealed at high CO2 pressure; cap opens, pressure drops, CO2 leaves as bubbles.
// data: {openLine?: 2}
export const SodaBottle: React.FC<SceneProps> = ({scene, lineStarts}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const s = useStage();
  const openAt = at(lineStarts, (scene.data?.openLine as number) ?? 2);
  const open = spring({frame: frame - openAt, fps, config: {damping: 12}});
  const t = Math.max(0, frame - openAt);

  const bw = s.vertical ? s.w * 0.46 : s.w * 0.26;
  const bh = s.vertical ? s.h - 120 : s.h * 0.92;
  const bx = s.vertical ? s.x + (s.w - bw) / 2 : s.x + s.w * 0.12;
  const by = s.vertical ? s.y + 110 : s.y + s.h * 0.04;
  const neckW = bw * 0.36;
  const neckH = bh * 0.16;
  const shoulder = bh * 0.1;
  const nx = bx + (bw - neckW) / 2;
  const bodyTop = by + neckH + shoulder;
  const liquidTop = bodyTop + bh * 0.12;
  const bottom = by + bh;
  const outline = `M ${nx} ${by} L ${nx} ${by + neckH} L ${bx} ${bodyTop} L ${bx} ${bottom - 30} Q ${bx} ${bottom} ${bx + 30} ${bottom} L ${bx + bw - 30} ${bottom} Q ${bx + bw} ${bottom} ${bx + bw} ${bottom - 30} L ${bx + bw} ${bodyTop} L ${nx + neckW} ${by + neckH} L ${nx + neckW} ${by}`;
  const r = 11;

  // gas above the liquid: packed while sealed, flies out of the neck once opened
  const gas = new Array(16).fill(0).map((_, i) => {
    const hx = bx + 30 + random(`sx${i}`) * (bw - 60);
    const hy = by + neckH * 0.6 + random(`sy${i}`) * (liquidTop - by - neckH * 0.6 - 20);
    const go = interpolate(t, [i * 2, i * 2 + 30], [0, 1], clamp);
    const x = interpolate(go, [0, 0.5, 1], [hx, nx + neckW / 2 + (random(`sz${i}`) - 0.5) * neckW * 0.6, nx + neckW / 2 + (random(`sw${i}`) - 0.5) * 300]);
    const y = interpolate(go, [0, 0.5, 1], [hy, by - 10, by - 260]) + Math.sin(frame / 4 + i) * 4;
    return <circle key={`g${i}`} cx={x} cy={y} r={r} fill={C.accent} opacity={1 - interpolate(go, [0.6, 1], [0, 1], clamp)} />;
  });
  // dissolved CO2: two thirds of it turns into bubbles that rise and leave after opening
  const dissolved = new Array(27).fill(0).map((_, i) => {
    const dx = bx + 30 + random(`dx${i}`) * (bw - 60);
    const dy = liquidTop + 30 + random(`dy${i}`) * (bottom - liquidTop - 60);
    const leaves = i % 3 !== 0;
    const start = 15 + random(`ds${i}`) * 90;
    const rise = leaves ? interpolate(t, [start, start + 60], [0, 1], clamp) : 0;
    const y = interpolate(rise, [0, 1], [dy, liquidTop]);
    const rr = interpolate(rise, [0, 0.3, 1], [r * 0.7, r * 1.4, r * 1.8]);
    const op = rise >= 1 ? 0 : 1;
    return (
      <circle key={`d${i}`} cx={dx + Math.sin(frame / 6 + i) * 5 * rise} cy={y} r={rr} fill={rise > 0.05 ? 'none' : C.accent} stroke={rise > 0.05 ? '#fff' : C.accent} strokeWidth={3} opacity={op} />
    );
  });
  const capY = by - 30 - interpolate(open, [0, 1], [0, 220]);
  const capRot = interpolate(open, [0, 1], [0, 140]);
  const label = open > 0.3 ? 'Pressure: LOW' : 'Pressure: HIGH';
  const tx = s.vertical ? s.x + s.w / 2 : bx + bw + (s.x + s.w - bx - bw) / 2;
  const ty = s.vertical ? s.y + 40 : s.y + s.h * 0.4;
  return (
    <svg style={{position: 'absolute', left: 0, top: 0}} width="100%" height="100%" fontFamily={FONT}>
      <rect x={bx + 6} y={liquidTop} width={bw - 12} height={bottom - liquidTop - 6} fill="#7a3b1f" opacity={0.55} rx={24} />
      <path d={outline} stroke="#ffffffcc" strokeWidth={6} fill="#ffffff08" strokeLinejoin="round" />
      {dissolved}
      {gas}
      <g transform={`rotate(${capRot} ${nx + neckW / 2} ${capY + 15})`} opacity={1 - interpolate(open, [0.7, 1], [0, 1], clamp)}>
        <rect x={nx - 10} y={capY} width={neckW + 20} height={34} rx={8} fill={C.danger} />
      </g>
      <text x={tx} y={ty} textAnchor="middle" fontSize={s.vertical ? 52 : 54} fontWeight={800} fill={open > 0.3 ? C.cyan : C.accent}>
        {label}
      </text>
      {!s.vertical ? (
        <text x={tx} y={ty + 80} textAnchor="middle" fontSize={42} fontWeight={700} fill="#fff">
          <tspan fill={C.accent}>●</tspan> CO₂
        </text>
      ) : null}
    </svg>
  );
};

// ---------------------------------------------------------------------------
// Scuba diver and the bends. Line 0: diver goes down. Line 1: more N2 dissolves in blood.
// ascendLine: diver comes up. bubbleLine: N2 forms bubbles. blockLine: bubbles block the capillary.
// data: {ascendLine?: 2, bubbleLine?: 3, blockLine?: 4}
export const Bends: React.FC<SceneProps> = ({scene, lineStarts}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const s = useStage();
  const ascAt = at(lineStarts, (scene.data?.ascendLine as number) ?? 2);
  const bubAt = at(lineStarts, (scene.data?.bubbleLine as number) ?? 3);
  const blockAt = at(lineStarts, (scene.data?.blockLine as number) ?? 4);
  const down = spring({frame: frame - 5, fps, config: {damping: 30, mass: 5}});
  const up = spring({frame: frame - ascAt, fps, config: {damping: 30, mass: 6}});
  const depth = Math.max(0, down - up); // 0 = surface, 1 = deep
  const dissolveP = interpolate(frame, [at(lineStarts, 1), at(lineStarts, 1) + 60], [0, 1], clamp) * (frame < bubAt ? 1 : 1);
  const bub = spring({frame: frame - bubAt, fps, config: {damping: 16}});
  const block = spring({frame: frame - blockAt, fps, config: {damping: 14}});

  // sea panel
  const seaX = s.x;
  const seaY = s.y;
  const seaW = s.w;
  const seaH = s.vertical ? s.h * 0.5 : s.h * 0.48;
  const diverX = seaX + seaW * 0.3;
  const diverY = seaY + 70 + depth * (seaH - 150);
  // blood vessel panel
  const vY = seaY + seaH + (s.vertical ? 150 : 110);
  const vH = s.vertical ? 170 : 150;
  const capX = s.x + s.w * 0.72; // where the vessel narrows into a capillary
  const capH = vH * 0.4;
  const flowT = Math.min(frame, blockAt) + (frame > blockAt ? (frame - blockAt) * interpolate(block, [0, 1], [1, 0]) : 0);
  const cells = new Array(7).fill(0).map((_, i) => {
    const span = capX - s.x - 40;
    const cx = s.x + 40 + ((i * span) / 7 + flowT * 3) % span;
    return <ellipse key={`c${i}`} cx={cx} cy={vY + vH / 2 + Math.sin(i * 2.1) * vH * 0.22} rx={34} ry={20} fill={C.danger} opacity={0.85} />;
  });
  const n2Count = Math.round(interpolate(depth * dissolveP + (frame >= bubAt ? 1 : 0) * 0, [0, 1], [3, 18]));
  const n2Shown = frame < bubAt ? n2Count : 18;
  const n2 = new Array(18).fill(0).map((_, i) => {
    const span = capX - s.x - 40;
    const baseX = s.x + 40 + ((random(`nx${i}`) * span + flowT * 3) % span);
    const baseY = vY + 20 + random(`ny${i}`) * (vH - 40);
    // after bubbleAt they gather into bubbles near the capillary
    const g = i % 4;
    const gx = capX - 40 - g * 70;
    const gy = vY + vH / 2 + (g % 2 ? -25 : 25);
    const x = interpolate(bub, [0, 1], [baseX, gx]);
    const y = interpolate(bub, [0, 1], [baseY, gy]);
    return <circle key={`n${i}`} cx={x} cy={y} r={8} fill="#e8f4ff" opacity={(i < n2Shown ? 1 : 0) * (1 - bub)} />;
  });
  const bubbles = new Array(4).fill(0).map((_, g) => (
    <circle key={`b${g}`} cx={capX - 40 - g * 70} cy={vY + vH / 2 + (g % 2 ? -25 : 25)} r={interpolate(bub, [0, 1], [4, 34 - g * 3])} fill="#e8f4ff33" stroke="#e8f4ff" strokeWidth={4} opacity={bub} />
  ));
  const pressure = depth > 0.5 ? 'HIGH' : 'LOW';
  return (
    <svg style={{position: 'absolute', left: 0, top: 0}} width="100%" height="100%" fontFamily={FONT}>
      <defs>
        <linearGradient id="sea" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#4fa8ff" stopOpacity={0.45} />
          <stop offset="1" stopColor="#0a2a6b" stopOpacity={0.9} />
        </linearGradient>
      </defs>
      <rect x={seaX} y={seaY} width={seaW} height={seaH} rx={24} fill="url(#sea)" />
      <text x={seaX + 24} y={seaY + 46} fontSize={34} fontWeight={700} fill="#fff">Surface</text>
      <text x={diverX} y={diverY + 40} fontSize={110} textAnchor="middle">🤿</text>
      <line x1={diverX + 20} x2={diverX + 20} y1={seaY + 10} y2={diverY - 50} stroke="#ffffff44" strokeDasharray="8 10" strokeWidth={3} />
      <g fontWeight={800} textAnchor="middle">
        <text x={seaX + seaW * 0.72} y={seaY + seaH * 0.42} fontSize={s.vertical ? 46 : 48} fill="#fff">Pressure</text>
        <text x={seaX + seaW * 0.72} y={seaY + seaH * 0.42 + 64} fontSize={s.vertical ? 58 : 60} fill={pressure === 'HIGH' ? C.accent : C.cyan}>{pressure}</text>
      </g>
      {/* blood vessel narrowing into a capillary */}
      <text x={s.x} y={vY - 24} fontSize={36} fontWeight={700} fill="#fff">
        Blood vessel <tspan fill="#e8f4ff">● N₂</tspan>
      </text>
      <path
        d={`M ${s.x} ${vY} L ${capX} ${vY} L ${capX + 60} ${vY + (vH - capH) / 2} L ${s.x + s.w} ${vY + (vH - capH) / 2} L ${s.x + s.w} ${vY + (vH + capH) / 2} L ${capX + 60} ${vY + (vH + capH) / 2} L ${capX} ${vY + vH} L ${s.x} ${vY + vH} Z`}
        fill="#ff5d7322" stroke="#ff8a9a" strokeWidth={4}
      />
      {cells}
      {n2}
      {bubbles}
      <g opacity={block} fontWeight={800} textAnchor="middle">
        <text x={capX + 40} y={vY + vH + 70} fontSize={s.vertical ? 50 : 52} fill={C.danger}>BLOCKED = BENDS</text>
      </g>
    </svg>
  );
};
