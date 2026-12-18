// Renders one still per scene (late in the scene, like mkstills.py) for every video whose id starts with a prefix.
// Usage: node tools/stills.js <PREFIX> <OUTDIR>   (run after `npx remotion bundle --out-dir out/bundle`)
const fs = require('fs');
const {execFileSync} = require('child_process');
const [prefix, outDir = 'stills'] = process.argv.slice(2);
if (!/^[A-Za-z0-9_-]+$/.test(prefix || '')) throw new Error('Bad prefix: ' + prefix);
const FPS = 30, GAP = 0.35, TAIL = 0.4;
fs.mkdirSync(outDir, {recursive: true});
const ids = fs.readdirSync('public/videos').filter(d => d.startsWith(prefix) &&
  fs.existsSync(`public/videos/${d}/timeline.json`)).sort();
let fails = 0;
for (const vid of ids) {
  const comp = /-S\d\d(-|$)/.test(vid) ? 'Short' : 'Long';
  const t = JSON.parse(fs.readFileSync(`public/videos/${vid}/timeline.json`, 'utf8').replace(/^﻿/, ''));
  let c = 0;
  t.scenes.forEach((s, i) => {
    const starts = []; let local = 0;
    for (const l of s.lines) { starts.push(local); local += Math.ceil(((l.seconds ?? 2) + (l.hold ?? 0) + GAP) * FPS); }
    const dur = local + Math.ceil(TAIL * FPS);
    const f = c + Math.min(starts[starts.length - 1] + 75, dur - 5);
    const out = `${outDir}/${vid}_${String(i).padStart(2, '0')}.png`;
    for (let k = 0; k < 2; k++) {
      try {
        execFileSync('npx', ['remotion', 'still', 'out/bundle', comp, out, `--props={"videoId":"${vid}"}`,
          `--frame=${f}`, '--scale=0.5', '--log=error'], {stdio: 'inherit'});
        break;
      } catch (e) { if (k) { fails++; console.log('FAIL', out); } }
    }
    c += dur;
  });
  console.log('done', vid, t.scenes.length);
}
if (fails) console.log(fails, 'stills failed');
