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

export const isPrintable = p =>
  p.topIngredients !== null && p.allergens !== null && p.storage !== null && p.nutrition !== null;
