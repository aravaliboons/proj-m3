import React from 'react';
import {interpolate, spring, useCurrentFrame, useVideoConfig} from 'remotion';
import {C, FONT} from '../theme';
import {SceneProps} from '../types';
import {useStage} from '../components/stage';
import {rich} from '../components/rich';

// d- and f-block diagrams: orbital boxes, coloured ions, titration, metal lattices, oxidation-state ladder,
// oxoanion structures. All are schematic drawings.

const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;
const at = (lineStarts: number[], i: number | undefined) =>
  lineStarts[Math.min(Math.max(i ?? 0, 0), lineStarts.length - 1)] ?? 0;
// Start frame of a reveal index; an index past the last line (e.g. 99) means "never".
const when = (lineStarts: number[], i: number | undefined) =>
  i === undefined || i >= lineStarts.length ? 1e9 : at(lineStarts, i);

const Title: React.FC<{text?: string; o?: number}> = ({text, o = 1}) => {
  const s = useStage();
  if (!text) return null;
  return (
    <div style={{position: 'absolute', left: s.x, width: s.w, top: s.y - (s.vertical ? 10 : 20), textAlign: 'center', fontFamily: FONT,
      fontSize: s.vertical ? 58 : 54, fontWeight: 800, color: C.accent, opacity: o}}>
      {rich(text)}
    </div>
  );
};

// ---------------------------------------------------------------------------
// Orbital boxes. data: {rows: [{label, d, s?, dLabel?, sLabel?, note?, line?}]}
//   d = number of d electrons (0-10, filled by Hund's rule), s = electrons in the s box (box hidden if absent)
export const DBox: React.FC<SceneProps> = ({scene, lineStarts}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const s = useStage();
  const v = s.vertical;
  type Row = {label: string; d: number; s?: number; dLabel?: string; sLabel?: string; note?: string; line?: number};
  const rows = (scene.data?.rows as Row[]) ?? [];
  const titleH = scene.title ? 110 : 0;
  const B = v ? 112 : 104;
  const rowH = Math.min((s.h - titleH) / Math.max(rows.length, 1), v ? 330 : 200);
  const top = s.y + titleH + (s.h - titleH - rowH * rows.length) / 2;
  const hasS = rows.some((r) => r.s !== undefined);
  const labelW = v ? 210 : 230;
  const boxesW = B * 5 + (hasS ? B * 1.5 : 0);
  const noteW = v ? 0 : 560;
  const left = s.x + (s.w - (labelW + boxesW + noteW)) / 2;
  const arrow = (cx: number, cy: number, up: boolean, col: string, k: number) => {
    const h = B * 0.6 * k;
    const y1 = up ? cy + B * 0.3 : cy - B * 0.3;
    const y2 = up ? y1 - h : y1 + h;
    const hd = up ? 1 : -1;
    return (
      <g stroke={col} strokeWidth={7} strokeLinecap="round" opacity={k}>
        <line x1={cx} y1={y1} x2={cx} y2={y2} />
        <line x1={cx} y1={y2} x2={cx - 13} y2={y2 + 16 * hd} />
        <line x1={cx} y1={y2} x2={cx + 13} y2={y2 + 16 * hd} />
      </g>
    );
  };
  return (
    <>
      <Title text={scene.title} o={spring({frame, fps, config: {damping: 15}})} />
      <svg style={{position: 'absolute', left: 0, top: 0}} width="100%" height="100%" fontFamily={FONT}>
        {rows.map((r, ri) => {
          const t0 = when(lineStarts, r.line ?? ri);
          const p = spring({frame: frame - t0, fps, config: {damping: 15}});
          const cy = top + rowH * ri + (v ? rowH * 0.36 : rowH / 2);
          const bx = left + labelW;
          const e = (j: number) => interpolate(frame - t0 - 10 - j * 5, [0, 8], [0, 1], clamp);
          const order: [number, boolean][] = [];
          for (let i = 0; i < Math.min(r.d, 5); i++) order.push([i, true]);
          for (let i = 0; i < r.d - 5; i++) order.push([i, false]);
          const sx = bx + B * 5 + B * 0.5;
          return (
            <g key={ri} opacity={p}>
              <text x={bx - 30} y={cy + 18} fontSize={v ? 54 : 50} fontWeight={800} fill={C.text} textAnchor="end">{r.label}</text>
              {[0, 1, 2, 3, 4].map((i) => (
                <rect key={i} x={bx + i * B} y={cy - B / 2} width={B} height={B} fill="#ffffff10" stroke={C.cyan} strokeWidth={4} />
              ))}
              <text x={bx + B * 2.5} y={cy + B / 2 + 40} fontSize={30} fontWeight={700} fill={C.sub} textAnchor="middle">{r.dLabel ?? '3d'}</text>
              {order.map(([i, up], j) => (
                <g key={j}>{arrow(bx + i * B + B / 2 + (up ? -14 : 14), cy, up, up ? C.accent : '#ff9fb0', e(j))}</g>
              ))}
              {r.s !== undefined ? (
                <g>
                  <rect x={sx} y={cy - B / 2} width={B} height={B} fill="#ffffff10" stroke={C.cl} strokeWidth={4} />
                  <text x={sx + B / 2} y={cy + B / 2 + 40} fontSize={30} fontWeight={700} fill={C.sub} textAnchor="middle">{r.sLabel ?? '4s'}</text>
                  {r.s >= 1 ? arrow(sx + B / 2 - 14, cy, true, C.accent, e(r.d)) : null}
                  {r.s >= 2 ? arrow(sx + B / 2 + 14, cy, false, '#ff9fb0', e(r.d + 1)) : null}
                </g>
              ) : null}
              {r.note ? (
                <text x={v ? s.x + s.w / 2 : bx + boxesW + 40} y={v ? cy + B / 2 + 96 : cy + 14} fontSize={v ? 42 : 40} fontWeight={800}
                  fill={C.accent} textAnchor={v ? 'middle' : 'start'} opacity={e(r.d + 2)}>{r.note}</text>
              ) : null}
            </g>
          );
        })}
      </svg>
    </>
  );
};

