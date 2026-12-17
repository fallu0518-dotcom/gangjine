// 앱 tests/pages.test.ts · home.test.ts 의 기대를 옮긴 것 + 설계 8번의 최소 시험.
import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { renderHome, renderNotFound, renderProduct } from '../src/render.mjs';
import { isPrintable, keepRecent, validateProduct } from '../src/product.mjs';

const home = JSON.parse(readFileSync(new URL('../data/home.json', import.meta.url), 'utf8'));
const images = JSON.parse(readFileSync(new URL('../data/images.json', import.meta.url), 'utf8'));
const shop = { ready: true, name: '시험상회', address: '시험시 시험로 1', phone: '000-0000', baseUrl: 'https://a.example/s', label: { wDots: 400, hDots: 560 } };
const ctx = (over = {}) => ({ shop, home, images, pics: {}, sales: {}, ...over });

const p = {
  id: 'x-01', name: '참깨고소해', foodType: '과자',
  topIngredients: ['밀가루', '참깨', '설탕'], ingredients: '밀가루(밀:미국산), 볶음참깨(중국산), 설탕',
  allergens: ['밀', '우유', '대두'], storage: '직사광선을 피해 보관', cautions: ['계란 사용 시설'],
  nutrition: { basisG: 100, kcal: 535, rows: [{ name: '나트륨', amount: '510mg', percent: '26%' }, { name: '단백질', amount: '9g', percent: null }] },
  maker: '신흥제과', importer: null, reportNo: '1995046407032', packaging: '폴리에틸렌',
  shelfLifeMonths: null, defaultWeightG: 300,
};
const page = renderProduct(ctx(), p);
const homeHtml = renderHome(ctx());
const nf = renderNotFound(ctx());
const all = { home: homeHtml, product: page, notFound: nf };

describe('과자 표시사항 페이지', () => {
  for (const s of ['밀가루(밀:미국산), 볶음참깨(중국산), 설탕', '밀·우유·대두 함유', '계란 사용 시설', '신흥제과', '1995046407032', '폴리에틸렌', '시험상회', '시험시 시험로 1', '000-0000', '510mg', '535kcal', '소분업소', '1399'])
    test(`${s} 가 보인다`, () => assert.ok(page.includes(s)));
  test('100g 기준을 밝힌다', () => assert.ok(page.includes('100g당')));
  test('30g 기준이면 30g당', () => {
    const h = renderProduct(ctx(), { ...p, nutrition: { ...p.nutrition, basisG: 30, kcal: 119 } });
    assert.ok(h.includes('30g당'));
    assert.ok(!h.includes('100g당'));
  });
  test('nutrition:"none" 이면 영양정보 표가 없다', () => assert.ok(!renderProduct(ctx(), { ...p, nutrition: 'none' }).includes('<h2>영양정보</h2>')));
  test('내용량·총열량·가격·소분 무게가 없다', () => assert.doesNotMatch(page, /내용량|총열량|가격|300g/));
  test('HTML 을 이스케이프한다', () => {
    const h = renderProduct(ctx(), { ...p, name: '<b>x', ingredients: '"><script>' });
    assert.ok(!h.includes('<b>x'));
    assert.ok(!h.includes('"><script>'));
    assert.ok(h.includes('&lt;b&gt;x'));
  });
  test('값이 없는 항목은 줄 자체가 없다', () => assert.ok(!page.includes('수입')));
  test('알레르기가 빈 배열이면 상자가 없다', () => assert.ok(!renderProduct(ctx(), { ...p, allergens: [] }).includes('class="allergens"')));
  test('가게로 돌아가는 링크와 같은 디자인 파일', () => {
    assert.ok(page.includes('href="../../"'));
    assert.ok(page.includes('href="../../assets/site.css"'));
  });
  test('아래 고정 줄은 두지 않는다', () => assert.ok(!page.includes('class="dock"')));
  test('판매 칸 자리는 표시사항 아래에 있다', () => assert.ok(page.indexOf('<!-- sale-slot -->') > page.indexOf('포장재질')));
});

