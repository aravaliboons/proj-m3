import {loadFont as loadPoppins} from '@remotion/google-fonts/Poppins';
import {loadFont as loadDeva} from '@remotion/google-fonts/NotoSansDevanagari';

const poppins = loadPoppins('normal', {weights: ['400', '600', '800'], subsets: ['latin']});
const deva = loadDeva('normal', {weights: ['500', '700'], subsets: ['devanagari']});

export const FONT = `${poppins.fontFamily}, ${deva.fontFamily}, sans-serif`;

export const C = {
  bg1: '#0b1026',
  bg2: '#1b2350',
  text: '#ffffff',
  sub: '#b9c3ff',
  accent: '#ffcc33', // CollegeLancer yellow highlight
  cyan: '#4fd1ff',
  water: '#4fa8ff',
  hydrogen: '#e8eefc',
  na: '#b57bff',
  cl: '#5ee08a',
  danger: '#ff5d73',
};

export const FPS = 30;
export const LINE_GAP_SEC = 0.35; // silence after each spoken line
export const SCENE_TAIL_SEC = 0.4; // extra hold at the end of each scene
export const WATERMARK = 'CollegeLancer.com';
