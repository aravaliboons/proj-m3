import React from 'react';
import {interpolate, spring, useCurrentFrame, useVideoConfig, Easing} from 'remotion';
import {C, FONT} from '../theme';
import {SceneProps} from '../types';
import {useStage} from '../components/stage';
import {rich} from '../components/rich';

// Organic-chemistry diagrams: SN2 / SN1 mechanisms, benzene-ring resonance structures,
// the ozone layer, storage bottles and a flask giving off gases. All are schematic drawings.

const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;
const ease = {...clamp, easing: Easing.inOut(Easing.cubic)};
const at = (lineStarts: number[], i: number | undefined) =>
  lineStarts[Math.min(Math.max(i ?? 0, 0), lineStarts.length - 1)] ?? 0;
const when = (lineStarts: number[], i: number | undefined) =>
  i === undefined || i >= lineStarts.length ? 1e9 : at(lineStarts, i);

const Title: React.FC<{text?: string}> = ({text}) => {
  const s = useStage();
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  if (!text) return null;
  return (
    <div style={{position: 'absolute', left: s.x, width: s.w, top: s.y - (s.vertical ? 10 : 20), textAlign: 'center', fontFamily: FONT,
      fontSize: s.vertical ? 58 : 54, fontWeight: 800, color: C.accent, opacity: spring({frame, fps, config: {damping: 15}})}}>
      {rich(text)}
    </div>
  );
};

const ATOM: Record<string, string> = {
  'H': '#e8eefc', 'C': '#4b5563', 'C⁺': '#4b5563', 'Cl': C.cl, 'Cl⁻': C.cl, 'Br': '#f59e0b', 'Br⁻': '#f59e0b', 'I': '#c084fc', 'I⁻': '#c084fc',
  'HO⁻': C.danger, 'HO': C.danger, 'OH': C.danger, 'Nu⁻': C.danger, 'Nu': C.danger, 'CH₃': '#9ca3af', 'C₂H₅': '#7aa2ff', 'C₆H₁₃': '#60a5fa',
  'X': C.cl, 'X⁻': C.cl,
};
const atomColor = (l: string) => ATOM[l] ?? '#ff7a59';

const Atom: React.FC<{x: number; y: number; r: number; label: string; o?: number; back?: boolean}> = ({x, y, r, label, o = 1, back}) => {
  const dark = label === 'C' || label === 'C⁺';
  const fs = r * (label.length > 3 ? 0.56 : label.length > 2 ? 0.66 : label.length > 1 ? 0.78 : 0.95);
  return (
    <g opacity={o * (back ? 0.85 : 1)}>
      <circle cx={x} cy={y} r={r * (back ? 0.88 : 1)} fill={atomColor(label)} stroke="#ffffffaa" strokeWidth={3} />
      <text x={x} y={y + fs * 0.36} fontSize={fs} fontWeight={800} fill={dark ? '#fff' : '#0b1026'} textAnchor="middle">{label}</text>
    </g>
  );
};

// Three groups on a tetrahedral carbon seen from the side. lean -1: groups point left, 0: flat, +1: point right.
const ANG = [-90, 30, 150].map((a) => (a * Math.PI) / 180);
const groupPos = (cx: number, cy: number, L: number, lean: number) =>
  ANG.map((a) => {
    const y = Math.sin(a), z = Math.cos(a);
    return {x: cx + lean * 0.42 * L + z * 0.44 * L, y: cy + y * 0.92 * L, back: z < -0.1};
  });

const Carbon: React.FC<{cx: number; cy: number; L: number; lean: number; groups: string[]; centre: string; o?: number}> = (
  {cx, cy, L, lean, groups, centre, o = 1},
) => {
  const pos = groupPos(cx, cy, L, lean);
  const r = L * 0.3;
  const order = [0, 1, 2].sort((a, b) => Number(pos[b].back) - Number(pos[a].back));
  return (
    <g opacity={o}>
      {order.map((i) => (
        <line key={`b${i}`} x1={cx} y1={cy} x2={pos[i].x} y2={pos[i].y} stroke="#ffffffcc" strokeWidth={7}
          strokeDasharray={pos[i].back ? '12 9' : undefined} />
      ))}
      {order.filter((i) => pos[i].back).map((i) => <Atom key={`g${i}`} x={pos[i].x} y={pos[i].y} r={r} label={groups[i] ?? 'H'} back />)}
      <Atom x={cx} y={cy} r={L * 0.36} label={centre} />
      {order.filter((i) => !pos[i].back).map((i) => <Atom key={`g${i}`} x={pos[i].x} y={pos[i].y} r={r} label={groups[i] ?? 'H'} />)}
    </g>
  );
};

const Bond: React.FC<{x1: number; y1: number; x2: number; y2: number; dashed?: boolean; o?: number}> = ({x1, y1, x2, y2, dashed, o = 1}) => (
  <line x1={x1} y1={y1} x2={x2} y2={y2} stroke="#ffffffcc" strokeWidth={7} strokeDasharray={dashed ? '10 10' : undefined} opacity={o} />
);

