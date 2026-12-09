import React from 'react';
import {interpolate, spring, useCurrentFrame, useVideoConfig} from 'remotion';
import {C, FONT} from '../theme';
import {SceneProps} from '../types';
import {useStage} from '../components/stage';
import {rich} from '../components/rich';

// Coordination-compound diagrams: complex shapes and isomers, crystal field splitting,
// valence-bond orbital boxes, metal carbonyl bonding. All are schematic drawings.

const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;
const at = (lineStarts: number[], i: number | undefined) =>
  lineStarts[Math.min(Math.max(i ?? 0, 0), lineStarts.length - 1)] ?? 0;
// An index past the last line (e.g. 99) means "never".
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

const LIG_COLOR: Record<string, string> = {
  'Cl': C.cl, 'Cl⁻': C.cl, 'NH₃': '#7aa2ff', 'H₂O': C.water, 'CN': '#c084fc', 'CN⁻': '#c084fc', 'CO': '#9ca3af',
  'F': '#a3e635', 'N': '#fb923c', 'O': C.danger, 'Br': '#d97706', 'NO₂': '#f472b6', 'ONO': '#f472b6', 'X': C.cl, 'L': '#7aa2ff',
  'H': '#e8eefc', 'OH': C.danger, 'CH₃': '#9ca3af', 'C₂H₅': '#7aa2ff', 'I': '#c084fc', 'COOH': '#f472b6', 'CHO': '#fb923c', 'CH₂OH': '#fda4af',
};
const ligColor = (l: string) => LIG_COLOR[l] ?? '#ff7a59';

// Unit positions [dx, dy, back?] for each geometry (screen perspective).
const GEO: Record<string, [number, number, boolean][]> = {
  // 0 top, 1 bottom, 2 left, 3 right, 4 front (lower-left), 5 back (upper-right)
  oct: [[0, -1, false], [0, 1, false], [-1, 0, false], [1, 0, false], [-0.5, 0.42, false], [0.5, -0.42, true]],
  // 0 top, 1 lower-left, 2 lower-right, 3 back
  tetra: [[0, -1, false], [-0.95, 0.42, false], [0.95, 0.42, false], [0.15, 0.8, true]],
  // 0 top, 1 right, 2 bottom, 3 left (flat square)
  sq: [[0, -1, false], [1, 0, false], [0, 1, false], [-1, 0, false]],
  // 0 top, 1 bottom, 2 left, 3 front-right, 4 back-right
  tbp: [[0, -1, false], [0, 1, false], [-1, 0.05, false], [0.55, 0.4, false], [0.6, -0.35, true]],
};
const EDGES: Record<string, [number, number][]> = {
  oct: [[2, 4], [4, 3], [3, 5], [5, 2], [0, 2], [0, 3], [0, 4], [0, 5], [1, 2], [1, 3], [1, 4], [1, 5]],
  tetra: [[0, 1], [0, 2], [1, 2], [0, 3], [1, 3], [2, 3]],
  sq: [[0, 1], [1, 2], [2, 3], [3, 0]],
  tbp: [[2, 3], [3, 4], [4, 2], [0, 2], [0, 3], [0, 4], [1, 2], [1, 3], [1, 4]],
};

