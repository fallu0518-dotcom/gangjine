// HTML 을 찍어 내는 함수들. 입력은 모두 자료(JSON)이고, 모든 값은 esc 를 거친다.
// ctx = { shop, home, images, pics, sales }
//   images: data/images.json ({ 이름: { alt, staged } })
//   pics:   그림 파일이 실제로 있는 것만 { 이름: { file, width, height } }

export const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

/** 「(전화 받기 전)」 같은 자리 표시는 페이지에 내보내지 않는다. */
export const phoneOf = shop => (typeof shop.phone === 'string' && /\d/.test(shop.phone) ? shop.phone : null);

/** example.invalid 같은 가짜 주소면 null. */
export function realBase(shop) {
  try {
    const u = new URL(shop.baseUrl);
    if (u.protocol !== 'https:' && u.protocol !== 'http:') return null;
    if (/(^|\.)(invalid|example|localhost|test)$/.test(u.hostname) || /^example\./.test(u.hostname)) return null;
    return shop.baseUrl.replace(/\/+$/, '') + '/';
  } catch { return null; }
}

export const mapLinks = shop => ({
  naver: `https://map.naver.com/p/search/${encodeURIComponent(shop.address)}`,
  kakao: `https://map.kakao.com/link/search/${encodeURIComponent(shop.address)}`,
});

const telOf = phone => `tel:${phone.replace(/[^\d+]/g, '')}`;
const ext = { target: '_blank', rel: 'noopener' };
const extAttr = ` target="${ext.target}" rel="${ext.rel}"`;

/** 앱 초안(pages.ts)의 그릇 그림. 그림이 아직 없을 때 빈 자리에 깐다. */
export function bowl(tone) {
  return `<svg class="bowl ${esc(tone)}" viewBox="0 0 120 100" aria-hidden="true" focusable="false">
<path class="top-fill" d="M18 54C20 18 100 18 102 54Z"/>
<circle class="bit" cx="47" cy="36" r="5"/><circle class="bit" cx="66" cy="30" r="5"/><circle class="bit" cx="78" cy="42" r="5"/>
<path class="dish" d="M10 52H110C108 76 90 90 60 90S12 76 10 52Z"/>
</svg>`;
}

/**
 * 그림 한 장. 파일이 있으면 <img> (+ 연출 이미지 표시), 없으면 빈 자리.
 * fallback: 'pat' | 'kong' | 'kkae' | 'juk' (그 색 + 그릇) · 'soban' · null (아무것도 안 냄)
 */
function pic(ctx, root, name, { lazy = true, fallback = null, sizes = '' } = {}) {
  const have = ctx.pics[name];
  if (have) {
    const meta = ctx.images[name] || {};
    return `<img src="${root}img/${esc(have.file)}" width="${have.width}" height="${have.height}" alt="${esc(meta.alt || '')}"${lazy ? ' loading="lazy"' : ' fetchpriority="high"'} decoding="async"${sizes}>`
      + (meta.staged ? '<span class="staged">연출 이미지</span>' : '');
  }
  if (fallback === 'soban') return '<div class="ph ph-soban" aria-hidden="true"></div>';
  if (fallback) return `<div class="ph t-${esc(fallback)}" aria-hidden="true">${bowl(fallback)}</div>`;
  return '';
}

