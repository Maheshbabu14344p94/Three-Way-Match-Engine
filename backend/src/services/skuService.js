import { SkuMaster } from '../models/index.js';
import { normalizeCode } from '../utils/normalize.js';
import { resolveSkuFromMasters } from './skuResolution.js';

export async function resolveSku(itemCode) {
  const normalized = normalizeCode(itemCode);
  if (!normalized) return null;
  const escaped = escapeRegex(normalized);
  return SkuMaster.findOne({
    $or: [
      { skuErpCode: { $regex: `^${escaped}$`, $options: 'i' } },
      { eanCode: { $regex: `^${escaped}$`, $options: 'i' } }
    ]
  });
}

export async function resolveItems(items) {
  const resolved = [];
  for (const item of items) {
    const skuMaster = await resolveSku(item.itemCode);
    resolved.push({ ...item, skuMaster: skuMaster?._id || null });
  }
  return resolved;
}

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}
