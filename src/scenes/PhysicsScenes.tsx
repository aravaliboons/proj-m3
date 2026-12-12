import React from 'react';
import {interpolate, spring, useCurrentFrame, useVideoConfig} from 'remotion';
import {C, FONT} from '../theme';
import {SceneProps} from '../types';
import {useStage} from '../components/stage';

// Physics scenes. On-screen text comes from scene data (labels) so dubs can keep or translate it.

const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;
const at = (lineStarts: number[], i: number | undefined) =>
  i === undefined || i < 0 ? 1e9 : lineStarts[Math.min(i, lineStarts.length - 1)] ?? 0;

const Title: React.FC<{text?: string; x: number; y: number; w: number}> = ({text, x, y, w}) =>
  text ? (
    <div style={{position: 'absolute', left: x, top: y, width: w, textAlign: 'center', fontFamily: FONT, fontSize: 58, fontWeight: 800, color: C.accent}}>
      {text}
    </div>
  ) : null;

const Tag: React.FC<{x: number; y: number; w: number; p: number; color: string; children: React.ReactNode; size?: number}> = ({x, y, w, p, color, children, size = 34}) => (
  <div
    style={{
      position: 'absolute', left: x, top: y, width: w, boxSizing: 'border-box', padding: '12px 18px', borderRadius: 18,
      border: `3px solid ${color}`, background: '#0b1026cc', fontFamily: FONT, fontSize: size, fontWeight: 600, color: C.text,
      textAlign: 'center', opacity: p, transform: `translateY(${interpolate(p, [0, 1], [20, 0])}px)`,
    }}
  >
    {children}
  </div>
);

const POS = '#ff6b6b';
const NEG = '#4fa8ff';

const Charge: React.FC<{x: number; y: number; r: number; sign: 1 | -1; label?: string; o?: number}> = ({x, y, r, sign, label, o = 1}) => (
  <g opacity={o}>
    <circle cx={x} cy={y} r={r} fill={sign > 0 ? POS : NEG} stroke="#ffffff" strokeWidth={3} />
    <text x={x} y={y + r * 0.36} textAnchor="middle" fontFamily={FONT} fontSize={r * 1.1} fontWeight={800} fill="#ffffff">
      {sign > 0 ? '+' : '−'}
    </text>
    {label ? (
      <text x={x} y={y + r + 50} textAnchor="middle" fontFamily={FONT} fontSize={42} fontWeight={700} fill={C.text}>
        {label}
      </text>
    ) : null}
  </g>
);

const Arrow: React.FC<{x1: number; y1: number; x2: number; y2: number; color: string; w?: number; o?: number; label?: string}> = ({x1, y1, x2, y2, color, w = 8, o = 1, label}) => {
  const len = Math.hypot(x2 - x1, y2 - y1);
  if (len < 2) return null;
  const a = Math.atan2(y2 - y1, x2 - x1);
  const h = Math.min(28, len * 0.5);
  const bx = x2 - Math.cos(a) * h;
  const by = y2 - Math.sin(a) * h;
  return (
    <g opacity={o}>
      <line x1={x1} y1={y1} x2={bx} y2={by} stroke={color} strokeWidth={w} strokeLinecap="round" />
      <polygon points={`${x2},${y2} ${bx + Math.cos(a + Math.PI / 2) * h * 0.6},${by + Math.sin(a + Math.PI / 2) * h * 0.6} ${bx - Math.cos(a + Math.PI / 2) * h * 0.6},${by - Math.sin(a + Math.PI / 2) * h * 0.6}`} fill={color} />
      {label ? (
        <text x={x2 + Math.cos(a) * 14} y={y2 + Math.sin(a) * 14 - 18} textAnchor={Math.cos(a) >= 0 ? 'start' : 'end'} fontFamily={FONT} fontSize={44} fontWeight={800} fill={color}>
          {label}
        </text>
      ) : null}
    </g>
  );
};

// ---------------------------------------------------------------------------
// Charging by rubbing: electrons move from a glass rod to silk; rod ends up +, silk −, total unchanged.
// data: {rubLine: 0, resultLine: 1, labels: {rod, cloth, moving, result}}
export const Rubbing: React.FC<SceneProps> = ({scene, lineStarts}) => {
  const frame = useCurrentFrame();
  const s = useStage();
  const d = scene.data ?? {};
  const lb = (d.labels as Record<string, string>) ?? {};
  const rubAt = at(lineStarts, (d.rubLine as number) ?? 0);
  const resAt = at(lineStarts, (d.resultLine as number) ?? 1);
  const rub = interpolate(frame - rubAt, [10, 100], [0, 1], clamp);
  const res = interpolate(frame - resAt, [0, 20], [0, 1], clamp);
  const cx = s.x + s.w / 2;
  const rodW = s.vertical ? s.w * 0.8 : s.w * 0.55;
  const rodY = s.y + (s.vertical ? s.h * 0.25 : s.h * 0.24);
  const clothY = rodY + (s.vertical ? 300 : 270);
  const shake = Math.sin(frame / 3) * 30 * (rub > 0 && rub < 1 ? 1 : 0);
  const n = 8;
  const els = new Array(n).fill(0).map((_, i) => {
    const x = cx - rodW / 2 + 60 + (i * (rodW - 120)) / (n - 1);
    const p = interpolate(rub, [i / n, i / n + 0.25], [0, 1], clamp);
    const y = interpolate(p, [0, 1], [rodY, clothY]);
    return (
      <g key={i}>
        <circle cx={x + shake * (1 - p)} cy={y} r={26} fill={NEG} stroke="#fff" strokeWidth={2} />
        <text x={x + shake * (1 - p)} y={y + 9} textAnchor="middle" fontFamily={FONT} fontSize={34} fontWeight={800} fill="#fff">−</text>
        <text x={x} y={rodY + 10} textAnchor="middle" fontFamily={FONT} fontSize={56} fontWeight={800} fill={POS} opacity={p}>+</text>
      </g>
    );
  });
  return (
    <div style={{position: 'absolute', inset: 0}}>
      <Title text={scene.title} x={s.x} y={s.y - 10} w={s.w} />
      <svg width="100%" height="100%" style={{position: 'absolute', inset: 0}}>
        <rect x={cx - rodW / 2 + shake} y={rodY - 48} width={rodW} height={96} rx={48} fill="#cfe8ff" opacity={0.35} stroke="#cfe8ff" strokeWidth={3} />
        <text x={cx - rodW / 2 - 20} y={rodY + 12} textAnchor="end" fontFamily={FONT} fontSize={44} fontWeight={700} fill={C.text}>{s.vertical ? '' : lb.rod ?? 'Glass rod'}</text>
        <rect x={cx - rodW / 2} y={clothY - 45} width={rodW} height={90} rx={22} fill="#c9a0dc" opacity={0.45} />
        <text x={cx - rodW / 2 - 20} y={clothY + 12} textAnchor="end" fontFamily={FONT} fontSize={44} fontWeight={700} fill={C.text}>{s.vertical ? '' : lb.cloth ?? 'Silk'}</text>
        {els}
      </svg>
      {s.vertical ? (
        <>
          <Tag x={s.x} y={rodY - 130} w={s.w} p={1} color="#cfe8ff" size={30}>{lb.rod ?? 'Glass rod'}</Tag>
          <Tag x={s.x} y={clothY + 60} w={s.w} p={1} color="#c9a0dc" size={30}>{lb.cloth ?? 'Silk'}</Tag>
        </>
      ) : null}
      <Tag x={s.x + s.w * 0.1} y={clothY + (s.vertical ? 160 : 110)} w={s.w * 0.8} p={rub} color={NEG} size={42}>{lb.moving ?? 'Electrons move from rod to silk'}</Tag>
      <Tag x={s.x + s.w * 0.1} y={clothY + (s.vertical ? 280 : 225)} w={s.w * 0.8} p={res} color={C.accent} size={42}>{lb.result ?? 'Rod +, silk −, total charge unchanged'}</Tag>
    </div>
  );
};

// ---------------------------------------------------------------------------
// Coulomb's law: like charges repel, unlike attract, halving the distance makes the force four times.
// data: {likeLine: 0, unlikeLine: 1, distLine: 2, labels: {like, unlike, dist}}
export const Coulomb: React.FC<SceneProps> = ({scene, lineStarts}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const s = useStage();
  const d = scene.data ?? {};
  const lb = (d.labels as Record<string, string>) ?? {};
  const likeAt = at(lineStarts, (d.likeLine as number) ?? 0);
  const unlikeAt = at(lineStarts, d.unlikeLine as number);
  const distAt = at(lineStarts, d.distLine as number);
  const like = spring({frame: frame - likeAt, fps, config: {damping: 16}});
  const unlike = frame >= unlikeAt;
  const near = interpolate(frame - distAt, [0, 30], [0, 1], clamp);
  const cx = s.x + s.w / 2;
  const cy = s.y + (s.vertical ? s.h * 0.33 : s.h * 0.42);
  const r0 = s.vertical ? s.w * 0.36 : s.w * 0.22;
  const half = interpolate(near, [0, 1], [r0, r0 / 2]);
  const R = s.vertical ? 50 : 64;
  const base = s.vertical ? 45 : 60;
  const F = base * interpolate(near, [0, 1], [1, 4]) * like;
  const attract = unlike && near === 0;
  const sign2: 1 | -1 = attract ? -1 : 1;
  const x1 = cx - half;
  const x2 = cx + half;
  const dir = attract ? 1 : -1; // force on charge 1: repel -> left, attract -> right
  const fl = near > 0.5 ? '4F' : 'F';
  const tagY = cy + (s.vertical ? 200 : 170);
  return (
    <div style={{position: 'absolute', inset: 0}}>
      <Title text={scene.title} x={s.x} y={s.y - 10} w={s.w} />
      <svg width="100%" height="100%" style={{position: 'absolute', inset: 0}}>
        <line x1={x1} y1={cy + R + 80} x2={x2} y2={cy + R + 80} stroke={C.sub} strokeWidth={3} strokeDasharray="10 8" opacity={like} />
        <text x={cx} y={cy + R + 70} textAnchor="middle" fontFamily={FONT} fontSize={34} fontWeight={700} fill={C.sub} opacity={like}>
          {near > 0.5 ? 'r/2' : 'r'}
        </text>
        <Arrow x1={x1 + dir * (R + 6)} y1={cy} x2={x1 + dir * (R + 6 + (attract ? Math.min(F, half - R - 20) : F))} y2={cy} color={C.accent} label={attract ? undefined : fl} />
        <Arrow x1={x2 - dir * (R + 6)} y1={cy} x2={x2 - dir * (R + 6 + (attract ? Math.min(F, half - R - 20) : F))} y2={cy} color={C.accent} label={attract ? undefined : fl} />
        <Charge x={x1} y={cy} r={R} sign={1} label="q₁" />
        <Charge x={x2} y={cy} r={R} sign={sign2} label="q₂" />
      </svg>
      <Tag x={s.x + s.w * 0.08} y={tagY} w={s.w * 0.84} p={like} color={attract ? NEG : POS} size={40}>
        {attract ? lb.unlike ?? 'Unlike charges attract' : lb.like ?? 'Like charges repel'}
      </Tag>
      <Tag x={s.x + s.w * 0.08} y={tagY + (s.vertical ? 130 : 100)} w={s.w * 0.84} p={near} color={C.accent} size={40}>
        {lb.dist ?? 'Half the distance → four times the force'}
      </Tag>
    </div>
  );
};

// ---------------------------------------------------------------------------
// Superposition: force on q1 from q2 and from q3, each unaffected by the other, added as vectors.
// data: {f12Line: 0, f13Line: 1, sumLine: 2, labels: {f12, f13, sum, note}}
export const Superpose: React.FC<SceneProps> = ({scene, lineStarts}) => {
  const frame = useCurrentFrame();
  const s = useStage();
  const d = scene.data ?? {};
  const lb = (d.labels as Record<string, string>) ?? {};
  const a12 = interpolate(frame - at(lineStarts, (d.f12Line as number) ?? 0), [0, 20], [0, 1], clamp);
  const a13 = interpolate(frame - at(lineStarts, (d.f13Line as number) ?? 1), [0, 20], [0, 1], clamp);
  const sum = interpolate(frame - at(lineStarts, (d.sumLine as number) ?? 2), [0, 25], [0, 1], clamp);
  const u = s.vertical ? s.w * 0.22 : s.h * 0.28;
  const q1 = {x: s.x + (s.vertical ? s.w * 0.42 : s.w * 0.27), y: s.y + (s.vertical ? s.h * 0.34 : s.h * 0.66)};
  const q2 = {x: q1.x + u * 1.6, y: q1.y}; // q2 positive on the right: pushes q1 left
  const q3 = {x: q1.x, y: q1.y - u * 1.6}; // q3 negative above: pulls q1 up
  const R = 50;
  const f12 = {x: -u * 1.1, y: 0};
  const f13 = {x: 0, y: -u * 1.1};
  const tip = {x: q1.x + (f12.x + f13.x) * sum, y: q1.y + (f12.y + f13.y) * sum};
  const tagX = s.vertical ? s.x : s.x + s.w * 0.56;
  const tagW = s.vertical ? s.w : s.w * 0.44;
  const tagY = (i: number) => (s.vertical ? q1.y + u * 1.0 + i * 120 : s.y + 150 + i * 150);
  return (
    <div style={{position: 'absolute', inset: 0}}>
      <Title text={scene.title} x={s.x} y={s.y - 10} w={s.w} />
      <svg width="100%" height="100%" style={{position: 'absolute', inset: 0}}>
        <line x1={q1.x + f12.x} y1={q1.y} x2={q1.x + f12.x + f13.x} y2={q1.y + f13.y} stroke={C.sub} strokeWidth={3} strokeDasharray="8 8" opacity={sum} />
        <line x1={q1.x} y1={q1.y + f13.y} x2={q1.x + f12.x + f13.x} y2={q1.y + f13.y} stroke={C.sub} strokeWidth={3} strokeDasharray="8 8" opacity={sum} />
        <Arrow x1={q1.x} y1={q1.y} x2={q1.x + f12.x * a12} y2={q1.y} color={POS} o={a12} label="F₁₂" />
        <Arrow x1={q1.x} y1={q1.y} x2={q1.x} y2={q1.y + f13.y * a13} color={NEG} o={a13} label="F₁₃" />
        <Arrow x1={q1.x} y1={q1.y} x2={tip.x} y2={tip.y} color={C.accent} w={10} o={sum} label="F₁" />
        <Charge x={q1.x} y={q1.y} r={R} sign={1} label="q₁" />
        <Charge x={q2.x} y={q2.y} r={R} sign={1} label="q₂" />
        <Charge x={q3.x} y={q3.y} r={R} sign={-1} />
        <text x={q3.x + R + 16} y={q3.y + 14} fontFamily={FONT} fontSize={42} fontWeight={700} fill={C.text}>q₃</text>
      </svg>
      <Tag x={tagX} y={tagY(0)} w={tagW} p={a12} color={POS} size={36}>{lb.f12 ?? 'F₁₂: push from q₂ (like charge)'}</Tag>
      <Tag x={tagX} y={tagY(1)} w={tagW} p={a13} color={NEG} size={36}>{lb.f13 ?? 'F₁₃: pull from q₃ (unlike charge)'}</Tag>
      <Tag x={tagX} y={tagY(2)} w={tagW} p={sum} color={C.accent} size={36}>{lb.sum ?? 'Total force F₁ = F₁₂ + F₁₃ (vector sum)'}</Tag>
    </div>
  );
};

// ---------------------------------------------------------------------------
// A charged comb attracts neutral paper: the comb polarises the paper (induced dipole); its field is not
// uniform, so the nearer charges feel a stronger pull than the push on the farther ones -> paper moves to comb.
// data: {combLine: 0, polLine: 1, pullLine: 2, labels: {comb, paper, pol, pull}}
export const Comb: React.FC<SceneProps> = ({scene, lineStarts}) => {
  const frame = useCurrentFrame();
  const s = useStage();
  const d = scene.data ?? {};
  const lb = (d.labels as Record<string, string>) ?? {};
  const combA = interpolate(frame - at(lineStarts, (d.combLine as number) ?? 0), [0, 20], [0, 1], clamp);
  const pol = interpolate(frame - at(lineStarts, (d.polLine as number) ?? 1), [0, 30], [0, 1], clamp);
  const pull = interpolate(frame - at(lineStarts, (d.pullLine as number) ?? 2), [20, 70], [0, 1], {...clamp, easing: (t) => t * t});
  const cx = s.x + s.w / 2;
  const combY = s.y + (s.vertical ? s.h * 0.22 : s.h * 0.2);
  const combW = s.vertical ? s.w * 0.8 : s.w * 0.45;
  const paperY0 = combY + (s.vertical ? s.h * 0.28 : s.h * 0.42);
  const paperY = interpolate(pull, [0, 1], [paperY0, combY + 70]);
  const pw = s.vertical ? 200 : 220;
  const ph = 110;
  const teeth = new Array(22).fill(0).map((_, i) => {
    const x = cx - combW / 2 + 10 + (i * (combW - 20)) / 21;
    return <rect key={i} x={x} y={combY + 10} width={8} height={46} fill="#e0b070" />;
  });
  const minus = new Array(7).fill(0).map((_, i) => (
    <text key={i} x={cx - combW / 2 + 40 + (i * (combW - 80)) / 6} y={combY - 6} textAnchor="middle" fontFamily={FONT} fontSize={46} fontWeight={800} fill={NEG} opacity={combA}>
      −
    </text>
  ));
  // charges inside the paper: + move to the top (near comb), − to the bottom
  const pc = [-1, 1, -1, 1, -1, 1].map((sg, i) => {
    const col = i % 3;
    const x = cx - pw / 2 + 40 + col * ((pw - 80) / 2);
    const mixY = paperY - ph / 2 + 30 + Math.floor(i / 3) * 50;
    const tgtY = sg > 0 ? paperY - ph / 2 + 28 : paperY + ph / 2 - 22;
    const y = interpolate(pol, [0, 1], [mixY, tgtY]);
    return (
      <text key={i} x={x} y={y + 12} textAnchor="middle" fontFamily={FONT} fontSize={40} fontWeight={800} fill={sg > 0 ? POS : NEG}>
        {sg > 0 ? '+' : '−'}
      </text>
    );
  });
  const arrowO = pol * (1 - pull);
  const tagY = (i: number) => (s.vertical ? paperY0 + ph / 2 + 60 + i * 115 : s.y + s.h * 0.62 + i * 110);
  const tagX = s.vertical ? s.x : s.x + s.w * 0.08;
  const tagW = s.vertical ? s.w : s.w * 0.84;
  return (
    <div style={{position: 'absolute', inset: 0}}>
      <Title text={scene.title} x={s.x} y={s.y - 10} w={s.w} />
      <svg width="100%" height="100%" style={{position: 'absolute', inset: 0}}>
        <g opacity={0.4 + 0.6 * combA}>
          <rect x={cx - combW / 2} y={combY - 30} width={combW} height={44} rx={10} fill="#e0b070" />
          {teeth}
        </g>
        {minus}
        <rect x={cx - pw / 2} y={paperY - ph / 2} width={pw} height={ph} rx={6} fill="#f4f1e8" stroke="#ccc" strokeWidth={2} />
        {pc}
        <Arrow x1={cx + pw / 2 + 50} y1={paperY - 20} x2={cx + pw / 2 + 50} y2={paperY - 20 - 110} color={C.accent} o={arrowO} w={10} />
        <Arrow x1={cx + pw / 2 + 50} y1={paperY + 40} x2={cx + pw / 2 + 50} y2={paperY + 40 + 50} color={C.sub} o={arrowO} w={6} />
      </svg>
      <Tag x={tagX} y={tagY(0)} w={tagW} p={combA} color={NEG} size={38}>{lb.comb ?? 'Comb: charged by friction.  Paper: neutral'}</Tag>
      <Tag x={tagX} y={tagY(1)} w={tagW} p={pol} color={POS} size={38}>{lb.pol ?? 'Comb polarises the paper'}</Tag>
      <Tag x={tagX} y={tagY(2)} w={tagW} p={Math.max(pull, interpolate(frame - at(lineStarts, (d.pullLine as number) ?? 2), [0, 15], [0, 1], clamp))} color={C.accent} size={38}>
        {lb.pull ?? 'Field stronger nearer the comb: net pull'}
      </Tag>
    </div>
  );
};

