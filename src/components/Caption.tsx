import React from 'react';
import {rich} from './rich';
import {interpolate, spring, useCurrentFrame, useVideoConfig} from 'remotion';
import {C, FONT} from '../theme';

// Caption for the current line. Text inside *stars* is highlighted in yellow.
export const Caption: React.FC<{text: string}> = ({text}) => {
  const frame = useCurrentFrame();
  const {fps, width, height} = useVideoConfig();
  const vertical = height > width;
  const pop = spring({frame, fps, config: {damping: 14, mass: 0.6}});
  const parts = text.split('*');
  return (
    <div
      style={{
        position: 'absolute',
        left: vertical ? 60 : 160,
        right: vertical ? 60 : 160,
        top: vertical ? height * 0.66 : undefined,
        bottom: vertical ? undefined : 70,
        textAlign: 'center',
        fontFamily: FONT,
        fontWeight: 800,
        fontSize: vertical ? 58 : 46,
        lineHeight: 1.25,
        color: C.text,
        textShadow: '0 4px 14px rgba(0,0,0,0.85)',
        transform: `scale(${interpolate(pop, [0, 1], [0.85, 1])})`,
        opacity: pop,
      }}
    >
      {parts.map((p, i) => (
        <span key={i} style={{color: i % 2 ? C.accent : C.text}}>
          {rich(p)}
        </span>
      ))}
    </div>
  );
};
