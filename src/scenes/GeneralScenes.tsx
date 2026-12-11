import React from 'react';
import {interpolate, random, spring, useCurrentFrame, useVideoConfig} from 'remotion';
import {C, FONT} from '../theme';
import {SceneProps} from '../types';
import {useStage} from '../components/stage';

// General-science scenes (sky colour, wetting, round planets). On-screen text comes from scene data
// so dubs can keep (or translate) it through dubs/<LANG>/_screen.json.

const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;
const at = (lineStarts: number[], i: number) => lineStarts[Math.min(Math.max(i, 0), lineStarts.length - 1)] ?? 0;
const str = (v: unknown, d: string) => (typeof v === 'string' ? v : d);

const Title: React.FC<{text?: string; x: number; y: number; w: number}> = ({text, x, y, w}) =>
  text ? (
    <div style={{position: 'absolute', left: x, top: y, width: w, textAlign: 'center', fontFamily: FONT, fontSize: 58, fontWeight: 800, color: C.accent}}>
      {text}
    </div>
  ) : null;

const Tag: React.FC<{x: number; y: number; w: number; p: number; color: string; children: React.ReactNode; size?: number}> = ({x, y, w, p, color, children, size = 34}) => (
  <div
    style={{
      position: 'absolute', left: x, top: y, width: w, boxSizing: 'border-box', padding: '14px 20px', borderRadius: 18,
      border: `3px solid ${color}`, background: '#0b1026cc', fontFamily: FONT, fontSize: size, fontWeight: 600, color: C.text,
      textAlign: 'center', opacity: p, transform: `translateY(${interpolate(p, [0, 1], [20, 0])}px)`,
    }}
  >
    {children}
  </div>
);