// ---------------------------------------------------------------------------
// SN2: nucleophile attacks from the back, one step, umbrella-like inversion.
// data: {nu: 'HO⁻', nuBound?: 'HO', lg: 'Cl', lgIon?: 'Cl⁻', groups: [g0,g1,g2], centre?: 'C',
//        reveal?: [approach, transition state, product], labels?: [3 strings]}
export const Sn2: React.FC<SceneProps> = ({scene, lineStarts}) => {
  const frame = useCurrentFrame();
  const s = useStage();
  const v = s.vertical;
  const d = scene.data ?? {};
  const rv = (d.reveal as number[]) ?? [0, 1, 2];
  const groups = (d.groups as string[]) ?? ['H', 'H', 'H'];
  const nu = (d.nu as string) ?? 'HO⁻';
  const lg = (d.lg as string) ?? 'Cl';
  const labels = (d.labels as string[]) ?? ['Attack from the back', 'Transition state: C bonded to 5', 'Inverted, like an umbrella'];
  const ramp = (i: number) => interpolate(frame - when(lineStarts, rv[i]) - 6, [0, 40], [0, 1], ease);
  const u = ramp(0) + ramp(1) + ramp(2);
  const titleH = scene.title ? 110 : 0;
  const cx = s.x + s.w / 2;
  const cy = s.y + titleH + (s.h - titleH) * 0.44;
  const L = Math.min(s.w / (v ? 6.4 : 8.5), (s.h - titleH) * 0.3, 200);
  const seg = (a: number, b: number, c: number, dd: number) =>
    u < 1 ? a + (b - a) * u : u < 2 ? b + (c - b) * (u - 1) : c + (dd - c) * (u - 2);
  const nuX = cx - L * seg(v ? 2.6 : 3.3, 2.1, 1.45, 1.05);
  const lgX = cx + L * seg(1.05, 1.05, 1.45, v ? 2.6 : 3.3);
  const lean = seg(-1, -1, 0, 1);
  const r = L * 0.3;
  const appear = interpolate(frame - when(lineStarts, rv[0]) + 30, [0, 15], [0, 1], clamp);
  const tsO = interpolate(u, [1.3, 1.6, 2.2, 2.5], [0, 1, 1, 0], clamp);
  const nuLab = u > 2.5 ? ((d.nuBound as string) ?? nu.replace('⁻', '')) : nu;
  const lgLab = u > 2.5 ? ((d.lgIon as string) ?? `${lg}⁻`) : lg;
  const label = u < 1.2 ? labels[0] : u < 2.4 ? labels[1] : labels[2];
  const arrowO = interpolate(u, [0.1, 0.4, 0.9, 1.1], [0, 1, 1, 0], clamp);
  return (
    <>
      <Title text={scene.title} />
      <svg style={{position: 'absolute', left: 0, top: 0}} width="100%" height="100%" fontFamily={FONT} opacity={appear}>
        {u > 1 ? <Bond x1={nuX + r} y1={cy} x2={cx} y2={cy} dashed={u < 2.6} /> : null}
        {u < 2.6 ? <Bond x1={cx} y1={cy} x2={lgX - r} y2={cy} dashed={u > 1} o={u < 2 ? 1 : 1 - (u - 2) / 0.6} /> : null}
        <Carbon cx={cx} cy={cy} L={L} lean={lean} groups={groups} centre={(d.centre as string) ?? 'C'} />
        <Atom x={nuX} y={cy} r={r * 1.12} label={nuLab} />
        <Atom x={lgX} y={cy} r={r * 1.12} label={lgLab} />
        <path d={`M ${nuX + r * 1.2} ${cy - r * 1.1} Q ${(nuX + cx) / 2} ${cy - L * 0.9} ${cx - L * 0.42} ${cy - r * 0.9}`} fill="none"
          stroke={C.accent} strokeWidth={6} opacity={arrowO} markerEnd="url(#sn2a)" />
        <g opacity={tsO} stroke={C.sub} strokeWidth={5} fill="none">
          <path d={`M ${nuX - r * 1.6} ${cy - L * 1.25} h -18 v ${L * 2.5} h 18`} />
          <path d={`M ${lgX + r * 1.6} ${cy - L * 1.25} h 18 v ${L * 2.5} h -18`} />
          <text x={lgX + r * 1.6 + 30} y={cy - L * 1.1} fontSize={v ? 46 : 44} fontWeight={800} fill={C.sub} stroke="none">‡</text>
        </g>
        <text x={cx} y={cy + L * 1.55} fontSize={v ? 44 : 42} fontWeight={800} fill={C.cyan} textAnchor="middle">{label}</text>
        <defs>
          <marker id="sn2a" markerWidth="8" markerHeight="8" refX="4" refY="4" orient="auto"><path d="M0,0 L8,4 L0,8 z" fill={C.accent} /></marker>
        </defs>
      </svg>
    </>
  );
};

// ---------------------------------------------------------------------------
// SN1: slow ionisation to a flat carbocation, then attack from either face -> 50:50 (racemic).
// data: {lg: 'Br', lgIon?, groups: [3], nu: 'HO⁻', nuBound?: 'OH', reveal?: [substrate, ionise, attack, products],
//        labels?: [4 strings], productNote?: string}
export const Sn1: React.FC<SceneProps> = ({scene, lineStarts}) => {
  const frame = useCurrentFrame();
  const s = useStage();
  const v = s.vertical;
  const d = scene.data ?? {};
  const rv = (d.reveal as number[]) ?? [0, 1, 2, 3];
  const groups = (d.groups as string[]) ?? ['CH₃', 'CH₃', 'CH₃'];
  const lg = (d.lg as string) ?? 'Br';
  const nu = (d.nu as string) ?? 'HO⁻';
  const nuB = (d.nuBound as string) ?? nu.replace('⁻', '');
  const labels = (d.labels as string[]) ?? ['Substrate', 'Step I (slow): carbocation forms', 'Step II (fast): attack from either side', '50 : 50 mixture'];
  const ramp = (i: number) => interpolate(frame - when(lineStarts, rv[i]) - 6, [0, 40], [0, 1], ease);
  const p1 = ramp(1), p2 = ramp(2), p3 = ramp(3);
  const titleH = scene.title ? 110 : 0;
  const cx = s.x + s.w / 2;
  const cy = s.y + titleH + (s.h - titleH) * 0.42;
  const L = Math.min(s.w / (v ? 8.2 : 9.5), (s.h - titleH) * 0.26, 170);
  const r = L * 0.3;
  const appear = interpolate(frame - when(lineStarts, rv[0]) + 30, [0, 15], [0, 1], clamp);
  const lgX = cx + L * (1.05 + p1 * (v ? 2.0 : 3.2));
  const lean = -1 + p1;
  const mainO = 1 - p3;
  const atk = p2 * (1 - p3);
  const nuL = cx - L * (2.6 - 0.6 * p2), nuR = cx + L * (2.6 - 0.6 * p2);
  const off = v ? s.w * 0.25 : s.w * 0.24;
  const pyA = cy;
  const label = p3 > 0.5 ? labels[3] : p2 > 0.5 ? labels[2] : p1 > 0.5 ? labels[1] : labels[0];
  const prod = (dx: number, nuLeft: boolean, tag: string) => {
    const x = cx + dx;
    const nx = nuLeft ? x - L * 1.05 : x + L * 1.05;
    return (
      <g opacity={p3}>
        <Bond x1={x} y1={pyA} x2={nx} y2={pyA} />
        <Carbon cx={x} cy={pyA} L={L} lean={nuLeft ? 1 : -1} groups={groups} centre="C" />
        <Atom x={nx} y={pyA} r={r * 1.12} label={nuB} />
        <text x={x} y={pyA + L * 1.45} fontSize={v ? 40 : 40} fontWeight={800} fill={C.accent} textAnchor="middle">{tag}</text>
      </g>
    );
  };
  return (
    <>
      <Title text={scene.title} />
      <svg style={{position: 'absolute', left: 0, top: 0}} width="100%" height="100%" fontFamily={FONT} opacity={appear}>
        <g opacity={mainO}>
          <Bond x1={cx} y1={cy} x2={lgX - r} y2={cy} dashed={p1 > 0.1} o={1 - p1} />
          <Carbon cx={cx} cy={cy} L={L} lean={lean} groups={groups} centre={p1 > 0.5 ? 'C⁺' : 'C'} />
          <Atom x={lgX} y={cy} r={r * 1.12} label={p1 > 0.5 ? ((d.lgIon as string) ?? `${lg}⁻`) : lg} />
          {p1 > 0.6 ? (
            <ellipse cx={cx} cy={cy} rx={L * 0.42} ry={L * 1.25} fill="none" stroke={C.sub} strokeWidth={3} strokeDasharray="8 8" opacity={(p1 - 0.6) / 0.4} />
          ) : null}
          <g opacity={atk}>
            <Atom x={nuL} y={cy} r={r * 1.12} label={nu} />
            <Atom x={nuR} y={cy - L * 0.0} r={r * 1.12} label={nu} />
            <line x1={nuL + r * 1.3} y1={cy} x2={cx - L * 0.55} y2={cy} stroke={C.accent} strokeWidth={6} markerEnd="url(#sn1a)" />
            <line x1={nuR - r * 1.3} y1={cy} x2={cx + L * 0.55} y2={cy} stroke={C.accent} strokeWidth={6} markerEnd="url(#sn1a)" />
          </g>
        </g>
        {prod(-off, true, (d.tagA as string) ?? 'A')}
        {prod(off, false, (d.tagB as string) ?? 'B')}
        <text x={cx} y={pyA + 18} fontSize={v ? 64 : 70} fontWeight={800} fill={C.text} textAnchor="middle" opacity={p3}>+</text>
        <text x={cx} y={cy + L * (p3 > 0.5 ? 2.25 : 1.75)} fontSize={v ? 44 : 42} fontWeight={800} fill={C.cyan} textAnchor="middle">{label}</text>
        <defs>
          <marker id="sn1a" markerWidth="8" markerHeight="8" refX="4" refY="4" orient="auto"><path d="M0,0 L8,4 L0,8 z" fill={C.accent} /></marker>
        </defs>
      </svg>
    </>
  );
};

