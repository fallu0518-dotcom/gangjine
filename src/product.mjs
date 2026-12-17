// 앱 src/data/product.ts 와 같은 규칙. null = 사진에서 확인 못 함(추측해서 채우지 않음).

const isStr = v => typeof v === 'string' && v.trim() !== '';
const isStrList = v => Array.isArray(v) && v.every(isStr);
const isPos = v => typeof v === 'number' && Number.isFinite(v) && v > 0;

function isNutrition(v) {
  if (typeof v !== 'object' || v === null) return false;
  return isPos(v.basisG) && isPos(v.kcal) && Array.isArray(v.rows) &&
    v.rows.every(r => isStr(r?.name) && isStr(r?.amount) && (r.percent === null || isStr(r.percent)));
}

const orNull = check => v => v === null || check(v);

const rules = {
  id: v => typeof v === 'string' && /^[a-z0-9-]+-\d{2}$/.test(v),
  name: isStr,
  foodType: isStr,
  topIngredients: orNull(v => isStrList(v) && v.length >= 1 && v.length <= 3),
  ingredients: orNull(isStr),
  allergens: orNull(isStrList),
  storage: orNull(isStr),
  cautions: isStrList,
  nutrition: orNull(v => v === 'none' || isNutrition(v)),
  maker: orNull(isStr),
  importer: orNull(isStr),
  reportNo: orNull(isStr),
  packaging: orNull(isStr),
  shelfLifeMonths: orNull(v => isPos(v) && Number.isInteger(v)),
  defaultWeightG: orNull(v => isPos(v) && Number.isInteger(v)),
};

/** @returns {{ok:true,value:object}|{ok:false,errors:string[]}} */
export function validateProduct(raw) {
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) return { ok: false, errors: ['객체가 아님'] };
  const errors = Object.entries(rules)
    .filter(([key, ok]) => !ok(raw[key]))
    .map(([key]) => `${key}: ${JSON.stringify(raw[key]) ?? '없음'}`);
  return errors.length ? { ok: false, errors } : { ok: true, value: raw };
}

/** 같은 과자인지: 이름에서 공백을 뺀 것이 같으면 같은 과자. */
export const sameKey = p => p.name.replace(/\s+/g, '');

/** 새것일수록 큰 순서 값(오래됨 순서). products-phone 이 products 보다 새것, phone 끼리는 id u<시각>-NN 의 시각이 큰 것. */
function rank(e) {
  const m = /^u(\d+)-\d{2}$/.exec(e.p.id);
  return [e.phone ? 1 : 0, e.phone && m ? Number(m[1]) : 0, e.p.id];
}
const cmp = (a, b) => {
  const [x, y] = [rank(a), rank(b)];
  return x[0] - y[0] || x[1] - y[1] || (x[2] < y[2] ? -1 : x[2] > y[2] ? 1 : 0);
};

/** 같은 과자 하나에 남기는 기록 수. */
export const KEEP = 3;

/**
 * entries: [{ p, phone, file? }]. 이름이 같은 과자마다 새것부터 KEEP 개만 남긴다(kept).
 * 그보다 오래된 것은 dropped: 빌드는 페이지를 내지 않고, 자동 빌드는 products-phone 의 파일을 지운다.
 * 남은 것은 각자 자기 p/<id>/ 에 자기 정보 그대로(인쇄할 수 있는 것만).
 */
export function keepRecent(entries, keep = KEEP) {
  const groups = new Map();
  for (const e of entries) {
    const k = sameKey(e.p);
    if (!groups.has(k)) groups.set(k, []);
    groups.get(k).push(e);
  }
  const kept = [], dropped = [];
  for (const list of groups.values()) {
    list.sort(cmp);
    const cut = Math.max(0, list.length - keep);
    dropped.push(...list.slice(0, cut));
    kept.push(...list.slice(cut));
  }
  return { kept, dropped };
}
export const isPrintable = p =>
  p.topIngredients !== null && p.allergens !== null && p.storage !== null && p.nutrition !== null;
