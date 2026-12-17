// 그림\ 에 실제로 있는 그림만 찾는다. 크기는 webp 머리에서 읽는다(빌드에서 sharp 를 쓰지 않으려고).
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

export function webpSize(buf) {
  if (buf.length < 30 || buf.toString('ascii', 0, 4) !== 'RIFF' || buf.toString('ascii', 8, 12) !== 'WEBP') return null;
  const kind = buf.toString('ascii', 12, 16);
  if (kind === 'VP8 ') return { width: buf.readUInt16LE(26) & 0x3fff, height: buf.readUInt16LE(28) & 0x3fff };
  if (kind === 'VP8L') {
    const [b0, b1, b2, b3] = [buf[21], buf[22], buf[23], buf[24]];
    return { width: 1 + (((b1 & 0x3f) << 8) | b0), height: 1 + (((b3 & 0x0f) << 10) | (b2 << 2) | ((b1 & 0xc0) >> 6)) };
  }
  if (kind === 'VP8X') return { width: 1 + buf.readUIntLE(24, 3), height: 1 + buf.readUIntLE(27, 3) };
  return null;
}

/** images.json 의 이름마다 그림\<이름>.webp (og 는 og.jpg) 가 있으면 { file, width, height }. */
export function findPics(dir, images) {
  const pics = {};
  for (const name of Object.keys(images)) {
    if (name === 'og') {
      if (existsSync(join(dir, 'og.jpg'))) pics.og = { file: 'og.jpg', width: 1200, height: 630 };
      continue;
    }
    const path = join(dir, `${name}.webp`);
    if (!existsSync(path)) continue;
    const size = webpSize(readFileSync(path));
    if (!size) { console.warn(`그림을 읽지 못해 건너뜁니다: ${name}.webp`); continue; }
    pics[name] = { file: `${name}.webp`, ...size };
  }
  return pics;
}
