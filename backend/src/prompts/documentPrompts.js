const common = `You extract procurement documents into structured JSON. Treat the document as the source of truth. Do not invent values. Preserve ERP/item/EAN-like codes as strings. Dates should be ISO-8601 date strings when confidently visible. Numeric quantities, prices and MRP should be numbers. If a value is not visible or cannot be determined, use null only for optional fields. Return only JSON matching the supplied schema.`;

export const schemas = {
  po: {
    type: 'object',
    properties: {
      poNumber: { type: 'string' },
      poDate: { type: 'string' },
      vendorName: { type: 'string' },
      items: { type: 'array', items: { type: 'object', properties: { itemCode: { type: 'string' }, description: { type: 'string' }, quantity: { type: 'number' }, unitRate: { type: ['number', 'null'] }, mrp: { type: ['number', 'null'] }, hsnCode: { type: 'string' }, uom: { type: 'string' } }, required: ['itemCode', 'description', 'quantity', 'unitRate', 'mrp', 'hsnCode', 'uom'] } }
    }, required: ['poNumber', 'poDate', 'vendorName', 'items']
  },
  grn: {
    type: 'object',
    properties: {
      grnNumber: { type: 'string' },
      poNumber: { type: 'string' },
      grnDate: { type: 'string' },
      items: { type: 'array', items: { type: 'object', properties: { itemCode: { type: 'string' }, description: { type: 'string' }, receivedQuantity: { type: 'number' }, mrp: { type: ['number', 'null'] }, unitPrice: { type: ['number', 'null'] } }, required: ['itemCode', 'description', 'receivedQuantity', 'mrp', 'unitPrice'] } }
    }, required: ['grnNumber', 'poNumber', 'grnDate', 'items']
  },
  invoice: {
    type: 'object',
    properties: {
      invoiceNumber: { type: 'string' },
      poNumber: { type: 'string' },
      invoiceDate: { type: 'string' },
      items: { type: 'array', items: { type: 'object', properties: { itemCode: { type: 'string' }, description: { type: 'string' }, quantity: { type: 'number' }, unitRate: { type: ['number', 'null'] }, mrp: { type: ['number', 'null'] } }, required: ['itemCode', 'description', 'quantity', 'unitRate', 'mrp'] } }
    }, required: ['invoiceNumber', 'poNumber', 'invoiceDate', 'items']
  }
};

export function promptFor(type) {
  const instructions = {
    po: `Extract PO number, PO date, vendor name, and every PO table row's item code, description, ordered quantity, MRP, base cost/unit rate, HSN code and UOM when visible. The supplied sample contains these fields in its item table. Do not mistake HSN or tax values for item codes.`,
    grn: `Extract GRN number, linked PO number, GRN date, and every GRN table row's SKU code, description, received quantity, MRP and Unit Price when visible. In the sample, Exp Qty and Recv Qty are separate; use Recv Qty for receivedQuantity.`,
    invoice: `Extract invoice number, linked PO number, invoice date, and every invoice line's item code, description, quantity, unit rate and MRP when visible. In the sample, the vendor's Item Code values look like FG-P-F-0503 and FG-M-F-1703; preserve them as strings. Use the line Qty and Rate [INR] columns rather than tax amounts.`
  };
  return `${common}\n\nDocument type: ${type.toUpperCase()}\n${instructions[type]}`;
}