// ---------------------------------------------------------------------------
// Coloured ions in test tubes. data: {items: [{label, color, name?, line?}]}; color "none" = colourless
export const Swatch: React.FC<SceneProps> = ({scene, lineStarts}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const s = useStage();
  const v = s.vertical;
  type Item = {label: string; color: string; name?: string; line?: number};
  const items = (scene.data?.items as Item[]) ?? [];
  const cols = Math.min(items.length, v ? 3 : 7);
  const nrows = Math.ceil(items.length / cols);
  const titleH = scene.title ? 110 : 0;
  const cw = s.w / cols;
  const ch = Math.min((s.h - titleH) / nrows, v ? 470 : 400);
  const top = s.y + titleH + (s.h - titleH - ch * nrows) / 2;
  const tw = Math.min(cw * 0.42, 90);
  const th = ch * 0.56;
  return (
    <>
      <Title text={scene.title} o={spring({frame, fps, config: {damping: 15}})} />
      <svg style={{position: 'absolute', left: 0, top: 0}} width="100%" height="100%" fontFamily={FONT}>
        {items.map((it, i) => {
          const r = Math.floor(i / cols);
          const inRow = Math.min(cols, items.length - r * cols);
          const c = i % cols;
          const cx = s.x + (s.w - inRow * cw) / 2 + cw * c + cw / 2;
          const y0 = top + ch * r + 60;
          const t0 = when(lineStarts, it.line ?? 0) + (i % cols) * 4;
          const p = spring({frame: frame - t0, fps, config: {damping: 14}});
          const fill = interpolate(frame - t0 - 6, [0, 24], [0, 1], clamp);
          const none = it.color === 'none';
          const lh = th * 0.72 * fill;
          return (
            <g key={i} opacity={p} transform={`translate(0 ${(1 - p) * 40})`}>
              <text x={cx} y={y0 - 16} fontSize={v ? 46 : 40} fontWeight={800} fill={C.text} textAnchor="middle">{it.label}</text>
              <clipPath id={`tube${i}`}>
                <path d={`M ${cx - tw / 2} ${y0} L ${cx - tw / 2} ${y0 + th - tw / 2} A ${tw / 2} ${tw / 2} 0 0 0 ${cx + tw / 2} ${y0 + th - tw / 2} L ${cx + tw / 2} ${y0} Z`} />
              </clipPath>
              <rect clipPath={`url(#tube${i})`} x={cx - tw / 2} y={y0 + th - lh} width={tw} height={lh}
                fill={none ? '#ffffff22' : it.color} />
              <path d={`M ${cx - tw / 2} ${y0} L ${cx - tw / 2} ${y0 + th - tw / 2} A ${tw / 2} ${tw / 2} 0 0 0 ${cx + tw / 2} ${y0 + th - tw / 2} L ${cx + tw / 2} ${y0}`}
                fill="none" stroke="#ffffffcc" strokeWidth={4} />
              <line x1={cx - tw / 2 - 10} y1={y0} x2={cx + tw / 2 + 10} y2={y0} stroke="#ffffffcc" strokeWidth={4} />
              {it.name ? (
                <text x={cx} y={y0 + th + 44} fontSize={v ? 38 : 32} fontWeight={700} fill={none ? C.sub : C.accent} textAnchor="middle">{it.name}</text>
              ) : null}
            </g>
          );
        })}
      </svg>
    </>
  );
};