// ---------------------------------------------------------------------------
// Benzene ring(s) with a substituent on top; resonance structures side by side.
// Vertices: 0 top (substituent), 1 upper-right, 2 lower-right, 3 bottom, 4 lower-left, 5 upper-left.
// Edge i joins vertex i and i+1.
// data: {sub: 'Cl', structures: [{d: number[], subDouble?: bool, neg?: number[], hi?: number[], caption?, line?}],
//        arrows?: bool (⟷ between), note?, noteLine?}
export const Ring: React.FC<SceneProps> = ({scene, lineStarts}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const s = useStage();
  const v = s.vertical;
  const d = scene.data ?? {};
  type St = {d: number[]; subDouble?: boolean; neg?: number[]; hi?: number[]; caption?: string; line?: number;
    sub?: string; subNeg?: boolean; subPlus?: boolean; pairs?: number; plus?: boolean; groups?: {v: number; text: string; line?: number}[]};
  const sts = (d.structures as St[]) ?? [];
  const sub0 = (d.sub as string) ?? 'Cl';
  const subColor = (d.subColor as string) ?? C.cl;
  const n = Math.max(sts.length, 1);
  const titleH = scene.title ? 110 : 0;
  const noteH = d.note ? 80 : 0;
  const cols = v ? Math.min(n, 2) : n;
  const rows = Math.ceil(n / cols);
  const cw = s.w / cols;
  const ch = (s.h - titleH - noteH) / rows;
  const R = Math.min(cw * (n > 3 ? 0.27 : 0.22), ch * 0.24, 150);
  const arrows = d.arrows !== false;
  return (
    <>
      <Title text={scene.title} />
      <svg style={{position: 'absolute', left: 0, top: 0}} width="100%" height="100%" fontFamily={FONT}>
        {sts.map((st, k) => {
          const row = Math.floor(k / cols), col = k % cols;
          const inRow = Math.min(cols, n - row * cols);
          const cx = s.x + (s.w - inRow * cw) / 2 + cw * col + cw / 2;
          const cy = s.y + titleH + ch * row + ch * 0.56;
          const t0 = when(lineStarts, st.line ?? k);
          const o = spring({frame: frame - t0, fps, config: {damping: 15}});
          const P = [0, 1, 2, 3, 4, 5].map((i) => {
            const a = ((-90 + 60 * i) * Math.PI) / 180;
            return [cx + R * Math.cos(a), cy + R * Math.sin(a)];
          });
          const sx = cx, sy = cy - R * 1.95;
          const fs = R * 0.42;
          const sub = st.sub ?? sub0;
          const wide = sub.length > 1 && !'⁻⁺'.includes(sub[1]);
          const chX = wide ? sx + fs * (0.42 + 0.68 * sub.length) : sx + fs * 1.5;
          const pairPos = (st.subDouble ? ['top', 'r'] : wide ? ['top', 'l', 'r'] : ['top', 'l', 'r']) as string[];
          const dots = (x: number, y: number, key: string) => (
            <g key={key} fill={C.text}><circle cx={x - 7} cy={y} r={4.5} /><circle cx={x + 7} cy={y} r={4.5} /></g>
          );
          return (
            <g key={k} opacity={o}>
              {(st.hi ?? []).map((i) => <circle key={`h${i}`} cx={P[i][0]} cy={P[i][1]} r={R * 0.26} fill={C.accent} opacity={0.35} />)}
              {[0, 1, 2, 3, 4, 5].map((i) => {
                const [x1, y1] = P[i], [x2, y2] = P[(i + 1) % 6];
                const dbl = st.d.includes(i);
                const ix1 = cx + (x1 - cx) * 0.78, iy1 = cy + (y1 - cy) * 0.78, ix2 = cx + (x2 - cx) * 0.78, iy2 = cy + (y2 - cy) * 0.78;
                const mx = (ix1 + ix2) / 2, my = (iy1 + iy2) / 2;
                return (
                  <g key={i} stroke={C.text} strokeWidth={6} strokeLinecap="round">
                    <line x1={x1} y1={y1} x2={x2} y2={y2} />
                    {dbl ? <line x1={mx + (ix1 - mx) * 0.8} y1={my + (iy1 - my) * 0.8} x2={mx + (ix2 - mx) * 0.8} y2={my + (iy2 - my) * 0.8} /> : null}
                  </g>
                );
              })}
              <line x1={P[0][0]} y1={P[0][1]} x2={sx} y2={sy + fs * 0.75} stroke={C.text} strokeWidth={6} />
              {st.subDouble ? <line x1={P[0][0] + 13} y1={P[0][1] - 6} x2={sx + 13} y2={sy + fs * 0.8} stroke={C.text} strokeWidth={6} /> : null}
              <text x={wide ? sx - fs * 0.42 : sx} y={sy + fs * 0.35} fontSize={fs * 1.15} fontWeight={800} fill={subColor}
                textAnchor={wide ? 'start' : 'middle'}>{sub}</text>
              {pairPos.slice(0, st.pairs ?? (st.subDouble ? 2 : 3)).map((pp) =>
                pp === 'top' ? dots(sx, sy - fs * 0.85, 'top')
                  : <g key={pp} transform={`rotate(90 ${sx + (pp === 'l' ? -fs : fs)} ${sy})`}>{dots(sx + (pp === 'l' ? -fs : fs), sy, pp)}</g>)}
              {(st.groups ?? []).map((g, gi) => {
                const go = interpolate(frame - when(lineStarts, g.line ?? st.line ?? k) - 8, [0, 15], [0, 1], clamp);
                const [vx, vy] = P[g.v];
                const ux = (vx - cx) / R, uy = (vy - cy) / R;
                const ex = vx + ux * R * 0.55, ey = vy + uy * R * 0.55;
                const tx = vx + ux * R * 0.62 + ux * fs * 0.25 * g.text.length, ty = vy + uy * R * 0.95;
                return (
                  <g key={`g${gi}`} opacity={go}>
                    <line x1={vx} y1={vy} x2={ex} y2={ey} stroke={C.text} strokeWidth={6} />
                    <text x={tx} y={ty + fs * 0.35} fontSize={fs * 0.95} fontWeight={800} fill={C.accent} textAnchor="middle">{g.text}</text>
                  </g>
                );
              })}
              {st.subNeg ? (
                <text x={chX} y={sy - fs * 0.5} fontSize={fs * 0.95} fontWeight={800} fill={C.danger} textAnchor="middle">⊖</text>
              ) : null}
              {(st.plus ?? (st.subDouble || st.subPlus)) ? (
                <text x={chX} y={sy - fs * 0.5} fontSize={fs * 0.9} fontWeight={800} fill={C.accent} textAnchor="middle">+</text>
              ) : null}
              {(st.neg ?? []).map((i) => {
                const x = cx + (P[i][0] - cx) * 1.32, y = cy + (P[i][1] - cy) * 1.32;
                return <text key={`n${i}`} x={x} y={y + fs * 0.35} fontSize={fs * 1.05} fontWeight={800} fill={C.danger} textAnchor="middle">⊖</text>;
              })}
              {st.caption ? (
                <text x={cx} y={cy + R * ((st.groups ?? []).some((g) => g.v === 3) ? 2.7 : 2.05)} fontSize={v ? 38 : 36} fontWeight={800} fill={C.cyan} textAnchor="middle">{st.caption}</text>
              ) : null}
              {arrows && k > 0 && col > 0 ? (
                <text x={cx - cw / 2} y={cy + 14} fontSize={v ? 54 : 50} fontWeight={800} fill={C.sub} textAnchor="middle">{(d.arrowSym as string) ?? '⟷'}</text>
              ) : null}
            </g>
          );
        })}
      </svg>
      {d.note ? (
        <div style={{position: 'absolute', left: s.x, width: s.w, top: s.y + s.h - noteH + 10, textAlign: 'center', fontFamily: FONT,
          fontSize: v ? 42 : 40, fontWeight: 800, color: C.accent,
          opacity: interpolate(frame - when(lineStarts, (d.noteLine as number) ?? lineStarts.length - 1), [0, 15], [0, 1], clamp)}}>
          {rich(d.note as string)}
        </div>
      ) : null}
    </>
  );
};