/** 공통 틀: 머리줄 · 꼬리 · (폰) 아래 고정 줄. */
function doc(ctx, { title, description, root, page, body, base = '', script = false, path = '' }) {
  const { shop } = ctx;
  const phone = phoneOf(shop);
  const maps = mapLinks(shop);
  const real = realBase(shop);
  const home = page === 'home';
  const to = hash => (home ? `#${hash}` : `${root}#${hash}`);
  const snacksHref = home ? '#snacks' : page === 'snacks' ? './' : `${root}snacks/`;
  const desc = description || ctx.home.description;
  const og = real
    ? `\n<meta property="og:url" content="${esc(real + path)}">`
      + (ctx.pics.og ? `\n<meta property="og:image" content="${esc(real + 'img/' + ctx.pics.og.file)}">` : '')
    : '';
  const dock = page === 'product' ? '' : `
<nav class="dock" aria-label="바로 가기">
<a href="${to('menu')}">메뉴</a><a href="${snacksHref}">옛날 과자</a><a href="${esc(maps.naver)}"${extAttr}>길찾기</a>${phone ? `<a href="${esc(telOf(phone))}">전화</a>` : ''}
</nav>`;
  const nav = page === 'product' ? '' : `
<nav class="top-nav" aria-label="주요 메뉴"><a href="${to('menu')}">메뉴</a><a href="${snacksHref}">옛날 과자</a><a href="${to('visit')}">오시는 길</a></nav>`;
  return `<!doctype html>
<html lang="ko">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">${base}
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<meta name="theme-color" content="#2B2118">
<meta property="og:type" content="website">
<meta property="og:locale" content="ko_KR">
<meta property="og:site_name" content="${esc(shop.name)}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">${og}
<link rel="icon" href="${root}assets/seal.webp" type="image/webp">
<link rel="stylesheet" href="${root}assets/fonts/fonts.css">
<link rel="stylesheet" href="${root}assets/site.css">
</head>
<body class="page-${page}${dock ? ' has-dock' : ''}">
<a class="skip" href="#main">본문으로 건너뛰기</a>
<header class="top${page === 'product' ? ' top-slim' : ''}"><div class="shell top-in">
<a class="mark" href="${root}"><span class="seal" aria-hidden="true"></span>${esc(shop.name)}</a>${nav}
</div></header>
<main id="main">
${body}
</main>
<footer class="foot"><div class="shell">
${page === 'product' ? '<h2 class="foot-title">소분업소</h2>\n' : ''}<p class="foot-name">${esc(shop.name)}</p>
<p>${esc(shop.address)}${phone ? `<br><a href="${esc(telOf(phone))}">${esc(phone)}</a>` : ''}</p>
<p class="foot-small">부정·불량식품 신고는 국번없이 1399</p>
</div></footer>${dock}${script ? `\n<script src="${root}assets/site.js" defer></script>` : ''}
</body>
</html>
`;
}

const price = v => (typeof v === 'number' && Number.isFinite(v) ? `<span class="price">${esc(v.toLocaleString('ko-KR'))}원</span>` : '');

function hero(ctx, root) {
  const slides = ctx.home.hero.map((s, i) => {
    const vert = i === 0
      ? `<h1 class="vert"><small>${esc(s.small)}</small><br><span>${esc(s.big)}</span></h1>`
      : `<p class="vert"><span>${esc(s.big)}</span></p>`;
    const fallback = s.image === 'snacks' ? 'soban' : s.image;
    const href = s.href.startsWith('#') ? s.href : root + s.href;
    return `<div class="slide" id="slide-${i + 1}" role="group" aria-roledescription="장" aria-label="${i + 1} / ${ctx.home.hero.length}">
<div class="slide-pic">${pic(ctx, root, s.image, { lazy: i !== 0, fallback })}</div>
${vert}
<div class="slide-text"><p class="slide-line">${esc(s.line)}</p><a class="btn" href="${esc(href)}">${esc(s.button)}</a></div>
</div>`;
  }).join('\n');
  const dots = ctx.home.hero.map((_, i) => `<button type="button" class="dot" aria-label="${i + 1}번째 장"${i === 0 ? ' aria-current="true"' : ''}></button>`).join('');
  return `<section class="hero" aria-label="가게 소개" data-hero>
<div class="slides" data-slides tabindex="0" aria-label="소개 넘겨 보기">
${slides}
</div>
<div class="hero-ctl" data-ctl hidden>
<button type="button" class="ctl" data-prev aria-label="이전 장">‹</button><span class="dots">${dots}</span><button type="button" class="ctl ctl-pause" data-pause aria-pressed="false">멈춤</button><button type="button" class="ctl" data-next aria-label="다음 장">›</button>
</div>
</section>`;
}

function snackLink(root, p) {
  return `<li><a class="snack" href="${root}p/${esc(p.id)}/"><span class="snack-name">${esc(p.name)}</span><small>원재료 · 영양정보 보기</small></a></li>`;
}

