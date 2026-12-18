import React from 'react';
import {AbsoluteFill, Audio, Sequence, staticFile} from 'remotion';
import {Background} from './components/Background';
import {Caption} from './components/Caption';
import {Watermark} from './components/Watermark';
import {SCENES} from './scenes';
import {FPS, LINE_GAP_SEC, SCENE_TAIL_SEC} from './theme';
import {Timeline, VideoProps} from './types';

// `hold`: optional extra silence (seconds) after a line, e.g. the think-time pause of an MCQ.
const lineFrames = (seconds = 2, hold = 0) => Math.ceil((seconds + hold + LINE_GAP_SEC) * FPS);

// Frame layout of a whole video, worked out from the voice-over lengths.
export const layout = (t: Timeline) => {
  let cursor = 0;
  const scenes = t.scenes.map((scene) => {
    const lineStarts: number[] = [];
    let local = 0;
    for (const line of scene.lines) {
      lineStarts.push(local);
      local += lineFrames(line.seconds, line.hold);
    }
    const duration = local + Math.ceil(SCENE_TAIL_SEC * FPS);
    const entry = {scene, from: cursor, duration, lineStarts};
    cursor += duration;
    return entry;
  });
  return {scenes, total: Math.max(cursor, 1)};
};

export const Video: React.FC<VideoProps> = ({timeline, hideCaptions}) => {
  if (!timeline) return <AbsoluteFill style={{background: 'black'}} />;
  const {scenes} = layout(timeline);
  return (
    <AbsoluteFill>
      <Background />
      {scenes.map(({scene, from, duration, lineStarts}, si) => {
        const Comp = SCENES[scene.type];
        if (!Comp) throw new Error(`Unknown scene type "${scene.type}" (scene ${si})`);
        return (
          <Sequence key={si} from={from} durationInFrames={duration} name={`${si}: ${scene.type}`}>
            <Comp scene={scene} lineStarts={lineStarts} durationInFrames={duration} />
            {scene.lines.map((line, li) => {
              const start = lineStarts[li];
              const end = li + 1 < lineStarts.length ? lineStarts[li + 1] : duration;
              return (
                <Sequence key={li} from={start} durationInFrames={end - start} name={`line ${li}`}>
                  {line.audio ? <Audio src={staticFile(line.audio)} /> : null}
                  {hideCaptions ? null : <Caption text={line.show} />}
                </Sequence>
              );
            })}
          </Sequence>
        );
      })}
      <Watermark />
    </AbsoluteFill>
  );
};