// ---------------------------------------------------------------------------
// Complexes drawn as ball-and-stick shapes, side by side.
// data: {panels: [{geometry: oct|tetra|sq|tbp, centre, ligands: string[], chelate?: [i,j][], mirror?: bool,
//                  caption?, charge?, line?}], mirror?: bool (dashed mirror line between two panels)}
export const Complex: React.FC<SceneProps> = ({scene, lineStarts}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const s = useStage();
  const v = s.vertical;
  type Panel = {geometry: string; centre: string; ligands: string[]; chelate?: [number, number][]; mirror?: boolean;
    caption?: string; charge?: string; line?: number};
  const panels = (scene.data?.panels as Panel[]) ?? [];
  const n = Math.max(panels.length, 1);
  const titleH = scene.title ? 110 : 0;
  const stack = v && n > 1;
  const pw = stack ? s.w : s.w / n;
  const ph = stack ? (s.h - titleH) / n : s.h - titleH;
  const capH = panels.some((p) => p.caption) ? (v ? 70 : 80) : 0;
  const L = Math.min(pw * 0.3, (ph - capH) * 0.36, v ? 260 : 230);
  return (
    <>
      <Title text={scene.title} o={spring({frame, fps, config: {damping: 15}})} />
      <svg style={{position: 'absolute', left: 0, top: 0}} width="100%" height="100%" fontFamily={FONT}>
        {panels.map((pn, pi) => {
          const t0 = when(lineStarts, pn.line ?? pi);
          const p = spring({frame: frame - t0, fps, config: {damping: 15}});
          const cx = stack ? s.x + s.w / 2 : s.x + pw * pi + pw / 2;
          const cy = stack ? s.y + titleH + ph * pi + (ph - capH) / 2 : s.y + titleH + (ph - capH) / 2;
          const geo = GEO[pn.geometry] ?? GEO.oct;
          const sgn = pn.mirror ? -1 : 1;
          const pos = geo.map(([dx, dy, back]) => [cx + dx * L * sgn, cy + dy * L, back] as [number, number, boolean]);
          const r = L * (pn.geometry === 'sq' ? 0.3 : 0.27);
          const rm = L * 0.32;
          const lig = (i: number) => {
            const lab = pn.ligands[i] ?? 'L';
            const k = interpolate(frame - t0 - 8 - i * 4, [0, 10], [0, 1], clamp);
            const [x, y, back] = pos[i];
            const fs = r * (lab.length > 2 ? 0.62 : 0.8);
            return (
              <g key={`l${i}`} opacity={k * (back ? 0.85 : 1)}>
                <circle cx={x} cy={y} r={r * (back ? 0.88 : 1)} fill={ligColor(lab)} stroke="#ffffffaa" strokeWidth={3} />
                <text x={x} y={y + fs * 0.35} fontSize={fs} fontWeight={800} fill="#0b1026" textAnchor="middle">{lab}</text>
              </g>
            );
          };
          const bond = (i: number) => {
            const [x, y, back] = pos[i];
            const k = interpolate(frame - t0 - 4 - i * 4, [0, 10], [0, 1], clamp);
            return <line key={`b${i}`} x1={cx} y1={cy} x2={cx + (x - cx) * k} y2={cy + (y - cy) * k} stroke="#ffffffcc" strokeWidth={7}
              strokeDasharray={back ? '12 9' : undefined} />;
          };
          const order = geo.map((g, i) => i);
          const backs = order.filter((i) => geo[i][2] && i < pn.ligands.length);
          const fronts = order.filter((i) => !geo[i][2] && i < pn.ligands.length);
          return (
            <g key={pi} opacity={p}>
              {(EDGES[pn.geometry] ?? []).map(([a, b], i) => (
                a < pn.ligands.length && b < pn.ligands.length ? (
                  <line key={`e${i}`} x1={pos[a][0]} y1={pos[a][1]} x2={pos[b][0]} y2={pos[b][1]} stroke="#ffffff26" strokeWidth={3} />
                ) : null
              ))}
              {(pn.chelate ?? []).map(([a, b], i) => {
                const mx = (pos[a][0] + pos[b][0]) / 2, my = (pos[a][1] + pos[b][1]) / 2;
                const qx = cx + (mx - cx) * 1.75, qy = cy + (my - cy) * 1.75;
                const k = interpolate(frame - t0 - 30 - i * 6, [0, 12], [0, 1], clamp);
                return <path key={`c${i}`} d={`M ${pos[a][0]} ${pos[a][1]} Q ${qx} ${qy} ${pos[b][0]} ${pos[b][1]}`} fill="none"
                  stroke="#fb923c" strokeWidth={10} strokeLinecap="round" opacity={k} />;
              })}
              {backs.map(bond)}
              {backs.map(lig)}
              {fronts.map(bond)}
              <circle cx={cx} cy={cy} r={rm} fill="#3b82f6" stroke="#ffffffaa" strokeWidth={3} />
              <text x={cx} y={cy + rm * 0.3} fontSize={rm * 0.82} fontWeight={800} fill="#fff" textAnchor="middle">{pn.centre}</text>
              {fronts.map(lig)}
              {pn.charge ? (
                <text x={cx + L * 1.25} y={cy - L * 0.95} fontSize={v ? 44 : 42} fontWeight={800} fill={C.accent} textAnchor="middle">{pn.charge}</text>
              ) : null}
              {pn.caption ? (
                <text x={cx} y={cy + L + r + (v ? 62 : 66)} fontSize={v ? 42 : 40} fontWeight={800} fill={C.cyan} textAnchor="middle">{pn.caption}</text>
              ) : null}
            </g>
          );
        })}
        {scene.data?.mirror && n === 2 ? (
          stack ? (
            <line x1={s.x + 40} x2={s.x + s.w - 40} y1={s.y + titleH + ph} y2={s.y + titleH + ph} stroke={C.sub} strokeWidth={4} strokeDasharray="16 12"
              opacity={spring({frame: frame - when(lineStarts, panels[1]?.line ?? 1), fps})} />
          ) : (
            <g opacity={spring({frame: frame - when(lineStarts, panels[1]?.line ?? 1), fps})}>
              <line x1={s.x + pw} x2={s.x + pw} y1={s.y + titleH + 10} y2={s.y + s.h - 30} stroke={C.sub} strokeWidth={4} strokeDasharray="16 12" />
              <text x={s.x + pw} y={s.y + s.h} fontSize={34} fontWeight={700} fill={C.sub} textAnchor="middle">mirror</text>
            </g>
          )
        ) : null}
      </svg>
    </>
  );
};

