import 'dotenv/config';
import mongoose from 'mongoose';
import { connectDatabase } from '../src/config/db.js';
import { Grn, Invoice, PurchaseOrder, SkuMaster } from '../src/models/index.js';

const masters = [
  ['11423', 'Spicy Veg Momos 24 Pieces', 'FG-P-F-0503', '19022010', 'PKT', 220.762, 305],
  ['11797', 'Meatigo Hot Wings 250g', 'FG-M-F-1703', '16023200', 'PKT', 126.667, 175],
  ['18003', 'Meatigo Chicken Curry Cut Skinless Frozen 450g', 'FG-M-F-0620', '02071300', 'PKT', 141.143, 195],
  ['18004', 'Meatigo Chicken Boneless Breast Frozen 450g', 'FG-M-F-0619', '02071300', 'PKT', 199.048, 275],
  ['205950', 'Pork Pepperoni Salami 100g', 'FG-P-F-0249', '16010000', 'PKT', 188.190, 185],
  ['253430', 'Salami 200g', 'FG-P-F-0234', '16010000', 'PKT', 188.190, 260],
  ['33387', 'Chicken Chilli Salami 200g', 'FG-P-F-0413', '16010000', 'PKT', 126.667, 175],
  ['33390', 'Seekh Kebab 500g', '', '16010000', 'PKT', 228.000, 315],
  ['398656', 'Meatigo Chicken Drumsticks 450g', 'FG-M-F-0602', '02071400', 'PKT', 188.190, 260],
  ['414867', 'Chinese Veg Spring Rolls 240g', 'FG-P-F-1707', '20049000', 'PKT', 119.429, 165],
  ['432518', 'Meatigo Chicken Kheema 450g', 'FG-M-F-0622', '02071400', 'PKT', 199.048, 275],
  ['4459', 'Original Chicken Momos 24 Pieces', 'FG-P-F-0505', '21069099', 'PKT', 220.762, 305],
  ['4460', 'Spicy Chicken Momos 24 Pieces', 'FG-P-F-0512', '21069099', 'PKT', 220.762, 305],
  ['4461', 'Veg & Paneer Momos 24 Pieces', 'FG-P-F-0514', '21069099', 'PKT', 202.667, 280],
  ['453259', 'Chicken Cheese & Onion Sausage 250g', 'FG-P-F-0335', '16010000', 'PKT', 144.762, 200],
  ['4694', 'Original Chicken Momos 10 Pieces', 'FG-P-F-0504', '21069099', 'PKT', 133.905, 185],
  ['4697', 'Veg & Paneer Momos 10 Pieces', 'FG-P-F-0513', '21069099', 'PKT', 112.190, 155],
  ['469735', 'Meatigo Everyday Chicken Breast 150g', 'FG-M-F-1728', '16021000', 'PKT', 119.429, 165],
  ['4699', 'Pork Sausage 250g', 'FG-P-F-0323', '16010000', 'PKT', 170.095, 235],
  ['4700', 'Pork Ham 200g', 'FG-P-F-0236', '16024900', 'PKT', 177.333, 245],
  ['470663', 'Wheat Momos Veg & Paneer 330g', 'FG-P-F-0580', '16021000', 'PKT', 162.857, 225],
  ['49168', 'Peri Peri Veg Momos 15 Pieces', 'FG-P-F-0527', '19022010', 'PKT', 88.667, 245],
  ['498695', 'Chicken Salami 200g', 'FG-P-F-0247', '16010000', 'PKT', 137.524, 190],
  ['507809', 'Pizza Minis Chicken Tikka 180g', 'FG-P-F-1911', '19059090', 'PKT', 115.086, 159],
  ['598770', 'Pork Breakfast Bacon 150g', 'FG-P-F-0102', '16010000', 'PKT', 152.000, 210],
  ['6664', 'Chicken Sausages 250g', 'FG-P-F-0321', '16010000', 'PKT', 130.286, 180],
  ['730016', 'Whole Wheat Chicken Momos 330g', 'FG-P-F-0581', '16021000', 'PKT', 170.095, 235],
  ['750414', 'Saver Chicken Momo Pack Chef Momos 1kg', 'FG-P-F-0501', '19022010', 'PKT', 247.619, 650],
  ['755774', 'Chicken & Cheese Momos 540g', 'FG-P-F-0564', '19022010', 'PKT', 238.857, 330],
  ['790919', 'Meatigo Everyday Fish Fillet 200g', 'FG-M-F-1729', '16042000', 'PKT', 188.190, 260],
  ['81521', 'Peri Peri Chicken Momos 250g', 'FG-P-F-0542', '19022010', 'PKT', 72.019, 199]
].map(
  ([skuErpCode, name, eanCode, hsnCode, uom, agreedRate, mrp]) => ({
    skuErpCode,
    name,
    eanCode,
    hsnCode,
    uom,
    agreedRate,
    mrp,
    priceTolerance: 0.05
  })
);

/*
 * Deterministic sample PO fixture.
 *
 * These are the 11 items used by the local test data.
 */
const sampleItems = [
  ['11423', 'Spicy Veg Momos 24 Pieces', 50, 220.762, 305],
  ['11797', 'Meatigo Hot Wings 250g', 75, 126.667, 175],
  ['18003', 'Meatigo Chicken Curry Cut Skinless Frozen 450g', 120, 141.143, 195],
  ['18004', 'Meatigo Chicken Boneless Breast Frozen 450g', 540, 199.048, 275],
  ['205950', 'Pork Pepperoni Salami 100g', 175, 188.190, 185],
  ['253430', 'Salami 200g', 75, 188.190, 260],
  ['33387', 'Chicken Chilli Salami 200g', 75, 126.667, 175],
  ['33390', 'Seekh Kebab 500g', 272, 228.000, 315],
  ['398656', 'Meatigo Chicken Drumsticks 450g', 270, 188.190, 260],
  ['414867', 'Chinese Veg Spring Rolls 240g', 25, 119.429, 165],
  ['432518', 'Meatigo Chicken Kheema 450g', 360, 199.048, 275]
];