describe('첫 페이지', () => {
  for (const s of ['시험상회', '옛날팥빙수', '국내산 팥만 쓰는 밀양의 팥빙수집', '차림표', '팥빙수', '콩빙수', '깨빙수', '단팥죽', '스무디', '아메리카노 · 카페라테', '대표', '시험시 시험로 1', '000-0000', '1399', '10월 ~ 4월'])
    test(`${s} 가 보인다`, () => assert.ok(homeHtml.includes(s)));
  test('메뉴 닻', () => { for (const id of ['menu', 'pat', 'kong', 'kkae', 'juk', 'snacks', 'story', 'visit']) assert.ok(homeHtml.includes(`id="${id}"`), id); });
  test('h1 은 하나', () => assert.equal(homeHtml.match(/<h1[\s>]/g).length, 1));
  test('표시사항은 QR 로만: p/ 로 가는 링크 · 과자 이름 · snacks/ 링크가 없다', () => {
    for (const [k, h] of Object.entries(all)) {
      assert.doesNotMatch(h, /href="(?!https?:)[^"]*p\//, k);
      assert.doesNotMatch(h, /href="[^"]*snacks\//, k);
    }
    assert.ok(!homeHtml.includes('참깨고소해'));
    assert.ok(!nf.includes('참깨고소해'));
  });
  test('옛날 과자 구획은 홍보 + QR 안내, 메뉴 · 아래 줄은 #snacks 로', () => {
    assert.ok(homeHtml.includes('봉지의 QR 을 찍으면 원재료·알레르기를 볼 수 있습니다.'));
    assert.equal(homeHtml.match(/href="#snacks">옛날 과자</g).length, 2);
    assert.ok(nf.includes('href="./#snacks">옛날 과자<'));
  });
  test('표시사항 페이지는 검색에 안 나오게, 첫 페이지는 나오게', () => {
    assert.ok(page.includes('<meta name="robots" content="noindex">'));
    assert.ok(!homeHtml.includes('noindex'));
  });
  test('지도 주소 두 개', () => {
    const q = encodeURIComponent('시험시 시험로 1');
    assert.ok(homeHtml.includes(`https://map.naver.com/p/search/${q}`));
    assert.ok(homeHtml.includes(`https://map.kakao.com/link/search/${q}`));
  });
  test('전화번호를 받기 전에는 자리 표시를 내보내지 않는다', () => {
    const c = ctx({ shop: { ...shop, phone: '(전화 받기 전)' } });
    for (const h of [renderHome(c), renderProduct(c, p), renderNotFound(c)]) {
      assert.ok(!h.includes('받기 전'));
      assert.ok(!h.includes('tel:'));
      assert.ok(!h.includes('전화 걸기'));
    }
  });
  test('전화번호가 있으면 전화 걸기 · 아래 줄 전화', () => {
    assert.ok(homeHtml.includes('href="tel:0000000"'));
    assert.ok(homeHtml.includes('전화 걸기'));
  });
  test('가격은 null 이면 태그가 없고, 값이 생기면 나온다', () => {
    assert.ok(!homeHtml.includes('class="price"'));
    const h = renderHome(ctx({ home: { ...home, menu: home.menu.map((m, i) => (i === 0 ? { ...m, price: 7000 } : m)) } }));
    assert.ok(h.includes('<span class="price">7,000원</span>'));
  });
  test('꺼 둔 지키는 것과 옮김 알림은 안 나온다', () => {
    assert.ok(!homeHtml.includes('직접 쑵니다'));
    assert.ok(!homeHtml.includes('가게를 옮겼습니다'));
  });
  test('오늘 띠 규칙은 home.json 에서 온다', () => assert.ok(homeHtml.includes('data-hours="{&quot;closed&quot;:[{&quot;months&quot;:[10,11,12,1,2,3,4],&quot;weekdays&quot;:[0]}]')));
});

describe('그림', () => {
  test('그림이 없으면 <img> 와 「연출 이미지」 가 없다', () => {
    for (const [k, h] of Object.entries(all)) {
      assert.ok(!h.includes('<img'), k);
      assert.ok(!h.includes('연출 이미지'), k);
    }
    assert.ok(homeHtml.includes('class="ph t-pat"'));
    assert.ok(homeHtml.includes('ph-soban'));
  });
  test('그림이 있으면 <img> + 연출 이미지, 첫 장만 lazy 가 아니다', () => {
    const pics = { pat: { file: 'pat.webp', width: 1024, height: 1536 }, kong: { file: 'kong.webp', width: 1024, height: 1536 } };
    const h = renderHome(ctx({ pics }));
    assert.ok(h.includes('<img src="./img/pat.webp" width="1024" height="1536" alt="'));
    assert.ok(h.includes('연출 이미지'));
    const imgs = h.match(/<img [^>]+>/g);
    assert.equal(imgs.filter(t => !t.includes('loading="lazy"')).length, 1);
    assert.ok(!imgs[0].includes('loading="lazy"'));
    const real = renderHome(ctx({ pics, images: { ...images, pat: { ...images.pat, staged: false }, kong: { ...images.kong, staged: false } } }));
    assert.ok(!real.includes('연출 이미지'));
  });
  test('smoothie 가 없으면 그림 칸 없이 글만', () => assert.ok(!homeHtml.includes('drinks-pic')));
});

