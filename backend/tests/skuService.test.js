import test from 'node:test';
import assert from 'node:assert/strict';
import { resolveSkuFromMasters } from '../src/services/skuResolution.js';

test('resolves by ERP code case-insensitively and trims', () => {
  const result = resolveSkuFromMasters('  11423 ', [{ skuErpCode: '11423', eanCode: 'FG-P-F-0503' }]);
  assert.equal(result.skuErpCode, '11423');
});

test('falls back to EAN code', () => {
  const result = resolveSkuFromMasters('fg-p-f-0503', [{ skuErpCode: '11423', eanCode: 'FG-P-F-0503' }]);
  assert.equal(result.skuErpCode, '11423');
});

test('returns null when no master exists', () => {
  assert.equal(resolveSkuFromMasters('unknown', [{ skuErpCode: '11423' }]), null);
});