// ---------------------------------------------------------------------------
// Why the sky is blue: white sunlight enters the air; tiny molecules scatter blue far more than red;
// scattered blue reaches the eye from every direction. Optional: no atmosphere -> dark sky.
// data: {beamLine?: 0, scatterLine?: 1, eyeLine?: 2, darkLine?: -1, labels?: {...}}
export const Sky: React.FC<SceneProps> = ({scene, lineStarts}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const s = useStage();
  const d = scene.data ?? {};
  const lb = (d.labels as Record<string, string>) ?? {};
  const beamAt = at(lineStarts, (d.beamLine as number) ?? 0);
  const scatAt = at(lineStarts, (d.scatterLine as number) ?? 1);
  const eyeAt = at(lineStarts, (d.eyeLine as number) ?? 2);
  const darkLine = (d.darkLine as number) ?? -1;
  const darkAt = darkLine >= 0 ? at(lineStarts, darkLine) : 1e9;

  const beam = interpolate(frame - beamAt, [0, 40], [0, 1], clamp);
  const scat = interpolate(frame - scatAt, [0, 20], [0, 1], clamp);
  const eye = spring({frame: frame - eyeAt, fps, config: {damping: 20}});
  const dark = interpolate(frame - darkAt, [0, 30], [0, 1], clamp);
  const air = 1 - dark;

  const top = s.y + 90;
  const ground = s.vertical ? s.y + s.h * 0.58 : s.y + s.h - 40;
  const left = s.x;
  const right = s.vertical ? s.x + s.w : s.x + s.w * 0.68;
  // tag slots: right column (long) or stacked under the picture (short)
  const tg = (i: number) => (s.vertical ? {x: s.x, y: ground + 60 + i * 125, w: s.w} : {x: right + 40, y: top + [0, 150, 340][i], w: s.x + s.w - right - 40});
  // sky colour: night-ish -> blue when the scattered light reaches the eye, -> black without air
  const skyBlue = eye * air;
  const sky = `rgba(${Math.round(interpolate(skyBlue, [0, 1], [20, 70]))}, ${Math.round(interpolate(skyBlue, [0, 1], [30, 140]))}, ${Math.round(
    interpolate(skyBlue, [0, 1], [70, 235]),
  )}, ${interpolate(dark, [0, 1], [0.9, 1])})`;
  const sun = {x: left + 90, y: top + 80};
  const end = {x: right - 20, y: ground - 120};
  const bx = interpolate(beam, [0, 1], [sun.x, end.x]);
  const by = interpolate(beam, [0, 1], [sun.y, end.y]);
  const eyePos = {x: right - 150, y: ground - 10};

  // air molecules
  const mols = new Array(70).fill(0).map((_, i) => {
    const x = left + 30 + random(`mx${i}`) * (right - left - 60);
    const y = top + 30 + random(`my${i}`) * (ground - top - 80);
    return <circle key={i} cx={x + Math.sin(frame / 15 + i) * 3} cy={y + Math.cos(frame / 17 + i) * 3} r={5} fill="#ffffff" opacity={0.35 * air} />;
  });
  // scattering centres along the beam: blue rays fly out in all directions
  const centres = [0.25, 0.45, 0.62, 0.8].map((f) => ({x: sun.x + (end.x - sun.x) * f, y: sun.y + (end.y - sun.y) * f}));
  const rays: React.ReactNode[] = [];
  centres.forEach((c, ci) => {
    const n = 8;
    for (let k = 0; k < n; k++) {
      const ang = (k / n) * Math.PI * 2 + ci * 0.4;
      const cyc = ((frame - scatAt - ci * 6 - k * 2) % 45 + 45) % 45;
      const len = interpolate(cyc, [0, 45], [10, 120]);
      const op = interpolate(cyc, [0, 30, 45], [1, 0.8, 0]) * scat * air;
      rays.push(
        <line key={`${ci}-${k}`} x1={c.x + Math.cos(ang) * 10} y1={c.y + Math.sin(ang) * 10} x2={c.x + Math.cos(ang) * len} y2={c.y + Math.sin(ang) * len}
          stroke="#4f8dff" strokeWidth={6} strokeLinecap="round" opacity={op} />,
      );
    }
    // a weak red ray too (much less scattering)
    const cyc = ((frame - scatAt - ci * 9) % 60 + 60) % 60;
    rays.push(
      <line key={`r${ci}`} x1={c.x} y1={c.y} x2={c.x + 50 * interpolate(cyc, [0, 60], [0.2, 1])} y2={c.y - 40 * interpolate(cyc, [0, 60], [0.2, 1])}
        stroke={C.danger} strokeWidth={4} strokeLinecap="round" opacity={0.35 * scat * air * interpolate(cyc, [0, 40, 60], [1, 0.6, 0])} />,
    );
  });
  // blue light travelling to the eye
  const toEye = centres.map((c, i) => {
    const cyc = ((frame - eyeAt - i * 10) % 40 + 40) % 40;
    const f = cyc / 40;
    return <circle key={i} cx={c.x + (eyePos.x - c.x) * f} cy={c.y + (eyePos.y - 40 - c.y) * f} r={9} fill="#7fb2ff" opacity={eye * air} />;
  });

  return (
    <>
      <Title text={scene.title} x={s.x} y={s.y} w={s.w} />
      <svg style={{position: 'absolute', left: 0, top: 0}} width="100%" height="100%" fontFamily={FONT}>
        <rect x={left} y={top} width={right - left} height={ground - top} rx={24} fill={sky} />
        {mols}
        {/* sun */}
        <circle cx={sun.x} cy={sun.y} r={52} fill="#ffe27a" />
        <circle cx={sun.x} cy={sun.y} r={70} fill="#ffe27a" opacity={0.25 + 0.1 * Math.sin(frame / 8)} />
        {/* white beam with rainbow edge (white light = seven colours) */}
        {['#8b5cf6', '#4f46e5', '#3b82f6', '#22c55e', '#facc15', '#fb923c', '#ef4444'].map((col, i) => (
          <line key={col} x1={sun.x} y1={sun.y + (i - 3) * 3} x2={bx} y2={by + (i - 3) * 3} stroke={col} strokeWidth={3} opacity={0.9} />
        ))}
        <line x1={sun.x} y1={sun.y} x2={bx} y2={by} stroke="#ffffff" strokeWidth={8} opacity={0.75} />
        {rays}
        {toEye}
        {/* ground and observer */}
        <rect x={left} y={ground - 10} width={right - left} height={50} rx={10} fill="#2f6b3a" />
        <text x={eyePos.x} y={eyePos.y} fontSize={90} textAnchor="middle">🧍</text>
      </svg>
      <Tag {...tg(0)} p={beam} color="#ffffff">
        {str(lb.white, 'Sunlight = 7 colours (VIBGYOR)')}
      </Tag>
      <Tag {...tg(1)} p={scat} color="#4f8dff">
        {str(lb.scatter, 'Tiny air molecules scatter blue far more than red')}
      </Tag>
      <Tag {...tg(2)} p={eye * air} color={C.accent}>
        {str(lb.eye, 'Scattered blue reaches our eyes from all over the sky')}
      </Tag>
      <Tag {...tg(2)} p={dark} color={C.danger}>
        {str(lb.dark, 'No atmosphere → no scattering → dark sky')}
      </Tag>
    </>
  );
};