// ---------------------------------------------------------------------------
// Field lines traced numerically for a set of point charges. One configuration per line of narration.
// data: {configs: [{charges: [[x, y, q], ...], label}], lineFor: [configIndex per line]}
// Charge positions are in units of the drawing box (-1..1 horizontally, -0.6..0.6 vertically).
type Q = [number, number, number];
const traceLines = (charges: Q[], perUnit = 10) => {
  const lines: [number, number][][] = [];
  const E = (x: number, y: number) => {
    let ex = 0;
    let ey = 0;
    for (const [cx, cy, q] of charges) {
      const dx = x - cx;
      const dy = y - cy;
      const r2 = dx * dx + dy * dy + 1e-6;
      const r3 = r2 * Math.sqrt(r2);
      ex += (q * dx) / r3;
      ey += (q * dy) / r3;
    }
    return [ex, ey];
  };
  const hasPos = charges.some((c) => c[2] > 0);
  const seeds = charges.filter((c) => (hasPos ? c[2] > 0 : c[2] < 0));
  for (const [cx, cy, q] of seeds) {
    const n = Math.round(perUnit * Math.abs(q));
    for (let k = 0; k < n; k++) {
      const a = (k / n) * Math.PI * 2 + 0.13;
      let x = cx + Math.cos(a) * 0.06;
      let y = cy + Math.sin(a) * 0.06;
      const pts: [number, number][] = [[x, y]];
      const dirSign = hasPos ? 1 : -1;
      for (let i = 0; i < 900; i++) {
        const [ex, ey] = E(x, y);
        const m = Math.hypot(ex, ey) || 1;
        x += (dirSign * ex * 0.008) / m;
        y += (dirSign * ey * 0.008) / m;
        pts.push([x, y]);
        if (Math.abs(x) > 1.3 || Math.abs(y) > 0.9) break;
        if (charges.some(([px, py, pq]) => pq * dirSign < 0 && Math.hypot(x - px, y - py) < 0.05)) break;
      }
      lines.push(pts);
    }
  }
  return lines;
};

export const FieldLines: React.FC<SceneProps> = ({scene, lineStarts}) => {
  const frame = useCurrentFrame();
  const s = useStage();
  const d = scene.data ?? {};
  const configs = (d.configs as {charges: Q[]; label?: string; surface?: [number, number, number]; n?: number}[]) ?? [{charges: [[0, 0, 1]]}];
  const lineFor = (d.lineFor as number[]) ?? configs.map((_, i) => i);
  let li = 0;
  for (let i = 0; i < lineStarts.length; i++) if (frame >= lineStarts[i]) li = i;
  const ci = Math.min(lineFor[Math.min(li, lineFor.length - 1)] ?? 0, configs.length - 1);
  const startF = lineStarts[lineFor.indexOf(ci)] ?? 0;
  const grow = interpolate(frame - startF, [0, 40], [0, 1], clamp);
  const cfg = configs[ci];
  const lines = React.useMemo(() => configs.map((c) => traceLines(c.charges, c.n ?? 10)), [JSON.stringify(configs)]);
  const boxW = s.vertical ? s.w : s.w * 0.9;
  const boxH = s.vertical ? s.h * 0.62 : s.h * 0.72;
  const ox = s.x + s.w / 2;
  const oy = s.y + 90 + boxH / 2;
  const sc = boxW / 2.4;
  const P = (x: number, y: number) => [ox + x * sc, oy + y * sc];
  return (
    <div style={{position: 'absolute', inset: 0}}>
      <Title text={scene.title} x={s.x} y={s.y - 10} w={s.w} />
      <svg width="100%" height="100%" style={{position: 'absolute', inset: 0}}>
        <defs>
          <clipPath id="flbox">
            <rect x={ox - boxW / 2} y={oy - boxH / 2} width={boxW} height={boxH} />
          </clipPath>
        </defs>
        <g clipPath="url(#flbox)">
          {lines[ci].map((pts, k) => {
            const n = Math.max(2, Math.floor(pts.length * grow));
            const sub = pts.slice(0, n);
            const dstr = sub.map(([x, y], i) => `${i ? 'L' : 'M'}${P(x, y)[0].toFixed(1)},${P(x, y)[1].toFixed(1)}`).join(' ');
            const mid = sub[Math.floor(sub.length * 0.5)];
            const nxt = sub[Math.min(sub.length - 1, Math.floor(sub.length * 0.5) + 3)];
            const [mx, my] = P(mid[0], mid[1]);
            const [nx, ny] = P(nxt[0], nxt[1]);
            const a = Math.atan2(ny - my, nx - mx);
            const hasPos = cfg.charges.some((c) => c[2] > 0);
            const fa = hasPos ? a : a + Math.PI;
            return (
              <g key={k}>
                <path d={dstr} stroke={C.cyan} strokeWidth={3} fill="none" opacity={0.85} />
                {grow > 0.6 && sub.length > 8 ? (
                  <polygon
                    points={`${mx + Math.cos(fa) * 16},${my + Math.sin(fa) * 16} ${mx + Math.cos(fa + 2.5) * 12},${my + Math.sin(fa + 2.5) * 12} ${mx + Math.cos(fa - 2.5) * 12},${my + Math.sin(fa - 2.5) * 12}`}
                    fill={C.cyan}
                  />
                ) : null}
              </g>
            );
          })}
        </g>
        {cfg.surface ? (
          <circle cx={P(cfg.surface[0], cfg.surface[1])[0]} cy={P(cfg.surface[0], cfg.surface[1])[1]} r={cfg.surface[2] * sc}
            fill="rgba(255,209,102,0.07)" stroke={C.accent} strokeWidth={4} strokeDasharray="14 10" opacity={grow} />
        ) : null}
        {cfg.charges.map(([x, y, q], k) => {
          const [px, py] = P(x, y);
          return <Charge key={k} x={px} y={py} r={34} sign={q > 0 ? 1 : -1} />;
        })}
      </svg>
      {cfg.label ? (
        <Tag x={s.x + s.w * 0.15} y={oy + boxH / 2 + 20} w={s.w * 0.7} p={grow} color={C.accent} size={40}>
          {cfg.label}
        </Tag>
      ) : null}
    </div>
  );
};

// ---------------------------------------------------------------------------
// Dipole in a uniform field: equal and opposite forces, zero net force, a torque that turns p along E.
// data: {fieldLine: 0, forceLine: 1, turnLine: 2, labels: {field, force, torque}}
export const DipoleTorque: React.FC<SceneProps> = ({scene, lineStarts}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const s = useStage();
  const d = scene.data ?? {};
  const lb = (d.labels as Record<string, string>) ?? {};
  const fieldA = interpolate(frame - at(lineStarts, (d.fieldLine as number) ?? 0), [0, 20], [0, 1], clamp);
  const forceA = interpolate(frame - at(lineStarts, (d.forceLine as number) ?? 1), [0, 20], [0, 1], clamp);
  const turn = spring({frame: frame - at(lineStarts, (d.turnLine as number) ?? 2), fps, config: {damping: 9, stiffness: 30}});
  const th0 = (60 * Math.PI) / 180;
  const th = th0 * (1 - turn);
  const cx = s.x + s.w / 2;
  const cy = s.y + (s.vertical ? s.h * 0.36 : s.h * 0.36);
  const a = s.vertical ? 150 : 170;
  const plus = {x: cx + Math.cos(-th) * a, y: cy + Math.sin(-th) * a};
  const minus = {x: cx - Math.cos(-th) * a, y: cy - Math.sin(-th) * a};
  const fw = s.vertical ? s.w : s.w * 0.8;
  const fx0 = s.vertical ? s.x : s.x + s.w * 0.1;
  const rows = [-2, -1, 0, 1, 2].map((k) => cy + k * (s.vertical ? 120 : 85));
  const F = 120 * forceA;
  const tagX = s.vertical ? s.x : s.x + s.w * 0.12;
  const tagW = s.vertical ? s.w : s.w * 0.76;
  const tagY = (i: number) => (s.vertical ? cy + 330 + i * 120 : cy + 215 + i * 82);
  return (
    <div style={{position: 'absolute', inset: 0}}>
      <Title text={scene.title} x={s.x} y={s.y - 10} w={s.w} />
      <svg width="100%" height="100%" style={{position: 'absolute', inset: 0}}>
        {rows.map((y, k) => (
          <Arrow key={k} x1={fx0 + 10} y1={y} x2={fx0 + fw - 20} y2={y} color={C.sub} w={3} o={0.45 * fieldA} />
        ))}
        <text x={fx0 + fw - 30} y={rows[0] - 18} textAnchor="end" fontFamily={FONT} fontSize={40} fontWeight={800} fill={C.sub} opacity={fieldA}>E</text>
        <line x1={minus.x} y1={minus.y} x2={plus.x} y2={plus.y} stroke="#ffffff" strokeWidth={6} />
        <Arrow x1={plus.x} y1={plus.y} x2={plus.x + F} y2={plus.y} color={C.accent} o={forceA} label="qE" />
        <Arrow x1={minus.x} y1={minus.y} x2={minus.x - F} y2={minus.y} color={C.accent} o={forceA} label="−qE" />
        <Charge x={plus.x} y={plus.y} r={40} sign={1} />
        <Charge x={minus.x} y={minus.y} r={40} sign={-1} />
      </svg>
      <Tag x={tagX} y={tagY(0)} w={tagW} p={fieldA} color={C.sub} size={34}>{lb.field ?? 'Dipole in a uniform field E'}</Tag>
      <Tag x={tagX} y={tagY(1)} w={tagW} p={forceA} color={C.accent} size={34}>{lb.force ?? 'Forces qE and −qE: net force zero'}</Tag>
      <Tag x={tagX} y={tagY(2)} w={tagW} p={Math.min(1, turn * 3)} color={POS} size={34}>{lb.torque ?? 'Torque τ = p × E turns p along E'}</Tag>
    </div>
  );
};


// ---------------------------------------------------------------------------
// Flux through a flat area in a uniform field: the area turns, and fewer lines cross it. φ = E S cos θ.
// data: {defLine: 0, turnLine: 1, labels: {def, turn}}
export const Flux: React.FC<SceneProps> = ({scene, lineStarts}) => {
  const frame = useCurrentFrame();
  const s = useStage();
  const d = scene.data ?? {};
  const lb = (d.labels as Record<string, string>) ?? {};
  const defA = interpolate(frame - at(lineStarts, (d.defLine as number) ?? 0), [0, 20], [0, 1], clamp);
  const t0 = at(lineStarts, (d.turnLine as number) ?? 1);
  const th = interpolate(frame - t0, [0, 60, 120, 180], [0, 60, 60, 90], clamp);
  const rad = (th * Math.PI) / 180;
  const cx = s.x + s.w / 2;
  const cy = s.y + (s.vertical ? s.h * 0.38 : s.h * 0.4);
  const half = s.vertical ? 210 : 190;
  const gap = s.vertical ? 42 : 38;
  const rows: number[] = [];
  for (let k = -7; k <= 7; k++) rows.push(cy + k * gap);
  // Area seen edge-on: a segment through the centre; its normal makes angle θ with E (horizontal).
  const ex = Math.sin(rad) * half;
  const ey = Math.cos(rad) * half;
  const crossing = (y: number) => Math.abs(y - cy) <= Math.abs(ey) + 0.5 && Math.abs(ey) > 2;
  const n = rows.filter(crossing).length;
  const left = s.x + (s.vertical ? 0 : s.w * 0.08);
  const right = s.x + (s.vertical ? s.w : s.w * 0.92);
  const tagW = s.vertical ? s.w : s.w * 0.7;
  const tagX = s.x + (s.w - tagW) / 2;
  const tagY0 = cy + 7 * gap + 40;
  return (
    <div style={{position: 'absolute', inset: 0}}>
      <Title text={scene.title} x={s.x} y={s.y - 10} w={s.w} />
      <svg width="100%" height="100%" style={{position: 'absolute', inset: 0}}>
        {rows.map((y, k) => (
          <Arrow key={k} x1={left} y1={y} x2={right} y2={y} color={crossing(y) ? C.cyan : C.sub} w={crossing(y) ? 4 : 2} o={crossing(y) ? 0.95 : 0.35} />
        ))}
        <line x1={cx - ex} y1={cy - ey} x2={cx + ex} y2={cy + ey} stroke={C.accent} strokeWidth={12} strokeLinecap="round" />
        <Arrow x1={cx} y1={cy} x2={cx + Math.cos(rad) * 130} y2={cy - Math.sin(rad) * 130} color={POS} w={6} label="n" />
        <text x={right} y={rows[0] - 20} textAnchor="end" fontFamily={FONT} fontSize={40} fontWeight={800} fill={C.sub}>E</text>
      </svg>
      <Tag x={tagX} y={tagY0} w={tagW} p={defA} color={C.accent} size={38}>{lb.def ?? 'Flux φ = E S cos θ'}</Tag>
      <Tag x={tagX} y={tagY0 + 90} w={tagW} p={interpolate(frame - t0, [0, 15], [0, 1], clamp)} color={POS} size={38}>
        {`θ = ${Math.round(th)}°   ·   lines crossing: ${n}`}
      </Tag>
    </div>
  );
};

// ---------------------------------------------------------------------------
// Uniformly charged thin shell: field outside as if all charge at the centre, zero inside.
// data: {outLine: 0, inLine: 1, labels: {out, in}}
export const Shell: React.FC<SceneProps> = ({scene, lineStarts}) => {
  const frame = useCurrentFrame();
  const s = useStage();
  const d = scene.data ?? {};
  const lb = (d.labels as Record<string, string>) ?? {};
  const outA = interpolate(frame - at(lineStarts, (d.outLine as number) ?? 0), [0, 25], [0, 1], clamp);
  const inA = interpolate(frame - at(lineStarts, (d.inLine as number) ?? 1), [0, 25], [0, 1], clamp);
  const cx = s.x + s.w / 2;
  const cy = s.y + (s.vertical ? s.h * 0.4 : s.h * 0.42);
  const R = s.vertical ? 200 : 170;
  const N = 14;
  const tagW = s.vertical ? s.w : s.w * 0.7;
  const tagX = s.x + (s.w - tagW) / 2;
  const tagY0 = cy + R + (s.vertical ? 170 : 120);
  return (
    <div style={{position: 'absolute', inset: 0}}>
      <Title text={scene.title} x={s.x} y={s.y - 10} w={s.w} />
      <svg width="100%" height="100%" style={{position: 'absolute', inset: 0}}>
        {Array.from({length: N}).map((_, k) => {
          const a = (k / N) * Math.PI * 2;
          const r1 = R + 30;
          const r2 = R + 30 + 110 * outA;
          return <Arrow key={k} x1={cx + Math.cos(a) * r1} y1={cy + Math.sin(a) * r1} x2={cx + Math.cos(a) * r2} y2={cy + Math.sin(a) * r2} color={C.cyan} w={4} o={outA} />;
        })}
        <circle cx={cx} cy={cy} r={R} fill="none" stroke={POS} strokeWidth={6} />
        {Array.from({length: N}).map((_, k) => {
          const a = (k / N) * Math.PI * 2 + Math.PI / N;
          return <text key={k} x={cx + Math.cos(a) * R} y={cy + Math.sin(a) * R + 14} textAnchor="middle" fontFamily={FONT} fontSize={40} fontWeight={900} fill={POS}>+</text>;
        })}
        <circle cx={cx} cy={cy} r={R * 0.55} fill="rgba(255,209,102,0.08)" stroke={C.accent} strokeWidth={4} strokeDasharray="14 10" opacity={inA} />
        <text x={cx} y={cy + 20} textAnchor="middle" fontFamily={FONT} fontSize={62} fontWeight={900} fill={C.accent} opacity={inA}>E = 0</text>
      </svg>
      <Tag x={tagX} y={tagY0} w={tagW} p={outA} color={C.cyan} size={36}>{lb.out ?? 'Outside: as if all charge were at the centre'}</Tag>
      <Tag x={tagX} y={tagY0 + 90} w={tagW} p={inA} color={C.accent} size={36}>{lb.in ?? 'Inside: no charge enclosed, so E = 0'}</Tag>
    </div>
  );
};

// ---------------------------------------------------------------------------
// Equipotential surfaces: (a) point charge, concentric circles crossed at right angles by radial field lines;
// (b) uniform field, parallel planes normal to the field. data: {pointLine: 0, uniformLine: 1, labels: {point, uniform}}
export const Equipotential: React.FC<SceneProps> = ({scene, lineStarts}) => {
  const frame = useCurrentFrame();
  const s = useStage();
  const d = scene.data ?? {};
  const lb = (d.labels as Record<string, string>) ?? {};
  const pA = interpolate(frame - at(lineStarts, (d.pointLine as number) ?? 0), [0, 30], [0, 1], clamp);
  const uA = interpolate(frame - at(lineStarts, (d.uniformLine as number) ?? 1), [0, 30], [0, 1], clamp);
  const panelW = s.vertical ? s.w : s.w * 0.48;
  const panelH = s.vertical ? s.h * 0.36 : s.h * 0.7;
  const p1x = s.x + panelW / 2;
  const p1y = s.y + 90 + panelH / 2;
  const p2x = s.vertical ? p1x : s.x + s.w - panelW / 2;
  const p2y = s.vertical ? p1y + panelH + 110 : p1y;
  const R = Math.min(panelW, panelH) * 0.46;
  const labelY = (cy: number) => cy + panelH / 2 + (s.vertical ? -10 : 10);
  const vals = ['V₁', 'V₂', 'V₃'];
  return (
    <div style={{position: 'absolute', inset: 0}}>
      <Title text={scene.title} x={s.x} y={s.y - 10} w={s.w} />
      <svg width="100%" height="100%" style={{position: 'absolute', inset: 0}}>
        <g opacity={pA}>
          {Array.from({length: 12}).map((_, k) => {
            const a = (k / 12) * Math.PI * 2;
            return <Arrow key={k} x1={p1x + Math.cos(a) * 40} y1={p1y + Math.sin(a) * 40} x2={p1x + Math.cos(a) * R} y2={p1y + Math.sin(a) * R} color={C.cyan} w={3} o={0.9} />;
          })}
          {[0.33, 0.6, 0.87].map((f, k) => (
            <g key={k}>
              <circle cx={p1x} cy={p1y} r={R * f} fill="none" stroke={C.accent} strokeWidth={4} strokeDasharray="12 9" />
              <text x={p1x + R * f * 0.71 + 8} y={p1y - R * f * 0.71 - 8} fontFamily={FONT} fontSize={30} fontWeight={800} fill={C.accent}>{vals[k]}</text>
            </g>
          ))}
          <Charge x={p1x} y={p1y} r={32} sign={1} />
        </g>
        <g opacity={uA}>
          {[-2, -1, 0, 1, 2].map((k) => (
            <Arrow key={k} x1={p2x - panelW * 0.45} y1={p2y + k * panelH * 0.18} x2={p2x + panelW * 0.45} y2={p2y + k * panelH * 0.18} color={C.cyan} w={3} o={0.9} />
          ))}
          {[-1, 0, 1].map((k, i) => (
            <g key={k}>
              <line x1={p2x + k * panelW * 0.28} y1={p2y - panelH * 0.42} x2={p2x + k * panelW * 0.28} y2={p2y + panelH * 0.42} stroke={C.accent} strokeWidth={4} strokeDasharray="12 9" />
              <text x={p2x + k * panelW * 0.28 + 10} y={p2y - panelH * 0.42 + 6} fontFamily={FONT} fontSize={30} fontWeight={800} fill={C.accent}>{vals[i]}</text>
            </g>
          ))}
          <text x={p2x + panelW * 0.45} y={p2y - panelH * 0.36 - 20} textAnchor="end" fontFamily={FONT} fontSize={36} fontWeight={800} fill={C.cyan}>E</text>
        </g>
      </svg>
      <Tag x={p1x - panelW * 0.45} y={labelY(p1y)} w={panelW * 0.9} p={pA} color={C.accent} size={36}>{lb.point ?? 'Point charge: concentric spheres'}</Tag>
      <Tag x={p2x - panelW * 0.45} y={labelY(p2y)} w={panelW * 0.9} p={uA} color={C.accent} size={36}>{lb.uniform ?? 'Uniform field: parallel planes'}</Tag>
    </div>
  );
};

