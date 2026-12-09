import {useVideoConfig} from 'remotion';

// The area where scene visuals go (keeps clear of the watermark and captions).
export const useStage = () => {
  const {width, height} = useVideoConfig();
  const vertical = height > width;
  if (vertical) {
    return {x: 60, y: 220, w: width - 120, h: height * 0.66 - 260, vertical};
  }
  return {x: 120, y: 90, w: width - 240, h: height - 240, vertical};
};
