// 앱 자료(shop.json, products\*.json)를 data\ 로 복사한다. 앱 폴더는 읽기만 한다.
// 경로는 환경변수 APP_DATA 로 바꿀 수 있다.
import { copyFileSync, existsSync, mkdirSync, readdirSync, rmSync } from 'node:fs';
import { join } from 'node:path';

const from = process.env.APP_DATA || 'H:\\라벨프린터\\app\\data';
const to = new URL('./data/', import.meta.url);

if (!existsSync(join(from, 'shop.json'))) {
  console.error(`앱 자료를 찾지 못했습니다: ${from} (APP_DATA 로 경로를 정해 주세요)`);
  process.exit(1);
}
copyFileSync(join(from, 'shop.json'), new URL('shop.json', to));
const out = new URL('products/', to);
rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });
const files = readdirSync(join(from, 'products')).filter(f => f.endsWith('.json'));
for (const f of files) copyFileSync(join(from, 'products', f), new URL(f, out));
console.log(`shop.json + 품목 ${files.length}개 → data\\`);
