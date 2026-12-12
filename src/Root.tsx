import React from 'react';
import {CalculateMetadataFunction, Composition, staticFile} from 'remotion';
import {Video, layout} from './Video';
import {Avatar} from './Avatar';
import {Thumbnail, calcThumb} from './Thumbnail';
import {FPS} from './theme';
import {Timeline, VideoProps} from './types';

// Loads public/videos/<videoId>/timeline.json (made by tools/tts.py) and sizes the video to it.
const calc: CalculateMetadataFunction<VideoProps> = async ({props}) => {
  const res = await fetch(staticFile(`videos/${props.videoId}/timeline.json`));
  if (!res.ok) throw new Error(`No timeline for ${props.videoId}. Run: python tools/tts.py public/videos/${props.videoId}/script.json`);
  const timeline = (await res.json()) as Timeline;
  return {durationInFrames: layout(timeline).total, props: {...props, timeline}};
};

// Short = YouTube Shorts 1080x1920. Long = normal YouTube 1920x1080.
// Choose the video with --props='{"videoId":"..."}' when rendering.
export const Root: React.FC = () => (
  <>
    <Composition
      id="Short"
      component={Video}
      width={1080}
      height={1920}
      fps={FPS}
      durationInFrames={300}
      defaultProps={{videoId: 'DEMO-SHORT'}}
      calculateMetadata={calc}
    />
    <Composition
      id="Long"
      component={Video}
      width={1920}
      height={1080}
      fps={FPS}
      durationInFrames={300}
      defaultProps={{videoId: 'DEMO-SHORT'}}
      calculateMetadata={calc}
    />
    <Composition
      id="Thumb"
      component={Thumbnail}
      width={1920}
      height={1080}
      fps={FPS}
      durationInFrames={1}
      defaultProps={{videoId: 'P12-01-01-EN', text: 'Like charges *repel*. Why?', scene: 6, tag: 'PHYSICS'}}
      calculateMetadata={calcThumb}
    />
    <Composition id="Avatar" component={Avatar} width={1080} height={1080} fps={FPS} durationInFrames={1} />
  </>
);