// ---------------------------------------------------------------------------
// Ozone layer: freon molecules rise to the stratosphere, the ozone layer thins, more UV gets through.
// data: {reveal?: [rise, thin, uv], molecule?: 'CFC', radical?: 'Cl•', uvNote?: string}
export const Ozone: React.FC<SceneProps> = ({scene, lineStarts}) => {
  const frame = useCurrentFrame();
  const s = useStage();
  const v = s.vertical;
  const d = scene.data ?? {};
  const rv = (d.reveal as number[]) ?? [0, 1, 2];
  const ramp = (i: number, len = 60) => interpolate(frame - when(lineStarts, rv[i]), [0, len], [0, 1], clamp);
  const rise = ramp(0, 90), thin = ramp(1, 70), uv = ramp(2, 40);
  const titleH = scene.title ? 110 : 0;
  const top = s.y + titleH, bot = s.y + s.h - 20;
  const H = bot - top;
  const ground = bot - H * 0.1;
  const bandY = top + H * 0.26, bandH = H * 0.12;
  const fs = v ? 34 : 34;
  const mol = (d.molecule as string) ?? 'CFC';
  const rad = (d.radical as string) ?? 'Cl•';
  const N = v ? 5 : 7;
  const holeX = s.x + s.w / 2, holeW = s.w * 0.32 * thin;
  return (
    <>
      <Title text={scene.title} />
      <svg style={{position: 'absolute', left: 0, top: 0}} width="100%" height="100%" fontFamily={FONT}>
        <rect x={s.x} y={ground} width={s.w} height={bot - ground} rx={14} fill="#166534" />
        <text x={s.x + 20} y={ground + (bot - ground) * 0.68} fontSize={fs} fontWeight={800} fill="#bbf7d0">Earth</text>
        <text x={s.x + 10} y={bandY - 16} fontSize={fs * 0.9} fontWeight={700} fill={C.sub}>Stratosphere</text>
        {/* ozone band made of O₃ blobs; the middle ones fade as the layer thins */}
        {Array.from({length: v ? 9 : 16}).map((_, i, arr) => {
          const x = s.x + (s.w / arr.length) * (i + 0.5);
          const inHole = Math.abs(x - holeX) < holeW / 2 + 1;
          return (
            <g key={i} opacity={inHole ? 0.12 : 1}>
              <ellipse cx={x} cy={bandY + bandH / 2} rx={s.w / arr.length / 2 - 4} ry={bandH / 2} fill="#38bdf8" opacity={0.55} />
              <text x={x} y={bandY + bandH / 2 + 11} fontSize={fs * 0.85} fontWeight={800} fill="#0b1026" textAnchor="middle">O₃</text>
            </g>
          );
        })}
        <text x={s.x + s.w - 10} y={bandY - 16} fontSize={fs * 0.9} fontWeight={800} fill="#38bdf8" textAnchor="end">Ozone layer</text>
        {/* UV rays */}
        {Array.from({length: v ? 4 : 6}).map((_, i, arr) => {
          const x = s.x + s.w * (0.15 + (0.7 * i) / (arr.length - 1));
          const through = Math.abs(x - holeX) < holeW / 2;
          const y2 = through ? top + (ground - top) * (0.0 + uv) * 0.98 + (bandY - top) * (1 - uv) : bandY;
          return (
            <line key={i} x1={x} y1={top} x2={x} y2={Math.max(y2, bandY)} stroke="#c084fc" strokeWidth={6} strokeDasharray="14 8"
              markerEnd="url(#uvA)" />
          );
        })}
        <text x={s.x + 10} y={top + 6} fontSize={fs} fontWeight={800} fill="#c084fc">UV</text>
        {/* freon molecules rising */}
        {Array.from({length: N}).map((_, i) => {
          const x0 = s.x + s.w * (0.12 + (0.76 * i) / (N - 1));
          const delay = i * 0.08;
          const k = Math.min(1, Math.max(0, (rise - delay) / (1 - delay * 0.9)));
          const y = ground - 40 - k * (ground - 40 - (bandY + bandH + 40));
          const wob = Math.sin((frame + i * 20) / 12) * 10;
          const toward = thin;
          const xx = x0 + (holeX + (i - (N - 1) / 2) * 30 - x0) * toward * 0.7 + wob;
          return (
            <g key={i} opacity={rise > delay ? 1 : 0}>
              <circle cx={xx} cy={y} r={v ? 34 : 32} fill="#9ca3af" stroke="#fff" strokeWidth={2} />
              <text x={xx} y={y + 10} fontSize={fs * 0.72} fontWeight={800} fill="#0b1026" textAnchor="middle">{thin > 0.4 ? rad : mol}</text>
            </g>
          );
        })}
        {d.uvNote ? (
          <text x={holeX} y={ground - 70} fontSize={fs} fontWeight={800} fill={C.accent} textAnchor="middle" opacity={uv}>{d.uvNote as string}</text>
        ) : null}
        <defs>
          <marker id="uvA" markerWidth="6" markerHeight="6" refX="3" refY="3" orient="auto"><path d="M0,0 L6,3 L0,6 z" fill="#c084fc" /></marker>
        </defs>
      </svg>
    </>
  );
};

