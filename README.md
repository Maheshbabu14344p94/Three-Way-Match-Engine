# Three-Way Match Engine

A full-stack procurement reconciliation assignment for Purchase Orders (PO), Goods Receipt Notes (GRN), and Invoices.

## What it does

1. Authenticates a reviewer with the assignment's static Bearer-token approach.
2. Accepts a PDF/image and a document type (`po`, `grn`, `invoice`).
3. Stores the original file locally.
4. Sends the document to Gemini with a document-type-specific prompt and JSON schema.
5. Validates Gemini output; the extraction attempt is retried once if it fails.
6. Stores the unmodified parsed response in `rawParsed`.
7. Resolves every line against SKU Master using ERP code first, then EAN code.
8. Keeps unresolved lines and marks them with `unmapped_master_sku`.
9. Persists each document independently using `poNumber` as the linking key, so upload order does not matter.
10. Detects duplicate POs/GRNs/Invoices without overwriting data.
11. Recomputes the three-way match every time `GET /match/:poNumber` is requested.
12. Provides a Next.js UI with Purchase Order, Fulfillment (Invoices), Delivery (GRNs), Summary and SKU Master screens.

## Source documents used

The supplied assignment is the source of truth. The sample PO is `CI4PO05788`, dated March 17, 2026. The supplied GRN is `CI4000020234` and references that PO; the supplied invoice is `IN25MH2504251` and also references the PO.

The sample documents contain a large procurement table with ERP/SKU codes, descriptions, quantities, MRP, HSN and prices. The prompts explicitly account for the sample layouts, including the GRN distinction between expected quantity and received quantity and the invoice's vendor item-code style.

## Architecture

```text
three-way-match-engine/
├── backend/
│   ├── src/
│   │   ├── config/
│   │   ├── controllers/
│   │   ├── middleware/
│   │   ├── models/
│   │   ├── routes/
│   │   ├── services/
│   │   ├── validators/
│   │   ├── prompts/
│   │   ├── matching/
│   │   └── utils/
│   ├── scripts/seed.js
│   ├── tests/
│   ├── uploads/
│   └── package.json
├── frontend/
│   ├── app/
│   ├── components/
│   ├── lib/
│   ├── services/
│   ├── types/
│   └── package.json
├── docs/openapi.yaml
├── sample-outputs/
├── IMPLEMENTATION_CHECKLIST.md
├── .env.example
└── README.md
```

## Tech stack

### Backend

- Node.js
- Express 5
- MongoDB
- Mongoose
- Gemini API using `@google/genai`
- Multer
- Zod

### Frontend

- Next.js App Router
- React
- Tailwind CSS
- TanStack Query

### Why TanStack Query?

The backend is the source of truth for documents, matches, summaries and SKU Master data. TanStack Query provides request caching and invalidation without introducing a large global Redux state. After an upload, the relevant queries are invalidated so the UI recomputes from current backend state.

## Matching key rationale

The assignment's strongest requirement is master resolution. Raw item descriptions/codes can differ between PO, GRN and Invoice. The application therefore uses the resolved `SkuMaster._id` as the primary item matching key.

Resolution order:

```text
normalized itemCode
       |
       v
SkuMaster.skuErpCode
       |
       | not found
       v
SkuMaster.eanCode
       |
       | not found
       v
unmapped_master_sku warning
```

Normalization trims whitespace and compares case-insensitively. ERP/EAN values remain strings.

If an item cannot be resolved, it is never dropped. The raw normalized item code is used as the fallback match key and `unmapped_master_sku` is surfaced. If a SKU Master record is added later, the next match computation can resolve it.

## Data model

### SkuMaster

- `skuErpCode` string, unique
- `name`
- `eanCode`
- `hsnCode`
- `uom`
- `agreedRate`
- `mrp`
- `priceTolerance`

### PurchaseOrder

- `poNumber`
- `poDate`
- `vendorName`
- `items[]`
- `rawParsed`
- file metadata