// ---------------------------------------------------------------------------
// Titration: purple drops from a burette lose their colour in the flask until the end point turns it pink.
// data: {burette, flask, reveal?: [drops, endpoint], flaskColor?, dropColor?, endColor?}
export const Titration: React.FC<SceneProps> = ({scene, lineStarts}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const s = useStage();
  const v = s.vertical;
  const rv = (scene.data?.reveal as number[]) ?? [0, 1];
  const t1 = when(lineStarts, rv[0]);
  const t2 = when(lineStarts, rv[1]);
  const dropC = (scene.data?.dropColor as string) ?? '#8e2fd6';
  const endC = (scene.data?.endColor as string) ?? '#f08cc0';
  const baseC = (scene.data?.flaskColor as string) ?? '#c9f0d4';
  const k = v ? 1.15 : 1;
  const cx = s.x + s.w * (v ? 0.5 : 0.36);
  const by = s.y + (scene.title ? (v ? 110 : 90) : v ? 40 : 30);
  const bh = (scene.title ? 260 : 300) * k;
  const fy = by + bh + 120 * k; // flask neck top
  const fw = 330 * k, fh = 300 * k, nw = 70 * k;
  const period = 22;
  const dropping = frame > t1 && frame < t2 + 30;
  const ph = (frame - t1) % period;
  const dropY = by + bh + 30 + (ph / period) * (fy + 80 * k - (by + bh + 30));
  const lastDrop = Math.floor((frame - t1) / period) * period + t1 + period; // frame the last drop landed
  const swirl = frame > t1 ? interpolate(frame - (lastDrop - period), [0, 4, 16], [0, 0.85, 0], clamp) : 0;
  const pink = interpolate(frame - t2, [0, 30], [0, 1], clamp);
  const flaskPath = `M ${cx - nw / 2} ${fy} L ${cx - nw / 2} ${fy + 90 * k} L ${cx - fw / 2} ${fy + fh} Q ${cx - fw / 2 - 10} ${fy + fh + 30} ${cx - fw / 2 + 30} ${fy + fh + 30}
    L ${cx + fw / 2 - 30} ${fy + fh + 30} Q ${cx + fw / 2 + 10} ${fy + fh + 30} ${cx + fw / 2} ${fy + fh} L ${cx + nw / 2} ${fy + 90 * k} L ${cx + nw / 2} ${fy} Z`;
  const liquidTop = fy + fh * 0.55;
  const tx = v ? cx : s.x + s.w * 0.62;
  return (
    <>
      <Title text={scene.title} />
      <svg style={{position: 'absolute', left: 0, top: 0}} width="100%" height="100%" fontFamily={FONT}>
        {/* burette */}
        <rect x={cx - 22} y={by} width={44} height={bh} fill={dropC} opacity={0.85} />
        <rect x={cx - 22} y={by} width={44} height={bh} fill="none" stroke="#ffffffcc" strokeWidth={4} />
        <rect x={cx - 34} y={by + bh} width={68} height={18} rx={6} fill="#ffffffaa" />
        <path d={`M ${cx - 8} ${by + bh + 18} L ${cx - 4} ${by + bh + 40} L ${cx + 4} ${by + bh + 40} L ${cx + 8} ${by + bh + 18}`} fill="#ffffffaa" />
        {dropping && frame < t2 + 20 ? <circle cx={cx} cy={dropY} r={10} fill={dropC} /> : null}
        {/* flask */}
        <clipPath id="flaskClip"><path d={flaskPath} /></clipPath>
        <g clipPath="url(#flaskClip)">
          <rect x={cx - fw} y={liquidTop} width={fw * 2} height={fh} fill={baseC} opacity={0.85} />
          <rect x={cx - fw} y={liquidTop} width={fw * 2} height={fh} fill={endC} opacity={pink} />
          <ellipse cx={cx} cy={liquidTop + 30} rx={60 + 80 * swirl} ry={20 + 20 * swirl} fill={dropC} opacity={frame < t2 ? swirl : 0} />
        </g>
        <path d={flaskPath} fill="none" stroke="#ffffffcc" strokeWidth={5} />
        {/* labels */}
        <text x={v ? cx + 60 : cx + 70} y={by + 60} fontSize={v ? 40 : 38} fontWeight={800} fill={C.na}>{scene.data?.burette as string}</text>
        <text x={tx} y={v ? fy + fh + 100 * k : fy + fh / 2} fontSize={v ? 38 : 38} fontWeight={800} fill={C.text}
          textAnchor={v ? 'middle' : 'start'}>{scene.data?.flask as string}</text>
        {!v ? (
          <text x={tx} y={fy + fh / 2 + 70} fontSize={36} fontWeight={800} fill={frame >= t2 ? endC : '#ffffffaa'}>
            {frame >= t2 ? (scene.data?.endText as string) ?? 'End point: light pink stays' : (scene.data?.midText as string) ?? 'purple → disappears'}
          </text>
        ) : null}
      </svg>
    </>
  );
};

