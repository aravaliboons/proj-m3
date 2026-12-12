import React from 'react';
import {AbsoluteFill, CalculateMetadataFunction, Freeze, staticFile} from 'remotion';
import {Video, layout} from './Video';
import {C, FONT} from './theme';
import {Timeline} from './types';

// YouTube thumbnail (1920x1080, rendered at 2/3 scale = 1280x720).
// Left: a short bold hook (2-5 words, *stars* = yellow). Right: one frozen frame of the video itself,
// taken during the last line of scene `scene` (fully drawn, before it fades; caption hidden). On-screen text is English in every
// language version; `tag` is the small chip on top, e.g. "PHYSICS · IN HINDI".
export type ThumbProps = {
  videoId: string;
  text: string;
  scene: number;
  tag: string;
  timeline?: Timeline;
  freezeAt?: number;
};

export const calcThumb: CalculateMetadataFunction<ThumbProps> = async ({props}) => {
  const res = await fetch(staticFile(`videos/${props.videoId}/timeline.json`));
  if (!res.ok) throw new Error(`No timeline for ${props.videoId}`);
  const timeline = (await res.json()) as Timeline;
  const lay = layout(timeline);
  const s = lay.scenes[props.scene];
  if (!s) throw new Error(`${props.videoId} has no scene ${props.scene}`);
  return {durationInFrames: lay.total, props: {...props, timeline, freezeAt: s.from + Math.min(s.lineStarts[s.lineStarts.length - 1] + 75, s.duration - 20)}};
};

const W = 1920;
const H = 1080;
const SHOT = 0.6; // size of the frozen frame
const TEXT_W = 820; // width of the hook text box

export const Thumbnail: React.FC<ThumbProps> = ({videoId, text, tag, timeline, freezeAt}) => {
  const parts = text.split('*');
  const len = text.replace(/\*/g, '').length;
  // narrower box (keeps the hook mostly off the picture); a long word shrinks the font so it still fits on one line
  const longest = Math.max(...text.replace(/\*/g, '').split(/\s+/).map((w) => w.length));
  const size = Math.min(len <= 16 ? 178 : len <= 24 ? 156 : len <= 32 ? 136 : 120, Math.floor(TEXT_W / (longest * 0.64)));
  const sw = W * SHOT;
  const sh = H * SHOT;
  return (
    <AbsoluteFill style={{background: `radial-gradient(circle at 30% 40%, ${C.bg2}, ${C.bg1} 75%)`, fontFamily: FONT}}>
      {/* frozen frame of the video, right side, with a yellow frame and glow */}
      <div
        style={{
          position: 'absolute',
          right: 50,
          top: (H - sh) / 2 + 40,
          width: sw,
          height: sh,
          borderRadius: 34,
          overflow: 'hidden',
          border: `10px solid ${C.accent}`,
          boxShadow: `0 0 80px rgba(255,204,51,0.45), 0 30px 60px rgba(0,0,0,0.6)`,
          transform: 'rotate(2deg)',
        }}
      >
        <div style={{width: W, height: H, transform: `scale(${SHOT})`, transformOrigin: 'top left'}}>
          {timeline ? (
            <Freeze frame={freezeAt ?? 0}>
              <Video videoId={videoId} timeline={timeline} hideCaptions />
            </Freeze>
          ) : null}
        </div>
      </div>
      {/* dark fade so the hook text stays readable where it overlaps the picture */}
      <AbsoluteFill style={{background: 'linear-gradient(90deg, rgba(11,16,38,0.96) 0%, rgba(11,16,38,0.85) 38%, rgba(11,16,38,0) 52%)'}} />
      {/* subject / language chip */}
      <div
        style={{
          position: 'absolute',
          left: 80,
          top: 80,
          padding: '14px 34px',
          borderRadius: 999,
          background: C.cyan,
          color: C.bg1,
          fontWeight: 800,
          fontSize: 44,
          letterSpacing: 3,
        }}
      >
        {tag}
      </div>
      {/* the hook */}
      <div
        style={{
          position: 'absolute',
          left: 80,
          top: 210,
          width: TEXT_W,
          height: 680,
          display: 'flex',
          alignItems: 'center',
          fontWeight: 800,
          fontSize: size,
          lineHeight: 1.08,
          color: C.text,
          textShadow: '0 8px 24px rgba(0,0,0,0.9), 0 0 4px rgba(0,0,0,0.9)',
        }}
      >
        <div>
          {parts.map((p, i) => (
            <span key={i} style={{color: i % 2 ? C.accent : C.text}}>
              {p}
            </span>
          ))}
        </div>
      </div>
      <div style={{position: 'absolute', left: 84, bottom: 64, color: C.sub, fontWeight: 600, fontSize: 46}}>
        CollegeLancer.com
      </div>
    </AbsoluteFill>
  );
};
