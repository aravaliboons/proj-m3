export type Line = {
  say: string; // spoken text (voice-over)
  show: string; // caption on screen
  audio?: string; // set by tools/tts.py
  seconds?: number; // set by tools/tts.py
  hold?: number; // extra silence after the line (seconds), e.g. MCQ think time
};

export type Scene = {
  type: string; // which scene component to use (see scenes/index.tsx)
  title?: string;
  data?: Record<string, unknown>;
  lines: Line[];
};

export type Timeline = {
  id: string;
  format: 'short' | 'long';
  scenes: Scene[];
};

export type VideoProps = {
  videoId: string;
  timeline?: Timeline;
  hideCaptions?: boolean; // used by the thumbnail, which shows one frozen frame without its caption
};

// What every scene component receives
export type SceneProps = {
  scene: Scene;
  lineStarts: number[]; // frame (relative to scene start) at which each line begins
  durationInFrames: number;
};