// ---------------------------------------------------------------------------
// Metal lattice. mode "substitute": some host atoms are replaced by guest atoms (alloy);
// mode "interstitial": small atoms fill the holes between host atoms.
// data: {mode, host, guest, hostColor?, guestColor?, reveal?: [host, guests]}
export const Lattice: React.FC<SceneProps> = ({scene, lineStarts}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const s = useStage();
  const v = s.vertical;
  const mode = (scene.data?.mode as string) ?? 'substitute';
  const rv = (scene.data?.reveal as number[]) ?? [0, 1];
  const hostC = (scene.data?.hostColor as string) ?? '#d9894a';
  const guestC = (scene.data?.guestColor as string) ?? '#c9ced8';
  const colsN = v ? 6 : 8, rowsN = v ? 6 : 5;
  const titleH = scene.title ? 100 : 0;
  const gridW = v ? s.w * 0.86 : s.w * 0.56;
  const step = Math.min(gridW / colsN, (s.h - titleH - 120) / rowsN);
  const R = step * 0.46;
  const gx = (v ? s.x + (s.w - step * colsN) / 2 : s.x + 40) + step / 2;
  const gy = s.y + titleH + (s.h - titleH - 120 - step * rowsN) / 2 + step / 2;
  const t0 = when(lineStarts, rv[0]);
  const t1 = when(lineStarts, rv[1]);
  const isGuest = (i: number, j: number) => (i * 7 + j * 3) % 5 === 1;
  const legendX = v ? s.x + 40 : s.x + 40 + step * colsN + 80;
  const legendY = v ? gy + step * rowsN + 10 : gy + step;
  return (
    <>
      <Title text={scene.title} o={spring({frame, fps, config: {damping: 15}})} />
      <svg style={{position: 'absolute', left: 0, top: 0}} width="100%" height="100%" fontFamily={FONT}>
        {new Array(rowsN).fill(0).map((_, j) =>
          new Array(colsN).fill(0).map((__, i) => {
            const p = spring({frame: frame - t0 - (i + j) * 2, fps, config: {damping: 14}});
            const g = mode === 'substitute' && isGuest(i, j) ? interpolate(frame - t1 - (i + j) * 3, [0, 14], [0, 1], clamp) : 0;
            const rr = R * (1 - 0.06 * g);
            return (
              <g key={`${i}-${j}`} opacity={p}>
                <circle cx={gx + i * step} cy={gy + j * step} r={rr} fill={hostC} opacity={1 - g} />
                <circle cx={gx + i * step} cy={gy + j * step} r={rr} fill={guestC} opacity={g} />
                <circle cx={gx + i * step - rr * 0.3} cy={gy + j * step - rr * 0.3} r={rr * 0.25} fill="#ffffff55" />
              </g>
            );
          }),
        )}
        {mode === 'interstitial'
          ? new Array(rowsN - 1).fill(0).map((_, j) =>
              new Array(colsN - 1).fill(0).map((__, i) => {
                if ((i + 2 * j) % 3 === 2) return null;
                const p = spring({frame: frame - t1 - (i + j) * 3, fps, config: {damping: 12}});
                return <circle key={`h${i}-${j}`} cx={gx + i * step + step / 2} cy={gy + j * step + step / 2} r={step * 0.17 * p} fill={guestC} />;
              }),
            )
          : null}
        <g fontSize={v ? 40 : 38} fontWeight={800}>
          <circle cx={legendX + 22} cy={legendY + 4} r={22} fill={hostC} opacity={spring({frame: frame - t0, fps})} />
          <text x={legendX + 60} y={legendY + 18} fill={C.text} opacity={spring({frame: frame - t0, fps})}>{scene.data?.host as string}</text>
          <circle cx={v ? legendX + s.w / 2 + 22 : legendX + 22} cy={v ? legendY + 4 : legendY + 84} r={mode === 'interstitial' ? 12 : 22} fill={guestC}
            opacity={interpolate(frame - t1, [0, 12], [0, 1], clamp)} />
          <text x={v ? legendX + s.w / 2 + 60 : legendX + 60} y={v ? legendY + 18 : legendY + 98} fill={C.text}
            opacity={interpolate(frame - t1, [0, 12], [0, 1], clamp)}>{scene.data?.guest as string}</text>
        </g>
      </svg>
    </>
  );
};