describe('판매 자리', () => {
  test('sales 가 비면 card-sale 이 없다', () => {
    for (const h of Object.values(all)) assert.ok(!h.includes('card-sale'));
  });
  test('표시사항 페이지에는 sales 가 있어도 가격이 새지 않는다', () => {
    const h = renderProduct(ctx({ sales: { 'x-01': { price: 3000, unit: '300g 한 봉지', open: true } } }), p);
    assert.doesNotMatch(h, /3,000|300g|원<\/p>/);
  });
});

describe('주소', () => {
  test('href="/ 나 src="/ 로 시작하는 링크가 없다', () => {
    for (const [k, h] of Object.entries(all)) assert.doesNotMatch(h, /(href|src)="\//, k);
  });
  test('가짜 baseUrl 이면 og:url · og:image 를 넣지 않는다', () => {
    const c = ctx({ shop: { ...shop, baseUrl: 'https://example.invalid/snack' }, pics: { og: { file: 'og.jpg', width: 1200, height: 630 } } });
    const h = renderHome(c);
    assert.ok(!h.includes('og:url'));
    assert.ok(!h.includes('og:image'));
    assert.ok(h.includes('og:title'));
    assert.ok(h.includes('content="#2B2118"'));
  });
  test('진짜 baseUrl 이면 og:url · og:image', () => {
    const c = ctx({ shop: { ...shop, baseUrl: 'https://gangjine.github.io/snack' }, pics: { og: { file: 'og.jpg', width: 1200, height: 630 } } });
    assert.ok(renderHome(c).includes('<meta property="og:image" content="https://gangjine.github.io/snack/img/og.jpg">'));
    assert.ok(renderProduct(c, p).includes('<meta property="og:url" content="https://gangjine.github.io/snack/p/x-01/">'));
    assert.ok(renderNotFound(c).includes('<base href="https://gangjine.github.io/snack/">'));
  });
  test('404 는 라벨 안내와 가게 주소', () => {
    assert.ok(nf.includes('표시사항을 찾을 수 없습니다. 봉지의 라벨을 봐 주세요. 방금 등록한 과자라면 1~2분 뒤 다시 열어 주세요.'));
    assert.ok(nf.includes('시험시 시험로 1'));
  });
});

describe('품목 검사', () => {
  test('앱 자료는 모두 통과', () => assert.ok(validateProduct(p).ok));
  test('id 규칙 · 빠진 칸은 떨어진다', () => {
    assert.equal(validateProduct({ ...p, id: '../x' }).ok, false);
    assert.equal(validateProduct({ ...p, name: '' }).ok, false);
    assert.equal(validateProduct(null).ok, false);
    assert.ok(validateProduct({ ...p, id: 'u1734400000000-01' }).ok);
  });
  test('isPrintable', () => {
    assert.ok(isPrintable(p));
    for (const k of ['topIngredients', 'allergens', 'storage', 'nutrition']) assert.equal(isPrintable({ ...p, [k]: null }), false, k);
  });
});

describe('같은 과자는 기록 3개까지', () => {
  const mk = (id, over = {}) => ({ ...p, id, ...over });
  const ids = xs => xs.map(x => x.p.id).sort();
  test('3개까지는 모두 남는다', () => {
    const r = keepRecent([{ p: mk('sesame-01'), phone: false }, { p: mk('u5-01', { name: '참깨 고소해' }), phone: true }, { p: mk('u9-01'), phone: true }]);
    assert.deepEqual(ids(r.kept), ['sesame-01', 'u5-01', 'u9-01']);
    assert.deepEqual(r.dropped, []);
  });
  test('4개째부터 제일 오래된 것을 지운다: products 가 phone 보다, phone 끼리는 시각이 작은 것', () => {
    const r = keepRecent([
      { p: mk('u1000-01', { name: ' 참깨고소 해' }), phone: true },
      { p: mk('u200-01'), phone: true },
      { p: mk('sesame-01'), phone: false },
      { p: mk('u30-01'), phone: true },
      { p: mk('u4000-01'), phone: true },
      { p: mk('other-01', { name: '강냉이' }), phone: false },
    ]);
    assert.deepEqual(ids(r.dropped), ['sesame-01', 'u30-01']);
    assert.deepEqual(ids(r.kept), ['other-01', 'u1000-01', 'u200-01', 'u4000-01']);
  });
});