// ---------------------------------------------------------------------------
// Storage bottles side by side. data: {bottles: [{kind: 'clear'|'dark', fill: 0..1, sun?: bool, gas?: string,
//   label?: string, caption?: string, good?: bool, line?}]}
export const Bottles: React.FC<SceneProps> = ({scene, lineStarts}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const s = useStage();
  const v = s.vertical;
  type B = {kind?: string; fill?: number; sun?: boolean; gas?: string; label?: string; caption?: string; good?: boolean; line?: number};
  const bs = (scene.data?.bottles as B[]) ?? [];
  const n = Math.max(bs.length, 1);
  const titleH = scene.title ? 110 : 0;
  const cw = s.w / n;
  const bh = Math.min((s.h - titleH) * 0.62, 460);
  const bw = Math.min(cw * 0.42, bh * 0.5);
  return (
    <>
      <Title text={scene.title} />
      <svg style={{position: 'absolute', left: 0, top: 0}} width="100%" height="100%" fontFamily={FONT}>
        {bs.map((b, i) => {
          const t0 = when(lineStarts, b.line ?? i);
          const o = spring({frame: frame - t0, fps, config: {damping: 15}});
          const cx = s.x + cw * i + cw / 2;
          const by = s.y + titleH + (s.h - titleH) * 0.2;
          const neckW = bw * 0.38, neckH = bh * 0.16;
          const bodyTop = by + neckH + bw * 0.25;
          const bodyBot = by + bh;
          const dark = b.kind === 'dark';
          const fillY = bodyBot - (bodyBot - bodyTop) * (b.fill ?? 0.5);
          const path = `M ${cx - neckW / 2} ${by} L ${cx - neckW / 2} ${by + neckH} Q ${cx - bw / 2} ${by + neckH + 10} ${cx - bw / 2} ${bodyTop}
            L ${cx - bw / 2} ${bodyBot - 20} Q ${cx - bw / 2} ${bodyBot} ${cx - bw / 2 + 20} ${bodyBot} L ${cx + bw / 2 - 20} ${bodyBot}
            Q ${cx + bw / 2} ${bodyBot} ${cx + bw / 2} ${bodyBot - 20} L ${cx + bw / 2} ${bodyTop} Q ${cx + bw / 2} ${by + neckH + 10} ${cx + neckW / 2} ${by + neckH}
            L ${cx + neckW / 2} ${by} Z`;
          const clipId = `bc${i}`;
          const gasK = interpolate(frame - t0 - 25, [0, 60], [0, 1], clamp);
          return (
            <g key={i} opacity={o}>
              {b.sun ? (
                <g>
                  <circle cx={cx + bw * 0.95} cy={by - 10} r={44} fill="#facc15" />
                  {Array.from({length: 8}).map((_, k) => {
                    const a = (k * Math.PI) / 4 + frame / 60;
                    return <line key={k} x1={cx + bw * 0.95 + 56 * Math.cos(a)} y1={by - 10 + 56 * Math.sin(a)} x2={cx + bw * 0.95 + 76 * Math.cos(a)}
                      y2={by - 10 + 76 * Math.sin(a)} stroke="#facc15" strokeWidth={6} strokeLinecap="round" />;
                  })}
                </g>
              ) : null}
              <defs><clipPath id={clipId}><path d={path} /></clipPath></defs>
              <path d={path} fill={dark ? '#5b3412' : '#ffffff14'} />
              <rect x={cx - bw} y={fillY} width={bw * 2} height={bodyBot - fillY + 5} fill={dark ? '#7c4a1c' : '#e0f2fe'} opacity={dark ? 0.9 : 0.55}
                clipPath={`url(#${clipId})`} />
              {b.gas ? Array.from({length: 4}).map((_, k) => {
                const gx = cx - bw * 0.25 + (k % 2) * bw * 0.5, gy = bodyTop + 30 + Math.floor(k / 2) * 44 + Math.sin((frame + k * 15) / 10) * 6;
                return (
                  <text key={k} x={gx} y={gy} fontSize={v ? 28 : 26} fontWeight={800} fill={C.danger} textAnchor="middle"
                    opacity={interpolate(gasK, [k * 0.2, k * 0.2 + 0.2], [0, 1], clamp)}>{b.gas}</text>
                );
              }) : null}
              <path d={path} fill="none" stroke="#ffffffcc" strokeWidth={5} />
              <rect x={cx - neckW / 2 - 8} y={by - 34} width={neckW + 16} height={36} rx={6} fill={dark ? '#1f2937' : '#94a3b8'} opacity={dark || !b.gas ? 1 : 0} />
              {b.label ? (
                <text x={cx} y={(bodyTop + bodyBot) / 2 + 80} fontSize={v ? 40 : 38} fontWeight={800} fill={dark ? '#fde68a' : C.text} textAnchor="middle">{b.label}</text>
              ) : null}
              {b.caption ? (
                <text x={cx} y={bodyBot + (v ? 66 : 62)} fontSize={v ? 40 : 38} fontWeight={800} fill={b.good ? C.cl : C.danger} textAnchor="middle">{b.caption}</text>
              ) : null}
            </g>
          );
        })}
      </svg>
    </>
  );
};

// ---------------------------------------------------------------------------
// Flask giving off gases that escape, leaving the liquid product behind.
// data: {liquid: 'R–Cl', gases: ['SO₂', 'HCl'], reveal?: [flask, bubbles], caption?, captionLine?}
export const GasFlask: React.FC<SceneProps> = ({scene, lineStarts}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const s = useStage();
  const v = s.vertical;
  const d = scene.data ?? {};
  const rv = (d.reveal as number[]) ?? [0, 1];
  const gases = (d.gases as string[]) ?? ['SO₂', 'HCl'];
  const titleH = scene.title ? 110 : 0;
  const o = spring({frame: frame - when(lineStarts, rv[0]), fps, config: {damping: 15}});
  const t1 = when(lineStarts, rv[1]);
  const cx = s.x + s.w / 2;
  const R = Math.min(s.w * 0.17, (s.h - titleH) * 0.24, 190);
  const cy = s.y + titleH + (s.h - titleH) * 0.66;
  const neckW = R * 0.5, neckTop = cy - R * 2.0;
  const fs = v ? 38 : 36;
  return (
    <>
      <Title text={scene.title} />
      <svg style={{position: 'absolute', left: 0, top: 0}} width="100%" height="100%" fontFamily={FONT} opacity={o}>
        <defs><clipPath id="gfc"><circle cx={cx} cy={cy} r={R} /></clipPath></defs>
        <rect x={cx - R} y={cy - R * 0.15} width={R * 2} height={R * 1.2} fill="#7dd3fc" opacity={0.5} clipPath="url(#gfc)" />
        <circle cx={cx} cy={cy} r={R} fill="none" stroke="#ffffffcc" strokeWidth={6} />
        <rect x={cx - neckW / 2} y={neckTop} width={neckW} height={R * 1.05} fill="#0b1026" />
        <line x1={cx - neckW / 2} y1={neckTop} x2={cx - neckW / 2} y2={cy - R * 0.93} stroke="#ffffffcc" strokeWidth={6} />
        <line x1={cx + neckW / 2} y1={neckTop} x2={cx + neckW / 2} y2={cy - R * 0.93} stroke="#ffffffcc" strokeWidth={6} />
        <text x={cx} y={cy + R * 0.45} fontSize={fs * 1.1} fontWeight={800} fill="#0b1026" textAnchor="middle">{(d.liquid as string) ?? 'R–Cl'}</text>
        {Array.from({length: 10}).map((_, k) => {
          const per = 70, ph = (frame - t1 - k * 14);
          if (ph < 0) return null;
          const t = (ph % per) / per;
          const y = cy - R * 0.1 - t * (cy - R * 0.1 - (neckTop - R * 0.55));
          const side = k % 2 === 0 ? -1 : 1;
          const x = cx + side * (t > 0.55 ? (t - 0.55) * R * 2.2 : 0) + Math.sin((ph + k * 9) / 8) * 8;
          const op = interpolate(t, [0, 0.1, 0.85, 1], [0, 1, 1, 0]);
          return (
            <g key={k} opacity={op}>
              <circle cx={x} cy={y} r={v ? 40 : 36} fill="#ffffff22" stroke="#ffffff99" strokeWidth={3} />
              <text x={x} y={y + 11} fontSize={fs * 0.72} fontWeight={800} fill={C.text} textAnchor="middle">{gases[k % gases.length]}</text>
            </g>
          );
        })}
        {d.caption ? (
          <text x={cx} y={cy + R + (v ? 80 : 70)} fontSize={fs} fontWeight={800} fill={C.accent} textAnchor="middle"
            opacity={interpolate(frame - when(lineStarts, (d.captionLine as number) ?? rv[1]), [0, 15], [0, 1], clamp)}>{d.caption as string}</text>
        ) : null}
      </svg>
    </>
  );
};

