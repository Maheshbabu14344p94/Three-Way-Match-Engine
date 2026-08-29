import { SkuMaster } from '../models/index.js';
import { AppError } from '../utils/errors.js';

export async function list(req, res) {
  const data = await SkuMaster.find().sort({ skuErpCode: 1 }).lean();
  res.json({ success: true, data });
}

export async function get(req, res) {
  const data = await SkuMaster.findById(req.params.id).lean();
  if (!data) throw new AppError('SKU not found', 404, 'sku_not_found');
  res.json({ success: true, data });
}

export async function create(req, res) {
  try {
    const data = await SkuMaster.create(validate(req.body));
    res.status(201).json({ success: true, data });
  } catch (error) {
    if (error.code === 11000) throw new AppError('ERP code already exists', 409, 'duplicate_sku');
    throw error;
  }
}

export async function update(req, res) {
  const data = await SkuMaster.findByIdAndUpdate(req.params.id, validate(req.body), { new: true, runValidators: true }).lean();
  if (!data) throw new AppError('SKU not found', 404, 'sku_not_found');
  res.json({ success: true, data });
}

export async function remove(req, res) {
  const data = await SkuMaster.findByIdAndDelete(req.params.id).lean();
  if (!data) throw new AppError('SKU not found', 404, 'sku_not_found');
  res.json({ success: true, data: { id: data._id } });
}

function validate(body) {
  if (!body?.skuErpCode || !body?.name) throw new AppError('skuErpCode and name are required', 400, 'invalid_sku');
  return {
    skuErpCode: String(body.skuErpCode).trim(), name: String(body.name).trim(),
    eanCode: body.eanCode ? String(body.eanCode).trim() : undefined,
    hsnCode: body.hsnCode ? String(body.hsnCode).trim() : undefined,
    uom: body.uom ? String(body.uom).trim() : undefined,
    agreedRate: body.agreedRate === '' || body.agreedRate == null ? null : Number(body.agreedRate),
    mrp: body.mrp === '' || body.mrp == null ? null : Number(body.mrp),
    priceTolerance: body.priceTolerance == null || body.priceTolerance === '' ? 0.05 : Number(body.priceTolerance)
  };
}
