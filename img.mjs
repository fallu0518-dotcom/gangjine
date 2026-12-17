// 그림\원본\*.png → 그림\*.webp (품질 82, 크기 그대로). og 는 가운데 1200×630 을 잘라 그림\og.jpg.
// 개발용: 자동 빌드에서는 돌리지 않는다. 빌드는 그림\ 의 결과만 읽는다.
import { existsSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';

const sharp = (await import('sharp')).default;
const out = fileURLToPath(new URL('./그림/', import.meta.url));
const src = join(out, '원본');
const files = existsSync(src) ? readdirSync(src).filter(f => f.toLowerCase().endsWith('.png')) : [];
if (!files.length) console.log('그림\\원본\\ 에 PNG 가 없습니다.');

for (const f of files) {
  const name = f.slice(0, -4);
  const file = join(src, f);
  if (name === 'og') {
    const { width, height } = await sharp(file).metadata();
    const w = Math.min(1200, width), h = Math.min(630, height);
    await sharp(file).extract({ left: Math.floor((width - w) / 2), top: Math.floor((height - h) / 2), width: w, height: h })
      .jpeg({ quality: 85 }).toFile(join(out, 'og.jpg'));
    console.log(`${f} → og.jpg (${w}×${h})`);
  } else {
    await sharp(file).webp({ quality: 82 }).toFile(join(out, `${name}.webp`));
    console.log(`${f} → ${name}.webp`);
  }
}