// ---------------------------------------------------------------------------
// Test tubes that turn cloudy (e.g. Lucas test). Each tube appears with its line; turbidity then builds over
// `secs` seconds (cloud 0 = stays clear).
// data: {tubes: [{label, name?, cloud?: 0..1, secs?: number, line?}], liquid?: colour}
export const Tubes: React.FC<SceneProps> = ({scene, lineStarts}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const s = useStage();
  const v = s.vertical;
  type T = {label: string; name?: string; cloud?: number; secs?: number; line?: number; liquid?: string; color?: string;
    mode?: 'cloud' | 'mirror' | 'settle'; to?: string};
  const tubes = (scene.data?.tubes as T[]) ?? [];
  const n = Math.max(tubes.length, 1);
  const titleH = scene.title ? 110 : 0;
  const cw = s.w / n;
  const tw = Math.min(cw * 0.4, v ? 130 : 120);
  const th = Math.min((s.h - titleH) * 0.58, v ? 520 : 470);
  const y0 = s.y + titleH + (s.h - titleH - th) * 0.38;
  return (
    <>
      <Title text={scene.title} />
      <svg style={{position: 'absolute', left: 0, top: 0}} width="100%" height="100%" fontFamily={FONT}>
        {tubes.map((t, i) => {
          const cx = s.x + cw * i + cw / 2;
          const t0 = when(lineStarts, t.line ?? 0);
          const p = spring({frame: frame - t0, fps, config: {damping: 14}});
          const cl = (t.cloud ?? 0) * interpolate(frame - t0 - 15, [0, Math.max(1, (t.secs ?? 1) * fps)], [0, 1], clamp);
          const path = `M ${cx - tw / 2} ${y0} L ${cx - tw / 2} ${y0 + th - tw / 2} A ${tw / 2} ${tw / 2} 0 0 0 ${cx + tw / 2} ${y0 + th - tw / 2} L ${cx + tw / 2} ${y0}`;
          const lq = th * 0.7;
          const done = (t.cloud ?? 0) === 0 ? interpolate(frame - t0 - 30, [0, 15], [0, 1], clamp) : cl > 0.6 * (t.cloud ?? 0) ? 1 : 0;
          return (
            <g key={i} opacity={p}>
              <text x={cx} y={y0 - 24} fontSize={Math.min(v ? 54 : 50, (cw - 16) / (0.62 * t.label.length))} fontWeight={800} fill={C.text} textAnchor="middle">{t.label}</text>
              <clipPath id={`lt${i}`}><path d={path + ' Z'} /></clipPath>
              <rect clipPath={`url(#lt${i})`} x={cx - tw / 2} y={y0 + th - lq} width={tw} height={lq}
                fill={t.liquid ?? (scene.data?.liquid as string) ?? '#4fa8ff33'} />
              {t.to ? <rect clipPath={`url(#lt${i})`} x={cx - tw / 2} y={y0 + th - lq} width={tw} height={lq} fill={t.to} opacity={cl} /> : null}
              {t.mode === 'mirror' ? (
                <g clipPath={`url(#lt${i})`} opacity={cl}>
                  <rect x={cx - tw / 2} y={y0 + th - lq} width={tw} height={lq} fill="#cbd5e1" />
                  <rect x={cx - tw * 0.32} y={y0 + th - lq} width={tw * 0.16} height={lq} fill="#ffffff" opacity={0.85} />
                  <rect x={cx + tw * 0.12} y={y0 + th - lq} width={tw * 0.08} height={lq} fill="#ffffff" opacity={0.6} />
                  <rect x={cx + tw * 0.3} y={y0 + th - lq} width={tw * 0.2} height={lq} fill="#94a3b8" />
                </g>
              ) : null}
              {t.mode === 'settle' ? (
                <g clipPath={`url(#lt${i})`}>
                  {Array.from({length: 22}).map((_, k) => {
                    const fx = ((k * 37) % 100) / 100, fy = ((k * 53) % 100) / 100;
                    const yy = y0 + th - lq + fy * lq * (1 - cl) + cl * (lq - tw * 0.25 - fy * tw * 0.25);
                    return <circle key={k} cx={cx - tw / 2 + fx * tw} cy={yy} r={tw * 0.09} fill={t.color ?? '#b45309'} opacity={Math.min(1, cl * 3)} />;
                  })}
                  <rect x={cx - tw / 2} y={y0 + th - tw * 0.45 * cl} width={tw} height={tw * 0.45 * cl} fill={t.color ?? '#b45309'} />
                </g>
              ) : null}
              <g clipPath={`url(#lt${i})`} opacity={t.mode && t.mode !== 'cloud' ? 0 : cl}>
                <rect x={cx - tw / 2} y={y0 + th - lq} width={tw} height={lq} fill="#f1f5f9" opacity={0.85} />
                {Array.from({length: 14}).map((_, k) => (
                  <circle key={k} cx={cx - tw / 2 + ((k * 37) % 100) / 100 * tw} cy={y0 + th - lq + ((k * 53) % 100) / 100 * lq}
                    r={tw * 0.12} fill="#ffffff" opacity={0.6} />
                ))}
              </g>
              <path d={path} fill="none" stroke="#ffffffcc" strokeWidth={5} />
              <line x1={cx - tw / 2 - 12} y1={y0} x2={cx + tw / 2 + 12} y2={y0} stroke="#ffffffcc" strokeWidth={5} />
              {t.name ? (
                <text x={cx} y={y0 + th + 64} fontSize={v ? 40 : 38} fontWeight={800} fill={(t.cloud ?? 0) > 0 ? C.accent : C.sub}
                  textAnchor="middle" opacity={done}>{t.name}</text>
              ) : null}
            </g>
          );
        })}
      </svg>
    </>
  );
};

