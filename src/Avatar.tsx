import React from 'react';
import {AbsoluteFill} from 'remotion';
import {C} from './theme';

// Channel profile picture (YouTube + Instagram): a smiling graduate in cap and gown, holding a diploma.
// Kept inside the central circle because both platforms crop profile pictures to a circle.
const SKIN = '#f1c27d';
const SKIN_D = '#d9a35f';
const HAIR = '#2b1d14';
const GOWN = '#2a3a9e';
const GOWN_D = '#1e2a78';
const CAP = '#11152e';

export const Avatar: React.FC = () => (
  <AbsoluteFill>
    <svg width={1080} height={1080} viewBox="0 0 1080 1080">
      <defs>
        <radialGradient id="bg" cx="50%" cy="42%" r="65%">
          <stop offset="0%" stopColor="#2c3a86" />
          <stop offset="60%" stopColor={C.bg2} />
          <stop offset="100%" stopColor={C.bg1} />
        </radialGradient>
        <clipPath id="circle"><circle cx={540} cy={540} r={540} /></clipPath>
      </defs>
      <rect width={1080} height={1080} fill={C.bg1} />
      <g clipPath="url(#circle)">
        <rect width={1080} height={1080} fill="url(#bg)" />
        {/* soft glow behind the head */}
        <circle cx={540} cy={470} r={300} fill={C.cyan} opacity={0.10} />
        {/* sparkles */}
        {[[220, 300, 16], [860, 260, 20], [190, 620, 12], [900, 600, 14], [300, 170, 10], [790, 150, 12]].map(([x, y, r], i) => (
          <path key={i} d={`M ${x} ${y - r * 2} L ${x + r * 0.5} ${y - r * 0.5} L ${x + r * 2} ${y} L ${x + r * 0.5} ${y + r * 0.5} L ${x} ${y + r * 2} L ${x - r * 0.5} ${y + r * 0.5} L ${x - r * 2} ${y} L ${x - r * 0.5} ${y - r * 0.5} Z`} fill={C.accent} opacity={0.85} />
        ))}

        {/* gown */}
        <path d="M 250 1080 C 250 860 360 735 540 725 C 720 735 830 860 830 1080 Z" fill={GOWN} />
        <path d="M 540 725 C 470 728 420 745 385 770 L 540 1080 L 695 770 C 660 745 610 728 540 725 Z" fill={GOWN_D} />
        {/* stole (yellow) */}
        <path d="M 455 735 L 405 760 L 470 1080 L 520 1080 Z" fill={C.accent} />
        <path d="M 625 735 L 675 760 L 610 1080 L 560 1080 Z" fill={C.accent} />
        {/* collar */}
        <path d="M 480 728 L 540 830 L 600 728 Z" fill="#ffffff" />
        {/* neck */}
        <rect x={505} y={640} width={70} height={95} rx={20} fill={SKIN_D} />

        {/* head */}
        <circle cx={540} cy={545} r={135} fill={SKIN} />
        <ellipse cx={406} cy={555} rx={22} ry={34} fill={SKIN_D} />
        <ellipse cx={674} cy={555} rx={22} ry={34} fill={SKIN_D} />
        {/* hair under the cap */}
        <path d="M 405 520 C 410 445 470 410 540 410 C 610 410 670 445 675 520 C 640 480 600 470 540 470 C 480 470 440 480 405 520 Z" fill={HAIR} />
        {/* face */}
        <ellipse cx={490} cy={560} rx={14} ry={18} fill={HAIR} />
        <ellipse cx={590} cy={560} rx={14} ry={18} fill={HAIR} />
        <path d="M 470 530 Q 490 518 510 530" stroke={HAIR} strokeWidth={8} fill="none" strokeLinecap="round" />
        <path d="M 570 530 Q 590 518 610 530" stroke={HAIR} strokeWidth={8} fill="none" strokeLinecap="round" />
        <path d="M 485 615 Q 540 665 595 615" stroke="#8a3b2a" strokeWidth={10} fill="none" strokeLinecap="round" />
        <circle cx={460} cy={600} r={18} fill="#ff8a7a" opacity={0.35} />
        <circle cx={620} cy={600} r={18} fill="#ff8a7a" opacity={0.35} />

        {/* mortarboard: skull cap + flat board + tassel */}
        <path d="M 410 440 C 420 395 470 380 540 380 C 610 380 660 395 670 440 L 670 470 C 620 450 460 450 410 470 Z" fill={CAP} />
        <path d="M 540 300 L 800 375 L 540 450 L 280 375 Z" fill={CAP} />
        <path d="M 540 300 L 800 375 L 540 450 L 280 375 Z" fill="none" stroke="#2c3566" strokeWidth={6} />
        <circle cx={540} cy={375} r={13} fill={C.accent} />
        <path d="M 540 375 L 760 395 L 762 500" stroke={C.accent} strokeWidth={9} fill="none" strokeLinecap="round" />
        <path d="M 748 495 L 776 495 L 784 560 L 740 560 Z" fill={C.accent} />

        {/* rolled diploma held across the chest */}
        <g transform="rotate(-18 560 905)">
          <rect x={390} y={875} width={340} height={64} rx={32} fill="#fff6dc" stroke="#e2d2a4" strokeWidth={4} />
          <ellipse cx={722} cy={907} rx={16} ry={32} fill="#eadcb2" />
          <rect x={545} y={872} width={34} height={70} fill={C.danger} />
          <path d="M 562 942 L 540 1000 M 562 942 L 588 1000" stroke={C.danger} strokeWidth={12} strokeLinecap="round" />
        </g>
        {/* hands */}
        <circle cx={420} cy={960} r={36} fill={SKIN} />
        <circle cx={690} cy={862} r={36} fill={SKIN} />
      </g>
      <circle cx={540} cy={540} r={526} fill="none" stroke={C.accent} strokeWidth={22} />
    </svg>
  </AbsoluteFill>
);