// ---------------------------------------------------------------------------
// Wetting: water beads up on a lotus leaf (obtuse angle of contact) but spreads on clean plastic (acute).
// data: {leafLine?: 0, plateLine?: 1, soapLine?: -1, labels?: {...}, leafAngle?: 140, plateAngle?: 35}
const capPath = (cx: number, sy: number, R: number, thetaDeg: number) => {
  const t = (thetaDeg * Math.PI) / 180;
  const a = R * Math.sin(t);
  const large = thetaDeg > 90 ? 1 : 0;
  return {d: `M ${cx - a} ${sy} A ${R} ${R} 0 ${large} 1 ${cx + a} ${sy} Z`, a};
};
const angleArc = (px: number, py: number, thetaDeg: number, r: number) => {
  // inside the liquid, from the surface (pointing left) round to the tangent (math angle 180 - theta)
  const pts: string[] = [];
  for (let k = 0; k <= 24; k++) {
    const phi = ((180 - (thetaDeg * k) / 24) * Math.PI) / 180;
    pts.push(`${px + r * Math.cos(phi)},${py - r * Math.sin(phi)}`);
  }
  return pts.join(' ');
};
const Panel: React.FC<{
  x: number; w: number; sy: number; vol: number; theta: number; p: number; surface: string; surfaceName: string; verdict: string; vcolor: string;
}> = ({x, w, sy, vol, theta, p, surface, surfaceName, verdict, vcolor}) => {
  // keep the drop's area about constant as the angle changes: area of cap ~ R^2 * f(theta)
  const t = (theta * Math.PI) / 180;
  const f = t - Math.sin(t) * Math.cos(t); // segment area / R^2 (times 1)
  const R = Math.sqrt(vol / Math.max(f, 0.05));
  const cx = x + w / 2;
  const {d, a} = capPath(cx, sy, R, theta);
  const tx = cx + a;
  const tangent = ((180 - theta) * Math.PI) / 180;
  return (
    <g opacity={p}>
      <rect x={x} y={sy} width={w} height={34} rx={14} fill={surface} />
      <text x={cx} y={sy + 90} fontSize={36} fontWeight={700} fill={C.text} textAnchor="middle">{surfaceName}</text>
      <path d={d} fill={C.water} opacity={0.85} stroke="#cfe6ff" strokeWidth={3} />
      <ellipse cx={cx - a * 0.3} cy={sy - R * (1 - Math.cos(t)) * 0.65} rx={Math.max(a * 0.12, 8)} ry={8} fill="#ffffff" opacity={0.6} />
      {/* angle of contact at the right edge */}
      <line x1={tx} y1={sy} x2={tx + Math.cos(tangent) * 120} y2={sy - Math.sin(tangent) * 120} stroke={C.accent} strokeWidth={4} strokeDasharray="10 8" />
      <polyline points={angleArc(tx, sy, theta, 56)} fill="none" stroke={C.accent} strokeWidth={5} />
      <text x={tx + 95 * Math.cos(((180 - theta / 2) * Math.PI) / 180)} y={sy - 95 * Math.sin(((180 - theta / 2) * Math.PI) / 180) + 14} fontSize={40} fontWeight={800}
        fill={C.accent} textAnchor="middle" stroke="#0b1026" strokeWidth={6} paintOrder="stroke">θ</text>
      <text x={cx} y={sy - Math.max(R * (1 - Math.cos(t)), 30) - 40} fontSize={40} fontWeight={800} fill={vcolor} textAnchor="middle">{verdict}</text>
    </g>
  );
};
export const Wetting: React.FC<SceneProps> = ({scene, lineStarts}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const s = useStage();
  const d = scene.data ?? {};
  const lb = (d.labels as Record<string, string>) ?? {};
  const leafP = spring({frame: frame - at(lineStarts, (d.leafLine as number) ?? 0), fps, config: {damping: 16}});
  const plateAt = at(lineStarts, (d.plateLine as number) ?? 1);
  const plateP = spring({frame: frame - plateAt, fps, config: {damping: 16}});
  const spread = interpolate(frame - plateAt, [10, 50], [0, 1], clamp);
  const soapLine = (d.soapLine as number) ?? -1;
  const soap = soapLine >= 0 ? interpolate(frame - at(lineStarts, soapLine), [0, 40], [0, 1], clamp) : 0;
  const leafAngle = (d.leafAngle as number) ?? 140;
  const plateAngle = (d.plateAngle as number) ?? 35;
  const sy = s.y + s.h * 0.66;
  const pw = s.vertical ? s.w * 0.8 : s.w * 0.42;
  const vol = s.vertical ? 40000 : 52000;
  // panels side by side (long) or one above the other (short)
  const leafX = s.vertical ? s.x + (s.w - pw) / 2 : s.x;
  const plateX = s.vertical ? s.x + (s.w - pw) / 2 : s.x + s.w - pw;
  const leafY = s.vertical ? s.y + s.h * 0.42 : sy;
  const plateY = s.vertical ? s.y + s.h * 0.86 : sy;
  return (
    <>
      <Title text={scene.title} x={s.x} y={s.y} w={s.w} />
      <svg style={{position: 'absolute', left: 0, top: 0}} width="100%" height="100%" fontFamily={FONT}>
        <Panel x={leafX} w={pw} sy={leafY} vol={vol} theta={leafAngle} p={leafP} surface="#3f9b4b" surfaceName={str(lb.leaf, 'Lotus leaf (waxy)')}
          verdict={str(lb.leafVerdict, 'θ > 90°: forms drops')} vcolor={C.danger} />
        <Panel x={plateX} w={pw} sy={plateY} vol={vol} theta={interpolate(spread, [0, 1], [90, plateAngle]) - soap * (plateAngle - 15)} p={plateP}
          surface="#9aa6c4" surfaceName={str(lb.plate, 'Clean plastic / glass')} verdict={str(soap > 0.5 ? lb.soapVerdict : lb.plateVerdict, soap > 0.5 ? '+ soap: θ even smaller' : 'θ < 90°: spreads = wets')}
          vcolor={C.cl} />
      </svg>
    </>
  );
};

