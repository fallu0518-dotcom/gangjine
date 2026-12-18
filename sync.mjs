// 앱 자료(shop.json, products\*.json)를 data\ 로 복사한다. 앱 폴더는 읽기만 한다.
// 경로는 환경변수 APP_DATA 로 바꿀 수 있다.
import { copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const from = process.env.APP_DATA || 'H:\\라벨프린터\\app\\data';
const to = new URL('./data/', import.meta.url);

if (!existsSync(join(from, 'shop.json'))) {
  console.error(`앱 자료를 찾지 못했습니다: ${from} (APP_DATA 로 경로를 정해 주세요)`);
  process.exit(1);
}
// 앱의 name = 소분업소(과자 라벨), 홈페이지 머리말·빙수 소개의 가게 이름은 brand. 앱에는 brand 가 없으므로 이쪽 값을 지킨다.
const BRAND = '강지네 옛날팥빙수';
const shop = JSON.parse(readFileSync(join(from, 'shop.json'), 'utf8'));
let old = {};
try { old = JSON.parse(readFileSync(new URL('shop.json', to), 'utf8')); } catch { /* 처음 */ }
shop.brand = shop.brand || old.brand || BRAND;
writeFileSync(new URL('shop.json', to), JSON.stringify(shop, null, 2) + '\n');
const out = new URL('products/', to);
rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });
const files = readdirSync(join(from, 'products')).filter(f => f.endsWith('.json'));
for (const f of files) copyFileSync(join(from, 'products', f), new URL(f, out));
console.log(`shop.json + 품목 ${files.length}개 → data\\`);
