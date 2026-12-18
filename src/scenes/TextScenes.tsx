import React from 'react';
import {rich} from '../components/rich';
import {interpolate, spring, useCurrentFrame, useVideoConfig} from 'remotion';
import {C, FONT} from '../theme';
import {SceneProps} from '../types';
import {useStage} from '../components/stage';

const Centered: React.FC<{children: React.ReactNode}> = ({children}) => {
  const s = useStage();
  return (
    <div
      style={{
        position: 'absolute',
        left: s.x,
        top: s.y,
        width: s.w,
        height: s.h,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        textAlign: 'center',
        fontFamily: FONT,
        color: C.text,
      }}
    >
      {children}
    </div>
  );
};

// Big question hook with a pulsing emoji. data: {emoji}
export const Hook: React.FC<SceneProps> = ({scene}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const s = useStage();
  const enter = spring({frame, fps, config: {damping: 12}});
  const pulse = 1 + Math.sin(frame / 6) * 0.06;
  return (
    <Centered>
      <div style={{fontSize: s.vertical ? 220 : 180, transform: `scale(${enter * pulse})`}}>
        {(scene.data?.emoji as string) ?? '🤔'}
      </div>
      <div
        style={{
          marginTop: 30,
          fontSize: s.vertical ? 72 : 76,
          fontWeight: 800,
          lineHeight: 1.15,
          color: C.accent,
          opacity: enter,
          transform: `translateY(${interpolate(enter, [0, 1], [60, 0])}px)`,
        }}
      >
        {scene.title}
      </div>
    </Centered>
  );
};

// Formula reveal. data: {formula, terms: [[symbol, meaning], ...]} ; terms appear with line 2+
export const Formula: React.FC<SceneProps> = ({scene, lineStarts}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const s = useStage();
  const formulaAt = lineStarts[Math.min(1, lineStarts.length - 1)];
  const f = spring({frame: frame - formulaAt, fps, config: {damping: 13}});
  const terms = (scene.data?.terms as [string, string][]) ?? [];
  const size = (scene.data?.size as number) ?? (s.vertical ? 120 : 130);
  return (
    <Centered>
      {scene.title ? (
        <div style={{fontSize: s.vertical ? 56 : 54, fontWeight: 600, color: C.sub, marginBottom: 40}}>
          {scene.title}
        </div>
      ) : null}
      <div
        style={{
          fontSize: size,
          fontWeight: 800,
          color: C.accent,
          maxWidth: s.w,
          padding: '20px 50px',
          border: `5px solid ${C.accent}`,
          borderRadius: 30,
          transform: `scale(${f})`,
          boxShadow: `0 0 ${40 * f}px rgba(255,204,51,0.45)`,
        }}
      >
        {rich(scene.data?.formula as string)}
      </div>
      <div style={{marginTop: 50}}>
        {terms.map(([sym, meaning], i) => {
          const o = interpolate(frame - formulaAt - 15 - i * 12, [0, 12], [0, 1], {
            extrapolateLeft: 'clamp',
            extrapolateRight: 'clamp',
          });
          return (
            <div key={i} style={{fontSize: s.vertical ? 44 : 40, opacity: o, margin: 10}}>
              <b style={{color: C.cyan}}>{rich(sym)}</b> = {rich(meaning)}
            </div>
          );
        })}
      </div>
    </Centered>
  );
};

// Bullet list: bullet i appears when line i starts. data: {bullets: string[]}
export const Bullets: React.FC<SceneProps> = ({scene, lineStarts}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const s = useStage();
  const bullets = (scene.data?.bullets as string[]) ?? scene.lines.map((l) => l.show);
  // Optional: which spoken line reveals each bullet (default: bullet i with line i)
  const bulletLines = (scene.data?.bulletLines as number[]) ?? bullets.map((_, i) => i);
  return (
    <Centered>
      {scene.title ? (
        <div style={{fontSize: s.vertical ? 70 : 72, fontWeight: 800, color: C.accent, marginBottom: 40}}>
          {scene.title}
        </div>
      ) : null}
      <div style={{textAlign: 'left'}}>
        {bullets.map((b, i) => {
          const at = lineStarts[Math.min(bulletLines[i] ?? i, lineStarts.length - 1)];
          const p = spring({frame: frame - at - (i > 0 && bulletLines[i] === bulletLines[i - 1] ? 12 * (i - bulletLines.indexOf(bulletLines[i])) : 0), fps, config: {damping: 14}});
          return (
            <div
              key={i}
              style={{
                fontSize: s.vertical ? 50 : 52,
                fontWeight: 600,
                margin: '18px 0',
                opacity: p,
                transform: `translateX(${interpolate(p, [0, 1], [-80, 0])}px)`,
              }}
            >
              <span style={{color: C.cyan}}>▸</span> {rich(b)}
            </div>
          );
        })}
      </div>
    </Centered>
  );
};

// End card with channel name and subscribe prompt.
export const Outro: React.FC<SceneProps> = ({scene}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const s = useStage();
  const p = spring({frame, fps, config: {damping: 12}});
  const bell = Math.sin(frame / 3) * 12 * Math.max(0, 1 - frame / 60);
  return (
    <Centered>
      <div style={{fontSize: s.vertical ? 84 : 90, fontWeight: 800, transform: `scale(${p})`}}>
        College<span style={{color: C.accent}}>Lancer</span>.com
      </div>
      {scene.title ? (
        <div style={{fontSize: s.vertical ? 48 : 46, color: C.sub, marginTop: 24, opacity: p}}>{scene.title}</div>
      ) : null}
      <div
        style={{
          marginTop: 60,
          fontSize: s.vertical ? 54 : 50,
          fontWeight: 800,
          background: '#ff0033',
          borderRadius: 18,
          padding: '18px 46px',
          opacity: interpolate(frame, [15, 30], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'}),
        }}
      >
        {(scene.data?.subscribe as string) ?? 'SUBSCRIBE'} <span style={{display: 'inline-block', transform: `rotate(${bell}deg)`}}>🔔</span>
      </div>
    </Centered>
  );
};
