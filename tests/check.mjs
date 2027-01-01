// 文言の数と、動きの決まりを確かめる：node tests/check.mjs
import { raw, KEYS } from '../js/i18n.js';
import { CFG, STAGES } from '../js/config.js';
let bad = 0; const ok = (c, m) => { if (!c) { bad++; console.error('NG', m); } };
ok(Object.keys(raw).length === 20, '20言語');
for (const [l, a] of Object.entries(raw)) {
  ok(a.length === KEYS.length, `${l}: ${a.length}/${KEYS.length}`);
  a.forEach((s, i) => ok(s && s.trim(), `${l}.${KEYS[i]} が空`));
  const g = k => a[KEYS.indexOf(k)] || '';
  ok(/\{n\}/.test(g('shareWin')) && /\{s\}/.test(g('shareWin')) && /\{d\}/.test(g('shareLose')), `${l}: シェア文`);
}
ok(STAGES.length === 8, '8場面');
ok(CFG.cue + CFG.turn >= 0.25 + CFG.stopLagMax, '合図を見て0.25秒で離しても間に合わない');
console.log(bad ? `${bad} 件の失敗` : 'OK'); process.exit(bad ? 1 : 0);
