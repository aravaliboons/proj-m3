import React from 'react';
import {AbsoluteFill, random, useCurrentFrame, useVideoConfig} from 'remotion';
import {C} from '../theme';

// Dark gradient with slowly drifting faint particles.
export const Background: React.FC = () => {
  const frame = useCurrentFrame();
  const {width, height} = useVideoConfig();
  const dots = new Array(28).fill(0).map((_, i) => {
    const x = random(`x${i}`) * width;
    const y = (random(`y${i}`) * height - frame * (0.2 + random(`s${i}`) * 0.5)) % height;
    const r = 2 + random(`r${i}`) * 4;
    return <circle key={i} cx={x} cy={y < 0 ? y + height : y} r={r} fill={C.cyan} opacity={0.12} />;
  });
  return (
    <AbsoluteFill style={{background: `radial-gradient(circle at 50% 35%, ${C.bg2}, ${C.bg1} 70%)`}}>
      <svg width={width} height={height}>{dots}</svg>
    </AbsoluteFill>
  );
};