// ---------------------------------------------------------------------------
// Crystal field splitting.
// data: {mode: oct|tetra, n?, spin?: high|low, reveal?: [free, split, electrons], note?}
//   or  {mode, cases: [{title, n, spin, line}]} for side-by-side electron fillings.
const fill = (n: number, low: number, high: number, spin: string): number[] => {
  const e = new Array(low + high).fill(0);
  const put = (from: number, to: number, cap: number) => {
    for (let i = from; i < to && n > 0; i++) if (e[i] < cap) { e[i]++; n--; }
  };
  if (spin === 'low') {
    put(0, low, 1); put(0, low, 2); put(low, low + high, 1); put(low, low + high, 2);
  } else {
    put(0, low + high, 1); put(0, low, 2); put(low, low + high, 2);
  }
  return e;
};

export const Split: React.FC<SceneProps> = ({scene, lineStarts}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const s = useStage();
  const v = s.vertical;
  const mode = (scene.data?.mode as string) ?? 'oct';
  const oct = mode !== 'tetra';
  type Case = {title: string; n: number; spin?: string; line?: number; note?: string};
  const cases = scene.data?.cases as Case[] | undefined;
  const rv = (scene.data?.reveal as number[]) ?? [0, 0, 1];
  const titleH = scene.title ? 110 : 0;
  const lowN = oct ? 3 : 2, highN = oct ? 2 : 3;
  const lowLab = oct ? 't₂g' : 'e', highLab = oct ? 'e_g' : 't₂';
  const dLab = oct ? 'Δo' : 'Δt';
  const W = v ? 92 : 84, G = v ? 20 : 22;
  const setW = (k: number) => k * W + (k - 1) * G;
  const arrow = (x: number, y: number, up: boolean, k: number, key: string) => {
    const h = 52, y1 = up ? y + 6 : y - h - 6 + h, y2 = up ? y - h + 6 : y + 6;
    const ya = up ? y + 8 : y - 50, yb = up ? y - 50 : y + 8;
    const hd = up ? 1 : -1;
    void y1; void y2;
    return (
      <g key={key} stroke={up ? C.accent : '#ff9fb0'} strokeWidth={6} strokeLinecap="round" opacity={k}>
        <line x1={x} y1={ya} x2={x} y2={yb} />
        <line x1={x} y1={yb} x2={x - 11} y2={yb + 14 * hd} />
        <line x1={x} y1={yb} x2={x + 11} y2={yb + 14 * hd} />
      </g>
    );
  };
  // draw one split diagram centred at cx with barycentre cy; returns svg
  const diagram = (cx: number, cy: number, D: number, e: number[] | null, k: number, ke: number, key: string, labels = true) => {
    const yHigh = oct ? cy - D * 0.6 : cy - D * 0.4;
    const yLow = oct ? cy + D * 0.4 : cy + D * 0.6;
    const lowX = cx - setW(lowN) / 2, highX = cx - setW(highN) / 2;
    const lines: React.ReactNode[] = [];
    for (let i = 0; i < lowN; i++) lines.push(<line key={`lo${i}`} x1={lowX + i * (W + G)} x2={lowX + i * (W + G) + W} y1={yLow} y2={yLow} stroke={C.cyan} strokeWidth={7} />);
    for (let i = 0; i < highN; i++) lines.push(<line key={`hi${i}`} x1={highX + i * (W + G)} x2={highX + i * (W + G) + W} y1={yHigh} y2={yHigh} stroke={C.danger} strokeWidth={7} />);
    const arrows: React.ReactNode[] = [];
    if (e) {
      let j = 0;
      e.forEach((cnt, i) => {
        const isLow = i < lowN;
        const x0 = isLow ? lowX + i * (W + G) : highX + (i - lowN) * (W + G);
        const y = isLow ? yLow : yHigh;
        for (let c = 0; c < cnt; c++) {
          const kk = interpolate(ke - j * 5, [0, 8], [0, 1], clamp);
          arrows.push(arrow(x0 + W / 2 + (cnt === 2 ? (c ? 14 : -14) : 0), y, c === 0, kk, `a${i}${c}`));
          j++;
        }
      });
    }
    const ax = cx + Math.max(setW(lowN), setW(highN)) / 2 + (v ? 40 : 50);
    return (
      <g key={key} opacity={k}>
        <line x1={cx - setW(3) / 2 - 20} x2={cx + setW(3) / 2 + 20} y1={cy} y2={cy} stroke="#ffffff55" strokeWidth={3} strokeDasharray="10 8" />
        {lines}
        {arrows}
        <g stroke={C.accent} strokeWidth={4}>
          <line x1={ax} y1={yHigh} x2={ax} y2={yLow} />
          <line x1={ax - 10} y1={yHigh + 14} x2={ax} y2={yHigh} /><line x1={ax + 10} y1={yHigh + 14} x2={ax} y2={yHigh} />
          <line x1={ax - 10} y1={yLow - 14} x2={ax} y2={yLow} /><line x1={ax + 10} y1={yLow - 14} x2={ax} y2={yLow} />
        </g>
        <text x={ax + 14} y={cy + 14} fontSize={v ? 40 : 42} fontWeight={800} fill={C.accent}>{dLab}</text>
        {labels ? (
          <>
            <text x={cx - Math.max(setW(lowN), setW(highN)) / 2 - 24} y={yLow + 14} fontSize={v ? 40 : 40} fontWeight={800} fill={C.cyan} textAnchor="end">{lowLab}</text>
            <text x={cx - Math.max(setW(lowN), setW(highN)) / 2 - 24} y={yHigh + 14} fontSize={v ? 40 : 40} fontWeight={800} fill={C.danger} textAnchor="end">
              {highLab === 'e_g' ? <>e<tspan fontSize={28} dy={8}>g</tspan></> : highLab}
            </text>
          </>
        ) : null}
      </g>
    );
  };
  let body: React.ReactNode;
  if (cases && cases.length) {
    const nC = cases.length;
    const stack = v && nC > 1;
    const pw = stack ? s.w : s.w / nC;
    const ph = stack ? (s.h - titleH) / nC : s.h - titleH;
    const D = Math.min(ph * (stack ? 0.36 : 0.4), v ? 200 : 230);
    body = cases.map((c, i) => {
      const t0 = when(lineStarts, c.line ?? i);
      const k = spring({frame: frame - t0, fps, config: {damping: 15}});
      const cx = stack ? s.x + s.w / 2 + 30 : s.x + pw * i + pw / 2 + 30;
      const top = stack ? s.y + titleH + ph * i : s.y + titleH;
      const cy = top + ph * 0.52;
      const e = fill(c.n, lowN, highN, c.spin ?? 'high');
      const unpaired = e.filter((x) => x === 1).length;
      return (
        <g key={i}>
          <text x={cx - 30} y={top + (stack ? 40 : 60)} fontSize={v ? 44 : 44} fontWeight={800} fill={C.text} textAnchor="middle" opacity={k}>{c.title}</text>
          {diagram(cx, cy, D, e, k, frame - t0 - 12, `d${i}`)}
          <text x={cx - 30} y={cy + D * 0.6 + (stack ? 70 : 90)} fontSize={v ? 40 : 40} fontWeight={800} fill={C.accent} textAnchor="middle"
            opacity={interpolate(frame - t0 - 40, [0, 12], [0, 1], clamp)}>{c.note ?? `${unpaired} unpaired`}</text>
        </g>
      );
    });
  } else {
    const kFree = spring({frame: frame - when(lineStarts, rv[0]), fps, config: {damping: 15}});
    const kSplit = spring({frame: frame - when(lineStarts, rv[1]), fps, config: {damping: 15}});
    const ke = frame - when(lineStarts, rv[2]);
    const cy = s.y + titleH + (s.h - titleH) * 0.5;
    const D = Math.min((s.h - titleH) * 0.5, v ? 340 : 330);
    const freeX = v ? s.x + s.w * 0.2 : s.x + s.w * 0.24;
    const splitX = v ? s.x + s.w * 0.62 : s.x + s.w * 0.64;
    const fw = v ? 40 : 52, fg = v ? 10 : 14;
    const fW = 5 * fw + 4 * fg;
    const e = scene.data?.n !== undefined ? fill(scene.data.n as number, lowN, highN, (scene.data?.spin as string) ?? 'high') : null;
    const yHigh = oct ? cy - D * 0.6 : cy - D * 0.4;
    const yLow = oct ? cy + D * 0.4 : cy + D * 0.6;
    body = (
      <g>
        <g opacity={kFree}>
          {[0, 1, 2, 3, 4].map((i) => (
            <line key={i} x1={freeX - fW / 2 + i * (fw + fg)} x2={freeX - fW / 2 + i * (fw + fg) + fw} y1={cy} y2={cy} stroke={C.text} strokeWidth={7} />
          ))}
          <text x={freeX} y={cy + 70} fontSize={v ? 34 : 36} fontWeight={700} fill={C.sub} textAnchor="middle">5 d orbitals</text>
          <text x={freeX} y={cy + 112} fontSize={v ? 34 : 36} fontWeight={700} fill={C.sub} textAnchor="middle">same energy</text>
        </g>
        <g opacity={kSplit} stroke="#ffffff44" strokeWidth={3} strokeDasharray="8 8">
          <line x1={freeX + fW / 2 + 10} y1={cy} x2={splitX - setW(Math.max(lowN, highN)) / 2 - 90} y2={yHigh} />
          <line x1={freeX + fW / 2 + 10} y1={cy} x2={splitX - setW(Math.max(lowN, highN)) / 2 - 90} y2={yLow} />
        </g>
        {diagram(splitX, cy, D, e, kSplit, ke, 'one')}
        <g opacity={kSplit}>
          <text x={splitX + setW(3) / 2 + (v ? 40 : 50) + 16} y={yHigh + 12} fontSize={v ? 30 : 34} fontWeight={700} fill={C.sub}>
            {oct ? '+⅗ Δo' : '+⅖ Δt'}</text>
          <text x={splitX + setW(3) / 2 + (v ? 40 : 50) + 16} y={yLow + 12} fontSize={v ? 30 : 34} fontWeight={700} fill={C.sub}>
            {oct ? '−⅖ Δo' : '−⅗ Δt'}</text>
        </g>
      </g>
    );
  }
  return (
    <>
      <Title text={scene.title} o={spring({frame, fps, config: {damping: 15}})} />
      <svg style={{position: 'absolute', left: 0, top: 0}} width="100%" height="100%" fontFamily={FONT}>
        {body}
        {scene.data?.note ? (
          <text x={s.x + s.w / 2} y={s.y + s.h - 10} fontSize={v ? 40 : 42} fontWeight={800} fill={C.cyan} textAnchor="middle"
            opacity={interpolate(frame - when(lineStarts, (scene.data?.noteLine as number) ?? lineStarts.length - 1), [0, 15], [0, 1], clamp)}>
            {scene.data.note as string}</text>
        ) : null}
      </svg>
    </>
  );
};

