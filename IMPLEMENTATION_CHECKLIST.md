# Implementation Checklist

| Requirement | Implementation | File/location | Status |
|---|---|---|---|
| Node + Express | Express API | `backend/src/server.js` | Done |
| MongoDB + Mongoose | Mongoose models | `backend/src/models/` | Done |
| Gemini parsing | Gemini Files API + structured JSON | `backend/src/services/geminiService.js` | Done |
| Static auth | Bearer token login/middleware | `backend/src/routes/authRoutes.js`, `backend/src/middleware/auth.js` | Done |
| Upload PO/GRN/Invoice | Multer multipart endpoint | `backend/src/routes/documentRoutes.js` | Done |
| Raw file storage | Local uploads directory | `backend/uploads/` | Done |
| Raw Gemini output | `rawParsed` persisted | document models | Done |
| SKU resolution | ERP then EAN, unresolved warning | `backend/src/services/skuService.js` | Done |
| Out-of-order uploads | Documents keyed by `poNumber` | document models + match controller | Done |
| Duplicate PO | Store and flag | `documentService.js`, `matchEngine.js` | Done |
| Duplicate GRN/Invoice | Store and flag | `documentService.js`, `matchController.js` | Done |
| Quantity rules | Item aggregation + hard reasons | `backend/src/matching/matchEngine.js` | Done |
| Date rule | Invoice date vs PO date | `matchEngine.js` | Done |
| Price/MRP rules | Tolerance comparisons | `matchEngine.js` | Done |
| Dynamic recompute | `/match/:poNumber` recalculates | `matchController.js` | Done |
| Summary | `/summary/:poNumber` | `matchController.js` | Done |
| SKU CRUD | REST CRUD | `backend/src/controllers/skuController.js` | Done |
| Next.js App Router | Dashboard/login/SKU screens | `frontend/app/` | Done |
| Tailwind | Tailwind v4 | `frontend/app/globals.css` | Done |
| TanStack Query | Query/invalidation layer | `frontend/components/QueryProvider.tsx` | Done |
| Required tabs | PO/Fulfillment/Delivery/Summary | `frontend/app/page.tsx` | Done |
| Preview | Authenticated blob preview | `frontend/app/page.tsx` | Done |
| Mismatch highlighting | Reason badges/cells | `frontend/app/page.tsx` | Done |
| Upload UI | Type/file/progress state | `frontend/app/page.tsx` | Done |
| SKU Master UI | List/create/edit/delete | `frontend/app/sku-master/page.tsx` | Done |
| OpenAPI | API documentation | `docs/openapi.yaml` | Done |
| Tests | Business-rule tests | `backend/tests/` | Done |
| Seed | Sample catalogue/documents | `backend/scripts/seed.js` | Done |
| README | Setup/architecture/tradeoffs | `README.md` | Done |
| Final checklist | This file | `IMPLEMENTATION_CHECKLIST.md` | Done |
| UI screenshots | Capture from running UI | `docs/screenshots/` | Requires local browser capture |