// ---------------------------------------------------------------------------
// Hydrogen bonds between an –OH compound and water molecules. Each panel: alkyl block (width grows with `tail`),
// the O–H end, water molecules joined by dashed H-bonds.
// data: {panels: [{group: 'C₂H₅', tail?: 1..4, waters?: number, caption?, good?: bool, line?}]}
export const HBond: React.FC<SceneProps> = ({scene, lineStarts}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const s = useStage();
  const v = s.vertical;
  type P = {group: string; tail?: number; waters?: number; caption?: string; good?: boolean; line?: number};
  const panels = (scene.data?.panels as P[]) ?? [];
  const n = Math.max(panels.length, 1);
  const titleH = scene.title ? 110 : 0;
  const rows = v ? n : 1, cols = v ? 1 : n;
  const cw = s.w / cols, ch = (s.h - titleH) / rows;
  const r = Math.min(cw / 12, ch / (v ? 8.5 : 7.5), v ? 60 : 70);
  return (
    <>
      <Title text={scene.title} />
      <svg style={{position: 'absolute', left: 0, top: 0}} width="100%" height="100%" fontFamily={FONT}>
        {panels.map((pn, i) => {
          const col = i % cols, row = Math.floor(i / cols);
          const pcx = s.x + cw * col + cw / 2;
          const pcy = s.y + titleH + ch * row + ch * (v ? 0.41 : 0.4);
          const t0 = when(lineStarts, pn.line ?? i);
          const o = spring({frame: frame - t0, fps, config: {damping: 15}});
          const hb = interpolate(frame - t0 - 20, [0, 25], [0, 1], clamp);
          const tail = pn.tail ?? 1;
          const tw = r * (1.6 + tail * 1.3);
          const ox = pcx + tw / 2 - r * 1.2, oy = pcy;
          const tx0 = ox - r * 1.1 - tw;
          const hx = ox + r * 1.05, hy = oy + r * 0.95;
          const nw = pn.waters ?? 3;
          const spots = [
            {a: -60, d: 3.0}, {a: 30, d: 3.1}, {a: 100, d: 3.0}, {a: -120, d: 3.0},
          ].slice(0, nw);
          return (
            <g key={i} opacity={o}>
              <rect x={tx0} y={oy - r * 0.85} width={tw} height={r * 1.7} rx={r * 0.85} fill="#6b7280" stroke="#ffffff88" strokeWidth={3} />
              <text x={tx0 + tw / 2} y={oy + r * 0.32} fontSize={r * 0.9} fontWeight={800} fill="#fff" textAnchor="middle">{pn.group}</text>
              <line x1={tx0 + tw} y1={oy} x2={ox - r} y2={oy} stroke="#ffffffcc" strokeWidth={6} />
              <line x1={ox} y1={oy} x2={hx} y2={hy} stroke="#ffffffcc" strokeWidth={6} />
              <circle cx={ox} cy={oy} r={r} fill={C.danger} stroke="#ffffffaa" strokeWidth={3} />
              <text x={ox} y={oy + r * 0.36} fontSize={r} fontWeight={800} fill="#0b1026" textAnchor="middle">O</text>
              <circle cx={hx} cy={hy} r={r * 0.55} fill={C.hydrogen} />
              <text x={hx} y={hy + r * 0.2} fontSize={r * 0.6} fontWeight={800} fill="#0b1026" textAnchor="middle">H</text>
              {spots.map((sp, k) => {
                const a = (sp.a * Math.PI) / 180;
                // water sits near O (k even) or near the alcohol H (k odd)
                const ax = k === 1 ? hx : ox, ay = k === 1 ? hy : oy;
                const wx = ax + Math.cos(a) * r * sp.d, wy = ay + Math.sin(a) * r * sp.d;
                const wo = interpolate(frame - t0 - 8 - k * 5, [0, 15], [0, 1], clamp);
                const toA = Math.atan2(ay - wy, ax - wx);
                const h1x = wx + Math.cos(toA) * r * 1.05, h1y = wy + Math.sin(toA) * r * 1.05;
                const h2x = wx + Math.cos(toA + 1.85) * r * 1.05, h2y = wy + Math.sin(toA + 1.85) * r * 1.05;
                const fromX = k === 1 ? wx : h1x, fromY = k === 1 ? wy : h1y;
                return (
                  <g key={k} opacity={wo}>
                    <line x1={fromX} y1={fromY} x2={ax + (fromX - ax) * 0.3} y2={ay + (fromY - ay) * 0.3} stroke={C.accent} strokeWidth={6}
                      strokeDasharray="9 8" opacity={hb} />
                    {k === 1 ? null : <line x1={wx} y1={wy} x2={h1x} y2={h1y} stroke="#ffffffaa" strokeWidth={4} />}
                    <line x1={wx} y1={wy} x2={h2x} y2={h2y} stroke="#ffffffaa" strokeWidth={4} />
                    {k === 1 ? <line x1={wx} y1={wy} x2={wx + Math.cos(toA - 1.85) * r * 1.05} y2={wy + Math.sin(toA - 1.85) * r * 1.05} stroke="#ffffffaa" strokeWidth={4} /> : null}
                    <circle cx={wx} cy={wy} r={r * 0.75} fill={C.water} stroke="#ffffffaa" strokeWidth={2} />
                    <text x={wx} y={wy + r * 0.26} fontSize={r * 0.7} fontWeight={800} fill="#0b1026" textAnchor="middle">O</text>
                    {k === 1 ? null : <circle cx={h1x} cy={h1y} r={r * 0.4} fill={C.hydrogen} />}
                    <circle cx={h2x} cy={h2y} r={r * 0.4} fill={C.hydrogen} />
                    {k === 1 ? <circle cx={wx + Math.cos(toA - 1.85) * r * 1.05} cy={wy + Math.sin(toA - 1.85) * r * 1.05} r={r * 0.4} fill={C.hydrogen} /> : null}
                  </g>
                );
              })}
              {pn.caption ? (
                <text x={pcx} y={pcy + r * (v ? 4.6 : 5.0)} fontSize={v ? 42 : 40} fontWeight={800} fill={pn.good === false ? C.danger : C.cl}
                  textAnchor="middle" opacity={hb}>{pn.caption}</text>
              ) : null}
            </g>
          );
        })}
      </svg>
    </>
  );
};

// ---------------------------------------------------------------------------
// Step-by-step pathway: boxes joined by arrows, each box revealed with its line; the arrow into a box can carry a
// reagent label. Horizontal in 16:9, vertical in 9:16.
// data: {steps: [{text, via?: string, line?, tone?: 'good'|'bad'}], note?, noteLine?}
export const Pathway: React.FC<SceneProps> = ({scene, lineStarts}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const s = useStage();
  const v = s.vertical;
  const d = scene.data ?? {};
  type St = {text: string; via?: string; line?: number; tone?: string};
  // Steps may be objects or plain strings.
  const steps = ((d.steps as (St | string)[]) ?? []).map((x) => (typeof x === 'string' ? {text: x} : x));
  const n = Math.max(steps.length, 1);
  const titleH = scene.title ? 110 : 0;
  const noteH = d.note ? 90 : 0;
  const areaH = s.h - titleH - noteH;
  const gap = v ? Math.min(areaH / n * 0.42, 130) : Math.min(s.w / n * 0.5, 230);
  const bw = v ? s.w * 0.78 : (s.w - gap * (n - 1)) / n;
  const bh = v ? (areaH - gap * (n - 1)) / n : Math.min(areaH * 0.42, 240);
  const fs = v ? Math.min(54, bh * 0.36) : Math.min(46, bw * 0.14);
  const top = s.y + titleH + (v ? 0 : (areaH - bh) / 2);
  const col = (t?: string) => (t === 'good' ? C.cl : t === 'bad' ? C.danger : C.cyan);
  return (
    <>
      <Title text={scene.title} />
      {steps.map((st, i) => {
        const t0 = when(lineStarts, st.line ?? i);
        const o = spring({frame: frame - t0, fps, config: {damping: 15}});
        const x = v ? s.x + (s.w - bw) / 2 : s.x + i * (bw + gap);
        const y = v ? top + i * (bh + gap) : top;
        const tok = Math.max(...st.text.split(/\s+/).map((w) => w.length), 1);
        const fsi = Math.min(fs, (bw - 36) / (0.62 * tok));
        return (
          <React.Fragment key={i}>
            <div style={{position: 'absolute', left: x, top: y, width: bw, height: bh, boxSizing: 'border-box', borderRadius: 22,
              border: `4px solid ${col(st.tone)}`, background: '#ffffff10', display: 'flex', alignItems: 'center', justifyContent: 'center',
              textAlign: 'center', padding: 14, fontFamily: FONT, fontSize: fsi, fontWeight: 800, color: C.text, lineHeight: 1.15,
              opacity: o, transform: `scale(${0.85 + 0.15 * o})`}}>
              {rich(st.text)}
            </div>
            {i > 0 ? (
              <div style={{position: 'absolute', fontFamily: FONT, opacity: o, textAlign: 'center',
                ...(v ? {left: s.x, width: s.w, top: y - gap, height: gap} : {left: x - gap, width: gap, top: y, height: bh}),
                display: 'flex', flexDirection: v ? 'row' : 'column', alignItems: 'center', justifyContent: 'center', gap: v ? 18 : 4}}>
                <span style={{fontSize: v ? 60 : 64, fontWeight: 800, color: C.accent, lineHeight: 1}}>{(d.arrow as string) === 'eq' ? (v ? '⇅' : '⟷') : (v ? '↓' : '→')}</span>
                {st.via ? <span style={{fontSize: v ? 36 : 30, fontWeight: 700, color: C.sub, lineHeight: 1.1}}>{rich(st.via)}</span> : null}
              </div>
            ) : null}
          </React.Fragment>
        );
      })}
      {d.note ? (
        <div style={{position: 'absolute', left: s.x, width: s.w, top: s.y + s.h - noteH + 10, textAlign: 'center', fontFamily: FONT,
          fontSize: v ? 42 : 40, fontWeight: 800, color: C.accent,
          opacity: interpolate(frame - when(lineStarts, (d.noteLine as number) ?? lineStarts.length - 1), [0, 15], [0, 1], clamp)}}>
          {rich(d.note as string)}
        </div>
      ) : null}
    </>
  );
};

