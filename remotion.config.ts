import {Config} from '@remotion/cli/config';

// Tuned for this laptop (2-core i3, 6 GB RAM, Intel HD 3000):
// 2 render threads, software-only graphics, JPEG frames (faster than PNG).
Config.setConcurrency(2);
Config.setChromiumOpenGlRenderer('swangle');
Config.setVideoImageFormat('jpeg');
Config.setJpegQuality(90);
Config.setCodec('h264');
Config.setCrf(20);
Config.setEntryPoint('src/index.ts');
