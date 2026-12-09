import React from 'react';
import {AbsoluteFill, useVideoConfig} from 'remotion';
import {FONT, WATERMARK} from '../theme';

// Transparent diagonal watermark running from the bottom-left corner to the top-right corner.
// Drawn above everything, at low opacity, so content stays readable underneath.
export const WATERMARK_OPACITY = 0.13;

export const Watermark: React.FC = () => {
  const {width, height} = useVideoConfig();
  const diagonal = Math.hypot(width, height);
  const angle = (-Math.atan2(height, width) * 180) / Math.PI; // rises left-to-right
  const textLength = diagonal * 0.82;
  const fontSize = Math.min(width, height) * (height > width ? 0.15 : 0.12);
  return (
    <AbsoluteFill style={{pointerEvents: 'none'}}>
      <svg width={width} height={height}>
        <text
          x={width / 2}
          y={height / 2}
          transform={`rotate(${angle} ${width / 2} ${height / 2})`}
          textAnchor="middle"
          dominantBaseline="central"
          textLength={textLength}
          lengthAdjust="spacingAndGlyphs"
          fontFamily={FONT}
          fontWeight={800}
          fontSize={fontSize}
          fill="#ffffff"
          fillOpacity={WATERMARK_OPACITY}
          stroke="#000000"
          strokeOpacity={WATERMARK_OPACITY * 0.6}
          strokeWidth={2}
        >
          {WATERMARK}
        </text>
      </svg>
    </AbsoluteFill>
  );
};