// ---------------------------------------------------------------------------
// A slab in a uniform field: conductor (induced charges, E = 0 inside), then dielectric (field only reduced).
// data: {condLine: 0, dielLine: 1, labels: {cond, diel}}
export const Slab: React.FC<SceneProps> = ({scene, lineStarts}) => {
  const frame = useCurrentFrame();
  const s = useStage();
  const d = scene.data ?? {};
  const lb = (d.labels as Record<string, string>) ?? {};
  const cStart = at(lineStarts, (d.condLine as number) ?? 0);
  const dStart = at(lineStarts, (d.dielLine as number) ?? 1);
  const isDiel = frame >= dStart;
  const p = interpolate(frame - (isDiel ? dStart : cStart), [0, 30], [0, 1], clamp);
  const cx = s.x + s.w / 2;
  const cy = s.y + (s.vertical ? s.h * 0.36 : s.h * 0.4);
  const sw = s.vertical ? s.w * 0.36 : s.w * 0.22;
  const sh = s.vertical ? s.h * 0.5 : s.h * 0.56;
  const left = s.x + (s.vertical ? 0 : s.w * 0.08);
  const right = s.x + (s.vertical ? s.w : s.w * 0.92);
  const rows = [-2, -1, 0, 1, 2].map((k) => cy + k * sh * 0.19);
  const x0 = cx - sw / 2;
  const x1 = cx + sw / 2;
  const tagW = s.vertical ? s.w : s.w * 0.7;
  const tagY = cy + sh / 2 + 40;
  return (
    <div style={{position: 'absolute', inset: 0}}>
      <Title text={scene.title} x={s.x} y={s.y - 10} w={s.w} />
      <svg width="100%" height="100%" style={{position: 'absolute', inset: 0}}>
        {rows.map((y, k) => (
          <g key={k}>
            <line x1={left} y1={y} x2={x0 - 6} y2={y} stroke={C.cyan} strokeWidth={4} />
            <Arrow x1={x1 + 6} y1={y} x2={right} y2={y} color={C.cyan} w={4} />
            {isDiel && k % 2 === 0 ? <Arrow x1={x0 + 10} y1={y} x2={x1 - 10} y2={y} color={C.cyan} w={3} o={0.6 * p} /> : null}
          </g>
        ))}
        <rect x={x0} y={cy - sh / 2} width={sw} height={sh} rx={14}
          fill={isDiel ? 'rgba(180,140,255,0.18)' : 'rgba(200,210,230,0.22)'} stroke={isDiel ? '#b48cff' : '#cfd8e6'} strokeWidth={5} />
        {rows.slice(0, -1).map((y, k) => (
          <g key={`q${k}`} opacity={p}>
            <text x={x0 + 30} y={y + sh * 0.095 + 20} textAnchor="middle" fontFamily={FONT} fontSize={isDiel ? 48 : 60} fontWeight={900} fill={NEG}>−</text>
            <text x={x1 - 30} y={y + sh * 0.095 + 20} textAnchor="middle" fontFamily={FONT} fontSize={isDiel ? 48 : 60} fontWeight={900} fill={POS}>+</text>
          </g>
        ))}
        {!isDiel ? (
          <text x={cx} y={cy + 20} textAnchor="middle" fontFamily={FONT} fontSize={56} fontWeight={900} fill={C.accent} opacity={p}>E = 0</text>
        ) : null}
        <text x={right} y={rows[0] - 22} textAnchor="end" fontFamily={FONT} fontSize={40} fontWeight={800} fill={C.cyan}>E</text>
      </svg>
      <Tag x={s.x + (s.w - tagW) / 2} y={tagY} w={tagW} p={p} color={isDiel ? '#b48cff' : C.accent} size={36}>
        {isDiel ? lb.diel ?? 'Dielectric: field inside is only reduced' : lb.cond ?? 'Conductor: induced charges make E = 0 inside'}
      </Tag>
    </div>
  );
};

// ---------------------------------------------------------------------------
// Bird on a live wire vs a person on the ground: current needs a potential difference.
// data: {birdLine: 0, manLine: 1, labels: {bird, man}}
export const Bird: React.FC<SceneProps> = ({scene, lineStarts}) => {
  const frame = useCurrentFrame();
  const s = useStage();
  const d = scene.data ?? {};
  const lb = (d.labels as Record<string, string>) ?? {};
  const bA = interpolate(frame - at(lineStarts, (d.birdLine as number) ?? 0), [0, 25], [0, 1], clamp);
  const mA = interpolate(frame - at(lineStarts, (d.manLine as number) ?? 1), [0, 25], [0, 1], clamp);
  const wireY = s.y + s.h * (s.vertical ? 0.24 : 0.24);
  const groundY = s.y + s.h * (s.vertical ? 0.68 : 0.7);
  const birdX = s.x + s.w * (s.vertical ? 0.3 : 0.28);
  const manX = s.x + s.w * (s.vertical ? 0.72 : 0.68);
  const flow = (frame % 30) / 30;
  const tagW = s.vertical ? s.w : s.w * 0.44;
  return (
    <div style={{position: 'absolute', inset: 0}}>
      <Title text={scene.title} x={s.x} y={s.y - 10} w={s.w} />
      <svg width="100%" height="100%" style={{position: 'absolute', inset: 0}}>
        <line x1={s.x} y1={wireY} x2={s.x + s.w} y2={wireY} stroke="#cfd8e6" strokeWidth={8} />
        <text x={s.x + s.w} y={wireY - 22} textAnchor="end" fontFamily={FONT} fontSize={36} fontWeight={800} fill={POS}>{lb.wire ?? 'high potential'}</text>
        <line x1={s.x} y1={groundY} x2={s.x + s.w} y2={groundY} stroke="#7a5a3a" strokeWidth={10} />
        <text x={s.x} y={groundY + 50} fontFamily={FONT} fontSize={36} fontWeight={800} fill={C.sub}>{lb.ground ?? 'ground: zero potential'}</text>
        <text x={birdX} y={wireY - 8} textAnchor="middle" fontSize={110} opacity={bA}>🐦</text>
        <g opacity={mA}>
          <text x={manX} y={groundY - 10} textAnchor="middle" fontSize={260}>🧍</text>
          <line x1={manX + 40} y1={groundY - 230} x2={manX + 40} y2={wireY + 4} stroke={C.accent} strokeWidth={6} strokeDasharray="10 8" />
          {[0, 1, 2].map((k) => {
            const t = (flow + k / 3) % 1;
            return <circle key={k} cx={manX + 40} cy={wireY + (groundY - wireY) * t} r={10} fill={C.accent} />;
          })}
        </g>
      </svg>
      <Tag x={s.vertical ? s.x : birdX - tagW / 2} y={s.vertical ? groundY + 90 : groundY + 80} w={tagW} p={bA} color={C.cyan} size={32}>
        {lb.bird ?? 'Both feet at the same potential: no current'}
      </Tag>
      <Tag x={s.vertical ? s.x : manX - tagW / 2} y={s.vertical ? groundY + 190 : groundY + 80} w={tagW} p={mA} color={C.accent} size={32}>
        {lb.man ?? 'Wire to ground: big potential difference, current flows'}
      </Tag>
    </div>
  );
};

// ---------------------------------------------------------------------------
// Parallel plate capacitor: +Q and −Q plates, uniform field between; then a dielectric slab slides in.
// data: {plateLine: 0, dielLine: 1, labels: {plate, diel}}
export const Capacitor: React.FC<SceneProps> = ({scene, lineStarts}) => {
  const frame = useCurrentFrame();
  const s = useStage();
  const d = scene.data ?? {};
  const lb = (d.labels as Record<string, string>) ?? {};
  const pA = interpolate(frame - at(lineStarts, (d.plateLine as number) ?? 0), [0, 25], [0, 1], clamp);
  const dl = (d.dielLine as number) ?? -1;
  const slide = dl >= 0 ? interpolate(frame - at(lineStarts, dl), [0, 45], [0, 1], clamp) : 0;
  const cx = s.x + s.w / 2;
  const cy = s.y + (s.vertical ? s.h * 0.4 : s.h * 0.46);
  const gap = s.vertical ? 300 : 360;
  const ph = s.vertical ? s.h * 0.48 : s.h * 0.5;
  const xL = cx - gap / 2;
  const xR = cx + gap / 2;
  const rows = [-2, -1, 0, 1, 2].map((k) => cy + k * ph * 0.19);
  const slabH = ph * 0.92;
  const slabY = cy - slabH / 2 + (1 - slide) * (s.vertical ? 700 : 600);
  const tagW = s.vertical ? s.w : s.w * 0.7;
  const tagY = cy + ph / 2 + 50;
  return (
    <div style={{position: 'absolute', inset: 0}}>
      <Title text={scene.title} x={s.x} y={s.y - 10} w={s.w} />
      <svg width="100%" height="100%" style={{position: 'absolute', inset: 0}}>
        <defs>
          <clipPath id="capclip"><rect x={s.x} y={s.y + 60} width={s.w} height={tagY - s.y - 70} /></clipPath>
        </defs>
        {slide > 0 ? (
          <rect x={xL + 14} y={slabY} width={gap - 28} height={slabH} rx={10} fill="rgba(180,140,255,0.28)" stroke="#b48cff" strokeWidth={4} clipPath="url(#capclip)" />
        ) : null}
        {rows.map((y, k) => (
          <Arrow key={k} x1={xL + 20} y1={y} x2={xR - 20} y2={y} color={C.cyan} w={4} o={pA * (k % 2 === 0 || slide < 0.9 ? 1 - 0.5 * slide : 0.15)} />
        ))}
        <rect x={xL - 18} y={cy - ph / 2} width={18} height={ph} fill={POS} />
        <rect x={xR} y={cy - ph / 2} width={18} height={ph} fill={NEG} />
        {rows.map((y, k) => (
          <g key={`s${k}`} opacity={pA}>
            <text x={xL - 50} y={y + 16} textAnchor="middle" fontFamily={FONT} fontSize={50} fontWeight={900} fill={POS}>+</text>
            <text x={xR + 50} y={y + 16} textAnchor="middle" fontFamily={FONT} fontSize={50} fontWeight={900} fill={NEG}>−</text>
          </g>
        ))}
        <text x={xL - 9} y={cy - ph / 2 - 20} textAnchor="middle" fontFamily={FONT} fontSize={40} fontWeight={800} fill={POS}>+Q</text>
        <text x={xR + 9} y={cy - ph / 2 - 20} textAnchor="middle" fontFamily={FONT} fontSize={40} fontWeight={800} fill={NEG}>−Q</text>
        <line x1={xL} y1={cy + ph / 2 + 22} x2={xR} y2={cy + ph / 2 + 22} stroke={C.sub} strokeWidth={3} />
        <text x={cx} y={cy + ph / 2 + 18} textAnchor="middle" fontFamily={FONT} fontSize={34} fontWeight={800} fill={C.sub}>d</text>
      </svg>
      <Tag x={s.x + (s.w - tagW) / 2} y={tagY} w={tagW} p={slide > 0 ? slide : pA} color={slide > 0 ? '#b48cff' : C.accent} size={36}>
        {slide > 0 ? lb.diel ?? 'Dielectric in: field drops, C = K C₀' : lb.plate ?? 'Uniform field E = σ/ε₀;  C = ε₀A/d'}
      </Tag>
    </div>
  );
};

// ---------------------------------------------------------------------------
// Capacitors in series (same charge) and in parallel (same voltage).
// data: {seriesLine: 0, parallelLine: 1, labels: {series, parallel, seriesF, parallelF}}
export const CapCombo: React.FC<SceneProps> = ({scene, lineStarts}) => {
  const frame = useCurrentFrame();
  const s = useStage();
  const d = scene.data ?? {};
  const lb = (d.labels as Record<string, string>) ?? {};
  const sA = interpolate(frame - at(lineStarts, (d.seriesLine as number) ?? 0), [0, 25], [0, 1], clamp);
  const qA = interpolate(frame - at(lineStarts, (d.parallelLine as number) ?? 1), [0, 25], [0, 1], clamp);
  const panelW = s.vertical ? s.w : s.w * 0.46;
  const c1x = s.x + panelW / 2;
  const c2x = s.vertical ? c1x : s.x + s.w - panelW / 2;
  const c1y = s.y + (s.vertical ? s.h * 0.2 : s.h * 0.34);
  const c2y = s.vertical ? s.y + s.h * 0.64 : c1y;
  const cap = (x: number, y: number, vertical = true, label = '') => (
    <g>
      <line x1={x - 8} y1={y - 42} x2={x - 8} y2={y + 42} stroke="#ffffff" strokeWidth={7} />
      <line x1={x + 8} y1={y - 42} x2={x + 8} y2={y + 42} stroke="#ffffff" strokeWidth={7} />
      <text x={x} y={y - 56} textAnchor="middle" fontFamily={FONT} fontSize={34} fontWeight={800} fill={C.accent}>{label}</text>
    </g>
  );
  const W = panelW * 0.8;
  const wire = (x1: number, y1: number, x2: number, y2: number) => <line x1={x1} y1={y1} x2={x2} y2={y2} stroke={C.cyan} strokeWidth={5} />;
  return (
    <div style={{position: 'absolute', inset: 0}}>
      <Title text={scene.title} x={s.x} y={s.y - 10} w={s.w} />
      <svg width="100%" height="100%" style={{position: 'absolute', inset: 0}}>
        <g opacity={sA}>
          {wire(c1x - W / 2, c1y, c1x - W / 6 - 8, c1y)}
          {cap(c1x - W / 6, c1y, true, 'C₁')}
          {wire(c1x - W / 6 + 8, c1y, c1x + W / 6 - 8, c1y)}
          {cap(c1x + W / 6, c1y, true, 'C₂')}
          {wire(c1x + W / 6 + 8, c1y, c1x + W / 2, c1y)}
        </g>
        <g opacity={qA}>
          {wire(c2x - W / 2, c2y, c2x - W / 4, c2y)}
          {wire(c2x + W / 4, c2y, c2x + W / 2, c2y)}
          {wire(c2x - W / 4, c2y - 80, c2x - W / 4, c2y + 80)}
          {wire(c2x + W / 4, c2y - 80, c2x + W / 4, c2y + 80)}
          {wire(c2x - W / 4, c2y - 80, c2x - 8, c2y - 80)}
          {wire(c2x + 8, c2y - 80, c2x + W / 4, c2y - 80)}
          {wire(c2x - W / 4, c2y + 80, c2x - 8, c2y + 80)}
          {wire(c2x + 8, c2y + 80, c2x + W / 4, c2y + 80)}
          {cap(c2x, c2y - 80, true, 'C₁')}
          {cap(c2x, c2y + 80, true, '')}
          <text x={c2x} y={c2y + 160} textAnchor="middle" fontFamily={FONT} fontSize={34} fontWeight={800} fill={C.accent}>C₂</text>
        </g>
      </svg>
      <Tag x={c1x - panelW * 0.45} y={c1y + (s.vertical ? 110 : 190)} w={panelW * 0.9} p={sA} color={C.cyan} size={34}>
        {lb.series ?? 'Series: same charge'}
      </Tag>
      <Tag x={c1x - panelW * 0.45} y={c1y + (s.vertical ? 200 : 280)} w={panelW * 0.9} p={sA} color={C.accent} size={38}>
        {lb.seriesF ?? '1/C = 1/C₁ + 1/C₂'}
      </Tag>
      <Tag x={c2x - panelW * 0.45} y={c2y + (s.vertical ? 200 : 190)} w={panelW * 0.9} p={qA} color={C.cyan} size={34}>
        {lb.parallel ?? 'Parallel: same voltage'}
      </Tag>
      <Tag x={c2x - panelW * 0.45} y={c2y + (s.vertical ? 290 : 280)} w={panelW * 0.9} p={qA} color={C.accent} size={38}>
        {lb.parallelF ?? 'C = C₁ + C₂'}
      </Tag>
    </div>
  );
};

// ---------------------------------------------------------------------------
// Electrons in a wire: random thermal zigzags, then a field gives a slow drift opposite to E.
// data: {randomLine: 0, driftLine: 1, fastLine?: 2, labels: {random, drift, fast}}
export const Drift: React.FC<SceneProps> = ({scene, lineStarts}) => {
  const frame = useCurrentFrame();
  const s = useStage();
  const d = scene.data ?? {};
  const lb = (d.labels as Record<string, string>) ?? {};
  const r0 = at(lineStarts, (d.randomLine as number) ?? 0);
  const f0 = at(lineStarts, (d.driftLine as number) ?? 1);
  const fl = (d.fastLine as number) ?? -1;
  const rA = interpolate(frame - r0, [0, 20], [0, 1], clamp);
  const fA = interpolate(frame - f0, [0, 20], [0, 1], clamp);
  const kA = fl >= 0 ? interpolate(frame - at(lineStarts, fl), [0, 20], [0, 1], clamp) : 0;
  const wx = s.x + (s.vertical ? 0 : s.w * 0.05);
  const ww = s.vertical ? s.w : s.w * 0.9;
  const wy = s.y + (s.vertical ? 150 : 150);
  const wh = s.vertical ? s.h * 0.42 : s.h * 0.46;
  const N = 16;
  const rand = (i: number) => {
    const x = Math.sin(i * 127.1 + 311.7) * 43758.5453;
    return x - Math.floor(x);
  };
  const drift = Math.max(0, frame - f0) * 1.3;
  const pos = (i: number) => {
    // piecewise straight thermal motion, new random direction every 14 frames
    const seg = 14;
    let x = rand(i) * ww;
    let y = rand(i + 50) * wh;
    const steps = Math.floor(frame / seg);
    const frac = (frame % seg) / seg;
    const n = Math.min(steps, 60);
    for (let k = 0; k <= n; k++) {
      const a = rand(i * 97 + (steps - n + k) * 13) * Math.PI * 2;
      const len = 46 * (k === n ? frac : 1);
      x += Math.cos(a) * len;
      y += Math.sin(a) * len;
    }
    x -= drift;
    const mx = ((x % ww) + ww) % ww;
    let my = ((y % (2 * wh)) + 2 * wh) % (2 * wh);
    if (my > wh) my = 2 * wh - my;
    return [wx + mx, wy + Math.min(wh - 18, Math.max(18, my))];
  };
  const tagW = s.vertical ? s.w : s.w * 0.7;
  const tx = s.x + (s.w - tagW) / 2;
  const ty = wy + wh + 50;
  return (
    <div style={{position: 'absolute', inset: 0}}>
      <Title text={scene.title} x={s.x} y={s.y - 10} w={s.w} />
      <svg width="100%" height="100%" style={{position: 'absolute', inset: 0}}>
        <rect x={wx} y={wy} width={ww} height={wh} rx={30} fill="rgba(200,140,80,0.16)" stroke="#d9a066" strokeWidth={5} />
        {Array.from({length: 12}).map((_, k) => (
          <circle key={`ion${k}`} cx={wx + ((k % 6) + 0.5) * (ww / 6)} cy={wy + (Math.floor(k / 6) + 0.5) * (wh / 2)} r={16} fill="rgba(255,107,107,0.35)" />
        ))}
        {Array.from({length: N}).map((_, i) => {
          const [x, y] = pos(i);
          return <circle key={i} cx={x} cy={y} r={11} fill={NEG} opacity={rA} />;
        })}
        <g opacity={fA}>
          <Arrow x1={wx + ww * 0.25} y1={wy - 40} x2={wx + ww * 0.75} y2={wy - 40} color={C.accent} w={6} label="E" />
        </g>
      </svg>
      <Tag x={tx} y={ty} w={tagW} p={rA} color={C.cyan} size={34}>{lb.random ?? 'No field: random motion, no net flow'}</Tag>
      <Tag x={tx} y={ty + 85} w={tagW} p={fA} color={C.accent} size={34}>{lb.drift ?? 'Field on: slow drift opposite to E'}</Tag>
      {fl >= 0 ? <Tag x={tx} y={ty + 170} w={tagW} p={kA} color={POS} size={34}>{lb.fast ?? 'The field itself travels at nearly the speed of light'}</Tag> : null}
    </div>
  );
};

// ---------------------------------------------------------------------------
// Generic line graph. data: {xLabel, yLabel, curves: [{points: [[x, y], ...] (0..1 box units), color?, label?, line}], note?}
// Each curve draws itself on its narration line; x and y are fractions of the plot box (y up).
export const Graph: React.FC<SceneProps> = ({scene, lineStarts}) => {
  const frame = useCurrentFrame();
  const s = useStage();
  const d = scene.data ?? {};
  const curves = (d.curves as {points: [number, number][]; color?: string; label?: string; line?: number; labelAt?: number; dash?: boolean}[]) ?? [];
  const pal = [C.cyan, C.accent, POS, '#b48cff', '#7ee787'];
  const bx = s.x + (s.vertical ? 80 : s.w * 0.14);
  const bw = s.vertical ? s.w - 110 : s.w * 0.72;
  const by = s.y + 140;
  const bh = s.vertical ? s.h * 0.52 : s.h * 0.62;
  const ox = bx + (d.originX as number ?? 0) * bw;
  const oy = by + bh - (d.originY as number ?? 0) * bh;
  const P = (x: number, y: number) => [bx + x * bw, by + bh - y * bh];
  return (
    <div style={{position: 'absolute', inset: 0}}>
      <Title text={scene.title} x={s.x} y={s.y - 10} w={s.w} />
      <svg width="100%" height="100%" style={{position: 'absolute', inset: 0}}>
        <Arrow x1={bx - 10} y1={oy} x2={bx + bw + 30} y2={oy} color={C.sub} w={4} />
        <Arrow x1={ox} y1={by + bh + 10} x2={ox} y2={by - 30} color={C.sub} w={4} />
        <text x={bx + bw + 30} y={oy + 50} textAnchor="end" fontFamily={FONT} fontSize={36} fontWeight={800} fill={C.sub}>{(d.xLabel as string) ?? 'x'}</text>
        <text x={ox + 16} y={by - 20} fontFamily={FONT} fontSize={36} fontWeight={800} fill={C.sub}>{(d.yLabel as string) ?? 'y'}</text>
        {curves.map((c, k) => {
          const st = at(lineStarts, c.line ?? 0);
          const g = interpolate(frame - st, [0, 40], [0, 1], clamp);
          if (g <= 0) return null;
          const n = Math.max(2, Math.ceil(c.points.length * g));
          const pts = c.points.slice(0, n);
          const col = c.color ?? pal[k % pal.length];
          const dstr = pts.map(([x, y], i) => `${i ? 'L' : 'M'}${P(x, y)[0].toFixed(1)},${P(x, y)[1].toFixed(1)}`).join(' ');
          const li = Math.min(c.points.length - 1, Math.floor((c.labelAt ?? 1) * (c.points.length - 1)));
          const [lx, ly] = P(c.points[li][0], c.points[li][1]);
          return (
            <g key={k}>
              <path d={dstr} stroke={col} strokeWidth={c.dash ? 5 : 7} strokeDasharray={c.dash ? "18 14" : undefined} fill="none" strokeLinecap="round" strokeLinejoin="round" />
              {c.label && g > 0.95 ? (
                <text x={Math.min(lx + 14, bx + bw)} y={ly - 16} textAnchor={lx > bx + bw * 0.7 ? 'end' : 'start'} fontFamily={FONT} fontSize={36} fontWeight={800} fill={col}>{c.label}</text>
              ) : null}
            </g>
          );
        })}
      </svg>
    </div>
  );
};