await connectDatabase();

console.log('Cleaning existing seed data...');

await SkuMaster.deleteMany({});
await PurchaseOrder.deleteMany({ poNumber: 'CI4PO05788' });
await Grn.deleteMany({ poNumber: 'CI4PO05788' });
await Invoice.deleteMany({ poNumber: 'CI4PO05788' });

/*
 * ---------------------------------------------------------
 * SKU MASTER
 * ---------------------------------------------------------
 */

const createdMasters = await SkuMaster.insertMany(masters);

const bySku = new Map(
  createdMasters.map((master) => [
    String(master.skuErpCode).trim().toLowerCase(),
    master
  ])
);

const getMaster = (itemCode) => {
  const master = bySku.get(String(itemCode).trim().toLowerCase());

  if (!master) {
    throw new Error(`Missing SKU Master for itemCode: ${itemCode}`);
  }

  return master;
};

/*
 * ---------------------------------------------------------
 * PURCHASE ORDER
 * ---------------------------------------------------------
 */

const poItems = sampleItems.map(
  ([itemCode, description, quantity, unitRate, mrp]) => {
    const master = getMaster(itemCode);

    return {
      itemCode,
      description,
      quantity,
      unitRate,
      mrp,
      hsnCode: master.hsnCode,
      uom: master.uom,
      skuMaster: master._id
    };
  }
);

await PurchaseOrder.create({
  poNumber: 'CI4PO05788',
  poDate: new Date('2026-03-17'),
  vendorName: 'M/s AFP',

  items: poItems,

  rawParsed: {
    poNumber: 'CI4PO05788',
    poDate: '2026-03-17',
    vendorName: 'M/s AFP',
    items: poItems
  },

  file: null
});

/*
 * ---------------------------------------------------------
 * GRN
 * ---------------------------------------------------------
 *
 * These quantities are based on the supplied GRN sample.
 */

const grnQty = {
  '11423': 50,
  '11797': 75,
  '18003': 30,
  '18004': 30,
  '205950': 40,
  '253430': 75,
  '33387': 75,
  '33390': 272,
  '398656': 270,
  '414867': 25,
  '432518': 360
};

const grnItems = sampleItems.map(
  ([itemCode, description]) => {
    const master = getMaster(itemCode);

    return {
      itemCode,
      description,
      receivedQuantity: grnQty[itemCode],
      mrp: master.mrp,
      unitPrice: master.agreedRate,
      skuMaster: master._id
    };
  }
);

await Grn.create({
  grnNumber: 'CI4000020234',
  poNumber: 'CI4PO05788',
  grnDate: new Date('2026-03-24'),

  items: grnItems,

  rawParsed: {
    grnNumber: 'CI4000020234',
    poNumber: 'CI4PO05788',
    grnDate: '2026-03-24',
    items: grnItems
  },

  file: null
});

/*
 * ---------------------------------------------------------
 * INVOICE
 * ---------------------------------------------------------
 *
 * IMPORTANT:
 *
 * The invoice itemCode is the EAN/item code from the invoice,
 * while skuMaster points to the corresponding ERP SKU.
 *
 * Correct invoice quantities:
 *
 * 11423  -> 50
 * 11797  -> 75
 * 18003  -> 30
 * 18004  -> 30       <-- NOT 540
 * 205950 -> 75       <-- NOT 175
 * 253430 -> 75
 * 33387  -> 272
 * 398656 -> 270
 * 414867 -> 25
 * 432518 -> 360
 */

const invoiceRows = [
  ['11423', 'FG-P-F-0503', 50],
  ['11797', 'FG-M-F-1703', 75],
  ['18003', 'FG-M-F-0620', 30],
  ['18004', 'FG-M-F-0619', 30],
  ['205950', 'FG-P-F-0249', 75],
  ['253430', 'FG-P-F-0234', 75],
  ['33387', 'FG-P-F-0413', 272],
  ['398656', 'FG-M-F-0602', 270],
  ['414867', 'FG-P-F-1707', 25],
  ['432518', 'FG-M-F-0622', 360]
];

const invoiceItems = invoiceRows.map(
  ([sourceCode, invoiceCode, invoiceQuantity]) => {
    const sourceRow = sampleItems.find(
      ([code]) => code === sourceCode
    );

    if (!sourceRow) {
      throw new Error(
        `Invoice source SKU not found in sampleItems: ${sourceCode}`
      );
    }

    const master = getMaster(sourceCode);

    return {
      itemCode: invoiceCode,
      description: sourceRow[1],
      quantity: invoiceQuantity,
      unitRate: sourceRow[3],
      mrp: sourceRow[4],
      hsnCode: master.hsnCode,
      uom: master.uom,
      skuMaster: master._id
    };
  }
);

await Invoice.create({
  invoiceNumber: 'IN25MH2504251',
  poNumber: 'CI4PO05788',
  invoiceDate: new Date('2026-03-24'),

  items: invoiceItems,

  rawParsed: {
    invoiceNumber: 'IN25MH2504251',
    poNumber: 'CI4PO05788',
    invoiceDate: '2026-03-24',
    items: invoiceItems
  },

  file: null
});

console.log(
  `Seeded ${createdMasters.length} SKU masters and sample PO/GRN/Invoice for CI4PO05788.`
);

await mongoose.disconnect();

console.log('Database connection closed.');