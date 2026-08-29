import { z } from 'zod';

const dateString = z.string().min(1);
const numberLike = z.number().finite().nonnegative();
const nullableNumber = z.number().finite().nonnegative().nullable().optional();

const baseItem = z.object({
  itemCode: z.string().min(1),
  description: z.string().optional().default('')
});

export const poSchema = z.object({
  poNumber: z.string().min(1),
  poDate: dateString,
  vendorName: z.string().optional().default(''),
  items: z.array(baseItem.extend({ quantity: numberLike, unitRate: nullableNumber, mrp: nullableNumber, hsnCode: z.string().optional().default(''), uom: z.string().optional().default('') })).min(1)
});

export const grnSchema = z.object({
  grnNumber: z.string().min(1),
  poNumber: z.string().min(1),
  grnDate: dateString,
  items: z.array(baseItem.extend({ receivedQuantity: numberLike, mrp: nullableNumber, unitPrice: nullableNumber })).min(1)
});

export const invoiceSchema = z.object({
  invoiceNumber: z.string().min(1),
  poNumber: z.string().min(1),
  invoiceDate: dateString,
  items: z.array(baseItem.extend({ quantity: numberLike, unitRate: nullableNumber, mrp: nullableNumber })).min(1)
});

export function schemaFor(type) {
  if (type === 'po') return poSchema;
  if (type === 'grn') return grnSchema;
  if (type === 'invoice') return invoiceSchema;
  return null;
}