// ---------------------------------------------------------------------------
// A cell (emf ε, internal resistance r) driving a resistor R; current dots flow round the loop.
// data: {emfLine: 0, internalLine: 1, labels: {emf, terminal}}
export const CellCircuit: React.FC<SceneProps> = ({scene, lineStarts}) => {
  const frame = useCurrentFrame();
  const s = useStage();
  const d = scene.data ?? {};
  const lb = (d.labels as Record<string, string>) ?? {};
  const eA = interpolate(frame - at(lineStarts, (d.emfLine as number) ?? 0), [0, 20], [0, 1], clamp);
  const iA = interpolate(frame - at(lineStarts, (d.internalLine as number) ?? 1), [0, 20], [0, 1], clamp);
  const cx = s.x + s.w / 2;
  const w = s.vertical ? s.w * 0.86 : s.w * 0.5;
  const h = s.vertical ? s.h * 0.4 : s.h * 0.4;
  const x0 = cx - w / 2;
  const y0 = s.y + 160;
  const x1 = cx + w / 2;
  const y1 = y0 + h;
  const per = 2 * (w + h);
  const at2 = (t: number) => {
    let u = ((t % 1) + 1) % 1 * per;
    if (u < w) return [x0 + u, y0];
    u -= w;
    if (u < h) return [x1, y0 + u];
    u -= h;
    if (u < w) return [x1 - u, y1];
    u -= w;
    return [x0, y1 - u];
  };
  const tagW = s.vertical ? s.w : s.w * 0.7;
  const zig = (xa: number, y: number, len: number) => {
    const n = 8;
    let p = `M${xa},${y}`;
    for (let i = 1; i <= n; i++) p += ` L${xa + (len * i) / n},${y + (i % 2 ? -22 : 22) * (i === n ? 0 : 1)}`;
    return p;
  };
  return (
    <div style={{position: 'absolute', inset: 0}}>
      <Title text={scene.title} x={s.x} y={s.y - 10} w={s.w} />
      <svg width="100%" height="100%" style={{position: 'absolute', inset: 0}}>
        <rect x={x0} y={y0} width={w} height={h} fill="none" stroke={C.cyan} strokeWidth={5} />
        {/* resistor R on the top side */}
        <rect x={cx - 110} y={y0 - 30} width={220} height={60} fill="#0b1026" />
        <path d={zig(cx - 100, y0, 200)} stroke="#ffffff" strokeWidth={6} fill="none" />
        <text x={cx} y={y0 - 44} textAnchor="middle" fontFamily={FONT} fontSize={40} fontWeight={800} fill="#ffffff">R</text>
        {/* cell on the bottom side, with internal resistance r */}
        <rect x={cx - 150} y={y1 - 50} width={300} height={100} fill="#0b1026" />
        <line x1={cx - 120} y1={y1} x2={cx - 30} y2={y1} stroke={C.cyan} strokeWidth={5} />
        <line x1={cx - 30} y1={y1 - 50} x2={cx - 30} y2={y1 + 50} stroke="#ffffff" strokeWidth={7} />
        <line x1={cx - 6} y1={y1 - 26} x2={cx - 6} y2={y1 + 26} stroke="#ffffff" strokeWidth={12} />
        <line x1={cx - 6} y1={y1} x2={cx + 30} y2={y1} stroke={C.cyan} strokeWidth={5} />
        <path d={zig(cx + 30, y1, 90)} stroke={POS} strokeWidth={5} fill="none" opacity={iA} />
        {iA < 1 ? <line x1={cx + 30} y1={y1} x2={cx + 120} y2={y1} stroke={C.cyan} strokeWidth={5} opacity={1 - iA} /> : null}
        <line x1={cx + 120} y1={y1} x2={cx + 150} y2={y1} stroke={C.cyan} strokeWidth={5} />
        <text x={cx - 18} y={y1 + 95} textAnchor="middle" fontFamily={FONT} fontSize={40} fontWeight={800} fill={C.accent} opacity={eA}>ε</text>
        <text x={cx + 75} y={y1 + 70} textAnchor="middle" fontFamily={FONT} fontSize={36} fontWeight={800} fill={POS} opacity={iA}>r</text>
        <rect x={cx - 170} y={y1 - 80} width={340} height={190} rx={20} fill="none" stroke={C.sub} strokeWidth={2} strokeDasharray="10 8" opacity={iA} />
        {Array.from({length: 10}).map((_, k) => {
          const [px, py] = at2(k / 10 + frame / 200);
          return <circle key={k} cx={px} cy={py} r={9} fill={C.accent} opacity={eA} />;
        })}
      </svg>
      <Tag x={s.x + (s.w - tagW) / 2} y={y1 + 140} w={tagW} p={eA} color={C.accent} size={34}>{lb.emf ?? 'Open circuit: terminal voltage = emf ε'}</Tag>
      <Tag x={s.x + (s.w - tagW) / 2} y={y1 + 225} w={tagW} p={iA} color={POS} size={34}>{lb.terminal ?? 'With current: V = ε − I r'}</Tag>
    </div>
  );
};

// ---------------------------------------------------------------------------
// Kirchhoff's junction rule: currents in = currents out at a node; loop rule tag.
// data: {junctionLine: 0, loopLine: 1, labels: {junction, loop}}
export const Junction: React.FC<SceneProps> = ({scene, lineStarts}) => {
  const frame = useCurrentFrame();
  const s = useStage();
  const d = scene.data ?? {};
  const lb = (d.labels as Record<string, string>) ?? {};
  const jA = interpolate(frame - at(lineStarts, (d.junctionLine as number) ?? 0), [0, 20], [0, 1], clamp);
  const lA = interpolate(frame - at(lineStarts, (d.loopLine as number) ?? 1), [0, 20], [0, 1], clamp);
  const cx = s.x + (s.vertical ? s.w / 2 : s.w * 0.27);
  const cy = s.y + (s.vertical ? s.h * 0.24 : s.h * 0.4);
  const L = s.vertical ? 230 : 220;
  const lx = s.vertical ? s.x + s.w / 2 : s.x + s.w * 0.74;
  const ly = s.vertical ? s.y + s.h * 0.72 : cy;
  const lw = s.vertical ? 300 : 340;
  const lh = s.vertical ? 220 : 260;
  const t = (frame % 40) / 40;
  const dots = (x1: number, y1: number, x2: number, y2: number, k: number) =>
    [0, 0.5].map((o) => {
      const u = (t + o) % 1;
      return <circle key={`${k}-${o}`} cx={x1 + (x2 - x1) * u} cy={y1 + (y2 - y1) * u} r={9} fill={C.accent} />;
    });
  const per = 2 * (lw + lh);
  const loopPt = (u: number) => {
    let v = (((u % 1) + 1) % 1) * per;
    const X0 = lx - lw / 2;
    const Y0 = ly - lh / 2;
    if (v < lw) return [X0 + v, Y0];
    v -= lw;
    if (v < lh) return [X0 + lw, Y0 + v];
    v -= lh;
    if (v < lw) return [X0 + lw - v, Y0 + lh];
    v -= lw;
    return [X0, Y0 + lh - v];
  };
  const [mx, my] = loopPt(frame / 150);
  return (
    <div style={{position: 'absolute', inset: 0}}>
      <Title text={scene.title} x={s.x} y={s.y - 10} w={s.w} />
      <svg width="100%" height="100%" style={{position: 'absolute', inset: 0}}>
        <g opacity={jA}>
          <line x1={cx - L} y1={cy} x2={cx} y2={cy} stroke={C.cyan} strokeWidth={6} />
          <line x1={cx} y1={cy} x2={cx + L * 0.8} y2={cy - L * 0.6} stroke={C.cyan} strokeWidth={6} />
          <line x1={cx} y1={cy} x2={cx + L * 0.8} y2={cy + L * 0.6} stroke={C.cyan} strokeWidth={6} />
          {dots(cx - L, cy, cx, cy, 0)}
          {dots(cx, cy, cx + L * 0.8, cy - L * 0.6, 1)}
          {dots(cx, cy, cx + L * 0.8, cy + L * 0.6, 2)}
          <circle cx={cx} cy={cy} r={16} fill="#ffffff" />
          <text x={cx - L * 0.55} y={cy - 24} textAnchor="middle" fontFamily={FONT} fontSize={40} fontWeight={800} fill={C.accent}>3 A</text>
          <text x={cx + L * 0.55} y={cy - L * 0.55} textAnchor="middle" fontFamily={FONT} fontSize={40} fontWeight={800} fill={C.accent}>2 A</text>
          <text x={cx + L * 0.55} y={cy + L * 0.55 + 40} textAnchor="middle" fontFamily={FONT} fontSize={40} fontWeight={800} fill={C.accent}>1 A</text>
        </g>
        <g opacity={lA}>
          <rect x={lx - lw / 2} y={ly - lh / 2} width={lw} height={lh} fill="none" stroke={C.cyan} strokeWidth={5} />
          <text x={lx} y={ly - lh / 2 - 20} textAnchor="middle" fontFamily={FONT} fontSize={36} fontWeight={800} fill={POS}>+ε</text>
          <text x={lx + lw / 2 + 20} y={ly + 12} fontFamily={FONT} fontSize={36} fontWeight={800} fill={C.sub}>−IR₁</text>
          <text x={lx} y={ly + lh / 2 + 46} textAnchor="middle" fontFamily={FONT} fontSize={36} fontWeight={800} fill={C.sub}>−IR₂</text>
          <circle cx={mx} cy={my} r={14} fill={POS} />
          <text x={lx} y={ly + 14} textAnchor="middle" fontFamily={FONT} fontSize={40} fontWeight={900} fill={C.accent}>Σ ΔV = 0</text>
        </g>
      </svg>
      <Tag x={s.vertical ? s.x : cx - 320} y={s.vertical ? cy + L * 0.6 + 70 : cy + L * 0.6 + 80} w={s.vertical ? s.w : 640} p={jA} color={C.accent} size={32}>
        {lb.junction ?? 'Junction: current in = current out'}
      </Tag>
      <Tag x={s.vertical ? s.x : lx - 320} y={s.vertical ? ly + lh / 2 + 80 : cy + L * 0.6 + 80} w={s.vertical ? s.w : 640} p={lA} color={POS} size={32}>
        {lb.loop ?? 'Loop: potential changes add to zero'}
      </Tag>
    </div>
  );
};

// ---------------------------------------------------------------------------
// Wheatstone bridge: four resistors in a diamond, galvanometer across the middle; balance gives zero deflection.
// data: {bridgeLine: 0, balanceLine: 1, labels: {bridge, balance}}
export const Bridge: React.FC<SceneProps> = ({scene, lineStarts}) => {
  const frame = useCurrentFrame();
  const s = useStage();
  const d = scene.data ?? {};
  const lb = (d.labels as Record<string, string>) ?? {};
  const bA = interpolate(frame - at(lineStarts, (d.bridgeLine as number) ?? 0), [0, 20], [0, 1], clamp);
  const balT = at(lineStarts, (d.balanceLine as number) ?? 1);
  const bal = interpolate(frame - balT, [0, 30], [0, 1], clamp);
  const cx = s.x + s.w / 2;
  const cy = s.y + (s.vertical ? s.h * 0.4 : s.h * 0.38);
  const R = s.vertical ? 300 : 220;
  const A: [number, number] = [cx - R, cy];
  const B: [number, number] = [cx, cy - R * 0.8];
  const Cc: [number, number] = [cx + R, cy];
  const D: [number, number] = [cx, cy + R * 0.8];
  const res = (p: [number, number], q: [number, number], label: string, k: number) => {
    const mx = (p[0] + q[0]) / 2;
    const my = (p[1] + q[1]) / 2;
    const ang = (Math.atan2(q[1] - p[1], q[0] - p[0]) * 180) / Math.PI;
    const off = my < cy ? -56 : 76;
    return (
      <g key={k}>
        <line x1={p[0]} y1={p[1]} x2={q[0]} y2={q[1]} stroke={C.cyan} strokeWidth={5} />
        <rect x={mx - 55} y={my - 20} width={110} height={40} rx={6} fill="#0b1026" stroke="#ffffff" strokeWidth={5} transform={`rotate(${ang} ${mx} ${my})`} />
        <text x={mx + (mx < cx ? -40 : 40)} y={my + off} textAnchor="middle" fontFamily={FONT} fontSize={38} fontWeight={800} fill={C.accent}>{label}</text>
      </g>
    );
  };
  const needle = (1 - bal) * 35;
  const tagW = s.vertical ? s.w : s.w * 0.7;
  return (
    <div style={{position: 'absolute', inset: 0}}>
      <Title text={scene.title} x={s.x} y={s.y - 10} w={s.w} />
      <svg width="100%" height="100%" style={{position: 'absolute', inset: 0}} opacity={bA}>
        {res(A, B, 'R₁', 0)}
        {res(B, Cc, 'R₂', 1)}
        {res(A, D, 'R₃', 2)}
        {res(D, Cc, 'R₄', 3)}
        <line x1={B[0]} y1={B[1]} x2={D[0]} y2={D[1]} stroke={C.cyan} strokeWidth={5} />
        <circle cx={cx} cy={cy} r={50} fill="#0b1026" stroke="#ffffff" strokeWidth={5} />
        <text x={cx} y={cy + 44} textAnchor="middle" fontFamily={FONT} fontSize={26} fontWeight={800} fill="#ffffff">G</text>
        <line x1={cx} y1={cy + 18} x2={cx + Math.sin((needle * Math.PI) / 180) * 40} y2={cy + 18 - Math.cos((needle * Math.PI) / 180) * 40} stroke={POS} strokeWidth={5} />
        <line x1={A[0]} y1={A[1]} x2={A[0] - 60} y2={A[1]} stroke={C.cyan} strokeWidth={5} />
        <line x1={Cc[0]} y1={Cc[1]} x2={Cc[0] + 60} y2={Cc[1]} stroke={C.cyan} strokeWidth={5} />
        <line x1={A[0] - 60} y1={A[1]} x2={A[0] - 60} y2={D[1] + 90} stroke={C.cyan} strokeWidth={5} />
        <line x1={Cc[0] + 60} y1={Cc[1]} x2={Cc[0] + 60} y2={D[1] + 90} stroke={C.cyan} strokeWidth={5} />
        <line x1={A[0] - 60} y1={D[1] + 90} x2={cx - 14} y2={D[1] + 90} stroke={C.cyan} strokeWidth={5} />
        <line x1={cx + 14} y1={D[1] + 90} x2={Cc[0] + 60} y2={D[1] + 90} stroke={C.cyan} strokeWidth={5} />
        <line x1={cx - 14} y1={D[1] + 60} x2={cx - 14} y2={D[1] + 120} stroke="#ffffff" strokeWidth={6} />
        <line x1={cx + 14} y1={D[1] + 75} x2={cx + 14} y2={D[1] + 105} stroke="#ffffff" strokeWidth={10} />
      </svg>
      <Tag x={s.x + (s.w - tagW) / 2} y={D[1] + 150} w={tagW} p={bA} color={C.cyan} size={34}>{lb.bridge ?? 'Galvanometer G across the middle'}</Tag>
      <Tag x={s.x + (s.w - tagW) / 2} y={D[1] + 235} w={tagW} p={bal} color={C.accent} size={38}>{lb.balance ?? 'Balanced (no deflection): R₂/R₁ = R₄/R₃'}</Tag>
    </div>
  );
};

// ---------------------------------------------------------------------------
// Oersted: a straight wire seen end-on (dot = current out of the page), circular field lines,
// compass needles tangent to the circles; reversing the current flips the needles.
// data: {currentLine: 0, reverseLine?: 1, labels: {on, reverse}}
export const Oersted: React.FC<SceneProps> = ({scene, lineStarts}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const s = useStage();
  const d = scene.data ?? {};
  const lb = (d.labels as Record<string, string>) ?? {};
  const onT = at(lineStarts, (d.currentLine as number) ?? 0);
  const rl = (d.reverseLine as number) ?? -1;
  const revT = rl >= 0 ? at(lineStarts, rl) : 1e9;
  const on = spring({frame: frame - onT, fps, config: {damping: 12}});
  const rev = spring({frame: frame - revT, fps, config: {damping: 12}});
  const dir = 1 - 2 * rev; // +1 anticlockwise (current out), -1 clockwise (current in)
  const cx = s.x + s.w / 2;
  const cy = s.y + (s.vertical ? s.h * 0.38 : s.h * 0.42);
  const radii = s.vertical ? [110, 200, 290] : [90, 160, 230];
  const tagW = s.vertical ? s.w : s.w * 0.7;
  const needle = (x: number, y: number, ang: number, k: number) => (
    <g key={k} transform={`translate(${x} ${y}) rotate(${ang})`}>
      <circle r={30} fill="#0b1026" stroke={C.sub} strokeWidth={3} />
      <polygon points="0,-24 7,0 -7,0" fill={POS} />
      <polygon points="0,24 7,0 -7,0" fill="#cfd8e6" />
    </g>
  );
  return (
    <div style={{position: 'absolute', inset: 0}}>
      <Title text={scene.title} x={s.x} y={s.y - 10} w={s.w} />
      <svg width="100%" height="100%" style={{position: 'absolute', inset: 0}}>
        {radii.map((r, k) => (
          <circle key={k} cx={cx} cy={cy} r={r} fill="none" stroke={C.cyan} strokeWidth={3} strokeDasharray="12 10" opacity={on * 0.8}
            strokeDashoffset={-dir * frame * 1.5} />
        ))}
        {[0, 1, 2, 3, 4, 5].map((k) => {
          const a = (k / 6) * Math.PI * 2;
          const r = radii[1];
          const x = cx + Math.cos(a) * r;
          const y = cy + Math.sin(a) * r;
          // tangent direction for anticlockwise field (screen y down): angle a - 90deg; N end points along the field
          const tangent = (a * 180) / Math.PI + (dir > 0 ? -90 : 90) * 1;
          const ang = 0 * (1 - on) + (tangent + 90) * on;
          return needle(x, y, ang, k);
        })}
        <circle cx={cx} cy={cy} r={34} fill="#d9a066" stroke="#ffffff" strokeWidth={4} />
        {dir > 0 ? <circle cx={cx} cy={cy} r={9} fill="#0b1026" /> : (
          <g stroke="#0b1026" strokeWidth={7}><line x1={cx - 14} y1={cy - 14} x2={cx + 14} y2={cy + 14} /><line x1={cx + 14} y1={cy - 14} x2={cx - 14} y2={cy + 14} /></g>
        )}
      </svg>
      <Tag x={s.x + (s.w - tagW) / 2} y={cy + radii[2] + 40} w={tagW} p={on} color={C.cyan} size={34}>{lb.on ?? 'Current on: needles line up along circles'}</Tag>
      {rl >= 0 ? <Tag x={s.x + (s.w - tagW) / 2} y={cy + radii[2] + 125} w={tagW} p={rev} color={C.accent} size={34}>{lb.reverse ?? 'Reverse the current: needles flip'}</Tag> : null}
    </div>
  );
};