PO items also preserve useful source-document values such as unit rate, MRP, HSN and UOM for the UI/summary.

### Grn

- `grnNumber`
- `poNumber`
- `grnDate`
- `items[]`
- `rawParsed`
- file metadata

### Invoice

- `invoiceNumber`
- `poNumber`
- `invoiceDate`
- `items[]`
- `rawParsed`
- file metadata

### MatchAudit

One audit document per upload event containing sequential pipeline steps and timestamps.

## Parsing flow

```text
multipart upload
      ↓
local file storage
      ↓
document-type prompt + JSON schema
      ↓
Gemini
      ↓
JSON validation
      ↓
retry once on failure
      ↓
SKU Master resolution
      ↓
persist document + rawParsed
      ↓
duplicate detection
      ↓
audit
```

Gemini output is treated as untrusted input. The backend validates the minimum required fields before persistence.

The Gemini integration uses the Google GenAI JavaScript SDK and structured JSON output. Official references:

- https://ai.google.dev/gemini-api/docs/structured-output
- https://ai.google.dev/gemini-api/docs/file-input-methods
- https://ai.google.dev/api/files

## Matching logic

Quantities are aggregated by resolved SKU key across all lines and all GRNs/Invoices. UOM conversion is intentionally out of scope.

Required hard reason codes:

- `grn_qty_exceeds_po_qty`
- `invoice_qty_exceeds_grn_qty`
- `invoice_qty_exceeds_po_qty`
- `invoice_date_after_po_date`
- `duplicate_po`
- `duplicate_document`
- `item_missing_in_po`

Soft reason codes:

- `price_mismatch`
- `mrp_mismatch`
- `unmapped_master_sku`

Price comparison uses `SkuMaster.agreedRate` and `priceTolerance`. A zero or missing agreed rate does not cause a divide-by-zero or automatic mismatch.

MRP comparison uses an approximately 1% tolerance as required.

Missing rates or MRP values do not automatically create a mismatch.

### Status precedence

```text
missing PO/GRN/Invoice
        ↓
insufficient_documents

hard violation
        ↓
mismatch

soft warning OR quantities not fully reconciled
        ↓
partially_matched

no reasons and all three types fully reconcile
        ↓
matched
```

`GET /match/:poNumber` recomputes this from current MongoDB state on every request. No final match result is cached.

## Out-of-order uploads

There is no MongoDB foreign-key dependency from GRN/Invoice to a PO record. GRNs and Invoices are stored with their `poNumber` even if the PO has not arrived yet.

Example:

```text
Invoice uploaded first
        ↓
Invoice stored with poNumber
        ↓
GET /match/CI4PO05788
        ↓
insufficient_documents
        ↓
PO + GRN uploaded later
        ↓
GET /match/CI4PO05788
        ↓
recomputed result
```

## Duplicate handling

- A second PO with the same `poNumber` is stored and produces `duplicate_po`.
- A second GRN with the same `poNumber + grnNumber` is stored and produces `duplicate_document`.
- A second Invoice with the same `poNumber + invoiceNumber` is stored and produces `duplicate_document`.

The existing document is never silently overwritten.

## API

Base URL: `http://localhost:4000/api`

### Authentication

`POST /auth/login`

```json
{
  "username": "reviewer",
  "password": "reviewer"
}
```

Response contains the static token from `AUTH_TOKEN`.

### Upload

`POST /documents/upload`

Multipart fields:

- `file`
- `documentType`: `po | grn | invoice`

### Documents

- `GET /documents?type=&poNumber=`
- `GET /documents/:id`
- `GET /documents/:id/file`

### Match

- `GET /match/:poNumber`

### Summary

- `GET /summary/:poNumber`

### SKU Master

- `GET /masters/sku`
- `POST /masters/sku`
- `GET /masters/sku/:id`
- `PATCH /masters/sku/:id`
- `DELETE /masters/sku/:id`

See `docs/openapi.yaml` for the complete contract.

## Environment variables