// ---------------------------------------------------------------------------
// Valence bond orbital boxes with hybridisation.
// data: {rows: [{label, groups: [{g: '3d', v: (0|1|2|'L')[]}], hyb?, note?, line?}]}
//   'L' = electron pair donated by a ligand (box shaded, cyan arrows). The bracket spans the L boxes.
export const Hybrid: React.FC<SceneProps> = ({scene, lineStarts}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const s = useStage();
  const v = s.vertical;
  type Group = {g: string; v: (number | string)[]};
  type Row = {label: string; groups: Group[]; hyb?: string; note?: string; line?: number};
  const rows = (scene.data?.rows as Row[]) ?? [];
  const titleH = scene.title ? 110 : 0;
  const nBoxes = Math.max(...rows.map((r) => r.groups.reduce((a, g) => a + g.v.length, 0)), 1);
  const nGaps = Math.max(...rows.map((r) => r.groups.length - 1), 0);
  const labelW = v ? 0 : 300;
  const B = Math.min(v ? 66 : 92, (s.w - labelW - 20) / (nBoxes + nGaps * 0.5));
  const gap = B * 0.5;
  const rowH = Math.min((s.h - titleH) / Math.max(rows.length, 1), v ? 420 : 330);
  const top = s.y + titleH + (s.h - titleH - rowH * rows.length) / 2;
  const totalW = nBoxes * B + nGaps * gap;
  const left = s.x + labelW + (s.w - labelW - totalW) / 2;
  const arrow = (cx: number, cy: number, up: boolean, col: string, k: number, key: string) => {
    const h = B * 0.56;
    const y1 = up ? cy + h / 2 : cy - h / 2, y2 = up ? cy - h / 2 : cy + h / 2, hd = up ? 1 : -1;
    return (
      <g key={key} stroke={col} strokeWidth={B > 70 ? 6 : 5} strokeLinecap="round" opacity={k}>
        <line x1={cx} y1={y1} x2={cx} y2={y2} />
        <line x1={cx} y1={y2} x2={cx - 10} y2={y2 + 13 * hd} />
        <line x1={cx} y1={y2} x2={cx + 10} y2={y2 + 13 * hd} />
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
          const cy = top + rowH * ri + (v ? 120 : rowH * 0.36);
          let x = left;
          const boxes: React.ReactNode[] = [];
          let lMin = 1e9, lMax = -1e9, j = 0;
          r.groups.forEach((g, gi) => {
            const gx = x;
            g.v.forEach((val, bi) => {
              const bx = x + bi * B;
              const isL = val === 'L';
              if (isL) { lMin = Math.min(lMin, bx); lMax = Math.max(lMax, bx + B); }
              const k = interpolate(frame - t0 - 10 - j * 3, [0, 8], [0, 1], clamp);
              j++;
              boxes.push(<rect key={`r${gi}-${bi}`} x={bx} y={cy - B / 2} width={B} height={B} fill={isL ? '#ffcc3333' : '#ffffff10'} stroke={C.cyan} strokeWidth={3} />);
              const cnt = isL ? 2 : (val as number);
              const col = isL ? C.cyan : C.accent;
              if (cnt >= 1) boxes.push(arrow(bx + B / 2 + (cnt === 2 ? -B * 0.15 : 0), cy, true, col, k, `u${gi}-${bi}`));
              if (cnt >= 2) boxes.push(arrow(bx + B / 2 + B * 0.15, cy, false, isL ? C.cyan : '#ff9fb0', k, `d${gi}-${bi}`));
            });
            const gw = g.v.length * B;
            boxes.push(<text key={`g${gi}`} x={gx + gw / 2} y={cy - B / 2 - 14} fontSize={v ? 30 : 32} fontWeight={700} fill={C.sub} textAnchor="middle">{g.g}</text>);
            x += gw + gap;
          });
          const kh = interpolate(frame - t0 - 10 - j * 3 - 10, [0, 12], [0, 1], clamp);
          return (
            <g key={ri} opacity={p}>
              {v ? (
                <text x={s.x + s.w / 2} y={cy - B / 2 - 64} fontSize={46} fontWeight={800} fill={C.text} textAnchor="middle">{r.label}</text>
              ) : (
                <text x={left - 30} y={cy + 16} fontSize={44} fontWeight={800} fill={C.text} textAnchor="end">{r.label}</text>
              )}
              {boxes}
              {r.hyb && lMax > lMin ? (
                <g opacity={kh}>
                  <path d={`M ${lMin} ${cy + B / 2 + 12} L ${lMin} ${cy + B / 2 + 30} L ${lMax} ${cy + B / 2 + 30} L ${lMax} ${cy + B / 2 + 12}`} fill="none" stroke={C.accent} strokeWidth={4} />
                  <text x={(lMin + lMax) / 2} y={cy + B / 2 + 74} fontSize={v ? 38 : 40} fontWeight={800} fill={C.accent} textAnchor="middle">{r.hyb}</text>
                </g>
              ) : null}
              {r.note ? (
                <text x={s.x + s.w / 2} y={cy + B / 2 + (r.hyb ? 128 : 70)} fontSize={v ? 38 : 38} fontWeight={800} fill={C.cyan} textAnchor="middle" opacity={kh}>{r.note}</text>
              ) : null}
            </g>
          );
        })}
      </svg>
    </>
  );
};