// ---------------------------------------------------------------------------
// A long solenoid: turns drawn as ellipses, uniform strong field inside, weak field outside.
// data: {coilLine: 0, fieldLine: 1, labels: {coil, field}}
export const Solenoid: React.FC<SceneProps> = ({scene, lineStarts}) => {
  const frame = useCurrentFrame();
  const s = useStage();
  const d = scene.data ?? {};
  const lb = (d.labels as Record<string, string>) ?? {};
  const cA = interpolate(frame - at(lineStarts, (d.coilLine as number) ?? 0), [0, 25], [0, 1], clamp);
  const fA = interpolate(frame - at(lineStarts, (d.fieldLine as number) ?? 1), [0, 30], [0, 1], clamp);
  const cx = s.x + s.w / 2;
  const cy = s.y + (s.vertical ? s.h * 0.34 : s.h * 0.4);
  const len = s.vertical ? s.w * 0.86 : s.w * 0.62;
  const rad = s.vertical ? 120 : 130;
  const N = 14;
  const x0 = cx - len / 2;
  const tagW = s.vertical ? s.w : s.w * 0.7;
  const shift = (frame * 3) % 60;
  return (
    <div style={{position: 'absolute', inset: 0}}>
      <Title text={scene.title} x={s.x} y={s.y - 10} w={s.w} />
      <svg width="100%" height="100%" style={{position: 'absolute', inset: 0}}>
        {[-0.5, 0, 0.5].map((k, i) => (
          <line key={i} x1={x0 - 120} y1={cy + k * rad} x2={x0 + len + 120} y2={cy + k * rad} stroke={C.accent} strokeWidth={5}
            strokeDasharray="30 30" strokeDashoffset={-shift} opacity={fA} />
        ))}
        <Arrow x1={x0 + len + 60} y1={cy} x2={x0 + len + 140} y2={cy} color={C.accent} w={6} o={fA} label="B" />
        {[-1, 1].map((k) => (
          <path key={k} d={`M${x0 + len} ${cy + k * rad * 0.5} C ${x0 + len + 260} ${cy + k * rad * 2.6}, ${x0 - 260} ${cy + k * rad * 2.6}, ${x0} ${cy + k * rad * 0.5}`}
            fill="none" stroke={C.accent} strokeWidth={3} strokeDasharray="8 12" opacity={0.45 * fA} />
        ))}
        {Array.from({length: N}).map((_, k) => {
          const x = x0 + (k + 0.5) * (len / N);
          return (
            <g key={k} opacity={cA}>
              <path d={`M${x - 10} ${cy - rad} A 22 ${rad} 0 0 1 ${x - 10} ${cy + rad}`} fill="none" stroke="#d9a066" strokeWidth={7} />
              <path d={`M${x - 10} ${cy + rad} A 22 ${rad} 0 0 1 ${x + 10} ${cy - rad}`} fill="none" stroke="#a87440" strokeWidth={5} opacity={0.7} />
            </g>
          );
        })}
      </svg>
      <Tag x={s.x + (s.w - tagW) / 2} y={cy + rad * 2.2} w={tagW} p={cA} color="#d9a066" size={34}>{lb.coil ?? 'Long coil: n turns per unit length, current I'}</Tag>
      <Tag x={s.x + (s.w - tagW) / 2} y={cy + rad * 2.2 + 85} w={tagW} p={fA} color={C.accent} size={34}>{lb.field ?? 'Inside: strong, uniform B = μ₀ n I;  outside: nearly zero'}</Tag>
    </div>
  );
};

// ---------------------------------------------------------------------------
// A charge in a uniform magnetic field (into the screen): force ⊥ velocity, so it moves in a circle.
// data: {fieldLine: 0, circleLine: 1, labels: {field, circle}}
export const CircleMotion: React.FC<SceneProps> = ({scene, lineStarts}) => {
  const frame = useCurrentFrame();
  const s = useStage();
  const d = scene.data ?? {};
  const lb = (d.labels as Record<string, string>) ?? {};
  const fA = interpolate(frame - at(lineStarts, (d.fieldLine as number) ?? 0), [0, 20], [0, 1], clamp);
  const t0 = at(lineStarts, (d.circleLine as number) ?? 1);
  const cA = interpolate(frame - t0, [0, 20], [0, 1], clamp);
  const cx = s.x + s.w / 2;
  const cy = s.y + (s.vertical ? s.h * 0.42 : s.h * 0.5);
  const R = s.vertical ? 210 : 190;
  const gx = s.vertical ? s.w : s.w * 0.8;
  const gy = s.vertical ? s.h * 0.5 : s.h * 0.54;
  const ang = Math.max(0, frame - t0) * 0.035; // anticlockwise on screen for + charge with B into screen
  const px = cx + R * Math.cos(-ang + Math.PI / 2);
  const py = cy - R * Math.sin(-ang + Math.PI / 2) * -1;
  // velocity tangent and force towards centre
  const vx = Math.cos(-ang);
  const vy = Math.sin(-ang);
  const tagW = s.vertical ? s.w : s.w * 0.7;
  const crosses = [];
  for (let i = 0; i < 7; i++) for (let j = 0; j < 5; j++) crosses.push([cx - gx / 2 + (i + 0.5) * (gx / 7), cy - gy / 2 + (j + 0.5) * (gy / 5)]);
  const trail = Array.from({length: 40}).map((_, k) => {
    const a = ang - k * 0.05;
    return [cx + R * Math.sin(a) * -1 * -1 * Math.cos(0) * 0 + R * Math.cos(-a + Math.PI / 2), cy + R * Math.sin(-a + Math.PI / 2)];
  });
  return (
    <div style={{position: 'absolute', inset: 0}}>
      <Title text={scene.title} x={s.x} y={s.y - 10} w={s.w} />
      <svg width="100%" height="100%" style={{position: 'absolute', inset: 0}}>
        {crosses.map(([x, y], k) => (
          <g key={k} stroke={C.sub} strokeWidth={4} opacity={0.55 * fA}>
            <line x1={x - 12} y1={y - 12} x2={x + 12} y2={y + 12} />
            <line x1={x + 12} y1={y - 12} x2={x - 12} y2={y + 12} />
          </g>
        ))}
        <circle cx={cx} cy={cy} r={R} fill="none" stroke={C.cyan} strokeWidth={3} strokeDasharray="10 10" opacity={cA * 0.6} />
        {trail.map(([x, y], k) => <circle key={k} cx={x} cy={y} r={6} fill={POS} opacity={cA * (1 - k / 40) * 0.6} />)}
        <g opacity={cA}>
          <Arrow x1={px} y1={py} x2={px + vx * 130} y2={py + vy * 130} color={C.cyan} w={6} label="v" />
          <Arrow x1={px} y1={py} x2={px + (cx - px) * 0.55} y2={py + (cy - py) * 0.55} color={C.accent} w={6} label="F" />
          <Charge x={px} y={py} r={28} sign={1} />
        </g>
        <text x={cx + gx / 2 - 10} y={cy - gy / 2 - 16} textAnchor="end" fontFamily={FONT} fontSize={36} fontWeight={800} fill={C.sub} opacity={fA}>{lb.b ?? 'B into the screen'}</text>
      </svg>
      <Tag x={s.x + (s.w - tagW) / 2} y={cy + gy / 2 + 20} w={tagW} p={fA} color={C.sub} size={34}>{lb.field ?? 'Force F = q v B, at right angles to v'}</Tag>
      <Tag x={s.x + (s.w - tagW) / 2} y={cy + gy / 2 + 105} w={tagW} p={cA} color={C.accent} size={34}>{lb.circle ?? 'So the charge moves in a circle: r = m v / q B'}</Tag>
    </div>
  );
};

// ---------------------------------------------------------------------------
// Two long parallel wires: same-direction currents attract, opposite currents repel.
// data: {sameLine: 0, oppLine?: 1, labels: {same, opp}}
export const ParallelWires: React.FC<SceneProps> = ({scene, lineStarts}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const s = useStage();
  const d = scene.data ?? {};
  const lb = (d.labels as Record<string, string>) ?? {};
  const sT = at(lineStarts, (d.sameLine as number) ?? 0);
  const ol = (d.oppLine as number) ?? -1;
  const oT = ol >= 0 ? at(lineStarts, ol) : 1e9;
  const sA = interpolate(frame - sT, [0, 20], [0, 1], clamp);
  const opp = frame >= oT;
  const pull = spring({frame: frame - sT - 10, fps, config: {damping: 14}});
  const push = spring({frame: frame - oT - 10, fps, config: {damping: 14}});
  const cx = s.x + s.w / 2;
  const top = s.y + 120;
  const len = s.vertical ? s.h * 0.48 : s.h * 0.5;
  const gap0 = s.vertical ? 300 : 340;
  const gap = opp ? gap0 * 0.7 + gap0 * 0.6 * push : gap0 - gap0 * 0.3 * pull;
  const xa = cx - gap / 2;
  const xb = cx + gap / 2;
  const tagW = s.vertical ? s.w : s.w * 0.7;
  const flow = (frame * 4) % 60;
  const wire = (x: number, up: boolean, name: string, side: number) => (
    <g>
      <line x1={x} y1={top} x2={x} y2={top + len} stroke="#d9a066" strokeWidth={14} strokeLinecap="round" />
      <line x1={x} y1={top} x2={x} y2={top + len} stroke={C.accent} strokeWidth={5} strokeDasharray="20 40"
        strokeDashoffset={up ? flow : -flow} opacity={sA} />
      <Arrow x1={x + side * 50} y1={up ? top + len * 0.36 : top + len * 0.1} x2={x + side * 50} y2={up ? top + len * 0.1 : top + len * 0.36} color={C.accent} w={6} o={sA} />
      <text x={x + side * 70} y={top + len * 0.25} textAnchor={side < 0 ? 'end' : 'start'} fontFamily={FONT} fontSize={40} fontWeight={800} fill={C.accent} opacity={sA}>{name}</text>
    </g>
  );
  const fy = top + len * 0.68;
  const fL = 90;
  return (
    <div style={{position: 'absolute', inset: 0}}>
      <Title text={scene.title} x={s.x} y={s.y - 10} w={s.w} />
      <svg width="100%" height="100%" style={{position: 'absolute', inset: 0}}>
        {wire(xa, true, 'Ia', -1)}
        {wire(xb, !opp, 'Ib', 1)}
        {opp ? (
          <g opacity={push}>
            <Arrow x1={xa + 10} y1={fy} x2={xa - fL} y2={fy} color={POS} w={7} label="F" />
            <Arrow x1={xb - 10} y1={fy} x2={xb + fL} y2={fy} color={POS} w={7} label="F" />
          </g>
        ) : (
          <g opacity={pull}>
            <Arrow x1={xa + 14} y1={fy} x2={xa + fL} y2={fy} color={C.cyan} w={7} label="F" />
            <Arrow x1={xb - 14} y1={fy} x2={xb - fL} y2={fy} color={C.cyan} w={7} label="F" />
          </g>
        )}
      </svg>
      <Tag x={s.x + (s.w - tagW) / 2} y={top + len + 50} w={tagW} p={sA} color={C.cyan} size={34}>{lb.same ?? 'Currents in the same direction: attract'}</Tag>
      {ol >= 0 ? <Tag x={s.x + (s.w - tagW) / 2} y={top + len + 135} w={tagW} p={push} color={POS} size={34}>{lb.opp ?? 'Opposite currents: repel'}</Tag> : null}
    </div>
  );
};

// ---------------------------------------------------------------------------
// Moving coil galvanometer dial, then conversion to an ammeter (small shunt in parallel)
// and a voltmeter (large resistance in series).
// data: {dialLine: 0, ammeterLine?: 1, voltmeterLine?: 2, labels: {dial, ammeter, voltmeter}}
export const Galvanometer: React.FC<SceneProps> = ({scene, lineStarts}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const s = useStage();
  const d = scene.data ?? {};
  const lb = (d.labels as Record<string, string>) ?? {};
  const dT = at(lineStarts, (d.dialLine as number) ?? 0);
  const al = (d.ammeterLine as number) ?? -1;
  const vl = (d.voltmeterLine as number) ?? -1;
  const dA = interpolate(frame - dT, [0, 20], [0, 1], clamp);
  const aA = al >= 0 ? interpolate(frame - at(lineStarts, al), [0, 20], [0, 1], clamp) : 0;
  const vA = vl >= 0 ? interpolate(frame - at(lineStarts, vl), [0, 20], [0, 1], clamp) : 0;
  const defl = spring({frame: frame - dT - 15, fps, config: {damping: 6, stiffness: 60}});
  const cx = s.x + s.w / 2;
  const dialY = s.y + (s.vertical ? 360 : 330);
  const R = s.vertical ? 200 : 190;
  const ang = -60 + 100 * defl * (0.85 + 0.05 * Math.sin(frame / 9));
  const rad = (a: number) => ((a - 90) * Math.PI) / 180;
  const zig = (xa: number, y: number, len: number, amp = 18) => {
    const n = 8;
    let p = `M${xa},${y}`;
    for (let i = 1; i <= n; i++) p += ` L${xa + (len * i) / n},${y + (i % 2 ? -amp : amp) * (i === n ? 0 : 1)}`;
    return p;
  };
  const G = (x: number, y: number) => (
    <g>
      <circle cx={x} cy={y} r={36} fill="#0b1026" stroke="#ffffff" strokeWidth={5} />
      <text x={x} y={y + 14} textAnchor="middle" fontFamily={FONT} fontSize={40} fontWeight={800} fill="#ffffff">G</text>
    </g>
  );
  // ammeter and voltmeter diagrams
  const dy = s.vertical ? dialY + 170 : dialY + 150;
  const half = s.vertical ? s.w : s.w / 2;
  const axc = s.vertical ? cx : s.x + half * 0.5 + 40;
  const vxc = s.vertical ? cx : s.x + half * 1.5 - 40;
  const ay = dy + 90;
  const vy = s.vertical ? ay + 300 : ay;
  const tagW = s.vertical ? s.w : half - 80;
  return (
    <div style={{position: 'absolute', inset: 0}}>
      <Title text={scene.title} x={s.x} y={s.y - 10} w={s.w} />
      <svg width="100%" height="100%" style={{position: 'absolute', inset: 0}}>
        <g opacity={dA}>
          <path d={`M${cx + R * Math.cos(rad(-60))} ${dialY + R * Math.sin(rad(-60))} A ${R} ${R} 0 0 1 ${cx + R * Math.cos(rad(60))} ${dialY + R * Math.sin(rad(60))}`}
            fill="none" stroke={C.sub} strokeWidth={5} />
          {Array.from({length: 11}).map((_, k) => {
            const a = -60 + k * 12;
            const r1 = R - (k % 5 === 0 ? 34 : 18);
            return <line key={k} x1={cx + R * Math.cos(rad(a))} y1={dialY + R * Math.sin(rad(a))} x2={cx + r1 * Math.cos(rad(a))} y2={dialY + r1 * Math.sin(rad(a))} stroke={C.sub} strokeWidth={4} />;
          })}
          <line x1={cx} y1={dialY} x2={cx + (R - 20) * Math.cos(rad(ang))} y2={dialY + (R - 20) * Math.sin(rad(ang))} stroke={POS} strokeWidth={7} strokeLinecap="round" />
          <circle cx={cx} cy={dialY} r={14} fill={POS} />
          <text x={cx} y={dialY + 70} textAnchor="middle" fontFamily={FONT} fontSize={36} fontWeight={800} fill={C.accent}>φ ∝ I</text>
        </g>
        <g opacity={aA}>
          <line x1={axc - 220} y1={ay} x2={axc - 36} y2={ay} stroke={C.cyan} strokeWidth={5} />
          <line x1={axc + 36} y1={ay} x2={axc + 220} y2={ay} stroke={C.cyan} strokeWidth={5} />
          {G(axc, ay)}
          <line x1={axc - 150} y1={ay} x2={axc - 150} y2={ay + 100} stroke={C.cyan} strokeWidth={5} />
          <line x1={axc + 150} y1={ay} x2={axc + 150} y2={ay + 100} stroke={C.cyan} strokeWidth={5} />
          <line x1={axc - 150} y1={ay + 100} x2={axc - 50} y2={ay + 100} stroke={C.cyan} strokeWidth={5} />
          <line x1={axc + 50} y1={ay + 100} x2={axc + 150} y2={ay + 100} stroke={C.cyan} strokeWidth={5} />
          <path d={zig(axc - 50, ay + 100, 100, 14)} stroke={C.accent} strokeWidth={6} fill="none" />
          <text x={axc + 165} y={ay + 112} textAnchor="start" fontFamily={FONT} fontSize={32} fontWeight={800} fill={C.accent}>small rs</text>
        </g>
        <g opacity={vA}>
          <line x1={vxc - 220} y1={vy} x2={vxc - 136} y2={vy} stroke={C.cyan} strokeWidth={5} />
          {G(vxc - 100, vy)}
          <line x1={vxc - 64} y1={vy} x2={vxc + 10} y2={vy} stroke={C.cyan} strokeWidth={5} />
          <path d={zig(vxc + 10, vy, 140, 24)} stroke={POS} strokeWidth={6} fill="none" />
          <line x1={vxc + 150} y1={vy} x2={vxc + 220} y2={vy} stroke={C.cyan} strokeWidth={5} />
          <text x={vxc + 80} y={vy + 70} textAnchor="middle" fontFamily={FONT} fontSize={34} fontWeight={800} fill={POS}>large R</text>
        </g>
      </svg>
      {al >= 0 ? <Tag x={axc - tagW / 2} y={s.vertical ? ay + 175 : ay + 170} w={tagW} p={aA} color={C.accent} size={32}>{lb.ammeter ?? 'Ammeter: small shunt in parallel'}</Tag> : null}
      {vl >= 0 ? <Tag x={vxc - tagW / 2} y={s.vertical ? vy + 100 : vy + 170} w={tagW} p={vA} color={POS} size={32}>{lb.voltmeter ?? 'Voltmeter: large R in series'}</Tag> : null}
      {al < 0 && vl < 0 ? <Tag x={s.x + (s.w - (s.vertical ? s.w : s.w * 0.7)) / 2} y={dialY + 120} w={s.vertical ? s.w : s.w * 0.7} p={dA} color={C.accent} size={34}>{lb.dial ?? 'Deflection φ = (NAB / k) I'}</Tag> : null}
    </div>
  );
};

// ---------------------------------------------------------------------------
// Bar magnet: field lines leave N, enter S and close inside the magnet (S → N); cutting it gives two magnets.
// data: {fieldLine: 0, cutLine?: 1, labels: {field, cut}}
export const BarMagnet: React.FC<SceneProps> = ({scene, lineStarts}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const s = useStage();
  const d = scene.data ?? {};
  const lb = (d.labels as Record<string, string>) ?? {};
  const fT = at(lineStarts, (d.fieldLine as number) ?? 0);
  const cl = (d.cutLine as number) ?? -1;
  const cT = cl >= 0 ? at(lineStarts, cl) : 1e9;
  const grow = interpolate(frame - fT, [0, 45], [0, 1], clamp);
  const cut = spring({frame: frame - cT, fps, config: {damping: 14}});
  const lines = React.useMemo(() => {
    const raw = traceLines([[0.42, 0, 1], [-0.42, 0, -1]], 14);
    const out: [number, number][][] = [];
    for (const pts of raw) {
      const [ex, ey] = pts[pts.length - 1];
      out.push(pts);
      // a line that escapes from N gets a mirror image that comes in to S, so the picture is symmetric
      if (Math.hypot(ex + 0.42, ey) > 0.1) out.push(pts.map(([x, y]) => [-x, y] as [number, number]).reverse());
    }
    return out;
  }, []);
  const boxW = s.vertical ? s.w : s.w * 0.9;
  const boxH = s.vertical ? s.h * 0.5 : s.h * 0.6;
  const ox = s.x + s.w / 2;
  const oy = s.y + 100 + boxH / 2;
  const sc = boxW / 2.6;
  const P = (x: number, y: number) => [ox + x * sc, oy + y * sc];
  const mw = 1.0 * sc;
  const mh = 0.2 * sc;
  const tagW = s.vertical ? s.w : s.w * 0.7;
  const magnet = (x: number, w: number, k: number) => (
    <g key={k}>
      <rect x={x - w / 2} y={oy - mh / 2} width={w / 2} height={mh} fill={NEG} stroke="#ffffff" strokeWidth={3} />
      <rect x={x} y={oy - mh / 2} width={w / 2} height={mh} fill={POS} stroke="#ffffff" strokeWidth={3} />
      <text x={x - w * 0.4} y={oy + 16} textAnchor="middle" fontFamily={FONT} fontSize={44} fontWeight={800} fill="#ffffff">S</text>
      <text x={x + w * 0.4} y={oy + 16} textAnchor="middle" fontFamily={FONT} fontSize={44} fontWeight={800} fill="#ffffff">N</text>
    </g>
  );
  const lineO = 1 - cut;
  return (
    <div style={{position: 'absolute', inset: 0}}>
      <Title text={scene.title} x={s.x} y={s.y - 10} w={s.w} />
      <svg width="100%" height="100%" style={{position: 'absolute', inset: 0}}>
        <defs>
          <clipPath id="bmbox"><rect x={ox - boxW / 2} y={oy - boxH / 2} width={boxW} height={boxH} /></clipPath>
        </defs>
        <g clipPath="url(#bmbox)" opacity={lineO}>
          {lines.map((pts, k) => {
            const n = Math.max(2, Math.floor(pts.length * grow));
            const sub = pts.slice(0, n);
            const dstr = sub.map(([x, y], i) => `${i ? 'L' : 'M'}${P(x, y)[0].toFixed(1)},${P(x, y)[1].toFixed(1)}`).join(' ');
            const mi = Math.floor(sub.length * 0.5);
            const [mx, my] = P(sub[mi][0], sub[mi][1]);
            const nx2 = sub[Math.min(sub.length - 1, mi + 3)];
            const [nx, ny] = P(nx2[0], nx2[1]);
            const a = Math.atan2(ny - my, nx - mx);
            return (
              <g key={k}>
                <path d={dstr} stroke={C.cyan} strokeWidth={3} fill="none" opacity={0.85} />
                {grow > 0.7 && sub.length > 8 ? (
                  <polygon points={`${mx + Math.cos(a) * 16},${my + Math.sin(a) * 16} ${mx + Math.cos(a + 2.5) * 12},${my + Math.sin(a + 2.5) * 12} ${mx + Math.cos(a - 2.5) * 12},${my + Math.sin(a - 2.5) * 12}`} fill={C.cyan} />
                ) : null}
              </g>
            );
          })}
        </g>
        {cut < 0.02 ? magnet(ox, mw, 0) : (
          <>
            {magnet(ox - mw * 0.25 - cut * 140, mw / 2, 1)}
            {magnet(ox + mw * 0.25 + cut * 140, mw / 2, 2)}
          </>
        )}
        {/* field inside the magnet runs from S to N */}
        <g opacity={grow * lineO}>
          <Arrow x1={ox - mw * 0.22} y1={oy} x2={ox + mw * 0.22} y2={oy} color={C.accent} w={5} />
        </g>
      </svg>
      <Tag x={s.x + (s.w - tagW) / 2} y={oy + boxH / 2 + 10} w={tagW} p={grow} color={C.cyan} size={34}>{lb.field ?? 'Field lines: closed loops, N → S outside, S → N inside'}</Tag>
      {cl >= 0 ? <Tag x={s.x + (s.w - tagW) / 2} y={oy + boxH / 2 + 95} w={tagW} p={cut} color={C.accent} size={34}>{lb.cut ?? 'Cut it: two smaller magnets, each with N and S'}</Tag> : null}
    </div>
  );
};

