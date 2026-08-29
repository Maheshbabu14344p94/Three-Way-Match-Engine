import { normalizeCode } from '../utils/normalize.js';

export function resolveSkuFromMasters(itemCode, masters) {
  const normalized = normalizeCode(itemCode);
  return masters.find((master) => normalizeCode(master.skuErpCode) === normalized)
    || masters.find((master) => normalizeCode(master.eanCode) === normalized)
    || null;
}