### Backend `.env`

```env
PORT=4000
MONGODB_URI=mongodb://127.0.0.1:27017/three_way_match_engine
GEMINI_API_KEY=your_key
GEMINI_MODEL=gemini-3.7-flash
AUTH_TOKEN=three-way-match-demo-token
FRONTEND_URL=http://localhost:3000
UPLOAD_DIR=./uploads
```

### Frontend `.env.local`

```env
NEXT_PUBLIC_API_URL=http://localhost:4000/api
```

Never commit real API keys.

## Local setup

Prerequisites:

- Node.js 20+
- MongoDB 7+ (local or hosted)
- Gemini API key

### 1. Install

From the repository root:

```bash
npm install --prefix backend
npm install --prefix frontend
```

### 2. Configure

```bash
copy backend\\.env.example backend\\.env
copy frontend\\.env.example frontend\\.env.local
```

On macOS/Linux use `cp` instead of `copy`.

Set `GEMINI_API_KEY` and confirm `MONGODB_URI`.

### 3. Seed demo data

```bash
node backend/scripts/seed.js
```

The seed uses representative values from the supplied PO/GRN/Invoice set and creates SKU Master mappings for the sample vendor item codes.

### 4. Start backend

```bash
npm run dev:backend
```

### 5. Start frontend in another terminal

```bash
npm run dev:frontend
```

Open `http://localhost:3000`.

Login with any non-empty username/password; the mock auth returns the configured static token.

## Tests

```bash
npm test
```

The tests exercise actual matching behavior including:

- ERP-code resolution
- EAN fallback resolution
- unresolved SKU behavior
- duplicate PO/document reasons
- quantity violations
- invoice date rule
- price/MRP mismatches
- missing PO item
- insufficient documents
- partial/matched statuses
- multiple GRNs and invoices
- zero agreed rate safety

## UI

The frontend follows the reference screen structure from the assignment rather than attempting pixel-perfect reproduction:

- left navigation rail
- Purchase Order tab
- Fulfillment = Invoice tab
- Delivery = GRN tab
- Summary tab
- document form panel
- authenticated original-document preview
- item grid
- mismatch banners and cell highlighting
- upload modal
- SKU Master CRUD screen

## Assumptions and trade-offs

1. Local disk storage is used because the assignment explicitly allows it.
2. Mock Bearer-token authentication is used because no real identity provider is required.
3. The match result is computed on read instead of cached because master records and late-arriving documents can change the correct result.
4. A normalized raw item code is the fallback key when a master record cannot be resolved.
5. PO/GRN/Invoice source values beyond the minimum model are preserved where they materially improve the UI and summary.
6. The supplied sample documents contain more fields than the minimum API contract; the extraction prompts capture useful fields when confidently visible.
7. UOM conversion is not implemented because it is explicitly out of scope.
8. Real upload progress is represented by the frontend mutation state; a production implementation could expose server-side pipeline events for exact stage progress.
9. UI screenshots are not committed automatically because they should be screenshots of the final environment after the reviewer has run the application with their own data/credentials.

## Known limitations

- Gemini extraction requires a valid API key and network access.
- MongoDB must be running for API persistence.
- Local uploaded files are intentionally not committed to Git.
- The current UI is intentionally assignment-grade rather than a production design system.
- The sample seed is representative and focuses on demonstrating master resolution/matching; it does not embed every original PDF row.

## What I would improve with more time

- Background job queue for long-running Gemini parsing.
- Persistent upload-processing status records.
- Object storage instead of local disk.
- Stronger field-level extraction confidence and human review.
- MongoDB transactions around persistence/audit steps.
- More complete PO/GRN/Invoice financial totals and tax reconciliation.
- Playwright end-to-end tests and generated UI screenshots.
- Role-based authentication.

## AI tools used

AI assistance was used to accelerate implementation and documentation. The code is intentionally kept in straightforward functions and services so the matching rules, SKU resolution, parsing pipeline and API behavior can be explained and modified during review.