// ---------------------------------------------------------------------------
// Ferromagnetic domains: random at first, aligned by an external field; heating scrambles them again.
// data: {randomLine: 0, alignLine?: 1, heatLine?: 2, labels: {random, align, heat}}
export const Domains: React.FC<SceneProps> = ({scene, lineStarts}) => {
  const frame = useCurrentFrame();
  const s = useStage();
  const d = scene.data ?? {};
  const lb = (d.labels as Record<string, string>) ?? {};
  const rT = at(lineStarts, (d.randomLine as number) ?? 0);
  const al = (d.alignLine as number) ?? -1;
  const hl = (d.heatLine as number) ?? -1;
  const aT = al >= 0 ? at(lineStarts, al) : 1e9;
  const hT = hl >= 0 ? at(lineStarts, hl) : 1e9;
  const rA = interpolate(frame - rT, [0, 20], [0, 1], clamp);
  const align = interpolate(frame - aT, [0, 50], [0, 1], clamp);
  const heat = interpolate(frame - hT, [0, 50], [0, 1], clamp);
  const cols = s.vertical ? 5 : 8;
  const rows = s.vertical ? 4 : 3;
  const gw = s.vertical ? s.w * 0.7 : s.w * 0.6;
  const cell = gw / cols;
  const gx = s.x + (s.w - gw) / 2;
  const gy = s.y + 130;
  const gh = cell * rows;
  const tagW = s.vertical ? s.w : s.w * 0.7;
  const rand = (k: number) => {
    const v = Math.sin(k * 12.9898 + 78.233) * 43758.5453;
    return v - Math.floor(v);
  };
  return (
    <div style={{position: 'absolute', inset: 0}}>
      <Title text={scene.title} x={s.x} y={s.y - 10} w={s.w} />
      <svg width="100%" height="100%" style={{position: 'absolute', inset: 0}}>
        <rect x={gx} y={gy} width={gw} height={gh} fill={`rgba(255,107,107,${0.25 * heat})`} stroke={C.sub} strokeWidth={3} opacity={rA} />
        {Array.from({length: rows * cols}).map((_, k) => {
          const i = k % cols;
          const j = Math.floor(k / cols);
          const cx = gx + (i + 0.5) * cell;
          const cy = gy + (j + 0.5) * cell;
          const a0 = rand(k) * 360;
          const a2 = rand(k + 99) * 360 + Math.sin(frame / 5 + k) * 25 * heat;
          let a = a0 + (0 - a0) * align; // 0deg = pointing right (along B0)
          a = a + (a2 - a) * heat;
          const L2 = cell * 0.32;
          const rad = (a * Math.PI) / 180;
          return (
            <g key={k} opacity={rA}>
              <rect x={cx - cell / 2} y={cy - cell / 2} width={cell} height={cell} fill="none" stroke={C.sub} strokeWidth={1.5} opacity={0.5 * (1 - align * (1 - heat))} />
              <Arrow x1={cx - Math.cos(rad) * L2} y1={cy - Math.sin(rad) * L2} x2={cx + Math.cos(rad) * L2} y2={cy + Math.sin(rad) * L2} color={heat > 0.3 ? POS : C.cyan} w={5} />
            </g>
          );
        })}
        {al >= 0 ? (
          <g opacity={align * (1 - heat)}>
            <Arrow x1={gx} y1={gy + gh + 50} x2={gx + gw} y2={gy + gh + 50} color={C.accent} w={7} label="B₀" />
          </g>
        ) : null}
      </svg>
      <Tag x={s.x + (s.w - tagW) / 2} y={gy + gh + 100} w={tagW} p={rA} color={C.cyan} size={34}>{lb.random ?? 'Domains point every which way: no net magnetism'}</Tag>
      {al >= 0 ? <Tag x={s.x + (s.w - tagW) / 2} y={gy + gh + 185} w={tagW} p={align} color={C.accent} size={34}>{lb.align ?? 'In a field: domains line up'}</Tag> : null}
      {hl >= 0 ? <Tag x={s.x + (s.w - tagW) / 2} y={gy + gh + 270} w={tagW} p={heat} color={POS} size={34}>{lb.heat ?? 'Heat it: the alignment breaks up'}</Tag> : null}
    </div>
  );
};

// ---------------------------------------------------------------------------
// Electromagnetic induction: a bar magnet (N facing the coil) is pushed in, held, then pulled out.
// The galvanometer needle follows the magnet's speed; optional Lenz labels show the coil's induced pole.
// data: {pushLine: 0, holdLine?: 1, pullLine?: 2, lenz?: true, labels: {push, hold, pull}}
export const Induction: React.FC<SceneProps> = ({scene, lineStarts}) => {
  const frame = useCurrentFrame();
  const s = useStage();
  const d = scene.data ?? {};
  const lb = (d.labels as Record<string, string>) ?? {};
  const pT = at(lineStarts, (d.pushLine as number) ?? 0);
  const hl = (d.holdLine as number) ?? -1;
  const ul = (d.pullLine as number) ?? -1;
  const hT = hl >= 0 ? at(lineStarts, hl) : 1e9;
  const uT = ul >= 0 ? at(lineStarts, ul) : 1e9;
  const lenz = Boolean(d.lenz);
  const far = 0;
  const near = 1;
  const pos = (f: number) => {
    // push: far -> near in 50 frames (eased), pull: near -> far in 50 frames
    let x = far;
    if (f >= pT) x = far + (near - far) * Math.min(1, Math.max(0, (f - pT - 10) / 90));
    if (f >= uT) x = near - (near - far) * Math.min(1, Math.max(0, (f - uT - 10) / 90));
    return x;
  };
  const vel = (pos(frame + 1) - pos(frame - 1)) / 2; // per frame, max 1/50
  const needle = Math.max(-1, Math.min(1, vel * 90)) * 55;
  const cx = s.x + s.w / 2;
  const cy = s.y + (s.vertical ? s.h * 0.3 : s.h * 0.32);
  const coilX = s.vertical ? cx + 200 : cx + 230;
  const coilLen = s.vertical ? 260 : 340;
  const rad = s.vertical ? 95 : 110;
  const mL = s.vertical ? 240 : 360;
  const mH = s.vertical ? 80 : 90;
  const xFar = s.vertical ? s.x + 10 : s.x + 120;
  const xNear = coilX - coilLen / 2 - 30 - mL;
  const mx = xFar + (xNear - xFar) * pos(frame);
  const gy = cy + rad + 210;
  const gR = 120;
  const r2d = (a: number) => ((a - 90) * Math.PI) / 180;
  const tagW = s.vertical ? s.w : s.w * 0.46;
  const tagX = s.vertical ? s.x : s.x + 10;
  const tagY0 = s.vertical ? gy + 90 : cy + rad + 70;
  const approaching = vel > 0.001;
  const receding = vel < -0.001;
  const face = coilX - coilLen / 2;
  return (
    <div style={{position: 'absolute', inset: 0}}>
      <Title text={scene.title} x={s.x} y={s.y - 10} w={s.w} />
      <svg width="100%" height="100%" style={{position: 'absolute', inset: 0}}>
        {/* magnet: S on the left, N facing the coil */}
        <rect x={mx} y={cy - mH / 2} width={mL / 2} height={mH} fill={NEG} stroke="#ffffff" strokeWidth={3} />
        <rect x={mx + mL / 2} y={cy - mH / 2} width={mL / 2} height={mH} fill={POS} stroke="#ffffff" strokeWidth={3} />
        <text x={mx + mL * 0.12} y={cy + 15} textAnchor="middle" fontFamily={FONT} fontSize={42} fontWeight={800} fill="#ffffff">S</text>
        <text x={mx + mL * 0.88} y={cy + 15} textAnchor="middle" fontFamily={FONT} fontSize={42} fontWeight={800} fill="#ffffff">N</text>
        {/* coil */}
        {Array.from({length: 9}).map((_, k) => {
          const x = face + (k + 0.5) * (coilLen / 9);
          return (
            <g key={k}>
              <path d={`M${x - 8} ${cy - rad} A 20 ${rad} 0 0 1 ${x - 8} ${cy + rad}`} fill="none" stroke="#d9a066" strokeWidth={7} />
              <path d={`M${x - 8} ${cy + rad} A 20 ${rad} 0 0 1 ${x + 8} ${cy - rad}`} fill="none" stroke="#a87440" strokeWidth={5} opacity={0.7} />
            </g>
          );
        })}
        {/* leads to the galvanometer */}
        <path d={`M${face + 10} ${cy + rad} L${face + 10} ${gy - 40} L${coilX - 60} ${gy - 40}`} fill="none" stroke={C.cyan} strokeWidth={4} />
        <path d={`M${face + coilLen - 10} ${cy + rad} L${face + coilLen - 10} ${gy - 40} L${coilX + 60} ${gy - 40}`} fill="none" stroke={C.cyan} strokeWidth={4} />
        {/* galvanometer dial, zero in the middle */}
        <path d={`M${coilX + gR * Math.cos(r2d(-60))} ${gy + gR * Math.sin(r2d(-60))} A ${gR} ${gR} 0 0 1 ${coilX + gR * Math.cos(r2d(60))} ${gy + gR * Math.sin(r2d(60))}`}
          fill="#0b1026" stroke={C.sub} strokeWidth={4} />
        <line x1={coilX} y1={gy - gR} x2={coilX} y2={gy - gR + 22} stroke={C.sub} strokeWidth={4} />
        <line x1={coilX} y1={gy} x2={coilX + (gR - 14) * Math.cos(r2d(needle))} y2={gy + (gR - 14) * Math.sin(r2d(needle))} stroke={POS} strokeWidth={6} strokeLinecap="round" />
        <circle cx={coilX} cy={gy} r={12} fill={POS} />
        <text x={coilX} y={gy + 50} textAnchor="middle" fontFamily={FONT} fontSize={34} fontWeight={800} fill="#ffffff">G</text>
        {lenz && (approaching || receding) ? (
          <g>
            <circle cx={face - 50} cy={cy - 95} r={36} fill={approaching ? POS : NEG} stroke="#ffffff" strokeWidth={3} />
            <text x={face - 50} y={cy - 81} textAnchor="middle" fontFamily={FONT} fontSize={40} fontWeight={800} fill="#ffffff">{approaching ? 'N' : 'S'}</text>
            <text x={face - 100} y={cy - 83} textAnchor="end" fontFamily={FONT} fontSize={32} fontWeight={800} fill={C.accent}>{approaching ? 'coil face repels' : 'coil face attracts'}</text>
          </g>
        ) : null}
      </svg>
      <Tag x={tagX} y={tagY0} w={tagW} p={interpolate(frame - pT, [0, 20], [0, 1], clamp)} color={C.cyan} size={32}>{lb.push ?? 'Magnet moving in: needle deflects'}</Tag>
      {hl >= 0 ? <Tag x={tagX} y={tagY0 + 85} w={tagW} p={interpolate(frame - hT, [0, 20], [0, 1], clamp)} color={C.sub} size={32}>{lb.hold ?? 'Magnet at rest: no current'}</Tag> : null}
      {ul >= 0 ? <Tag x={tagX} y={tagY0 + (hl >= 0 ? 170 : 85)} w={tagW} p={interpolate(frame - uT, [0, 20], [0, 1], clamp)} color={POS} size={32}>{lb.pull ?? 'Pulled out: deflection the other way'}</Tag> : null}
    </div>
  );
};

// ---------------------------------------------------------------------------
// Phasor diagram of a series LCR circuit: VR along the current, VL up, VC down, V the resultant, phase angle φ.
// data: {rLine: 0, lcLine: 1, zLine: 2, labels: {r, lc, z}}
export const Phasor: React.FC<SceneProps> = ({scene, lineStarts}) => {
  const frame = useCurrentFrame();
  const s = useStage();
  const d = scene.data ?? {};
  const lb = (d.labels as Record<string, string>) ?? {};
  const rA = interpolate(frame - at(lineStarts, (d.rLine as number) ?? 0), [0, 25], [0, 1], clamp);
  const lA = interpolate(frame - at(lineStarts, (d.lcLine as number) ?? 1), [0, 25], [0, 1], clamp);
  const zA = interpolate(frame - at(lineStarts, (d.zLine as number) ?? 2), [0, 25], [0, 1], clamp);
  const ox = s.x + (s.vertical ? 120 : s.w * 0.22);
  const oy = s.y + (s.vertical ? s.h * 0.4 : s.h * 0.56);
  const unit = s.vertical ? 200 : 200;
  const VR = 2.2 * unit * (s.vertical ? 0.85 : 1);
  const VL = 1.5 * unit;
  const VC = 0.7 * unit;
  const net = VL - VC;
  const tagW = s.vertical ? s.w : s.w * 0.36;
  const tx = s.vertical ? s.x : s.x + s.w * 0.62;
  const ty = s.vertical ? oy + VC + 90 : s.y + 170;
  const phi = Math.atan2(net, VR);
  return (
    <div style={{position: 'absolute', inset: 0}}>
      <Title text={scene.title} x={s.x} y={s.y - 10} w={s.w} />
      <svg width="100%" height="100%" style={{position: 'absolute', inset: 0}}>
        <g opacity={rA}>
          <Arrow x1={ox} y1={oy} x2={ox + VR * rA} y2={oy} color={C.cyan} w={8} label="VR" />
          <text x={ox + VR + 20} y={oy + 60} fontFamily={FONT} fontSize={30} fontWeight={700} fill={C.sub}>I (same phase)</text>
        </g>
        <g opacity={lA}>
          <Arrow x1={ox} y1={oy} x2={ox} y2={oy - VL * lA} color={C.accent} w={8} label="VL" />
          <Arrow x1={ox} y1={oy} x2={ox} y2={oy + VC * lA} color={POS} w={8} label="VC" />
          <line x1={ox + VR} y1={oy} x2={ox + VR} y2={oy - net} stroke={C.accent} strokeWidth={4} strokeDasharray="12 10" opacity={zA} />
          <line x1={ox} y1={oy - net} x2={ox + VR} y2={oy - net} stroke={C.accent} strokeWidth={4} strokeDasharray="12 10" opacity={zA} />
        </g>
        <g opacity={zA}>
          <Arrow x1={ox} y1={oy} x2={ox + VR * zA} y2={oy - net * zA} color="#ffffff" w={9} label="V" />
          <path d={`M${ox + 120} ${oy} A 120 120 0 0 0 ${ox + 120 * Math.cos(phi)} ${oy - 120 * Math.sin(phi)}`} fill="none" stroke="#ffffff" strokeWidth={4} />
          <text x={ox + 140} y={oy - 30} fontFamily={FONT} fontSize={40} fontWeight={800} fill="#ffffff">φ</text>
        </g>
      </svg>
      <Tag x={tx} y={ty} w={tagW} p={rA} color={C.cyan} size={30}>{lb.r ?? 'VR in phase with I'}</Tag>
      <Tag x={tx} y={ty + 80} w={tagW} p={lA} color={C.accent} size={30}>{lb.lc ?? 'VL leads by 90°, VC lags by 90°'}</Tag>
      <Tag x={tx} y={ty + 160} w={tagW} p={zA} color="#ffffff" size={30}>{lb.z ?? 'V² = VR² + (VL − VC)²'}</Tag>
    </div>
  );
};

// ---------------------------------------------------------------------------
// AC generator: a coil turning between magnet poles; the emf traces a sine wave.
// data: {spinLine: 0, waveLine?: 1, labels: {spin, wave}}
export const Generator: React.FC<SceneProps> = ({scene, lineStarts}) => {
  const frame = useCurrentFrame();
  const s = useStage();
  const d = scene.data ?? {};
  const lb = (d.labels as Record<string, string>) ?? {};
  const sT = at(lineStarts, (d.spinLine as number) ?? 0);
  const wl = (d.waveLine as number) ?? (d.spinLine as number) ?? 0;
  const wT = at(lineStarts, wl);
  const sA = interpolate(frame - sT, [0, 20], [0, 1], clamp);
  const wA = interpolate(frame - wT, [0, 20], [0, 1], clamp);
  const om = 0.06;
  const th = Math.max(0, frame - sT) * om;
  const vert = s.vertical;
  const gx = vert ? s.x + s.w / 2 : s.x + s.w * 0.25;
  const gy = s.y + (vert ? 330 : s.h * 0.42);
  const pole = vert ? 130 : 150;
  const gap = vert ? 520 : 560;
  const cw = (vert ? 320 : 340) * Math.abs(Math.cos(th));
  const ch = vert ? 300 : 320;
  // wave panel
  const wx = vert ? s.x + 40 : s.x + s.w * 0.52;
  const wy = vert ? gy + ch / 2 + 260 : gy;
  const ww = vert ? s.w - 80 : s.w * 0.46;
  const wh = vert ? 170 : 200;
  const span = 4 * Math.PI;
  const tNow = Math.min(th, span);
  const pts: string[] = [];
  for (let k = 0; k <= 120; k++) {
    const t = (k / 120) * tNow;
    pts.push(`${k ? 'L' : 'M'}${(wx + (t / span) * ww).toFixed(1)},${(wy - Math.sin(t) * wh).toFixed(1)}`);
  }
  const tagW = vert ? s.w : s.w * 0.7;
  const face = Math.cos(th) >= 0;
  return (
    <div style={{position: 'absolute', inset: 0}}>
      <Title text={scene.title} x={s.x} y={s.y - 10} w={s.w} />
      <svg width="100%" height="100%" style={{position: 'absolute', inset: 0}}>
        <g opacity={sA}>
          <rect x={gx - gap / 2 - pole} y={gy - 160} width={pole} height={320} rx={16} fill={POS} />
          <rect x={gx + gap / 2} y={gy - 160} width={pole} height={320} rx={16} fill={NEG} />
          <text x={gx - gap / 2 - pole / 2} y={gy + 18} textAnchor="middle" fontFamily={FONT} fontSize={56} fontWeight={800} fill="#ffffff">N</text>
          <text x={gx + gap / 2 + pole / 2} y={gy + 18} textAnchor="middle" fontFamily={FONT} fontSize={56} fontWeight={800} fill="#ffffff">S</text>
          {[-110, -40, 40, 110].map((y, k) => (
            <line key={k} x1={gx - gap / 2 + 6} y1={gy + y} x2={gx + gap / 2 - 6} y2={gy + y} stroke={C.cyan} strokeWidth={2.5} strokeDasharray="14 10" opacity={0.6} />
          ))}
          <line x1={gx} y1={gy - ch / 2 - 50} x2={gx} y2={gy + ch / 2 + 50} stroke={C.sub} strokeWidth={4} strokeDasharray="8 8" />
          <rect x={gx - cw / 2} y={gy - ch / 2} width={Math.max(cw, 6)} height={ch} fill={face ? 'rgba(217,160,102,0.18)' : 'rgba(217,160,102,0.08)'} stroke="#d9a066" strokeWidth={9} />
        </g>
        <g opacity={wA}>
          <line x1={wx} y1={wy} x2={wx + ww} y2={wy} stroke={C.sub} strokeWidth={3} />
          <line x1={wx} y1={wy - wh - 20} x2={wx} y2={wy + wh + 20} stroke={C.sub} strokeWidth={3} />
          <text x={wx + 12} y={wy - wh - 30} fontFamily={FONT} fontSize={34} fontWeight={800} fill={C.sub}>ε</text>
          <text x={wx + ww} y={wy + 44} textAnchor="end" fontFamily={FONT} fontSize={34} fontWeight={800} fill={C.sub}>t</text>
          <path d={pts.join(' ')} stroke={C.accent} strokeWidth={6} fill="none" />
        </g>
      </svg>
      <Tag x={s.x + (s.w - tagW) / 2} y={vert ? wy + wh + 50 : gy + 230} w={tagW} p={sA} color="#d9a066" size={32}>{lb.spin ?? 'Coil turns: flux B A cos ωt keeps changing'}</Tag>
      <Tag x={s.x + (s.w - tagW) / 2} y={(vert ? wy + wh + 50 : gy + 230) + 85} w={tagW} p={wA} color={C.accent} size={32}>{lb.wave ?? 'emf: ε = N B A ω sin ωt'}</Tag>
    </div>
  );
};

