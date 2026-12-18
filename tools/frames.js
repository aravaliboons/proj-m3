// Prints a video's total frame count and how to split it into pieces, for the online render.
// Usage: node tools/frames.js <VIDEO_ID> <PIECES>
// Uses the same rule as layout() in src/Video.tsx (keep the two in step).
const fs = require('fs');
const [videoId, piecesArg = '8'] = process.argv.slice(2);
if (!/^[A-Za-z0-9_-]+$/.test(videoId || '')) throw new Error('Bad video id: ' + videoId);
const FPS = 30, LINE_GAP_SEC = 0.35, SCENE_TAIL_SEC = 0.4;
const t = JSON.parse(fs.readFileSync(`public/videos/${videoId}/timeline.json`, 'utf8').replace(/^﻿/, ''));
let total = 0;
for (const s of t.scenes) {
  for (const l of s.lines) total += Math.ceil(((l.seconds ?? 2) + (l.hold ?? 0) + LINE_GAP_SEC) * FPS);
  total += Math.ceil(SCENE_TAIL_SEC * FPS);
}
total = Math.max(total, 1);
const pieces = Math.max(1, Math.min(20, parseInt(piecesArg, 10) || 1, Math.ceil(total / 150)));
const size = Math.ceil(total / pieces);
const include = [];
for (let i = 0; i * size < total; i++) {
  include.push({i: String(i).padStart(2, '0'), a: i * size, b: Math.min(total, (i + 1) * size) - 1});
}
console.log(`total=${total}`);
console.log(`matrix=${JSON.stringify({include})}`);
