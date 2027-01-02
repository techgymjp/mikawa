// 日本語以外の共有用ページ（<言語>/index.html）を作る：node scripts/build-share.js
// SNS は JavaScript を動かさずに読むので、言語ごとに題・説明・画像を書いたページが要る。開いた人は、すぐゲームへ移る
// 説明は docs/store/listings/listings.json の「簡単な説明」、画像は <言語>/ogp.jpg（1200×630）
import fs from 'node:fs';
import { raw, KEYS, RTL } from '../js/i18n.js';
import { CFG } from '../js/config.js';
const root = new URL('../', import.meta.url), list = JSON.parse(fs.readFileSync(new URL('docs/store/listings/listings.json', root)));
const STORE = { en: 'en-US', es: 'es-ES', pt: 'pt-BR', de: 'de-DE', fr: 'fr-FR', it: 'it-IT', ko: 'ko-KR', 'zh-Hant': 'zh-TW', id: 'id', ru: 'ru-RU', vi: 'vi', tr: 'tr-TR', th: 'th', ar: 'ar', hi: 'hi-IN', bn: 'bn-BD', ur: 'ur', sw: 'sw', ta: 'ta-IN' };
const LOCALE = { id: 'id_ID', vi: 'vi_VN', th: 'th_TH', ar: 'ar_AR', ur: 'ur_PK', sw: 'sw_KE' };
const esc = s => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
for (const [l, code] of Object.entries(STORE)) {
  const title = esc(raw[l][KEYS.indexOf('title')].replace('\n', l === 'zh-Hant' ? '' : ' ')), text = esc(list[code].short), url = `${CFG.url}${l}/`, img = `${url}ogp.jpg`;
  fs.mkdirSync(new URL(`${l}/`, root), { recursive: true });
  fs.writeFileSync(new URL(`${l}/index.html`, root), `<!DOCTYPE html>
<html lang="${l}"${RTL.includes(l) ? ' dir="rtl"' : ''}>
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${title}</title>
<meta name="description" content="${text}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="${title}">
<meta property="og:title" content="${title}">
<meta property="og:description" content="${text}">
<meta property="og:url" content="${url}">
<meta property="og:image" content="${img}">
<meta property="og:image:type" content="image/jpeg">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="${title}">
<meta property="og:locale" content="${LOCALE[l] || code.replace('-', '_')}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${title}">
<meta name="twitter:description" content="${text}">
<meta name="twitter:image" content="${img}">
<link rel="icon" href="../assets/icon.svg" type="image/svg+xml">
<script>location.replace('../');</script>
</head>
<body><a href="../">${title}</a></body>
</html>
`);
}