// ---------------------------------------------------------------------------
// Transformer: primary and secondary coils on a soft-iron core; changing flux circulates in the core.
// data: {coreLine: 0, ratioLine?: 1, np?: 4, ns?: 8, labels: {core, ratio}}
export const Transformer: React.FC<SceneProps> = ({scene, lineStarts}) => {
  const frame = useCurrentFrame();
  const s = useStage();
  const d = scene.data ?? {};
  const lb = (d.labels as Record<string, string>) ?? {};
  const cA = interpolate(frame - at(lineStarts, (d.coreLine as number) ?? 0), [0, 25], [0, 1], clamp);
  const rl = (d.ratioLine as number) ?? -1;
  const rA = rl >= 0 ? interpolate(frame - at(lineStarts, rl), [0, 25], [0, 1], clamp) : 0;
  const np = (d.np as number) ?? 4;
  const ns = (d.ns as number) ?? 8;
  const vert = s.vertical;
  const cw = vert ? s.w * 0.72 : s.w * 0.42;
  const chh = vert ? 460 : 470;
  const cx = s.x + s.w / 2;
  const cy = s.y + (vert ? 400 : s.h * 0.44);
  const t = vert ? 80 : 90;
  const x0 = cx - cw / 2;
  const y0 = cy - chh / 2;
  const coil = (xc: number, n: number, col: string) => {
    const h = chh * 0.6;
    const step = h / n;
    return Array.from({length: n}).map((_, k) => {
      const y = cy - h / 2 + (k + 0.5) * step;
      return <ellipse key={k} cx={xc} cy={y} rx={t / 2 + 26} ry={step * 0.38} fill="none" stroke={col} strokeWidth={7} />;
    });
  };
  const flow = (frame * 3) % 60;
  const tagW = vert ? s.w : s.w * 0.7;
  return (
    <div style={{position: 'absolute', inset: 0}}>
      <Title text={scene.title} x={s.x} y={s.y - 10} w={s.w} />
      <svg width="100%" height="100%" style={{position: 'absolute', inset: 0}}>
        <g opacity={cA}>
          <path d={`M${x0} ${y0} h${cw} v${chh} h${-cw} Z M${x0 + t} ${y0 + t} v${chh - 2 * t} h${cw - 2 * t} v${-(chh - 2 * t)} Z`} fill="#5a6378" fillRule="evenodd" stroke="#8a93a8" strokeWidth={3} />
          <rect x={x0 + t / 2} y={y0 + t / 2} width={cw - t} height={chh - t} fill="none" stroke={C.cyan} strokeWidth={4} strokeDasharray="20 40" strokeDashoffset={-flow} opacity={0.9} />
          {coil(x0 + t / 2, np, C.accent)}
          {coil(x0 + cw - t / 2, ns, POS)}
          <text x={x0 - 60} y={cy + 12} textAnchor="end" fontFamily={FONT} fontSize={38} fontWeight={800} fill={C.accent}>{vert ? 'Np' : 'Primary, Np'}</text>
          <text x={x0 + cw + 60} y={cy + 12} textAnchor="start" fontFamily={FONT} fontSize={38} fontWeight={800} fill={POS}>{vert ? 'Ns' : 'Secondary, Ns'}</text>
          <text x={cx} y={cy + 12} textAnchor="middle" fontFamily={FONT} fontSize={32} fontWeight={700} fill={C.cyan}>Φ</text>
        </g>
      </svg>
      <Tag x={s.x + (s.w - tagW) / 2} y={y0 + chh + 40} w={tagW} p={cA} color={C.cyan} size={32}>{lb.core ?? 'AC in the primary: changing flux in the soft-iron core'}</Tag>
      {rl >= 0 ? <Tag x={s.x + (s.w - tagW) / 2} y={y0 + chh + 125} w={tagW} p={rA} color={POS} size={32}>{lb.ratio ?? 'Vs / Vp = Ns / Np'}</Tag> : null}
    </div>
  );
};

// ---------------------------------------------------------------------------
// Displacement current: a charging capacitor; B circles round the wire and also between the plates.
// data: {wireLine: 0, gapLine: 1, labels: {wire, gap}}
export const Displacement: React.FC<SceneProps> = ({scene, lineStarts}) => {
  const frame = useCurrentFrame();
  const s = useStage();
  const d = scene.data ?? {};
  const lb = (d.labels as Record<string, string>) ?? {};
  const wA = interpolate(frame - at(lineStarts, (d.wireLine as number) ?? 0), [0, 25], [0, 1], clamp);
  const gA = interpolate(frame - at(lineStarts, (d.gapLine as number) ?? 1), [0, 25], [0, 1], clamp);
  const vert = s.vertical;
  const cx = s.x + s.w / 2;
  const cy = s.y + (vert ? 380 : s.h * 0.4);
  const ph = vert ? 260 : 280;
  const gap = vert ? 120 : 140;
  const flow = (frame * 4) % 50;
  const ring = (x: number, k: number, col: string, o: number) => (
    <ellipse key={k} cx={x} cy={cy} rx={26} ry={vert ? 120 : 130} fill="none" stroke={col} strokeWidth={4} strokeDasharray="12 10" strokeDashoffset={-frame * 1.5} opacity={o} />
  );
  const nE = 5;
  const charge = Math.min(1, 0.3 + 0.7 * ((frame % 240) / 240));
  const tagW = vert ? s.w : s.w * 0.7;
  return (
    <div style={{position: 'absolute', inset: 0}}>
      <Title text={scene.title} x={s.x} y={s.y - 10} w={s.w} />
      <svg width="100%" height="100%" style={{position: 'absolute', inset: 0}}>
        <line x1={s.x + 20} y1={cy} x2={cx - gap / 2} y2={cy} stroke="#d9a066" strokeWidth={10} strokeDasharray="30 20" strokeDashoffset={-flow} />
        <line x1={cx + gap / 2} y1={cy} x2={s.x + s.w - 20} y2={cy} stroke="#d9a066" strokeWidth={10} strokeDasharray="30 20" strokeDashoffset={-flow} />
        <rect x={cx - gap / 2 - 16} y={cy - ph / 2} width={16} height={ph} fill={POS} />
        <rect x={cx + gap / 2} y={cy - ph / 2} width={16} height={ph} fill={NEG} />
        {Array.from({length: nE}).map((_, k) => {
          const y = cy - ph / 2 + ((k + 0.5) * ph) / nE;
          return <Arrow key={k} x1={cx - gap / 2 + 4} y1={y} x2={cx + gap / 2 - 4} y2={y} color={C.accent} w={3 + 3 * charge} o={0.4 + 0.6 * gA} />;
        })}
        {ring(s.x + s.w * 0.18, 0, C.cyan, wA)}
        {ring(s.x + s.w * 0.82, 1, C.cyan, wA)}
        {ring(cx, 2, C.accent, gA)}
        <text x={s.x + s.w * 0.18} y={cy - (vert ? 150 : 160)} textAnchor="middle" fontFamily={FONT} fontSize={36} fontWeight={800} fill={C.cyan} opacity={wA}>B</text>
        <text x={cx} y={cy - ph / 2 - 24} textAnchor="middle" fontFamily={FONT} fontSize={36} fontWeight={800} fill={C.accent} opacity={gA}>B too!</text>
        <Arrow x1={s.x + 40} y1={cy + 60} x2={s.x + 160} y2={cy + 60} color="#d9a066" w={6} label="i" />
      </svg>
      <Tag x={s.x + (s.w - tagW) / 2} y={cy + ph / 2 + 50} w={tagW} p={wA} color={C.cyan} size={32}>{lb.wire ?? 'Conduction current in the wire: B around it'}</Tag>
      <Tag x={s.x + (s.w - tagW) / 2} y={cy + ph / 2 + 135} w={tagW} p={gA} color={C.accent} size={32}>{lb.gap ?? 'Between the plates: changing E makes B (displacement current)'}</Tag>
    </div>
  );
};

// ---------------------------------------------------------------------------
// Electromagnetic wave: E (vertical) and B (into/out, drawn slanted) oscillating at right angles, travelling along x.
// data: {waveLine: 0, labels: {e, b, dir}}
export const EMWave: React.FC<SceneProps> = ({scene, lineStarts}) => {
  const frame = useCurrentFrame();
  const s = useStage();
  const d = scene.data ?? {};
  const lb = (d.labels as Record<string, string>) ?? {};
  const wA = interpolate(frame - at(lineStarts, (d.waveLine as number) ?? 0), [0, 25], [0, 1], clamp);
  const vert = s.vertical;
  const x0 = s.x + 40;
  const len = s.w - 120;
  const cy = s.y + (vert ? 420 : s.h * 0.42);
  const Ea = vert ? 170 : 190;
  const Ba = vert ? 170 : 200;
  const k = (2 * Math.PI) / (vert ? 420 : 560);
  const ph = frame * 0.12;
  const N = 80;
  const eP: string[] = [];
  const bP: string[] = [];
  const sx = 0.5;
  const sy = 0.5; // oblique projection for the B axis (into the screen)
  for (let i = 0; i <= N; i++) {
    const x = (i / N) * len;
    const v = Math.sin(k * x - ph);
    eP.push(`${i ? 'L' : 'M'}${(x0 + x).toFixed(1)},${(cy - v * Ea).toFixed(1)}`);
    bP.push(`${i ? 'L' : 'M'}${(x0 + x - v * Ba * sx).toFixed(1)},${(cy + v * Ba * sy).toFixed(1)}`);
  }
  const sticks = [];
  for (let i = 0; i <= 24; i++) {
    const x = (i / 24) * len;
    const v = Math.sin(k * x - ph);
    sticks.push(
      <g key={i}>
        <line x1={x0 + x} y1={cy} x2={x0 + x} y2={cy - v * Ea} stroke={POS} strokeWidth={2.5} opacity={0.6} />
        <line x1={x0 + x} y1={cy} x2={x0 + x - v * Ba * sx} y2={cy + v * Ba * sy} stroke={C.cyan} strokeWidth={2.5} opacity={0.6} />
      </g>,
    );
  }
  const tagW = vert ? s.w : s.w * 0.7;
  return (
    <div style={{position: 'absolute', inset: 0}}>
      <Title text={scene.title} x={s.x} y={s.y - 10} w={s.w} />
      <svg width="100%" height="100%" style={{position: 'absolute', inset: 0}} opacity={wA}>
        <Arrow x1={x0} y1={cy} x2={x0 + len + 50} y2={cy} color={C.sub} w={4} />
        <text x={x0 + len + 50} y={cy + 56} textAnchor="end" fontFamily={FONT} fontSize={32} fontWeight={800} fill={C.sub}>{lb.dir ?? 'direction of travel'}</text>
        {sticks}
        <path d={eP.join(' ')} stroke={POS} strokeWidth={6} fill="none" />
        <path d={bP.join(' ')} stroke={C.cyan} strokeWidth={6} fill="none" />
        <text x={x0 + 10} y={cy - Ea - 20} fontFamily={FONT} fontSize={40} fontWeight={800} fill={POS}>{lb.e ?? 'E'}</text>
        <text x={x0 + 10} y={cy + Ba * sy + 80} fontFamily={FONT} fontSize={40} fontWeight={800} fill={C.cyan}>{lb.b ?? 'B'}</text>
      </svg>
      <Tag x={s.x + (s.w - tagW) / 2} y={cy + Ea + 60} w={tagW} p={wA} color={C.accent} size={32}>{lb.tag ?? 'E ⊥ B ⊥ direction of travel: a transverse wave'}</Tag>
    </div>
  );
};

// ---------------------------------------------------------------------------
// Electromagnetic spectrum strip; one band is highlighted per narration line.
// data: {bands: [{name, range, color}], lineFor: [band index per line, -1 = none], labels: {low, high}}
export const Spectrum: React.FC<SceneProps> = ({scene, lineStarts}) => {
  const frame = useCurrentFrame();
  const s = useStage();
  const d = scene.data ?? {};
  const bands = (d.bands as {name: string; range?: string; color?: string; use?: string}[]) ?? [];
  const lineFor = (d.lineFor as number[]) ?? [];
  const lb = (d.labels as Record<string, string>) ?? {};
  let li = 0;
  for (let i = 0; i < lineStarts.length; i++) if (frame >= lineStarts[i]) li = i;
  const hi = lineFor[li] ?? -1;
  const vert = s.vertical;
  const n = bands.length || 1;
  const grow = interpolate(frame, [0, 30], [0, 1], clamp);
  const tagW = vert ? s.w : s.w * 0.8;
  if (vert) {
    const top = s.y + 160;
    const bh = (s.h * 0.58) / n;
    return (
      <div style={{position: 'absolute', inset: 0}}>
        <Title text={scene.title} x={s.x} y={s.y - 10} w={s.w} />
        <svg width="100%" height="100%" style={{position: 'absolute', inset: 0}}>
          {bands.map((b, k) => {
            const y = top + k * bh;
            const on = k === hi;
            return (
              <g key={k} opacity={grow * (hi < 0 || on ? 1 : 0.35)}>
                <rect x={s.x + 20} y={y + 4} width={s.w - 40} height={bh - 8} rx={14} fill={b.color ?? C.cyan} opacity={on ? 0.9 : 0.45} stroke={on ? '#ffffff' : 'none'} strokeWidth={5} />
                <text x={s.x + 50} y={y + bh / 2 + 14} fontFamily={FONT} fontSize={on ? 46 : 40} fontWeight={800} fill="#0b1026">{b.name}</text>
                <text x={s.x + s.w - 50} y={y + bh / 2 + 12} textAnchor="end" fontFamily={FONT} fontSize={32} fontWeight={700} fill="#0b1026">{b.range ?? ''}</text>
              </g>
            );
          })}
          <text x={s.x + 20} y={top - 20} fontFamily={FONT} fontSize={30} fontWeight={700} fill={C.sub}>{lb.low ?? 'longest wavelength'}</text>
          <text x={s.x + 20} y={top + n * bh + 44} fontFamily={FONT} fontSize={30} fontWeight={700} fill={C.sub}>{lb.high ?? 'shortest wavelength'}</text>
        </svg>
        {hi >= 0 && bands[hi]?.use ? <Tag x={s.x} y={top + n * bh + 80} w={s.w} p={1} color={bands[hi].color ?? C.accent} size={34}>{bands[hi].use}</Tag> : null}
      </div>
    );
  }
  const left = s.x + 20;
  const w = s.w - 40;
  const bw = w / n;
  const y = s.y + 200;
  const h = 230;
  return (
    <div style={{position: 'absolute', inset: 0}}>
      <Title text={scene.title} x={s.x} y={s.y - 10} w={s.w} />
      <svg width="100%" height="100%" style={{position: 'absolute', inset: 0}}>
        {bands.map((b, k) => {
          const x = left + k * bw;
          const on = k === hi;
          return (
            <g key={k} opacity={grow * (hi < 0 || on ? 1 : 0.35)}>
              <rect x={x + 4} y={on ? y - 20 : y} width={bw - 8} height={on ? h + 40 : h} rx={14} fill={b.color ?? C.cyan} opacity={on ? 0.95 : 0.5} stroke={on ? '#ffffff' : 'none'} strokeWidth={5} />
              <text x={x + bw / 2} y={y + h / 2 - 6} textAnchor="middle" fontFamily={FONT} fontSize={on ? 36 : 30} fontWeight={800} fill="#0b1026">{b.name}</text>
              <text x={x + bw / 2} y={y + h / 2 + 36} textAnchor="middle" fontFamily={FONT} fontSize={24} fontWeight={700} fill="#0b1026">{b.range ?? ''}</text>
            </g>
          );
        })}
        <Arrow x1={left + 40} y1={y + h + 70} x2={left + w - 40} y2={y + h + 70} color={C.sub} w={4} />
        <text x={left + 40} y={y + h + 120} fontFamily={FONT} fontSize={30} fontWeight={700} fill={C.sub}>{lb.low ?? 'longer wavelength, lower frequency'}</text>
        <text x={left + w - 40} y={y + h + 120} textAnchor="end" fontFamily={FONT} fontSize={30} fontWeight={700} fill={C.sub}>{lb.high ?? 'shorter wavelength, higher frequency'}</text>
      </svg>
      {hi >= 0 && bands[hi]?.use ? <Tag x={s.x + (s.w - tagW) / 2} y={y + h + 160} w={tagW} p={1} color={bands[hi].color ?? C.accent} size={34}>{bands[hi].use}</Tag> : null}
    </div>
  );
};

