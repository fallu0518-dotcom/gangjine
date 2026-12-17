// dist\ 를 지우고 다시 만든다. 입력: data\ · 그림\ · static\ · src\ · 글꼴 꾸러미.
import { copyFileSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { isPrintable, validateProduct } from './src/product.mjs';
import { renderHome, renderNotFound, renderProduct, renderSnacks } from './src/render.mjs';
import { findPics } from './src/pics.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const readJson = p => JSON.parse(readFileSync(p, 'utf8'));

/** products + products-phone 을 합친다(같은 id 는 products 가 이김). 검사에 떨어진 파일은 건너뛰고 알린다. */
export function loadProducts(dataDir, warn = console.warn) {
  const byId = new Map();
  for (const sub of ['products', 'products-phone']) {
    const dir = join(dataDir, sub);
    if (!existsSync(dir)) continue;
    for (const f of readdirSync(dir).filter(f => f.endsWith('.json')).sort()) {
      let raw;
      try { raw = readJson(join(dir, f)); } catch (e) { warn(`건너뜀 ${sub}/${f}: JSON 이 아님`); continue; }
      const r = validateProduct(raw);
      if (!r.ok) { warn(`건너뜀 ${sub}/${f}: ${r.errors.join(', ')}`); continue; }
      if (byId.has(r.value.id)) { if (sub === 'products-phone') warn(`건너뜀 ${sub}/${f}: 같은 id 가 products 에 있음`); continue; }
      byId.set(r.value.id, r.value);
    }
  }
  return [...byId.values()];
}

function copyFonts(out) {
  const fontsOut = join(out, 'assets', 'fonts');
  mkdirSync(join(fontsOut, 'files'), { recursive: true });
  const sets = [['nanum-myeongjo', ['korean-800.css', 'latin-800.css']], ['gowun-dodum', ['korean-400.css', 'latin-400.css']]];
  let css = '';
  for (const [pkg, files] of sets) {
    const dir = join(here, 'node_modules', '@fontsource', pkg);
    for (const f of files) {
      // woff2 만 싣는다(지금 쓰는 브라우저는 모두 읽음). 파일 크기가 절반이 된다.
      const text = readFileSync(join(dir, f), 'utf8').replace(/,\s*url\(\.\/files\/[^)]+\.woff\) format\('woff'\)/g, '');
      css += text + '\n';
      for (const [, file] of text.matchAll(/url\(\.\/files\/([^)]+)\)/g)) copyFileSync(join(dir, 'files', file), join(fontsOut, 'files', file));
    }
  }
  writeFileSync(join(fontsOut, 'fonts.css'), css);
}

export function build({ dataDir = join(here, 'data'), picDir = join(here, '그림'), out = join(here, 'dist'), log = console.log, warn = console.warn } = {}) {
  const shop = readJson(join(dataDir, 'shop.json'));
  const home = readJson(join(dataDir, 'home.json'));
  const images = readJson(join(dataDir, 'images.json'));
  const sales = existsSync(join(dataDir, 'sales.json')) ? readJson(join(dataDir, 'sales.json')) : {};
  const pics = findPics(picDir, images);
  const ctx = { shop, home, images, pics, sales };

  const all = loadProducts(dataDir, warn);
  const printable = all.filter(isPrintable).sort((a, b) => a.name.localeCompare(b.name, 'ko'));
  for (const p of all.filter(p => !isPrintable(p))) warn(`페이지 안 만듦(확인 안 된 칸이 있음): ${p.id}`);

  rmSync(out, { recursive: true, force: true });
  mkdirSync(join(out, 'assets'), { recursive: true });
  copyFonts(out);
  for (const f of ['site.css', 'site.js']) copyFileSync(join(here, 'src', f), join(out, 'assets', f));
  for (const f of readdirSync(join(here, 'static'))) copyFileSync(join(here, 'static', f), join(out, 'assets', f));
  if (Object.keys(pics).length) {
    mkdirSync(join(out, 'img'), { recursive: true });
    for (const p of Object.values(pics)) copyFileSync(join(picDir, p.file), join(out, 'img', p.file));
  }

  writeFileSync(join(out, 'index.html'), renderHome(ctx, printable));
  mkdirSync(join(out, 'snacks'), { recursive: true });
  writeFileSync(join(out, 'snacks', 'index.html'), renderSnacks(ctx, printable));
  for (const p of printable) {
    mkdirSync(join(out, 'p', p.id), { recursive: true });
    writeFileSync(join(out, 'p', p.id, 'index.html'), renderProduct(ctx, p));
  }
  writeFileSync(join(out, '404.html'), renderNotFound(ctx));
  writeFileSync(join(out, '.nojekyll'), '');
  const missing = Object.keys(images).filter(n => !pics[n]);
  log(`첫 페이지 · 과자 목록 · 표시사항 ${printable.length}개 · 404 → ${out}`);
  if (missing.length) log(`그림 없음(빈 자리로 냄): ${missing.join(' ')}`);
  return { printable, pics };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) build();
