// 같은 과자(이름, 공백 제거)의 기록이 3개를 넘으면 가장 오래된 것부터 지운다.
// 지울 수 있는 것은 폰에서 올라온 data\products-phone\*.json 뿐(앱 자료 products\ 는 빌드에서 페이지만 안 냄).
// 사용: node prune.mjs          → 지울 파일 경로를 한 줄씩 찍기만 한다(아무것도 안 지움)
//       node prune.mjs --delete → 실제로 지운다(손으로 정리할 때. 자동 빌드는 찍힌 목록을 git rm 에 넘긴다)
import { rmSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { loadProducts } from './build.mjs';
import { keepRecent } from './src/product.mjs';

const here = dirname(fileURLToPath(import.meta.url));

/** 지울 products-phone 파일들(저장소 기준 경로, data/products-phone/<파일>). */
export function overflowFiles(dataDir = join(here, 'data')) {
  const { dropped } = keepRecent(loadProducts(dataDir, () => {}));
  return dropped.filter(e => e.phone).map(e => e.file).sort();
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const files = overflowFiles();
  if (process.argv.includes('--delete')) for (const f of files) rmSync(join(here, f), { force: true });
  for (const f of files) console.log(f);
}
