import React from 'react';
import {rich} from '../components/rich';
import {interpolate, spring, useCurrentFrame, useVideoConfig} from 'remotion';
import {C, FONT} from '../theme';
import {SceneProps} from '../types';
import {useStage} from '../components/stage';

const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;
const lineAt = (lineStarts: number[], i = 0) => lineStarts[Math.min(Math.max(i, 0), lineStarts.length - 1)];

type Bar = {label: string; value: number; color?: string; line?: number};

// Horizontal bar chart. data: {bars: Bar[], max?, unit?, decimals?} ; each bar grows when its `line` starts.
export const Bars: React.FC<SceneProps> = ({scene, lineStarts}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const s = useStage();
  const bars = (scene.data?.bars as Bar[]) ?? [];
  const max = (scene.data?.max as number) ?? Math.max(...bars.map((b) => b.value));
  const unit = (scene.data?.unit as string) ?? '';
  const decimals = (scene.data?.decimals as number) ?? 0;
  const titleH = scene.title ? (s.vertical ? 110 : 90) : 0;
  const rowH = Math.min((s.h - titleH) / Math.max(bars.length, 1), s.vertical ? 150 : 140);
  const labelW = s.w * (s.vertical ? 0.42 : 0.36);
  const barMax = s.w - labelW - 140;
  const font = Math.min(rowH * 0.4, s.vertical ? 46 : 46);
  return (
    <div style={{position: 'absolute', left: s.x, top: s.y, width: s.w, height: s.h, fontFamily: FONT, color: C.text, display: 'flex', flexDirection: 'column', justifyContent: 'center'}}>
      {scene.title ? (
        <div style={{height: titleH, fontSize: s.vertical ? 60 : 56, fontWeight: 800, color: C.accent, textAlign: 'center'}}>
          {scene.title}
        </div>
      ) : null}
      {bars.map((b, i) => {
        const p = spring({frame: frame - lineAt(lineStarts, b.line ?? 0) - i * 4, fps, config: {damping: 16}});
        const w = (b.value / max) * barMax * p;
        return (
          <div key={i} style={{display: 'flex', alignItems: 'center', height: rowH, opacity: interpolate(p, [0, 0.2], [0, 1], clamp)}}>
            <div style={{width: labelW, textAlign: 'right', paddingRight: 24, fontSize: font, fontWeight: 600}}>{b.label}</div>
            <div style={{width: w, height: rowH * 0.62, background: b.color ?? C.cyan, borderRadius: 12, boxShadow: '0 4px 14px rgba(0,0,0,0.35)'}} />
            <div style={{marginLeft: 18, fontSize: font * 1.1, fontWeight: 800, color: C.accent, whiteSpace: 'nowrap'}}>
              {(b.value * p).toFixed(decimals)}
              {unit}
            </div>
          </div>
        );
      })}
    </div>
  );
};

// Text with *stars*: starred parts are highlighted (yellow, or white on an already-yellow cell).
const starRich = (text: string, base: string): React.ReactNode =>
  text.includes('*') ? text.split('*').map((p, i) => <span key={i} style={{color: i % 2 ? (base === C.accent ? '#ffffff' : C.accent) : base}}>{rich(p)}</span>) : rich(text);

// Table with rows revealed one per line. data: {headers: string[], rows: string[][], rowLines?: number[], footer?}
export const Table: React.FC<SceneProps> = ({scene, lineStarts}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const s = useStage();
  const headers = (scene.data?.headers as string[]) ?? [];
  const rows = (scene.data?.rows as string[][]) ?? [];
  const rowLines = (scene.data?.rowLines as number[]) ?? rows.map((_, i) => i);
  const footer = scene.data?.footer as string | undefined;
  const footerLine = (scene.data?.footerLine as number) ?? lineStarts.length - 1;
  // Shrink text and padding for tall tables so they never run into the caption.
  const compact = rows.length > 6;
  const font = (s.vertical ? 38 : 36) * (compact ? 0.82 : 1);
  const pad = compact ? (s.vertical ? '9px 12px' : '7px 22px') : s.vertical ? '16px 14px' : '14px 26px';
  const cell: React.CSSProperties = {padding: pad, borderBottom: '2px solid #ffffff22'};
  const head = spring({frame, fps, config: {damping: 15}});
  const f = spring({frame: frame - lineAt(lineStarts, footerLine) - 10, fps, config: {damping: 14}});
  return (
    <div
      style={{
        position: 'absolute', left: s.x, top: s.y, width: s.w, height: s.h, fontFamily: FONT, color: C.text,
        display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
      }}
    >
      {scene.title ? (
        <div style={{fontSize: s.vertical ? 60 : 56, fontWeight: 800, color: C.accent, marginBottom: 30, opacity: head}}>{scene.title}</div>
      ) : null}
      <table style={{borderCollapse: 'collapse', fontSize: font, background: '#ffffff0d', borderRadius: 20}}>
        <thead>
          <tr style={{opacity: head}}>
            {headers.map((h, i) => (
              <th key={i} style={{...cell, color: C.cyan, textAlign: i ? 'center' : 'left', fontWeight: 800}}>{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r, ri) => {
            const p = spring({frame: frame - lineAt(lineStarts, rowLines[ri]) - 6, fps, config: {damping: 15}});
            return (
              <tr key={ri} style={{opacity: p, transform: `translateX(${interpolate(p, [0, 1], [-60, 0])}px)`}}>
                {r.map((c, ci) => (
                  <td key={ci} style={{...cell, textAlign: ci ? 'center' : 'left', fontWeight: ci === r.length - 1 ? 800 : 500, color: ci === r.length - 1 ? C.accent : C.text}}>
                    {starRich(c, ci === r.length - 1 ? C.accent : C.text)}
                  </td>
                ))}
              </tr>
            );
          })}
        </tbody>
      </table>
      {footer ? (
        <div style={{marginTop: 30, fontSize: font * 1.1, fontWeight: 800, color: C.accent, opacity: f, transform: `scale(${interpolate(f, [0, 1], [0.8, 1])})`}}>
          {starRich(footer, C.accent)}
        </div>
      ) : null}
    </div>
  );
};
