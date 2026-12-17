// 빌드를 임시 폴더에 돌려 결과 파일과 링크를 본다.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, posix } from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from '../build.mjs';

const here = fileURLToPath(new URL('..', import.meta.url));
const tmp = mkdtempSync(join(tmpdir(), 'gangjine-'));
const data = join(tmp, 'data');
cpSync(join(here, 'data'), data, { recursive: true });
rmSync(join(data, 'products-phone'), { recursive: true, force: true });
mkdirSync(join(data, 'products-phone'));

const good = JSON.parse(readFileSync(join(data, 'products', readdirSync(join(data, 'products')).find(f => f.endsWith('.json'))), 'utf8'));
// 폰에서 올라온 품목: 하나는 정상, 하나는 틀림, 하나는 인쇄 못 함, 하나는 products 와 같은 id
writeFileSync(join(data, 'products-phone', 'u1734400000000-01.json'), JSON.stringify({ ...good, id: 'u1734400000000-01', name: '폰<과자>' }));
writeFileSync(join(data, 'products-phone', 'bad.json'), JSON.stringify({ id: 'bad', name: 1 }));
writeFileSync(join(data, 'products-phone', 'broken.json'), '{ 아님');
writeFileSync(join(data, 'products-phone', 'u1734400000001-01.json'), JSON.stringify({ ...good, id: 'u1734400000001-01', storage: null }));
writeFileSync(join(data, 'products-phone', 'dup.json'), JSON.stringify({ ...good, name: '덮어쓰기 시도' }));

const out = join(tmp, 'dist');
const warns = [];
const { printable } = build({ dataDir: data, picDir: join(tmp, '그림-없음'), out, log: () => {}, warn: m => warns.push(m) });

test('틀린 파일은 건너뛰고 빌드는 계속된다', () => {
  assert.ok(warns.some(w => w.includes('bad.json')));
  assert.ok(warns.some(w => w.includes('broken.json')));
  assert.ok(warns.some(w => w.includes('dup.json')));
});
test('폰 품목도 페이지가 생기고, 인쇄 못 하는 품목은 페이지가 없다', () => {
  assert.ok(existsSync(join(out, 'p', 'u1734400000000-01', 'index.html')));
  assert.ok(!existsSync(join(out, 'p', 'u1734400000001-01')));
  assert.ok(readFileSync(join(out, 'p', 'u1734400000000-01', 'index.html'), 'utf8').includes('폰&lt;과자&gt;'));
});
test('같은 id 는 products 가 이긴다', () => {
  const h = readFileSync(join(out, 'p', good.id, 'index.html'), 'utf8');
  assert.ok(h.includes(good.name.replace(/</g, '&lt;')));
  assert.ok(!h.includes('덮어쓰기 시도'));
});
test('필요한 파일이 모두 있다', () => {
  for (const f of ['index.html', 'snacks/index.html', '404.html', 'assets/site.css', 'assets/site.js', 'assets/fonts/fonts.css', 'assets/paper.webp', 'assets/seal.webp', 'assets/soban.webp'])
    assert.ok(existsSync(join(out, f)), f);
  assert.ok(!existsSync(join(out, 'img')));
  assert.equal(printable.length, readdirSync(join(out, 'p')).length);
});

function htmlFiles(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap(e => e.isDirectory() ? htmlFiles(join(dir, e.name)) : e.name.endsWith('.html') ? [join(dir, e.name)] : []);
}

test('모든 상대 링크 · 글꼴 주소가 실제 파일로 이어진다', () => {
  const files = htmlFiles(out);
  for (const file of files) {
    const html = readFileSync(file, 'utf8').replace(/<script>[\s\S]*?<\/script>/g, '');
    const rel = posix.normalize(file.slice(out.length + 1).replace(/\\/g, '/'));
    // 404 는 <base> 로 사이트 뿌리를 기준으로 삼는다.
    const from = file.endsWith('404.html') ? '' : posix.dirname(rel);
    const ids = new Set([...html.matchAll(/ id="([^"]+)"/g)].map(m => m[1]));
    for (const [, attr, url] of html.matchAll(/\s(href|src)="([^"]+)"/g)) {
      assert.ok(!url.startsWith('/'), `${rel}: ${url}`);
      if (/^(https?:|tel:|mailto:)/.test(url)) continue;
      const [path, hash] = url.split('#');
      if (!path) { assert.ok(ids.has(hash), `${rel}: #${hash}`); continue; }
      let target = posix.normalize(posix.join(from, path));
      if (target.startsWith('..')) assert.fail(`${rel}: 사이트 밖으로 나감 ${url}`);
      if (path.endsWith('/') || target === '.') target = posix.join(target, 'index.html');
      assert.ok(existsSync(join(out, target)), `${rel}: ${attr}=${url} → ${target}`);
      if (hash) assert.ok(readFileSync(join(out, target), 'utf8').includes(`id="${hash}"`), `${rel}: ${url}`);
    }
  }
  const css = readFileSync(join(out, 'assets', 'fonts', 'fonts.css'), 'utf8');
  for (const [, f] of css.matchAll(/url\(\.\/([^)]+)\)/g)) assert.ok(existsSync(join(out, 'assets', 'fonts', f)), f);
  assert.doesNotMatch(css, /\.woff\)/);
  const site = readFileSync(join(out, 'assets', 'site.css'), 'utf8');
  for (const [, f] of site.matchAll(/url\(([^)]+)\)/g)) assert.ok(existsSync(join(out, 'assets', f)), f);
});

test.after(() => rmSync(tmp, { recursive: true, force: true }));
void dirname;