// ---------------------------------------------------------------------------
// Round planets: gravity pulls every bit of matter toward the centre from all sides (like bicycle spokes),
// so a big body settles into a sphere. Spin then makes a small bulge at the equator.
// data: {pullLine?: 0, sphereLine?: 1, spinLine?: -1, labels?: {...}}
export const Planet: React.FC<SceneProps> = ({scene, lineStarts}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const s = useStage();
  const d = scene.data ?? {};
  const lb = (d.labels as Record<string, string>) ?? {};
  const pullAt = at(lineStarts, (d.pullLine as number) ?? 0);
  const sphereAt = at(lineStarts, (d.sphereLine as number) ?? 1);
  const spinLine = (d.spinLine as number) ?? -1;
  const spinAt = spinLine >= 0 ? at(lineStarts, spinLine) : 1e9;
  const pull = interpolate(frame - pullAt, [10, 110], [0, 1], {...clamp, easing: (t) => 1 - Math.pow(1 - t, 3)});
  const sphere = spring({frame: frame - sphereAt, fps, config: {damping: 18}});
  const spin = interpolate(frame - spinAt, [0, 40], [0, 1], clamp);
  const cx = s.vertical ? s.x + s.w / 2 : s.x + s.w * 0.33;
  const cy = s.vertical ? s.y + s.h * 0.4 : s.y + s.h * 0.56;
  const R = s.vertical ? s.w * 0.25 : s.h * 0.34;
  const spokeR = s.vertical ? 1.35 : 1.5;
  const bulge = 1 + 0.14 * spin; // exaggerated on purpose (label says so)

  const bits = new Array(140).fill(0).map((_, i) => {
    const ang0 = random(`pa${i}`) * Math.PI * 2;
    const r0 = R * (1.2 + random(`pr${i}`) * 0.9);
    const x0 = cx + Math.cos(ang0) * r0 * (1 + 0.35 * Math.sin(3 * ang0));
    const y0 = cy + Math.sin(ang0) * r0 * 0.85;
    const ang1 = random(`qa${i}`) * Math.PI * 2;
    const r1 = R * Math.sqrt(random(`qr${i}`)) * 0.95;
    const x1 = cx + Math.cos(ang1) * r1 * bulge;
    const y1 = cy + Math.sin(ang1) * r1;
    return <circle key={i} cx={interpolate(pull, [0, 1], [x0, x1])} cy={interpolate(pull, [0, 1], [y0, y1])} r={9} fill={i % 3 ? '#c9a46b' : '#8fb4d9'} opacity={0.9} />;
  });
  const spokes = new Array(12).fill(0).map((_, k) => {
    const a = (k / 12) * Math.PI * 2;
    const o = interpolate(frame - pullAt - k * 3, [0, 15], [0, 1], clamp) * (1 - sphere * 0.6);
    const x2 = cx + Math.cos(a) * R * spokeR;
    const y2 = cy + Math.sin(a) * R * spokeR;
    const mx = cx + Math.cos(a) * R * 0.25;
    const my = cy + Math.sin(a) * R * 0.25;
    return (
      <g key={k} opacity={o}>
        <line x1={x2} y1={y2} x2={mx} y2={my} stroke={C.cyan} strokeWidth={4} />
        <polygon points={`${mx},${my} ${mx + Math.cos(a + 0.35) * 24},${my + Math.sin(a + 0.35) * 24} ${mx + Math.cos(a - 0.35) * 24},${my + Math.sin(a - 0.35) * 24}`} fill={C.cyan} />
      </g>
    );
  });
  const tagX = s.vertical ? s.x : s.x + s.w * 0.66;
  const tagW = s.vertical ? s.w : s.x + s.w - tagX;
  const tagY = (i: number) => (s.vertical ? cy + R * spokeR + 40 + i * 150 : s.y + [120, 330, 470][i]);
  return (
    <>
      <Title text={scene.title} x={s.x} y={s.y} w={s.w} />
      <svg style={{position: 'absolute', left: 0, top: 0}} width="100%" height="100%" fontFamily={FONT}>
        {spokes}
        {bits}
        <ellipse cx={cx} cy={cy} rx={R * bulge} ry={R} fill="none" stroke={C.accent} strokeWidth={6} opacity={sphere} />
        <circle cx={cx} cy={cy} r={10} fill={C.danger} opacity={0.9} />
        {/* spin arrow and equator */}
        <g opacity={spin}>
          <line x1={cx - R * bulge - 30} x2={cx + R * bulge + 30} y1={cy} y2={cy} stroke={C.danger} strokeWidth={4} strokeDasharray="12 10" />
          <path d={`M ${cx - 70} ${cy - R - 40} A 70 22 0 1 0 ${cx + 70} ${cy - R - 40}`} fill="none" stroke={C.text} strokeWidth={5} />
          <polygon points={`${cx + 70},${cy - R - 40} ${cx + 52},${cy - R - 56} ${cx + 50},${cy - R - 30}`} fill={C.text} />
        </g>
      </svg>
      <Tag x={tagX} y={tagY(0)} w={tagW} p={interpolate(frame - pullAt, [0, 20], [0, 1], clamp)} color={C.cyan}>
        {str(lb.pull, 'Gravity pulls equally from all sides, toward the centre')}
      </Tag>
      <Tag x={tagX} y={tagY(1)} w={tagW} p={sphere} color={C.accent}>
        {str(lb.sphere, 'Result: a sphere')}
      </Tag>
      <Tag x={tagX} y={tagY(2)} w={tagW} p={spin} color={C.danger} size={30}>
        {str(lb.spin, 'Spin pushes the equator out: equatorial bulge (exaggerated here)')}
      </Tag>
    </>
  );
};