// ---------------------------------------------------------------------------
// Nucleophilic addition to a carbonyl group: polar C=O (planar, sp²) → Nu⁻ attacks the carbon from above →
// tetrahedral alkoxide (sp³) → O⁻ takes H⁺.
// data: {nu: 'CN⁻', nuBound?: 'CN', groups?: [g1, g2], reveal?: [polar, attack, protonate], labels?: [3 strings]}
export const NuAdd: React.FC<SceneProps> = ({scene, lineStarts}) => {
  const frame = useCurrentFrame();
  const s = useStage();
  const v = s.vertical;
  const d = scene.data ?? {};
  const rv = (d.reveal as number[]) ?? [0, 1, 2];
  const groups = (d.groups as string[]) ?? ['R', 'H'];
  const nu = (d.nu as string) ?? 'Nu⁻';
  const labels = (d.labels as string[]) ?? ['C=O is polar; carbon is sp² and planar', 'Nu⁻ attacks carbon: sp² → sp³ alkoxide', 'O⁻ takes H⁺: addition product'];
  const ramp = (i: number) => interpolate(frame - when(lineStarts, rv[i]) - 6, [0, 40], [0, 1], ease);
  const a1 = ramp(1), a2 = ramp(2);
  const appear = interpolate(frame - when(lineStarts, rv[0]) + 30, [0, 15], [0, 1], clamp);
  const titleH = scene.title ? 110 : 0;
  const cx = s.x + s.w / 2;
  const cy = s.y + titleH + (s.h - titleH) * 0.5;
  const L = Math.min(s.w / (v ? 4.6 : 7), (s.h - titleH) * 0.2, 190);
  const r = L * 0.32;
  const pol = (ang: number, k = 1) => [cx + Math.cos((ang * Math.PI) / 180) * L * k, cy + Math.sin((ang * Math.PI) / 180) * L * k];
  const gA = [240 - 90 * a1, 120 - 30 * a1];
  const [ox, oy] = pol(30 * a1);
  const noNu = !!d.noNu;
  const nuY = cy - L * (2.7 - 1.7 * a1);
  const oLab = a2 > 0.5 ? 'OH' : a1 > 0.5 ? 'O⁻' : 'O';
  const nuLab = a1 > 0.6 ? ((d.nuBound as string) ?? nu.replace('⁻', '')) : nu;
  const label = a2 > 0.5 ? labels[2] : a1 > 0.5 ? labels[1] : labels[0];
  const hx = ox + L * (2.2 - 1.2 * a2), hy = oy;
  const dx = (oy - cy) / L * 9, dy = -(ox - cx) / L * 9;
  return (
    <>
      <Title text={scene.title} />
      <svg style={{position: 'absolute', left: 0, top: 0}} width="100%" height="100%" fontFamily={FONT} opacity={appear}>
        {gA.map((ang, i) => {
          const [gx, gy] = pol(ang);
          return <Bond key={`gb${i}`} x1={cx} y1={cy} x2={gx} y2={gy} />;
        })}
        <Bond x1={cx} y1={cy} x2={ox} y2={oy} />
        <line x1={cx + dx} y1={cy + dy} x2={ox + dx} y2={oy + dy} stroke="#ffffffcc" strokeWidth={7} opacity={1 - a1} />
        {a1 > 0.05 ? <Bond x1={cx} y1={cy} x2={cx} y2={nuY + r} dashed={a1 < 0.9} /> : null}
        {gA.map((ang, i) => {
          const [gx, gy] = pol(ang);
          return <Atom key={`g${i}`} x={gx} y={gy} r={r} label={groups[i] ?? 'H'} />;
        })}
        <Atom x={cx} y={cy} r={L * 0.36} label="C" />
        <circle cx={ox} cy={oy} r={r * 1.1} fill={C.danger} stroke="#ffffffaa" strokeWidth={3} />
        <text x={ox} y={oy + r * 0.38} fontSize={r * (oLab.length > 1 ? 0.85 : 1.05)} fontWeight={800} fill="#0b1026" textAnchor="middle">{oLab}</text>
        {noNu ? null : <Atom x={cx} y={nuY} r={r * 1.12} label={nuLab} />}
        <g opacity={1 - a1}>
          <text x={cx + L * 0.4} y={cy + L * 0.8} fontSize={v ? 42 : 40} fontWeight={800} fill={C.cyan} textAnchor="middle">δ+</text>
          <text x={ox + r * 0.2} y={oy + r * 2.2} fontSize={v ? 42 : 40} fontWeight={800} fill={C.danger} textAnchor="middle">δ−</text>
          <path d={`M ${cx + L * 0.55} ${cy - L * 1.9} Q ${cx + L * 0.45} ${cy - L * 0.9} ${cx + L * 0.12} ${cy - L * 0.5}`} fill="none"
            stroke={C.accent} strokeWidth={6} markerEnd="url(#nua)" opacity={noNu ? 0 : interpolate(frame - when(lineStarts, rv[0]), [20, 40], [0, 1], clamp)} />
        </g>
        <g opacity={interpolate(a2, [0, 0.2, 0.8, 1], [0, 1, 1, 0])}>
          <Atom x={hx} y={hy} r={r * 0.8} label="H" />
          <text x={hx} y={hy - r * 1.1} fontSize={v ? 40 : 38} fontWeight={800} fill={C.accent} textAnchor="middle">+</text>
        </g>
        <text x={cx} y={cy + L * 1.75} fontSize={v ? 42 : 40} fontWeight={800} fill={C.cyan} textAnchor="middle">{label}</text>
        <defs>
          <marker id="nua" markerWidth="8" markerHeight="8" refX="4" refY="4" orient="auto"><path d="M0,0 L8,4 L0,8 z" fill={C.accent} /></marker>
        </defs>
      </svg>
    </>
  );
};