// ---------------------------------------------------------------------------
// General optics / ray diagram. Geometry is computed by the builder (script_builders/optics.py) in a virtual box
// view = [W, H]; the box is scaled to fit the stage. Each item appears on its narration line `line` (default 0).
// items: {k: 'axis'|'ray'|'lens'|'mirror'|'obj'|'poly'|'text'|'dot'|'arc'|'line', ...}
//   ray: {pts, color?, dash?}  draws itself over ~40 frames, with arrowheads (dash = virtual, fades in)
//   lens: {x, y, h, t, concave?}   mirror: {x, y, h, sag}  (sag > 0: concave facing left; sag < 0: convex facing left)
//   obj: {x, y0, y1, color?, label?, dash?}  poly: {pts, fill?, stroke?, op?}  text: {x, y, t, color?, size?, anchor?}
//   dot: {x, y, r?, color?, label?}  arc: {cx, cy, r, a0, a1, color?} (degrees, SVG y-down)  line: {pts, color?, dash?, w?}
// tags: [{t, line, color?}]: the latest tag whose line has started is shown under the box.
type OItem = Record<string, unknown> & {k: string; line?: number};
export const Optics: React.FC<SceneProps> = ({scene, lineStarts}) => {
  const frame = useCurrentFrame();
  const s = useStage();
  const d = scene.data ?? {};
  const [W, H] = (d.view as [number, number]) ?? [1000, 500];
  const items = (d.items as OItem[]) ?? [];
  const tags = (d.tags as {t: string; line: number; color?: string}[]) ?? [];
  const vert = s.vertical;
  const maxW = s.w;
  const maxH = vert ? s.h * 0.6 : s.h * 0.76;
  const sc = Math.min(maxW / W, maxH / H);
  const bw = W * sc;
  const bh = H * sc;
  const bx = s.x + (s.w - bw) / 2;
  const by = s.y + (vert ? 150 : 70);
  const X = (x: number) => bx + x * sc;
  const Y = (y: number) => by + y * sc;
  const appear = (it: OItem) => interpolate(frame - at(lineStarts, it.line ?? 0), [0, 20], [0, 1], clamp);
  const draw = (it: OItem) => interpolate(frame - at(lineStarts, it.line ?? 0), [0, 45], [0, 1], clamp);
  // Shorts: text a little larger so labels stay readable on a phone.
  const fs = (n: number) => n * Math.max(0.75, sc) * (vert ? 1.2 : 1);
  const els: React.ReactNode[] = [];
  items.forEach((it, i) => {
    const o = appear(it);
    if (o <= 0) return;
    const col = (it.color as string) ?? C.accent;
    if (it.k === 'axis') {
      els.push(<line key={i} x1={X((it.x1 as number) ?? 0)} y1={Y(it.y as number)} x2={X((it.x2 as number) ?? W)} y2={Y(it.y as number)} stroke={C.sub} strokeWidth={2.5} strokeDasharray="14 10" opacity={0.7 * o} />);
    } else if (it.k === 'line') {
      const pts = it.pts as [number, number][];
      els.push(<polyline key={i} points={pts.map(([x, y]) => `${X(x)},${Y(y)}`).join(' ')} fill="none" stroke={(it.color as string) ?? C.sub} strokeWidth={(it.w as number) ?? 3} strokeDasharray={it.dash ? '10 8' : undefined} opacity={o} />);
    } else if (it.k === 'ray') {
      const pts = (it.pts as [number, number][]).map(([x, y]) => [X(x), Y(y)] as [number, number]);
      let total = 0;
      const segs: number[] = [];
      for (let j = 1; j < pts.length; j++) {
        const L = Math.hypot(pts[j][0] - pts[j - 1][0], pts[j][1] - pts[j - 1][1]);
        segs.push(L);
        total += L;
      }
      const p = it.dash ? 1 : draw(it);
      const shown = total * p;
      const heads: React.ReactNode[] = [];
      let acc = 0;
      for (let j = 1; j < pts.length; j++) {
        const L = segs[j - 1];
        const mid = acc + L / 2;
        if (!it.dash && L > 60 && mid < shown) {
          const [x1, y1] = pts[j - 1];
          const [x2, y2] = pts[j];
          const ux = (x2 - x1) / L;
          const uy = (y2 - y1) / L;
          const mx = x1 + ux * L * 0.5;
          const my = y1 + uy * L * 0.5;
          const a = 14;
          heads.push(<polygon key={j} points={`${mx + ux * a},${my + uy * a} ${mx - ux * a - uy * a * 0.7},${my - uy * a + ux * a * 0.7} ${mx - ux * a + uy * a * 0.7},${my - uy * a - ux * a * 0.7}`} fill={col} />);
        }
        acc += L;
      }
      els.push(
        <g key={i} opacity={it.dash ? 0.85 * o : 1}>
          <polyline points={pts.map(([x, y]) => `${x},${y}`).join(' ')} fill="none" stroke={col} strokeWidth={(it.w as number) ?? 4.5} strokeLinejoin="round"
            strokeDasharray={it.dash ? '12 9' : `${shown} ${total + 10}`} />
          {heads}
        </g>,
      );
    } else if (it.k === 'lens') {
      const x = X(it.x as number);
      const y = Y(it.y as number);
      const h = (it.h as number) * sc;
      const t = ((it.t as number) ?? 30) * sc;
      const path = it.concave
        ? `M${x - t},${y - h / 2} L${x + t},${y - h / 2} Q${x},${y} ${x + t},${y + h / 2} L${x - t},${y + h / 2} Q${x},${y} ${x - t},${y - h / 2} Z`
        : `M${x},${y - h / 2} Q${x + t * 2},${y} ${x},${y + h / 2} Q${x - t * 2},${y} ${x},${y - h / 2} Z`;
      els.push(<path key={i} d={path} fill="#4fd1ff33" stroke={C.cyan} strokeWidth={3.5} opacity={o} />);
    } else if (it.k === 'mirror') {
      const x = X(it.x as number);
      const y = Y(it.y as number);
      const h = (it.h as number) * sc;
      const sag = ((it.sag as number) ?? 0) * sc;
      const hatch: React.ReactNode[] = [];
      for (let k = 0; k <= 12; k++) {
        const tt = k / 12;
        const yy = y - h / 2 + tt * h;
        const xx = x + sag * Math.pow((yy - y) / (h / 2), 2);
        hatch.push(<line key={k} x1={xx + 3} y1={yy} x2={xx + 18} y2={yy - 12} stroke={C.sub} strokeWidth={2.5} />);
      }
      els.push(
        <g key={i} opacity={o}>
          {hatch}
          <path d={`M${x + sag},${y - h / 2} Q${x - sag},${y} ${x + sag},${y + h / 2}`} fill="none" stroke="#e8ecff" strokeWidth={6} />
        </g>,
      );
    } else if (it.k === 'obj') {
      const x = X(it.x as number);
      const y0 = Y(it.y0 as number);
      const y1 = Y(it.y1 as number);
      const up = y1 < y0 ? -1 : 1;
      els.push(
        <g key={i} opacity={o}>
          <line x1={x} y1={y0} x2={x} y2={y1 - up * 14} stroke={col} strokeWidth={7} strokeDasharray={it.dash ? '10 7' : undefined} />
          <polygon points={`${x},${y1} ${x - 13},${y1 - up * 20} ${x + 13},${y1 - up * 20}`} fill={col} />
          {it.label ? <text x={x} y={up < 0 ? y1 - 18 : y1 + 44} textAnchor="middle" fontFamily={FONT} fontSize={fs(30)} fontWeight={800} fill={col}>{it.label as string}</text> : null}
        </g>,
      );
    } else if (it.k === 'poly') {
      const pts = it.pts as [number, number][];
      els.push(<polygon key={i} points={pts.map(([x, y]) => `${X(x)},${Y(y)}`).join(' ')} fill={(it.fill as string) ?? '#4fd1ff22'} stroke={(it.stroke as string) ?? C.cyan} strokeWidth={3.5} opacity={((it.op as number) ?? 1) * o} />);
    } else if (it.k === 'text') {
      els.push(<text key={i} x={X(it.x as number)} y={Y(it.y as number)} textAnchor={(it.anchor as 'start' | 'middle' | 'end') ?? 'middle'} fontFamily={FONT} fontSize={fs((it.size as number) ?? 30)} fontWeight={800} fill={(it.color as string) ?? C.text} opacity={o}>{it.t as string}</text>);
    } else if (it.k === 'dot') {
      els.push(
        <g key={i} opacity={o}>
          <circle cx={X(it.x as number)} cy={Y(it.y as number)} r={(it.r as number) ?? 7} fill={col} />
          {it.label ? <text x={X(it.x as number)} y={Y(it.y as number) + 40} textAnchor="middle" fontFamily={FONT} fontSize={fs(30)} fontWeight={800} fill={col}>{it.label as string}</text> : null}
        </g>,
      );
    } else if (it.k === 'circle') {
      els.push(<circle key={i} cx={X(it.cx as number)} cy={Y(it.cy as number)} r={(it.r as number) * sc} fill="none" stroke={(it.color as string) ?? C.cyan} strokeWidth={(it.w as number) ?? 3} strokeDasharray={it.dash ? '10 8' : undefined} opacity={((it.op as number) ?? 1) * o} />);
    } else if (it.k === 'arc') {
      const cx = X(it.cx as number);
      const cy = Y(it.cy as number);
      const r = (it.r as number) * sc;
      const a0 = ((it.a0 as number) * Math.PI) / 180;
      const a1 = ((it.a1 as number) * Math.PI) / 180;
      const large = Math.abs(a1 - a0) > Math.PI ? 1 : 0;
      const sweep = a1 > a0 ? 1 : 0;
      els.push(<path key={i} d={`M${cx + r * Math.cos(a0)},${cy + r * Math.sin(a0)} A${r},${r} 0 ${large} ${sweep} ${cx + r * Math.cos(a1)},${cy + r * Math.sin(a1)}`} fill="none" stroke={col} strokeWidth={3.5} opacity={o} />);
    }
  });
  let tag: {t: string; line: number; color?: string} | null = null;
  for (const t of tags) if (frame >= at(lineStarts, t.line)) tag = t;
  const tp = tag ? interpolate(frame - at(lineStarts, tag.line), [0, 18], [0, 1], clamp) : 0;
  const tagW = vert ? s.w : s.w * 0.78;
  return (
    <div style={{position: 'absolute', inset: 0}}>
      <Title text={scene.title} x={s.x} y={s.y - 10} w={s.w} />
      <svg width="100%" height="100%" style={{position: 'absolute', inset: 0}}>{els}</svg>
      {tag ? <Tag x={s.x + (s.w - tagW) / 2} y={by + bh + (vert ? 40 : 6)} w={tagW} p={tp} color={tag.color ?? C.accent} size={vert ? 36 : 32}>{tag.t}</Tag> : null}
    </div>
  );
};

// ---------------------------------------------------------------------------
// Wave optics: animated wavefronts through a double or single slit onto a screen, with the fringe pattern and intensity curve.
// data: {mode: 'double'|'single', white?: bool, waveLine, patternLine, markLine, labels: {s1, s2, screen, mark, slit}}
export const WaveOptics: React.FC<SceneProps> = ({scene, lineStarts}) => {
  const frame = useCurrentFrame();
  const s = useStage();
  const d = scene.data ?? {};
  const lb = (d.labels as Record<string, string>) ?? {};
  const mode = (d.mode as string) ?? 'double';
  const white = !!d.white;
  const vert = s.vertical;
  const box = vert ? {x: s.x, y: s.y + 170, w: s.w, h: s.h * 0.44} : {x: s.x, y: s.y + 125, w: s.w, h: s.h * 0.6};
  const wA = interpolate(frame - at(lineStarts, (d.waveLine as number) ?? 0), [0, 20], [0, 1], clamp);
  const pA = interpolate(frame - at(lineStarts, (d.patternLine as number) ?? 1), [0, 30], [0, 1], clamp);
  const mLine = (d.markLine as number) ?? 99;
  const mA = mLine < lineStarts.length ? interpolate(frame - at(lineStarts, mLine), [0, 20], [0, 1], clamp) : 0;
  const cy = box.y + box.h / 2;
  const barX = box.x + box.w * (vert ? 0.2 : 0.18);
  const scrX = box.x + box.w * (vert ? 0.66 : 0.64);
  const lam = vert ? 34 : 40;
  const ph = (frame * 1.6) % lam;
  const dSep = box.h * 0.2;
  const slitW = mode === 'single' ? box.h * 0.12 : 14;
  const halfH = box.h / 2;
  const beta = vert ? 40 : 48;
  const w0 = vert ? 95 : 120; // distance from centre to the first minimum (single slit)
  const sinc2 = (x: number) => (Math.abs(x) < 1e-6 ? 1 : Math.pow(Math.sin(x) / x, 2));
  const I = (y: number, f = 1) =>
    mode === 'single' ? sinc2((Math.PI * y) / (w0 * f)) : Math.pow(Math.cos((Math.PI * y) / beta), 2) * (0.35 + 0.65 * sinc2((Math.PI * y) / (box.h * 0.9)));
  const id = `wo${scene.title?.length ?? 0}`;
  const rings: React.ReactNode[] = [];
  // incoming waves (left of the barrier)
  if (mode === 'single') {
    for (let x = box.x + 10 + ph; x < barX; x += lam) rings.push(<line key={`p${x}`} x1={x} y1={cy - halfH * 0.8} x2={x} y2={cy + halfH * 0.8} stroke={C.cyan} strokeWidth={3} opacity={0.7 * wA} />);
  } else {
    const sx = box.x + 30;
    for (let r = ph; r < barX - sx; r += lam) rings.push(<circle key={`s${r}`} cx={sx} cy={cy} r={r} fill="none" stroke={C.cyan} strokeWidth={3} opacity={0.7 * wA} clipPath={`url(#${id}a)`} />);
    rings.push(<circle key="S" cx={sx} cy={cy} r={9} fill={C.accent} opacity={wA} />);
  }
  // outgoing wavelets (right of the barrier)
  const srcs = mode === 'single' ? [cy] : [cy - dSep / 2, cy + dSep / 2];
  srcs.forEach((yy, k) => {
    for (let r = ph; r < scrX - barX + 40; r += lam) {
      rings.push(<circle key={`o${k}_${r}`} cx={barX} cy={yy} r={r} fill="none" stroke={k ? C.accent : C.cyan} strokeWidth={2.5} opacity={(0.75 - 0.45 * (r / (scrX - barX))) * wA} clipPath={`url(#${id}b)`} />);
    }
  });
  // barrier
  const bars: React.ReactNode[] = [];
  const gaps = mode === 'single' ? [[cy - slitW / 2, cy + slitW / 2]] : [[cy - dSep / 2 - slitW / 2, cy - dSep / 2 + slitW / 2], [cy + dSep / 2 - slitW / 2, cy + dSep / 2 + slitW / 2]];
  let y0 = cy - halfH;
  gaps.forEach(([g0, g1], k) => {
    bars.push(<rect key={`b${k}`} x={barX - 6} y={y0} width={12} height={g0 - y0} fill="#e8ecff" />);
    y0 = g1;
  });
  bars.push(<rect key="bl" x={barX - 6} y={y0} width={12} height={cy + halfH - y0} fill="#e8ecff" />);
  // screen pattern
  const strip: React.ReactNode[] = [];
  const N = 140;
  const stripW = vert ? 34 : 42;
  for (let k = 0; k < N; k++) {
    const yy = -halfH + ((k + 0.5) * box.h) / N;
    let fill: string;
    if (white) {
      const rr = Math.round(255 * Math.sqrt(I(yy, 1.3)));
      const gg = Math.round(255 * Math.sqrt(I(yy, 1.0)));
      const bb = Math.round(255 * Math.sqrt(I(yy, 0.72)));
      fill = `rgb(${rr},${gg},${bb})`;
    } else fill = `rgba(255,204,51,${I(yy).toFixed(3)})`;
    strip.push(<rect key={k} x={scrX} y={cy + yy - box.h / N / 2} width={stripW} height={box.h / N + 0.6} fill={fill} />);
  }
  const curveW = vert ? box.w * 0.22 : box.w * 0.2;
  const cx0 = scrX + stripW + 24;
  const pts: string[] = [];
  for (let k = 0; k <= 200; k++) {
    const yy = -halfH + (k * box.h) / 200;
    pts.push(`${(cx0 + I(yy) * curveW).toFixed(1)},${(cy + yy).toFixed(1)}`);
  }
  const markW = mode === 'single' ? w0 : beta;
  const tagW = vert ? s.w : s.w * 0.8;
  const tagText = lb.mark;
  return (
    <div style={{position: 'absolute', inset: 0}}>
      <Title text={scene.title} x={s.x} y={s.y - 10} w={s.w} />
      <svg width="100%" height="100%" style={{position: 'absolute', inset: 0}}>
        <defs>
          <clipPath id={`${id}a`}><rect x={box.x} y={box.y} width={barX - box.x} height={box.h} /></clipPath>
          <clipPath id={`${id}b`}><rect x={barX} y={box.y} width={scrX - barX} height={box.h} /></clipPath>
        </defs>
        {rings}
        {bars}
        <rect x={scrX - 3} y={cy - halfH} width={stripW + 6} height={box.h} fill="#0b1026" stroke={C.sub} strokeWidth={2} />
        <g opacity={pA}>{strip}</g>
        <g opacity={pA}>
          <line x1={cx0} y1={cy - halfH} x2={cx0} y2={cy + halfH} stroke={C.sub} strokeWidth={2} />
          <polyline points={pts.join(' ')} fill="none" stroke={white ? '#ffffff' : C.accent} strokeWidth={3.5} />
        </g>
        <text x={scrX + stripW / 2} y={cy - halfH - 14} textAnchor="middle" fontFamily={FONT} fontSize={30} fontWeight={800} fill={C.sub}>{lb.screen ?? 'screen'}</text>
        {mode === 'double' ? (
          <g opacity={wA}>
            <text x={barX - 16} y={cy - dSep / 2 + 10} textAnchor="end" fontFamily={FONT} fontSize={30} fontWeight={800} fill={C.cyan}>{lb.s1 ?? 'S₁'}</text>
            <text x={barX - 16} y={cy + dSep / 2 + 10} textAnchor="end" fontFamily={FONT} fontSize={30} fontWeight={800} fill={C.accent}>{lb.s2 ?? 'S₂'}</text>
            <text x={box.x + 30} y={cy - 22} textAnchor="middle" fontFamily={FONT} fontSize={30} fontWeight={800} fill={C.accent}>S</text>
          </g>
        ) : (
          <text x={barX} y={cy - halfH - 14} textAnchor="middle" fontFamily={FONT} fontSize={30} fontWeight={800} fill={C.sub} opacity={wA}>{lb.slit ?? 'slit, width a'}</text>
        )}
        <g opacity={mA}>
          <line x1={scrX - 26} y1={cy - (mode === 'single' ? markW : 0)} x2={scrX - 26} y2={cy + markW} stroke={POS} strokeWidth={4} />
          <line x1={scrX - 40} y1={cy - (mode === 'single' ? markW : 0)} x2={scrX - 12} y2={cy - (mode === 'single' ? markW : 0)} stroke={POS} strokeWidth={4} />
          <line x1={scrX - 40} y1={cy + markW} x2={scrX - 12} y2={cy + markW} stroke={POS} strokeWidth={4} />
        </g>
      </svg>
      {tagText ? <Tag x={s.x + (s.w - tagW) / 2} y={box.y + box.h + (vert ? 40 : 14)} w={tagW} p={mA} color={POS} size={vert ? 36 : 32}>{tagText}</Tag> : null}
    </div>
  );
};

// ---------------------------------------------------------------------------
// Photoelectric effect: light (photon packets) falls on emitter C; electrons fly to collector A when emission happens.
// data: {states: [{color, n, emit, speed?, label?, tag?, tagColor?}] (one per narration line; the last one persists)}
export const Photoelectric: React.FC<SceneProps> = ({scene, lineStarts}) => {
  const frame = useCurrentFrame();
  const s = useStage();
  const d = scene.data ?? {};
  const states = (d.states as {color: string; n: number; emit: boolean; speed?: number; label?: string; tag?: string; tagColor?: string}[]) ?? [];
  let li = 0;
  for (let i = 0; i < lineStarts.length; i++) if (frame >= lineStarts[i]) li = i;
  const st = states[Math.min(li, states.length - 1)] ?? {color: C.cyan, n: 2, emit: true};
  const t0 = at(lineStarts, li);
  const lf = frame - t0;
  const vert = s.vertical;
  const tw = vert ? s.w * 0.92 : s.w * 0.66;
  const th = vert ? s.h * 0.22 : s.h * 0.36;
  const tx = s.x + (s.w - tw) / 2;
  const ty = s.y + (vert ? 340 : s.h * 0.27);
  const cX = tx + 70;
  const aX = tx + tw - 70;
  const plateH = th * 0.7;
  const pTop = ty + (th - plateH) / 2;
  const lamp = {x: tx + tw * 0.6, y: ty - (vert ? 170 : 105)};
  const els: React.ReactNode[] = [];
  const period = Math.max(6, Math.round(36 / Math.max(st.n, 0.2)));
  const flight = 34;
  const espeed = (st.speed ?? 1) * 7;
  const eTime = Math.ceil((aX - cX - 20) / espeed);
  for (let k = 0; k < 40; k++) {
    const born = Math.floor(lf / period) * period - k * period;
    if (born < 0) break;
    const age = lf - born;
    const seed = ((born * 7919) % 97) / 97;
    const hy = pTop + plateH * (0.12 + 0.76 * seed);
    if (age <= flight) {
      const p = age / flight;
      const x = lamp.x + (cX + 12 - lamp.x) * p;
      const y = lamp.y + (hy - lamp.y) * p;
      const ang = Math.atan2(hy - lamp.y, cX + 12 - lamp.x);
      const pts: string[] = [];
      for (let j = 0; j <= 16; j++) {
        const u = (j / 16 - 0.5) * 64;
        const w = Math.sin(j * 1.2 + frame * 0.6) * 10;
        pts.push(`${(x + u * Math.cos(ang) - w * Math.sin(ang)).toFixed(1)},${(y + u * Math.sin(ang) + w * Math.cos(ang)).toFixed(1)}`);
      }
      els.push(<polyline key={`ph${born}`} points={pts.join(' ')} fill="none" stroke={st.color} strokeWidth={5.5} />);
    } else if (st.emit && age - flight <= eTime) {
      const e = age - flight;
      const x = cX + 16 + espeed * e;
      els.push(
        <g key={`e${born}`}>
          <circle cx={x} cy={hy + Math.sin(e * 0.3 + seed * 6) * 4} r={15} fill={C.cyan} />
          <text x={x} y={hy + 7 + Math.sin(e * 0.3 + seed * 6) * 4} textAnchor="middle" fontFamily={FONT} fontSize={24} fontWeight={800} fill="#0b1026">−</text>
        </g>,
      );
    }
  }
  const cur = st.emit ? Math.min(1, st.n / 3) : 0;
  const needle = interpolate(lf, [0, 25], [0, 1], clamp) * cur;
  const mX = tx + tw / 2;
  const mY = ty + th + (vert ? 120 : 80);
  const ang = (-150 + 120 * needle) * (Math.PI / 180);
  const tagW = vert ? s.w : s.w * 0.78;
  const tp = interpolate(lf, [0, 18], [0, 1], clamp);
  return (
    <div style={{position: 'absolute', inset: 0}}>
      <Title text={scene.title} x={s.x} y={s.y - 10} w={s.w} />
      <svg width="100%" height="100%" style={{position: 'absolute', inset: 0}}>
        <rect x={tx} y={ty} width={tw} height={th} rx={th / 2.2} fill="#4fd1ff12" stroke={C.sub} strokeWidth={3} />
        <rect x={cX - 10} y={pTop} width={20} height={plateH} fill={POS} />
        <rect x={aX - 10} y={pTop} width={20} height={plateH} fill={NEG} />
        <text x={cX} y={pTop - 16} textAnchor="middle" fontFamily={FONT} fontSize={28} fontWeight={800} fill={POS}>C</text>
        <text x={aX} y={pTop - 16} textAnchor="middle" fontFamily={FONT} fontSize={28} fontWeight={800} fill={NEG}>A</text>
        <polyline points={`${cX},${pTop + plateH} ${cX},${mY} ${mX - 46},${mY}`} fill="none" stroke={C.sub} strokeWidth={3} />
        <polyline points={`${aX},${pTop + plateH} ${aX},${mY} ${mX + 46},${mY}`} fill="none" stroke={C.sub} strokeWidth={3} />
        <circle cx={mX} cy={mY} r={46} fill="#0b1026" stroke={C.accent} strokeWidth={4} />
        <line x1={mX} y1={mY + 14} x2={mX + 36 * Math.cos(ang)} y2={mY + 14 + 36 * Math.sin(ang)} stroke={C.accent} strokeWidth={4} />
        <text x={mX} y={mY + 36} textAnchor="middle" fontFamily={FONT} fontSize={20} fontWeight={800} fill={C.sub}>µA</text>
        <circle cx={lamp.x} cy={lamp.y} r={26} fill={st.color} opacity={0.9} />
        <text x={lamp.x + 44} y={lamp.y + 10} fontFamily={FONT} fontSize={30} fontWeight={800} fill={st.color}>{st.label ?? 'light'}</text>
        {els}
      </svg>
      {st.tag ? <Tag x={s.x + (s.w - tagW) / 2} y={mY + 70} w={tagW} p={tp} color={st.tagColor ?? C.accent} size={vert ? 36 : 32}>{st.tag}</Tag> : null}
    </div>
  );
};
