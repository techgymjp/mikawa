// アプリ（--app）や配布用のファイルを www/ にまとめる。GitHub Pages はリポジトリのファイルをそのまま出すので、ふだんの Web 版には要らない
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), out = path.join(root, 'www'), app = process.argv.includes('--app');
fs.rmSync(out, { recursive: true, force: true });
for (const d of ['index.html', 'css', 'js', 'vendor', 'assets']) fs.cpSync(path.join(root, d), path.join(out, d), { recursive: true });
if (app) {
  const edit = (f, fn) => { const p = path.join(out, f), a = fs.readFileSync(p, 'utf8'), b = fn(a); if (a === b) throw new Error(`${f}: 書きかえる所が見つからない`); fs.writeFileSync(p, b); };
  // 本番の広告は、Google Play 用のビルド（ADMOB_MODE=production）だけで使う
  const ads = process.env.ADMOB_MODE === 'production' ? 'production' : 'test';
  const version = process.env.VERSION_CODE ? `v${process.env.VERSION_NAME || JSON.parse(fs.readFileSync(path.join(root, 'package.json'))).version} (build ${process.env.VERSION_CODE})` : 'dev';
  fs.writeFileSync(path.join(out, 'js', 'build-info.js'), `// ビルド時に生成\nwindow.APP_BUILD = ${JSON.stringify({ ads, version })};\n`);
  // Web 版だけのもの（試験用の入口、シェア画像とその指定）を取り除く
  edit('js/main.js', s => s.split('\n').filter(l => !l.includes('@web-only')).join('\n'));
  edit('index.html', s => s.split('\n').filter(l => !/property="og:|name="twitter:|rel="canonical"/.test(l)).join('\n').replace('<script type="module"', '<script src="js/build-info.js"></script>\n<script type="module"'));
  fs.rmSync(path.join(out, 'assets', 'ogp.jpg'));
  console.log(`www/ を作成（アプリ用、広告 ${ads}、${version}）`);
} else console.log('www/ を作成（Web 用）');
