import React from 'react';
import {interpolate, spring, useCurrentFrame, useVideoConfig} from 'remotion';
import {rich} from '../components/rich';
import {useStage} from '../components/stage';
import {C, FONT} from '../theme';
import {SceneProps} from '../types';

// Multiple-choice question (MCQ Shorts). One scene = one question.
// data: {
//   tag?: string        chip at the top, e.g. "PHYSICS · Q1/3"
//   q: string           the question (*stars* = yellow)
//   options: string[4]  the four options (shown as A-D)
//   answer: number      index of the correct option (0-3)
//   at?: {read?, think?, answer?}  which spoken line starts each phase (default 0, 1, 2)
// }
// Lines: read the question → "pause and think" (give it a `hold` of a few seconds; a countdown ring runs
// until the answer line starts) → the answer (correct option turns green, the rest fade) → the reason (caption).
const LETTERS = ['A', 'B', 'C', 'D'];
const GREEN = '#3ddc84';

export const Mcq: React.FC<SceneProps> = ({scene, lineStarts}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const s = useStage();
  const d = (scene.data ?? {}) as {tag?: string; q?: string; options?: string[]; answer?: number; at?: Record<string, number>};
  const at = d.at ?? {};
  const ls = (i: number) => lineStarts[Math.min(i, lineStarts.length - 1)];
  const tRead = ls(at.read ?? 0);
  const tThink = ls(at.think ?? 1);
  const tAns = ls(at.answer ?? 2);
  const opts = d.options ?? [];
  const q = d.q ?? scene.title ?? '';

  // Sizes fall with text length so long questions still fit the stage.
  const qLen = q.replace(/\*/g, '').length;
  const qSize = s.vertical ? (qLen > 150 ? 44 : qLen > 100 ? 50 : qLen > 60 ? 56 : 62) : qLen > 120 ? 46 : 54;
  const oLen = Math.max(...opts.map((o) => o.length), 1);
  const oSize = s.vertical ? (oLen > 48 ? 36 : oLen > 34 ? 40 : oLen > 22 ? 44 : 50) : 42;

  const qIn = spring({frame: frame - tRead, fps, config: {damping: 14}});
  const reveal = spring({frame: frame - tAns, fps, config: {damping: 12}});
  const thinking = frame >= tThink && frame < tAns;
  const total = Math.max(tAns - tThink, 1);
  const left = Math.max(0, tAns - frame);
  const ringP = thinking ? left / total : 0;
  const count = Math.ceil(left / fps);
  const ringIn = interpolate(frame, [tThink, tThink + 8, tAns - 4, tAns], [0, 1, 1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  const R = 62;
  const circ = 2 * Math.PI * R;

  return (
    <div
      style={{
        position: 'absolute', left: s.x, top: s.y, width: s.w, height: s.h, fontFamily: FONT, color: C.text,
        display: 'flex', flexDirection: 'column', justifyContent: 'center',
      }}
    >
      <div style={{display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 26, minHeight: 2 * R + 12}}>
        {d.tag ? (
          <div
            style={{
              fontSize: s.vertical ? 34 : 30, fontWeight: 800, letterSpacing: 2, color: C.bg1, background: C.cyan,
              borderRadius: 40, padding: '10px 28px', opacity: qIn,
            }}
          >
            {d.tag}
          </div>
        ) : <div />}
        <svg width={2 * R + 12} height={2 * R + 12} style={{opacity: ringIn}}>
          <circle cx={R + 6} cy={R + 6} r={R} stroke="rgba(255,255,255,0.18)" strokeWidth={10} fill="rgba(11,16,38,0.6)" />
          <circle
            cx={R + 6} cy={R + 6} r={R} stroke={C.accent} strokeWidth={10} fill="none" strokeLinecap="round"
            strokeDasharray={circ} strokeDashoffset={circ * (1 - ringP)} transform={`rotate(-90 ${R + 6} ${R + 6})`}
          />
          <text x={R + 6} y={R + 26} textAnchor="middle" fontSize={58} fontWeight={800} fill={C.text} fontFamily={FONT}>
            {count > 0 ? count : ''}
          </text>
        </svg>
      </div>
      <div
        style={{
          fontSize: qSize, fontWeight: 800, lineHeight: 1.22, marginBottom: 34, opacity: qIn,
          transform: `translateY(${interpolate(qIn, [0, 1], [40, 0])}px)`,
        }}
      >
        {q.split('*').map((p, i) => (
          <span key={i} style={{color: i % 2 ? C.accent : C.text}}>{rich(p)}</span>
        ))}
      </div>
      {opts.map((o, i) => {
        const p = spring({frame: frame - tRead - 12 - i * 8, fps, config: {damping: 14}});
        const right = i === d.answer;
        const border = right ? interpolate(reveal, [0, 1], [0, 1]) : 0;
        const fade = right ? 1 : interpolate(reveal, [0, 1], [1, 0.35]);
        return (
          <div
            key={i}
            style={{
              display: 'flex', alignItems: 'center', margin: '12px 0', padding: '16px 22px', borderRadius: 22,
              background: right && reveal > 0.05 ? `rgba(61,220,132,${0.22 * reveal})` : 'rgba(255,255,255,0.07)',
              border: `4px solid ${right && reveal > 0.05 ? GREEN : 'rgba(185,195,255,0.35)'}`,
              boxShadow: right ? `0 0 ${36 * border}px rgba(61,220,132,0.55)` : undefined,
              opacity: p * fade,
              transform: `translateX(${interpolate(p, [0, 1], [-70, 0])}px) scale(${right ? 1 + 0.04 * reveal : 1})`,
            }}
          >
            <div
              style={{
                flex: 'none', width: 64, height: 64, borderRadius: 32, marginRight: 22, display: 'flex',
                alignItems: 'center', justifyContent: 'center', fontSize: 36, fontWeight: 800,
                background: right && reveal > 0.05 ? GREEN : C.bg2, color: right && reveal > 0.05 ? C.bg1 : C.accent,
              }}
            >
              {right && reveal > 0.5 ? '✓' : LETTERS[i]}
            </div>
            <div style={{fontSize: oSize, fontWeight: 600, lineHeight: 1.2}}>{rich(o)}</div>
          </div>
        );
      })}
    </div>
  );
};
