// 文言の数と、動きの決まりを確かめる：node tests/check.mjs
import fs from 'node:fs';
import { raw, KEYS, chunks } from '../js/i18n.js';
import { CFG, STAGES, WAR } from '../js/config.js';
let bad = 0; const ok = (c, m) => { if (!c) { bad++; console.error('NG', m); } };
ok(Object.keys(raw).length === 20, '20言語');
for (const [l, a] of Object.entries(raw)) {
  ok(a.length === KEYS.length, `${l}: ${a.length}/${KEYS.length}`);
  a.forEach((s, i) => ok(s && s.trim(), `${l}.${KEYS[i]} が空`));
  const g = k => a[KEYS.indexOf(k)] || '';
  ok(/\{n\}/.test(g('shareWin')) && /\{s\}/.test(g('shareWin')) && /\{d\}/.test(g('shareLose')), `${l}: シェア文`);
}
ok(STAGES.length === 8, '8場面');
ok(STAGES.every((s, i) => (s.suit === 'fern') === (i === 0)), 'シダの葉の具足は1場面目だけ');
ok(CFG.cue + CFG.turn >= 0.25 + CFG.stopLagMax, '合図を見て0.25秒で離しても間に合わない');
ok(STAGES.filter(s => s.battle).length === 4 && STAGES.every(s => !s.battle || (s.waves.length && ['fort', 'lord', 'escape'].includes(s.goal))), '合戦の場面');
ok(WAR.arrowR / WAR.speed + .3 < WAR.arrowWarn, '矢の印を見て0.3秒で動いても逃げきれない');
for (const k of ['h1', 'h2', 'h3', 'h4', 'h5', 'bhow', 't1', 't2', 't3', 't4', 't5', 't6', 't7', 't8', 'story', 'truth', 'epi']) { const s = raw.ja[KEYS.indexOf(k)], c = chunks(s); ok(c.join('') === s && Math.max(...c.map(x => x.length)) <= 15, `${k}: 改行できる所がない ${c.filter(x => x.length > 15)}`); }
for (const l of Object.keys(raw)) if (l !== 'ja') {
  const d = new URL(`../${l}/`, import.meta.url), h = fs.existsSync(new URL('index.html', d)) ? fs.readFileSync(new URL('index.html', d), 'utf8') : '';
  ok(h.includes(`content="${CFG.url}${l}/ogp.jpg"`) && fs.existsSync(new URL('ogp.jpg', d)), `${l}: 共有用ページ`);
}
console.log(bad ? `${bad} 件の失敗` : 'OK'); process.exit(bad ? 1 : 0);