// ---------------------------------------------------------------------------
// Oxidation-state ladder. data: {steps: [{ox, species?, line?}], element?}
export const Ladder: React.FC<SceneProps> = ({scene, lineStarts}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const s = useStage();
  const v = s.vertical;
  type Step = {ox: string; species?: string; line?: number};
  const steps = (scene.data?.steps as Step[]) ?? [];
  const n = steps.length;
  const titleH = scene.title ? 110 : 0;
  const sw = (s.w * (v ? 0.98 : 0.86)) / n;
  const maxH = s.h - titleH - (v ? 170 : 150);
  const baseY = s.y + titleH + maxH + 40;
  const x0 = s.x + (s.w - sw * n) / 2;
  return (
    <>
      <Title text={scene.title} o={spring({frame, fps, config: {damping: 15}})} />
      <svg style={{position: 'absolute', left: 0, top: 0}} width="100%" height="100%" fontFamily={FONT}>
        {steps.map((st, i) => {
          const t0 = when(lineStarts, st.line ?? 0) + (i > 0 && (st.line ?? 0) === (steps[i - 1].line ?? 0) ? 8 * i : 0);
          const p = spring({frame: frame - t0, fps, config: {damping: 14}});
          const h = (maxH * 0.25 + (maxH * 0.75 * i) / Math.max(n - 1, 1)) * p;
          const x = x0 + sw * i;
          const hue = 200 - (i * 150) / Math.max(n - 1, 1);
          return (
            <g key={i} opacity={Math.min(1, p * 1.5)}>
              <rect x={x + 6} y={baseY - h} width={sw - 12} height={h} rx={12} fill={`hsl(${hue} 70% 45%)`} />
              <text x={x + sw / 2} y={baseY - h + (v ? 60 : 64)} fontSize={v ? 50 : 56} fontWeight={800} fill="#fff" textAnchor="middle">{st.ox}</text>
              {st.species ? (
                <text x={x + sw / 2} y={baseY + (v ? 56 : 58)} fontSize={v ? 32 : 36} fontWeight={800} fill={C.accent} textAnchor="middle">{st.species}</text>
              ) : null}
            </g>
          );
        })}
      </svg>
    </>
  );
};