export function renderHome(ctx, products) {
  const { shop, home } = ctx;
  const root = './';
  const phone = phoneOf(shop);
  const maps = mapLinks(shop);
  const h = home.hours;
  const hoursData = { closed: h.closed, openText: h.openText, closedText: h.closedText };

  const dishes = home.menu.map(m => {
    const pills = [...(m.toppings || []).map(t => `<li>${esc(t)}</li>`), m.badge ? `<li class="pill-badge">${esc(m.badge)}</li>` : ''].join('');
    return `<article class="dish" id="${esc(m.id)}">
<figure class="dish-pic">${pic(ctx, root, m.id, { fallback: m.id })}</figure>
<div class="dish-text">
<h3 class="dish-name">${esc(m.name)}${price(m.price)}</h3>
<p class="dish-line">${esc(m.line)}</p>
<p>${esc(m.body)}</p>${pills ? `\n<ul class="pills" aria-label="올리는 것">${pills}</ul>` : ''}
</div>
</article>`;
  }).join('\n');

  const d = home.drinks;
  const drinkPic = pic(ctx, root, d.image);
  const drinks = `<div class="drinks${drinkPic ? ' has-pic' : ''}">
${drinkPic ? `<figure class="drinks-pic">${drinkPic}</figure>\n` : ''}<div class="drinks-text"><h3 class="drinks-title">${esc(d.title)}</h3>
<ul class="drink-list">${d.items.map(x => `<li><h4>${esc(x.name)}${price(x.price)}</h4><p>${esc(x.desc)}</p></li>`).join('')}</ul></div>
</div>`;

  const s = home.snacks;
  const st = home.story;
  const keeps = st.keeps.filter(k => k.on).map(k => `<li>${esc(k.text)}</li>`).join('');

  const body = `${hero(ctx, root)}
<section class="today" aria-label="오늘 영업"><div class="shell today-in">
<p class="today-text" data-today data-hours="${esc(JSON.stringify(hoursData))}">${esc(h.noScriptText)}</p>
<a class="btn ghost on-dark" href="${esc(maps.naver)}"${extAttr}>길찾기</a>
</div></section>
<section class="sec" id="menu"><div class="shell">
<h2 class="sec-title">차림표</h2>
<div class="dishes">
${dishes}
</div>
${drinks}
</div></section>
<section class="sec dark" id="snacks"><div class="shell snacks-in">
<div class="snacks-head"><h2 class="sec-title">${esc(s.title)}</h2><p class="lead">${esc(s.text)}</p></div>
<figure class="wide-pic">${pic(ctx, root, 'snacks', { fallback: 'soban' })}</figure>
${products.length ? `<ul class="snack-list">${products.slice(0, s.max || 4).map(p => snackLink(root, p)).join('')}</ul>` : ''}
<p class="snacks-more"><a class="btn" href="${root}snacks/">과자 모두 보기</a></p>
</div></section>
<section class="sec" id="story"><div class="shell story-in">
${home.movedNotice ? `<p class="moved">${esc(home.movedText)}</p>\n` : ''}<figure class="wide-pic story-pic">${pic(ctx, root, 'story', { fallback: 'pat' })}</figure>
<div class="story-text"><h2 class="sec-title">${esc(st.title)}</h2>
<p class="lead">${esc(st.text)}</p>
${keeps ? `<ul class="keeps">${keeps}</ul>` : ''}</div>
</div></section>
<section class="sec card-bg" id="visit"><div class="shell">
<h2 class="sec-title">오시는 길</h2>
<p class="addr">${esc(shop.address)}</p>
<p class="copy-row"><button type="button" class="btn-small" data-copy="${esc(shop.address)}" hidden>주소 복사</button></p>
<div class="actions">${phone ? `<a class="btn" href="${esc(telOf(phone))}">전화 걸기</a>` : ''}<a class="btn${phone ? ' ghost' : ''}" href="${esc(maps.naver)}"${extAttr}>네이버 지도</a><a class="btn ghost" href="${esc(maps.kakao)}"${extAttr}>카카오맵</a></div>
<table class="hours"><caption>영업 시간</caption><tbody>${h.table.map(([k, v]) => `<tr><th scope="row">${esc(k)}</th><td>${esc(v)}</td></tr>`).join('')}</tbody></table>
</div></section>`;
  return doc(ctx, { title: `${shop.name} — 밀양 옛날 팥빙수와 옛날 과자`, root, page: 'home', body, script: true });
}

export function renderSnacks(ctx, products) {
  const { shop, sales } = ctx;
  const root = '../';
  const cards = products.map(p => {
    const img = typeof p.image === 'string' && /^[\w-]+\.(webp|jpg|png)$/.test(p.image)
      ? `<img class="snack-img" src="${root}img/${esc(p.image)}" alt="" loading="lazy" decoding="async">` : '';
    const al = p.allergens.length ? `<ul class="pills pills-al" aria-label="알레르기">${p.allergens.map(a => `<li>${esc(a)}</li>`).join('')}</ul>` : '';
    const sale = sales[p.id] && sales[p.id].open && typeof sales[p.id].price === 'number'
      ? `<p class="card-sale">${esc(sales[p.id].unit || '')} ${esc(sales[p.id].price.toLocaleString('ko-KR'))}원</p>` : '';
    return `<li><a class="snack-card" href="${root}p/${esc(p.id)}/">${img}<h2 class="snack-card-name">${esc(p.name)}</h2>
<p class="snack-type">${esc(p.foodType)}</p>${al}${sale}<span class="more">표시사항 보기</span></a></li>`;
  }).join('\n');
  const body = `<section class="sec"><div class="shell">
<h1 class="sec-title">옛날 과자</h1>
<p class="lead">봉지에 붙은 QR 을 찍으면 이 표시사항이 열립니다.</p>
<figure class="wide-pic low-pic">${pic(ctx, root, 'snacks', { fallback: 'soban' })}</figure>
<ul class="snack-grid">
${cards}
</ul>
<p class="soon">온라인 판매를 준비하고 있습니다.</p>
</div></section>`;
  return doc(ctx, { title: `옛날 과자 — ${shop.name}`, description: `${shop.name}에서 소분해 파는 옛날 과자와 표시사항.`, root, page: 'snacks', body, path: 'snacks/' });
}