// ---------------------------------------------------------------------------
// Synergic bonding in a metal carbonyl. data: {metal?, reveal: [sigma, pi]}
export const Synergic: React.FC<SceneProps> = ({scene, lineStarts}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const s = useStage();
  const v = s.vertical;
  const rv = (scene.data?.reveal as number[]) ?? [0, 1];
  const metal = (scene.data?.metal as string) ?? 'M';
  const k0 = spring({frame, fps, config: {damping: 15}});
  const ks = interpolate(frame - when(lineStarts, rv[0]), [0, 18], [0, 1], clamp);
  const kp = interpolate(frame - when(lineStarts, rv[1]), [0, 18], [0, 1], clamp);
  const cy = s.y + s.h * 0.5;
  const sc = v ? 0.85 : 1;
  const mx = s.x + s.w * (v ? 0.2 : 0.28), cxC = mx + 300 * sc, ox = cxC + 200 * sc;
  const atom = (x: number, r: number, col: string, lab: string) => (
    <g>
      <circle cx={x} cy={cy} r={r * sc} fill={col} stroke="#ffffffaa" strokeWidth={3} />
      <text x={x} y={cy + 16 * sc} fontSize={46 * sc} fontWeight={800} fill="#fff" textAnchor="middle">{lab}</text>
    </g>
  );
  return (
    <>
      <Title text={scene.title} o={k0} />
      <svg style={{position: 'absolute', left: 0, top: 0}} width="100%" height="100%" fontFamily={FONT}>
        <g opacity={k0}>
          {[-12, 0, 12].map((d) => <line key={d} x1={cxC} x2={ox} y1={cy + d * sc} y2={cy + d * sc} stroke="#ffffffcc" strokeWidth={5} />)}
          {atom(mx, 80, '#3b82f6', metal)}
          {atom(cxC, 52, '#6b7280', 'C')}
          {atom(ox, 52, C.danger, 'O')}
        </g>
        <g opacity={ks}>
          <path d={`M ${cxC - 60 * sc} ${cy - 40 * sc} L ${mx + 90 * sc} ${cy - 40 * sc}`} stroke={C.accent} strokeWidth={8} fill="none" />
          <path d={`M ${mx + 90 * sc} ${cy - 40 * sc} l 24 -14 M ${mx + 90 * sc} ${cy - 40 * sc} l 24 14`} stroke={C.accent} strokeWidth={8} />
          <text x={(mx + cxC) / 2} y={cy - 110 * sc} fontSize={v ? 38 : 42} fontWeight={800} fill={C.accent} textAnchor="middle">σ: C lone pair → metal</text>
        </g>
        <g opacity={kp}>
          <path d={`M ${mx + 60 * sc} ${cy + 70 * sc} Q ${(mx + ox) / 2} ${cy + 230 * sc} ${ox - 40 * sc} ${cy + 60 * sc}`} stroke={C.cyan} strokeWidth={8} fill="none" />
          <path d={`M ${ox - 40 * sc} ${cy + 60 * sc} l -6 26 M ${ox - 40 * sc} ${cy + 60 * sc} l -26 10`} stroke={C.cyan} strokeWidth={8} />
          <text x={(mx + ox) / 2} y={cy + 260 * sc} fontSize={v ? 38 : 42} fontWeight={800} fill={C.cyan} textAnchor="middle">π: filled d → π* of CO</text>
        </g>
      </svg>
    </>
  );
};