// ---------------------------------------------------------------------------
// Oxoanion structures. data: {mode: "tetra" | "dichromate", centre, charge, note?, reveal?: [shape, note]}
export const Oxoanion: React.FC<SceneProps> = ({scene, lineStarts}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const s = useStage();
  const v = s.vertical;
  const mode = (scene.data?.mode as string) ?? 'tetra';
  const centre = (scene.data?.centre as string) ?? 'Cr';
  const charge = (scene.data?.charge as string) ?? '2−';
  const rv = (scene.data?.reveal as number[]) ?? [0, 1];
  const p = spring({frame: frame - when(lineStarts, rv[0]), fps, config: {damping: 14}});
  const pn = interpolate(frame - when(lineStarts, rv[1]), [0, 15], [0, 1], clamp);
  const k = v ? 1.05 : 1.15;
  const cy = s.y + s.h * (v ? 0.42 : 0.5);
  const atom = (x: number, y: number, label: string, big: boolean, key: string) => (
    <g key={key}>
      <circle cx={x} cy={y} r={(big ? 58 : 44) * k} fill={big ? '#3b82f6' : C.danger} stroke="#ffffffaa" strokeWidth={3} />
      <text x={x} y={y + (big ? 16 : 14) * k} fontSize={(big ? 44 : 38) * k} fontWeight={800} fill="#fff" textAnchor="middle">{label}</text>
    </g>
  );
  // one tetrahedron drawn in perspective: O up, O lower-left, O lower-right (front), O lower-back (dashed)
  const tetra = (x: number, y: number, skip: number[], key: string) => {
    const L = 150 * k;
    const pts: [number, number, boolean][] = [
      [x, y - L, false], [x - L * 0.95, y + L * 0.42, false], [x + L * 0.95, y + L * 0.42, false], [x + L * 0.15, y + L * 0.8, true],
    ];
    return (
      <g key={key}>
        {pts.map(([px, py, back], i) => (skip.includes(i) ? null : (
          <line key={i} x1={x} y1={y} x2={x + (px - x) * p} y2={y + (py - y) * p} stroke="#ffffffcc" strokeWidth={8} strokeDasharray={back ? '14 10' : undefined} />
        )))}
        {pts.map(([px, py], i) => (skip.includes(i) ? null : <g key={`o${i}`} opacity={p}>{atom(px, py, 'O', false, `o${i}`)}</g>))}
        {atom(x, y, centre, true, 'c')}
      </g>
    );
  };
  const cx = s.x + s.w / 2;
  let body: React.ReactNode;
  if (mode === 'dichromate') {
    const d = (v ? 230 : 260) * k;
    const bx = cx, byy = cy - 120 * k; // bridging oxygen
    body = (
      <g>
        <line x1={cx - d} y1={cy} x2={bx} y2={byy} stroke="#ffffffcc" strokeWidth={8} />
        <line x1={cx + d} y1={cy} x2={bx} y2={byy} stroke="#ffffffcc" strokeWidth={8} />
        {tetra(cx - d, cy, [0, 2], 'L')}
        {tetra(cx + d, cy, [0, 1], 'R')}
        <g opacity={p}>
          {atom(bx, byy, 'O', false, 'b')}
          {(() => {
            // tetrahedra lose their upper O; add one top O each so every Cr keeps four
            const L = 150 * k;
            return [
              <line key="l1" x1={cx - d} y1={cy} x2={cx - d - L * 0.2} y2={cy - L} stroke="#ffffffcc" strokeWidth={8} />,
              <line key="l2" x1={cx + d} y1={cy} x2={cx + d + L * 0.2} y2={cy - L} stroke="#ffffffcc" strokeWidth={8} />,
              atom(cx - d - L * 0.2, cy - L, 'O', false, 't1'), atom(cx + d + L * 0.2, cy - L, 'O', false, 't2'),
              atom(cx - d, cy, centre, true, 'c1'), atom(cx + d, cy, centre, true, 'c2'),
            ];
          })()}
        </g>
        <path d={`M ${bx - 70 * k} ${byy + 40 * k} Q ${bx} ${byy + 90 * k} ${bx + 70 * k} ${byy + 40 * k}`} fill="none" stroke={C.accent} strokeWidth={5} opacity={pn} />
        <text x={bx} y={byy + 140 * k} fontSize={44 * k} fontWeight={800} fill={C.accent} textAnchor="middle" opacity={pn}>126°</text>
      </g>
    );
  } else {
    body = tetra(cx, cy + 20 * k, [], 'T');
  }
  // bracket and charge
  const half = mode === 'dichromate' ? (v ? 470 : 520) * k : 260 * k;
  const ty = cy - 230 * k, by2 = cy + 230 * k;
  return (
    <>
      <Title text={scene.title} o={spring({frame, fps, config: {damping: 15}})} />
      <svg style={{position: 'absolute', left: 0, top: 0}} width="100%" height="100%" fontFamily={FONT}>
        {body}
        <g opacity={p} stroke="#ffffffaa" strokeWidth={5} fill="none">
          <path d={`M ${cx - half + 30} ${ty} L ${cx - half} ${ty} L ${cx - half} ${by2} L ${cx - half + 30} ${by2}`} />
          <path d={`M ${cx + half - 30} ${ty} L ${cx + half} ${ty} L ${cx + half} ${by2} L ${cx + half - 30} ${by2}`} />
        </g>
        <text x={cx + half + 12} y={ty + 30} fontSize={48 * k} fontWeight={800} fill={C.accent} opacity={p}>{charge}</text>
        {scene.data?.note ? (
          <text x={cx} y={by2 + 80 * k} fontSize={v ? 40 : 42} fontWeight={800} fill={C.cyan} textAnchor="middle" opacity={pn}>{scene.data.note as string}</text>
        ) : null}
      </svg>
    </>
  );
};