function info(title, value) {
  return value ? `<section class="info"><h2>${title}</h2><p>${esc(value)}</p></section>` : '';
}

/** 무게가 바뀌어도 같은 페이지여야 하므로 봉지 무게 · 내용량 · 총열량 · 가격은 싣지 않는다. */
export function renderProduct(ctx, p) {
  const { shop } = ctx;
  const root = '../../';
  const allergens = p.allergens && p.allergens.length ? `<p class="allergens">${esc(p.allergens.join('·'))} 함유</p>` : '';
  const n = p.nutrition && p.nutrition !== 'none' ? p.nutrition : null;
  const nutrition = n ? `<section class="info"><h2>영양정보</h2>
<table class="nutri"><thead><tr><th scope="col">${esc(n.basisG)}g당</th><th scope="col">${esc(n.kcal)}kcal</th><th scope="col">1일 기준치 비율</th></tr></thead>
<tbody>${n.rows.map(r => `<tr><th scope="row">${esc(r.name)}</th><td>${esc(r.amount)}</td><td>${esc(r.percent ?? '')}</td></tr>`).join('')}</tbody></table></section>` : '';
  const body = `<div class="product shell">
<h1 class="product-name">${esc(p.name)}</h1>
<p class="product-type">${esc(p.foodType)}</p>
${allergens}
${info('원재료명', p.ingredients)}
${nutrition}
${info('보관방법', p.storage)}
${info('주의사항', p.cautions.join(' ') || null)}
${info('제조원', p.maker)}
${info('수입원', p.importer)}
${info('품목보고번호', p.reportNo)}
${info('포장재질', p.packaging)}
<p class="expiry">소비기한은 제품에 붙은 라벨에 적혀 있습니다.</p>
<!-- sale-slot -->
<aside class="shopnote">
<div class="shopnote-pic">${pic(ctx, root, 'pat', { fallback: 'pat' })}</div>
<p class="shopnote-text">${esc(shop.name)} · ${esc(shortAddress(shop.address))}</p>
<div class="actions"><a class="btn" href="${root}">가게 구경하기</a><a class="btn ghost" href="${root}snacks/">다른 과자 보기</a></div>
</aside>
</div>`;
  return doc(ctx, { title: `${p.name} 표시사항 — ${shop.name}`, description: `${p.name} 원재료명 · 알레르기 · 영양정보`, root, page: 'product', body, path: `p/${p.id}/` });
}

/** 「경상남도 밀양시 북성로 55」 → 「밀양시 북성로 55」 (가게 알림 칸에서만 짧게). */
const shortAddress = a => a.replace(/^\S+(도|특별시|광역시|특별자치시|특별자치도)\s+/, '');

/** 없는 주소. 아직 안 올라온 QR 도 여기로 온다. 어느 깊이에서 열려도 상대 주소가 맞게 <base> 를 둔다. */
export function renderNotFound(ctx) {
  const { shop } = ctx;
  const real = realBase(shop);
  let basePath = '/';
  try { basePath = new URL(shop.baseUrl).pathname.replace(/\/*$/, '/'); } catch { /* 기본값 */ }
  const base = real
    ? `\n<base href="${esc(real)}">`
    : `\n<script>(function(){var b=${JSON.stringify(basePath).replace(/</g, '\\u003c')},p=location.pathname,m=p.match(/^(.*\\/)p\\/[^/]+\\/?$/);document.write('<base href="'+(m?m[1]:p.indexOf(b)===0?b:'/')+'">')})()</script>`;
  const body = `<section class="sec"><div class="shell narrow">
<h1 class="sec-title">아직 열리지 않는 주소입니다</h1>
<p class="lead">표시사항을 올리는 중입니다. 잠시 뒤 다시 열어 주세요. 그 전에는 봉지의 라벨을 봐 주세요.</p>
<p class="addr addr-small">${esc(shop.name)}<br>${esc(shop.address)}</p>
<div class="actions"><a class="btn" href="./">첫 페이지로</a><a class="btn ghost" href="./snacks/">옛날 과자 보기</a></div>
</div></section>`;
  return doc(ctx, { title: `찾는 페이지가 없습니다 — ${shop.name}`, root: './', page: '404', body, base });
}
