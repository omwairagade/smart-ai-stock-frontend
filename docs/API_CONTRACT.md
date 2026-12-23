# StockSync AI - API Contract

Contract between the React frontend (Om) and the backend (Tejas) and AI service (Ashish).
It is written from the frontend mock data and services, so every field name below is exactly what the UI reads today.
Status: DRAFT, built one section at a time.

| Section | Status |
|---|---|
| 1. Conventions | done |
| 2. Products | done |
| 3. Suppliers | done |
| 4. Purchase orders | done |
| 5. Reorder suggestions | done |
| 6. Forecasts and AI insights | done |
| 7. Supplier evaluations | done |
| 8. Communications | done |
| 9. Notifications | done |
| 10. Reports | done |
| 11. Settings | done |
| 12. Auth | done |
| 13. Dashboard | done |

---

## 1. Conventions

| Topic | Rule |
|---|---|
| Base URL | Server root without a trailing slash and without `/api`. Local: `http://localhost:8000`. Set in the frontend as `VITE_API_URL`. |
| Path prefix | Every endpoint starts with `/api`, for example `GET http://localhost:8000/api/products`. |
| Format | JSON in requests and responses. `Content-Type: application/json`. |
| Field names | camelCase (`currentStock`, not `current_stock`). If the database uses snake_case, convert with Pydantic aliases. |
| Identifier | The field is called `id`, never `_id`. It is a number for products, suppliers and orders unless a section says otherwise. |
| Money | Plain numbers in Indian rupees (for example `420`, not `"Rs 420"`). The frontend adds the symbol and formatting. |
| Dates | Strings. Calendar dates use `YYYY-MM-DD` (for example `2025-04-20`). |
| References | Related records are referenced by name string (for example a product's `supplier` is the supplier name), not by a nested object. |
| Lists | A list endpoint returns the whole array. There is no pagination yet. |
| Authentication | Every endpoint except login needs the header `Authorization: Bearer <token>`. A `401` response makes the frontend log the user out. |
| Errors | Return the right HTTP status and a body of `{ "message": "Readable text" }`. The frontend shows `message` to the user. |
| CORS | Allow origins `http://localhost:5173` and `https://stocksyncai.vercel.app`, with the `Authorization` header. |

Common status codes: `200` success, `201` created, `400` or `422` invalid input, `401` missing or bad token, `404` record not found.

---

## 2. Products

### 2.1 Product object

| Field | Type | Required | Example | Notes |
|---|---|---|---|---|
| `id` | number | response only | `1` | Assigned by the backend. The frontend never sends it on create. |
| `name` | string | yes | `"Cement OPC 53 Grade 50kg"` | |
| `sku` | string | yes | `"CEM-001"` | Should be unique. Format used so far: three letters, a dash, three digits. |
| `category` | string | yes | `"Cement & Concrete"` | One of the categories in 2.2. |
| `currentStock` | number | yes | `145` | Whole number, 0 or more. |
| `reorderPoint` | number | yes | `50` | Whole number, 0 or more. |
| `unitPrice` | number | yes | `420` | Selling price per unit, in rupees. |
| `costPrice` | number | yes | `370` | Purchase cost per unit, in rupees. |
| `unit` | string | yes | `"bag"` | Free text in the form. Values in use are in 2.2. |
| `supplier` | string | yes | `"Bharat Cement Traders"` | Must equal the `name` of an existing supplier. |
| `lastRestocked` | string | yes | `"2025-04-20"` | `YYYY-MM-DD`. |

The backend should validate the numbers and return `422` with a `message` if they are invalid. The frontend does not guarantee it.

### 2.2 Allowed and known values

Categories (the Add Product dropdown offers exactly these 6):
- `Cement & Concrete`
- `Steel & Metal`
- `Paints & Finishes`
- `Plumbing`
- `Electrical`
- `Tools & Hardware`

Units seen in the data (free text, so accept others): `bag`, `rod`, `ton`, `bucket`, `piece`, `box`, `coil`, `lot`.

### 2.3 Stock status is derived

Status is not stored and not sent by the frontend. The frontend calculates it from the product:

| Condition (checked in this order) | Status |
|---|---|
| `currentStock === 0` | `"out"` |
| `currentStock <= reorderPoint` | `"low"` |
| otherwise | `"healthy"` |

The backend stores only `currentStock` and `reorderPoint`. It may add a `status` field to responses, but it must follow the same rule, because the Dashboard counts, Smart Reorder and the Inventory filters all use it.

### 2.4 Endpoints

| Method | Path | Body | Success response |
|---|---|---|---|
| GET | `/api/products` | none | `200`, array of product objects |
| POST | `/api/products` | product object without `id` | `201`, the created product including its new `id` |
| PUT | `/api/products/{id}` | any subset of the product fields | `200`, the full updated product |
| DELETE | `/api/products/{id}` | none | `200`, `{ "success": true }` |

Notes:
- `PUT` merges. The frontend may send only the changed fields, and fields that are not sent must stay unchanged.
- `PUT` and `DELETE` on an unknown `id` return `404` with `{ "message": "Product not found" }`.
- Deleting a product that is referenced elsewhere (for example in a purchase order item) should still work. Orders keep the product name as text.
- Changing a supplier's `name` is covered by the rename rule in section 3.4.

### 2.5 Example

Request: `POST /api/products`

    {
      "name": "Hex Bolt & Nut Set M12 (Box of 100)",
      "sku": "HWR-009",
      "category": "Tools & Hardware",
      "currentStock": 85,
      "reorderPoint": 30,
      "unitPrice": 3200,
      "costPrice": 2600,
      "unit": "box",
      "supplier": "Shree Steel Corporation",
      "lastRestocked": "2025-04-24"
    }

Response `201`: the same object plus `"id": 9`.

Error example, status `422`:

    { "message": "SKU HWR-009 already exists" }

---

## 3. Suppliers

### 3.1 Supplier object

| Field | Type | Who sets it | Example | Notes |
|---|---|---|---|---|
| `id` | number | backend | `1` | Never sent by the frontend. |
| `name` | string | frontend | `"Bharat Cement Traders"` | Must be unique. Products and purchase orders refer to it by this text. |
| `contactPerson` | string | frontend | `"Rajesh Kumar"` | |
| `email` | string | frontend | `"rajesh@bharatcement.com"` | Valid email format. |
| `phone` | string | frontend | `"+91 98765 43210"` | Free text. |
| `category` | string | frontend | `"Cement & Concrete"` | See 3.2. |
| `paymentTerms` | string | frontend | `"Net 30"` | Free text. Values in use: `Net 15`, `Net 30`, `Net 45`. |
| `status` | string | frontend | `"active"` | One of the values in 3.2. |
| `reliabilityScore` | number | backend | `94` | 0 to 100. |
| `avgDeliveryDays` | number | backend | `3` | |
| `totalOrders` | number | backend | `142` | |
| `onTimeRate` | number | backend | `96` | Percent, 0 to 100. |
| `productsSupplied` | array of strings | backend | `["Cement OPC 53 Grade", "River Sand"]` | See 3.3. |

### 3.2 Allowed and known values

`status` (exact text, note the hyphen):
- `active`
- `at-risk`
- `inactive`

`category`: the supplier data uses 5 of the 6 product categories (Cement & Concrete, Steel & Metal, Plumbing, Electrical, Paints & Finishes). Recommended: accept the same 6 as products (see 2.2). The options in the Add Supplier form were not checked when this was written.

### 3.3 Fields the backend manages

- When a supplier is created, the frontend sends only the 7 fields marked "frontend" in 3.1. The backend sets `reliabilityScore`, `avgDeliveryDays`, `totalOrders` and `onTimeRate` to `0` and `productsSupplied` to `[]`.
- Later these should be calculated from purchase orders and evaluations (sections 4 and 7).
- On `PUT`, ignore these backend fields and `id` if they are sent.
- `productsSupplied` is a list of product names. In the mock the names are loosely typed (for example `"Cement OPC 53 Grade"` while the product is `"Cement OPC 53 Grade 50kg"`). Tejas decides: store it as a free text list, or derive it from the products whose `supplier` equals this supplier's `name`. Either is fine for the frontend if the response is an array of strings.

### 3.4 Endpoints

| Method | Path | Body | Success response |
|---|---|---|---|
| GET | `/api/suppliers` | none | `200`, array of supplier objects, newest first (the mock shows a new supplier at the top) |
| GET | `/api/suppliers/{id}` | none | `200`, one supplier object |
| POST | `/api/suppliers` | the 7 frontend fields | `201`, the created supplier with backend fields filled |
| PUT | `/api/suppliers/{id}` | any subset of the frontend fields | `200`, the full updated supplier |

Notes:
- `PUT` merges. Fields that are not sent stay unchanged.
- An unknown `id` returns `404` with `{ "message": "Supplier not found" }`.
- A duplicate `name` returns `422` with `{ "message": "Supplier name already exists" }`.
- There is no delete in the frontend. A supplier that stops trading gets `status: "inactive"`.

Rename rule: `name` is the link used by `products.supplier` and by purchase orders. Recommended: when a supplier is renamed, the backend updates the name in those products and orders in the same transaction. The alternative is to reject renames with `422`. Tejas picks one. The frontend works with either.

### 3.5 Example

Request: `POST /api/suppliers`

    {
      "name": "Sunrise Tiles",
      "contactPerson": "Anita Desai",
      "email": "anita@sunrisetiles.com",
      "phone": "+91 98111 22334",
      "category": "Paints & Finishes",
      "paymentTerms": "Net 30",
      "status": "active"
    }

Response `201`: the same fields plus

    {
      "id": 6,
      "reliabilityScore": 0,
      "avgDeliveryDays": 0,
      "totalOrders": 0,
      "onTimeRate": 0,
      "productsSupplied": []
    }

---

## 4. Purchase orders

### 4.1 Purchase order object

| Field | Type | Who sets it | Example | Notes |
|---|---|---|---|---|
| `id` | string | backend | `"PO-1023"` | Text, not a number. Format `PO-` plus a number. The frontend mock uses a random 4-digit number. The backend should generate it in sequence (`PO-1028`, `PO-1029`, ...) and keep it unique. |
| `supplier` | string | frontend | `"Bharat Cement Traders"` | Must equal the `name` of an existing supplier. |
| `items` | array | frontend | see 4.2 | At least one item. |
| `status` | string | backend | `"pending"` | See 4.3. A new order is always `pending`. |
| `orderDate` | string | backend | `"2025-05-01"` | `YYYY-MM-DD`, today's date when created. |
| `expectedDelivery` | string or null | backend | `"2025-05-06"` | `YYYY-MM-DD`. The frontend mock sets the text `"TBD"` for new orders. Recommended: store `null` until a date is known. The frontend shows whatever it receives, so also accept `"TBD"`. |
| `isAiSuggested` | boolean | backend | `true` | `false` for orders created by hand in the form. `true` for orders that come from Smart Reorder. |
| `createdBy` | string | backend | `"Om Wairagade"` | The name of the logged-in user, or the text `"AI Smart Reorder"` for AI-created orders. The mock hardcodes `"Om Wairagade"`, so the backend must set this from the token. |

The data has no `total` field. If the UI shows a total, it is calculated from the items, so the backend should not require one.

### 4.2 Item object

| Field | Type | Example | Notes |
|---|---|---|---|
| `product` | string | `"Cement OPC 53 Grade 50kg"` | Product name as text. |
| `qty` | number | `50` | Whole number, greater than 0. |
| `unitPrice` | number | `370` | Price per unit, in rupees, greater than 0. This is the purchase price (it matches the product `costPrice`, not the selling `unitPrice`). |

Existing sample orders contain names that are not in the product list (for example `"River Sand (1 Ton)"`, `"PVC Elbow 4in"`). Recommended: store the product name as plain text and do not reject unknown names. The order form's product input type was not checked when this was written.

### 4.3 Status values and transitions

Allowed values (exact text): `pending`, `confirmed`, `shipped`, `delivered`, `cancelled`.

Normal flow, one step at a time:

    pending -> confirmed -> shipped -> delivered

| From | Allowed next status |
|---|---|
| `pending` | `confirmed` or `cancelled` |
| `confirmed` | `shipped` or `cancelled` |
| `shipped` | `delivered` or `cancelled` |
| `delivered` | none (final) |
| `cancelled` | none (final) |

- The frontend only ever sends the next step in the flow, or `cancelled`. It hides the Cancel button for `delivered` and `cancelled` orders.
- The mock accepts any status. The real backend should reject other changes with `422` and `{ "message": "Cannot change status from shipped to pending" }`.
- Open decision for Tejas: when an order becomes `delivered`, should the backend add the item quantities to the product `currentStock` and update `lastRestocked`? The mock does not do this, so the sample data is inconsistent (PO-1026 delivered 60 floor tiles, but the tile stock is 0). Either choice works for the frontend, but if stock is updated, the Inventory and Dashboard numbers change after a delivery.

### 4.4 Endpoints

| Method | Path | Body | Success response |
|---|---|---|---|
| GET | `/api/orders` | none | `200`, array of order objects, newest first |
| POST | `/api/orders` | `supplier` and `items` | `201`, the created order with all fields filled |
| PATCH | `/api/orders/{id}/status` | `{ "status": "confirmed" }` | `200`, the full updated order |

Notes:
- `{id}` is the text id, for example `/api/orders/PO-1024/status`.
- Today the frontend builds the whole order object itself and sends it. When this endpoint is wired, the frontend service will send only `supplier` and `items`. The backend ignores `id`, `status`, `orderDate`, `isAiSuggested` and `createdBy` if they are sent.
- Validation: `supplier` must exist, `items` must not be empty, and every `qty` and `unitPrice` must be greater than 0. Otherwise return `422` with a readable `message`.
- An unknown `id` returns `404` with `{ "message": "Order not found" }`.
- Orders are never deleted. A cancelled order stays in the list with status `cancelled`.

### 4.5 Example

Request: `POST /api/orders`

    {
      "supplier": "Shree Steel Corporation",
      "items": [
        { "product": "TMT Steel Rods 12mm", "qty": 100, "unitPrice": 700 }
      ]
    }

Response `201`:

    {
      "id": "PO-1028",
      "supplier": "Shree Steel Corporation",
      "items": [
        { "product": "TMT Steel Rods 12mm", "qty": 100, "unitPrice": 700 }
      ],
      "status": "pending",
      "orderDate": "2025-05-10",
      "expectedDelivery": null,
      "isAiSuggested": false,
      "createdBy": "Om Wairagade"
    }

Request: `PATCH /api/orders/PO-1028/status`

    { "status": "confirmed" }

Response `200`: the same order with `"status": "confirmed"`.

---

## 5. Reorder suggestions

Smart Reorder lists purchase suggestions produced by the AI service (Ashish). The backend stores them and exposes them to the frontend.

### 5.1 Suggestion object

| Field | Type | Who sets it | Example | Notes |
|---|---|---|---|---|
| `id` | number | backend | `1` | |
| `productName` | string | backend | `"PVC Pipe 2in 6m"` | Product name as text. |
| `sku` | string | backend | `"PVC-002"` | Product SKU as text. |
| `currentStock` | number | backend | `35` | Copied from the product at the time of the suggestion. |
| `reorderPoint` | number | backend | `50` | Copied from the product. |
| `suggestedQty` | number | AI | `200` | Whole number, greater than 0. |
| `supplier` | string | backend or AI | `"Patel Plumbing Distributors"` | Must equal the `name` of an existing supplier. |
| `priority` | string | AI | `"high"` | See 5.2. |
| `aiConfidence` | number | AI | `94` | A percent from 0 to 100, not 0 to 1. The UI shows it as a badge. |
| `estimatedCost` | number | AI or backend | `52000` | Rupees. In the sample data it equals `suggestedQty` times the unit cost. |
| `status` | string | backend | `"pending"` | See 5.2. |

### 5.2 Allowed values

- `priority` (exact text): `high`, `medium`, `low`.
- `status` (exact text): `pending`, `approved`.

The frontend has no reject or dismiss button, so there is no `rejected` status yet. If one is added later, the frontend needs a button for it.

The page counts the cards like this: Pending is `status === "pending"`, High priority is `priority === "high"` and `status === "pending"`, and Approved is `status === "approved"`.

### 5.3 Who produces the suggestions

- Ashish's AI service decides which products need a reorder and fills `suggestedQty`, `priority`, `aiConfidence` and `estimatedCost`.
- The backend adds `id`, `productName`, `sku`, `currentStock`, `reorderPoint`, `supplier` and `status: "pending"`.
- The sample suggestions use SKUs that are not in the 9 sample products. In the real system each suggestion should refer to a product that exists in `/api/products`. The frontend shows the text it receives, so it works either way.
- A suggestion does not need `currentStock` below `reorderPoint`. The AI may suggest a reorder from predicted demand even when stock is still above the reorder point.
- How and when suggestions are generated (on a schedule, or on demand through a refresh endpoint) is for Tejas and Ashish to decide. The frontend only reads the list.

### 5.4 Endpoints

| Method | Path | Body | Success response |
|---|---|---|---|
| GET | `/api/reorder-suggestions` | none | `200`, array of suggestion objects |
| POST | `/api/reorder-suggestions/{id}/approve` | none | `200`, the updated suggestion with `"status": "approved"` |

Notes:
- An unknown `id` returns `404` with `{ "message": "Suggestion not found" }`. The mock currently returns nothing in that case, so this is new behaviour.
- Approving a suggestion that is already approved should return `200` with the suggestion unchanged. It should not create a second order.

### 5.5 What approving does (decision for Tejas)

Today approving only changes the suggestion's `status`. The mock does not create a purchase order, and the Smart Reorder page never calls the order service.

Recommended for the real backend: approving also creates a purchase order in section 4 with:
- `supplier` from the suggestion
- one item with `product` = `productName`, `qty` = `suggestedQty`, `unitPrice` = `estimatedCost` divided by `suggestedQty`
- `status: "pending"`
- `isAiSuggested: true`
- `createdBy: "AI Smart Reorder"`

The response may include an extra field such as `"orderId": "PO-1028"`. The frontend ignores fields it doesn't know, and it will show the new order on the Purchases page after the order list is loaded again.

If Tejas prefers to keep the current behaviour (status change only), nothing else is required.

### 5.6 Example

Response `200` from `GET /api/reorder-suggestions`:

    [
      {
        "id": 1,
        "productName": "PVC Pipe 2in 6m",
        "sku": "PVC-002",
        "currentStock": 35,
        "reorderPoint": 50,
        "suggestedQty": 200,
        "supplier": "Patel Plumbing Distributors",
        "priority": "high",
        "aiConfidence": 94,
        "estimatedCost": 52000,
        "status": "pending"
      }
    ]

Request `POST /api/reorder-suggestions/1/approve`, response `200`: the same object with `"status": "approved"`.

---

## 6. Forecasts and AI insights

The AI Forecasting page has three parts: a summary row, a list of AI insights and a per-product forecast table with a chart. Ashish's AI service produces all of it. The backend stores or relays it.

### 6.1 Forecast summary object

| Field | Type | Example | Notes |
|---|---|---|---|
| `accuracy` | number | `89` | Percent, 0 to 100. Overall model accuracy. |
| `productsAnalyzed` | number | `42` | Whole number. |
| `restockAlerts` | number | `6` | Whole number. Count of products the model says need restocking. |
| `lastRun` | string | `"2 hours ago"` | The mock sends ready-made display text, and the page shows it as received. Either the backend sends display text like this, or it sends a timestamp and the frontend gets a formatting step later. Decide together before wiring. |

### 6.2 AI insight object

| Field | Type | Example | Notes |
|---|---|---|---|
| `id` | number | `1` | |
| `type` | string | `"increase"` | `increase`, `decrease` or `alert`. These are the only three values in the sample data. How the page treats other values was not checked, so stay with these three. |
| `title` | string | `"Seasonal spike expected"` | Short heading. |
| `message` | string | `"Cement PPC 50kg demand is projected to rise 28% over the next 3 weeks..."` | One or two sentences of plain text. The AI writes it. |

### 6.3 Product forecast object

| Field | Type | Example | Notes |
|---|---|---|---|
| `id` | number | `1` | Forecast row id. It is not the product id. |
| `name` | string | `"Cement PPC 50kg"` | Product name as text. |
| `sku` | string | `"CEM-050"` | Product SKU as text. |
| `currentStock` | number | `120` | Copied from the product. |
| `predictedDemand30d` | number | `340` | Units expected to sell in the next 30 days. |
| `confidence` | number | `92` | Percent, 0 to 100. |
| `trend` | string | `"up"` | `up`, `down` or `stable`. |
| `trendPercent` | number | `28` | Always a positive magnitude. The direction is in `trend`, so do not send a negative number. |
| `recommendedReorderQty` | number | `220` | Whole number. |
| `recommendedReorderDate` | string | `"2025-06-12"` | `YYYY-MM-DD`. |
| `accuracy` | number | `91` | Percent, 0 to 100. Past accuracy for this product. |
| `history` | array | see 6.4 | Monthly points for the chart. |

### 6.4 History point

| Field | Type | Example | Notes |
|---|---|---|---|
| `period` | string | `"Jan"` | Short month label. The sample runs from `Jan` to `Aug`. |
| `actual` | number or null | `210` | Real units sold. `null` for future months. |
| `predicted` | number or null | `318` | Model prediction. `null` for past months before the model ran. |

- Always send both keys, using `null` when there is no value, and do not leave a key out.
- In the sample, `Jan` to `Apr` have only `actual`, `May` has both, and `Jun` to `Aug` have only `predicted`.
- Keep the points in calendar order. The chart draws them in the order received.

### 6.5 How this connects to other sections

- In the sample, `recommendedReorderQty` and `confidence` match the `suggestedQty` and `aiConfidence` of the reorder suggestions in section 5 (for example PVC Pipe: 200 and 94). Suggestions are therefore best generated from these forecasts. A forecast does not always have a suggestion (Binding Wire has none).
- The sample forecast SKUs (`CEM-050`, `STL-008`, `PVC-002`, `BWR-025`, `MCB-032`, `PUT-020`) are not in the 9 sample products. In the real system each forecast should refer to a product that exists in `/api/products`.
- The forecast `currentStock` is a copy and may go out of date. The AI service should read stock from the products when it runs.

### 6.6 Endpoints

| Method | Path | Body | Success response |
|---|---|---|---|
| GET | `/api/forecasts/summary` | none | `200`, one summary object (6.1) |
| GET | `/api/forecasts/insights` | none | `200`, array of insight objects (6.2) |
| GET | `/api/forecasts` | none | `200`, array of product forecast objects (6.3) |
| POST | `/api/forecasts/refresh` | none | `200`, `{ "lastRun": "Just now" }` |

Notes:
- `refresh` asks the AI service to run again. The mock waits 1.2 seconds and returns only `lastRun`. If the real run is slower, tell Om, because the page needs a loading state that lasts that long. How the page reloads its data after a refresh was not checked.
- The three GET responses are independent. The page can load them separately.
- An empty list `[]` is valid for insights and forecasts, for example before the model has run once.

### 6.7 Example

Response `200` from `GET /api/forecasts/summary`:

    {
      "accuracy": 89,
      "productsAnalyzed": 42,
      "restockAlerts": 6,
      "lastRun": "2 hours ago"
    }

Response `200` from `GET /api/forecasts/insights`:

    [
      {
        "id": 3,
        "type": "alert",
        "title": "Stockout risk",
        "message": "PVC Pipe 2in 6m will fall below safety stock within 9 days at current sale velocity. Reorder recommended now."
      }
    ]

Response `200` from `GET /api/forecasts` (one item):

    [
      {
        "id": 3,
        "name": "PVC Pipe 2in 6m",
        "sku": "PVC-002",
        "currentStock": 35,
        "predictedDemand30d": 210,
        "confidence": 94,
        "trend": "up",
        "trendPercent": 35,
        "recommendedReorderQty": 200,
        "recommendedReorderDate": "2025-05-28",
        "accuracy": 93,
        "history": [
          { "period": "Apr", "actual": 180, "predicted": null },
          { "period": "May", "actual": 195, "predicted": 198 },
          { "period": "Jun", "actual": null, "predicted": 230 }
        ]
      }
    ]

---

## 7. Supplier evaluations

The Evaluation page shows a quarterly scorecard for each supplier. The page only reads the list. There is no create or edit action in the frontend.

### 7.1 Evaluation object

| Field | Type | Example | Notes |
|---|---|---|---|
| `id` | number | `1` | Evaluation row id. It is not the supplier id. |
| `supplierId` | number | `1` | The `id` of the supplier (section 3). This is the one place a number is used to refer to a supplier. |
| `supplierName` | string | `"Bharat Cement Traders"` | Must equal the supplier's `name`. Send both `supplierId` and `supplierName`. |
| `quarter` | string | `"Q2 2025"` | Format: `Q` plus 1 to 4, a space, then the year. |
| `qualityScore` | number | `92` | 0 to 100. |
| `deliveryScore` | number | `88` | 0 to 100. |
| `pricingScore` | number | `85` | 0 to 100. |
| `communicationScore` | number | `90` | 0 to 100. |
| `overallScore` | number | `89` | 0 to 100. See 7.2. |
| `trend` | string | `"up"` | `up`, `down` or `stable`. Change compared with the previous quarter. |
| `trendPercent` | number | `4` | Always a positive magnitude. The direction is in `trend`, so do not send a negative number. |
| `lastEvaluated` | string | `"2025-04-15"` | `YYYY-MM-DD`. |

All scores are whole numbers.

### 7.2 How `overallScore` is built

In all 5 sample rows, `overallScore` is the average of the four scores, rounded to the nearest whole number (a result ending in .5 rounds up). For example, Patel: (85 + 70 + 80 + 83) / 4 = 79.5, which is `80`.

The backend or AI service should calculate it the same way, so the card and the individual scores never disagree. The frontend shows the number it receives and does not recalculate it.

### 7.3 Relation to the supplier object

- The evaluation scores and the supplier's `reliabilityScore`, `onTimeRate` and `status` (section 3) are separate numbers in the sample data. They do not match. For example, Patel Plumbing has `reliabilityScore` 62 and status `at-risk`, but `overallScore` 80.
- The frontend does not derive one from the other. The Dashboard's "supplier marked at-risk" count comes from the supplier `status`, not from evaluations.
- Decision for Tejas and Ashish: either keep them independent, or calculate `reliabilityScore` and `onTimeRate` from orders and evaluations. Either works for the frontend, as long as each endpoint keeps returning its own fields.
- Where the four scores come from is also open. Suggested sources: delivery from purchase order dates (section 4), the rest from manual input or the AI service. The frontend does not care.

### 7.4 Endpoints

| Method | Path | Body | Success response |
|---|---|---|---|
| GET | `/api/evaluations` | none | `200`, array of evaluation objects |

Notes:
- Send one row per supplier for the current quarter. The sample has exactly one row per supplier. How the page behaves if a supplier has rows for several quarters was not checked, so do not send older quarters until the page is checked.
- A supplier with no evaluation yet is simply left out of the list. An empty array `[]` is valid.
- Rows are shown in the order received.

### 7.5 Example

Response `200` from `GET /api/evaluations` (one item):

    [
      {
        "id": 3,
        "supplierId": 3,
        "supplierName": "Patel Plumbing Distributors",
        "quarter": "Q2 2025",
        "qualityScore": 85,
        "deliveryScore": 70,
        "pricingScore": 80,
        "communicationScore": 83,
        "overallScore": 80,
        "trend": "stable",
        "trendPercent": 1,
        "lastEvaluated": "2025-04-08"
      }
    ]

---

## 8. Communications

The Communication Log page records calls, emails, meetings and notes about suppliers. Users add entries with the "Log communication" form. There is no edit or delete in the frontend.

### 8.1 Communication object

| Field | Type | Who sets it | Example | Notes |
|---|---|---|---|---|
| `id` | number | backend | `1` | |
| `supplierId` | number | frontend | `1` | The `id` of the supplier (section 3). |
| `supplierName` | string | backend | `"Bharat Cement Traders"` | Copied from the supplier. The form sends only `supplierId`. The backend fills this in. |
| `poId` | string or null | frontend | `"PO-1023"` | A purchase order id (section 4), or `null` when the entry is not about an order. The order must belong to the chosen supplier. |
| `type` | string | frontend | `"call"` | See 8.2. |
| `subject` | string | frontend | `"Confirmed delivery timeline"` | Required, not empty. |
| `notes` | string | frontend | `"Called to confirm the shipment date..."` | Required, not empty. Plain text. |
| `date` | string | backend | `"2025-05-02T10:30:00"` | Date and time the entry was logged. See 8.3. |
| `loggedBy` | string | backend | `"Om Wairagade"` | Name of the logged-in user, taken from the token. The mock hardcodes `"Om Wairagade"`. |
| `followUpRequired` | boolean | frontend | `true` | |
| `followUpDate` | string or null | frontend | `"2025-05-08"` | `YYYY-MM-DD`. Must be present when `followUpRequired` is `true`. Must be `null` when it is `false`. |
| `status` | string | backend | `"pending"` | See 8.2. |

### 8.2 Allowed values

- `type` (exact text): `call`, `email`, `whatsapp`, `meeting`, `note`. The form shows exactly these 5 buttons.
- `status` (exact text): `pending`, `completed`.

How `status` is set: the form does not let the user choose it. It is `pending` when `followUpRequired` is `true`, and `completed` otherwise. The backend should apply the same rule when it creates an entry.

Nothing in the frontend changes a status afterwards, so an entry stays `pending` forever today. A later `PATCH /api/communications/{id}` that marks a follow-up done would need a new button in the frontend.

### 8.3 Date format

- Calendar dates (`followUpDate`) use `YYYY-MM-DD`.
- `date` is a date and time. The sample data uses `"2025-05-02T10:30:00"` with no timezone. The form creates a UTC timestamp ending in `Z`, for example `"2025-05-02T10:30:00.000Z"`.
- The backend should return `date` as an ISO 8601 string and always in the same style. How the page turns it into display text was not checked, so test one real value when the endpoint is wired.

### 8.4 What the page calculates itself

These come from the list, so the backend does not need to send them:
- Total Logs: the number of entries.
- This Week: entries with a recent `date`.
- Pending Follow-ups: entries where `followUpRequired` is `true` and `status` is `"pending"`.
- Suppliers Contacted: the number of different `supplierId` values.

### 8.5 Endpoints

| Method | Path | Body | Success response |
|---|---|---|---|
| GET | `/api/communications` | none | `200`, array of communication objects, newest first |
| POST | `/api/communications` | the 7 frontend fields in 8.1 | `201`, the created entry with all fields filled |

Notes:
- After a save, the page puts the returned entry at the top of its list. It uses the returned object as it is, so the response must be complete, including `id`, `supplierName`, `date`, `loggedBy` and `status`.
- Validation: `supplierId` must exist, `poId` (if given) must exist and belong to that supplier, `subject` and `notes` must not be empty, `type` must be one of the 5 values, and `followUpDate` is required when `followUpRequired` is `true`. Otherwise return `422` with a readable `message`.
- The backend ignores `id`, `supplierName`, `date`, `loggedBy` and `status` if they are sent.

### 8.6 Example

Request: `POST /api/communications`

    {
      "supplierId": 2,
      "poId": "PO-1024",
      "type": "email",
      "subject": "Price negotiation for bulk order",
      "notes": "Sent email requesting a 5% discount on bulk order of TMT Steel Rods 12mm. Awaiting response.",
      "followUpRequired": true,
      "followUpDate": "2025-05-08"
    }

Response `201`:

    {
      "id": 9,
      "supplierId": 2,
      "supplierName": "Shree Steel Corporation",
      "poId": "PO-1024",
      "type": "email",
      "subject": "Price negotiation for bulk order",
      "notes": "Sent email requesting a 5% discount on bulk order of TMT Steel Rods 12mm. Awaiting response.",
      "date": "2025-05-01T15:45:00",
      "loggedBy": "Om Wairagade",
      "followUpRequired": true,
      "followUpDate": "2025-05-08",
      "status": "pending"
    }

---

## 9. Notifications

Notifications appear in the header bell (with an unread dot) and on the Notifications page. The backend creates them when something happens. The frontend never creates one.

### 9.1 Notification object

| Field | Type | Example | Notes |
|---|---|---|---|
| `id` | number | `1` | |
| `type` | string | `"stock"` | See 9.2. |
| `title` | string | `"Low stock alert"` | Short heading. |
| `message` | string | `"PVC Pipe 2in 6m has fallen below the reorder point. Only 35 units remaining."` | One or two sentences of plain text. |
| `time` | string | `"10 minutes ago"` | Ready-made display text in the mock. See 9.4. |
| `read` | boolean | `false` | `false` until the user opens or marks it. |
| `link` | string | `"/inventory"` | A frontend page path, where the user goes for this notification. See 9.3. |

### 9.2 Allowed values

`type` (exact text): `stock`, `ai`, `order`, `supplier`, `system`. These are the 5 values in the sample data. How the page picks an icon for other values was not checked, so stay with these 5.

Typical events behind each type:
- `stock`: a product goes low or out of stock (section 2.3).
- `ai`: a forecast or insight is updated (section 6).
- `order`: a purchase order is created or changes status (section 4).
- `supplier`: a supplier review is due or a supplier is added (sections 3 and 7).
- `system`: reports and other app messages (section 10).

### 9.3 The `link` field

`link` must be one of the frontend routes: `/`, `/suppliers`, `/inventory`, `/purchases`, `/forecasting`, `/notifications`, `/settings`, `/communication-log`, `/evaluation`, `/reorder`, `/reports`. The sample data uses `/inventory`, `/forecasting`, `/purchases`, `/suppliers` and `/reports`. How the page handles a missing or unknown `link` was not checked, so always send a valid one.

### 9.4 The `time` field

The mock sends display text, and the frontend shows it as received. Choose one before wiring:
- Option A: the backend sends display text such as `"10 minutes ago"`. This needs no frontend change, but the text goes stale until the list is loaded again.
- Option B: the backend sends an ISO timestamp (for example in an extra field `createdAt`), and the frontend formats it. This needs a small frontend change.

Option B is better long term. Tell Om which one, and keep `time` in the response either way.

### 9.5 Read state

Today the read state lives only in the browser. Marking a notification as read changes it in memory and is lost on reload. The real backend must store `read` and offer the two endpoints below. The frontend context will then call them (a frontend change, done when this section is wired).

The unread count (the dot on the bell) is calculated by the frontend from the list, so the backend does not send it.

### 9.6 Endpoints

| Method | Path | Body | Success response |
|---|---|---|---|
| GET | `/api/notifications` | none | `200`, array of notification objects, newest first |
| PATCH | `/api/notifications/{id}/read` | none | `200`, the updated notification with `"read": true` |
| POST | `/api/notifications/read-all` | none | `200`, `{ "success": true }` |

Notes:
- An unknown `id` returns `404` with `{ "message": "Notification not found" }`.
- Marking an already read notification returns `200` and changes nothing.
- The frontend loads the list once when the app starts. It does not poll. If the backend should push new notifications while the app is open, tell Om, because that needs a refresh interval or a live connection in the frontend.
- Notifications belong to the logged-in user, or are shared across the workspace. Tejas decides. The frontend always asks for "my notifications".
- How the notification switches in Settings (section 11) control which notifications are created was not checked.

### 9.7 Example

Response `200` from `GET /api/notifications` (one item):

    [
      {
        "id": 3,
        "type": "order",
        "title": "Purchase order shipped",
        "message": "PO-1023 from Bharat Cement Traders has been shipped and is expected on 2025-05-06.",
        "time": "3 hours ago",
        "read": false,
        "link": "/purchases"
      }
    ]

Request `PATCH /api/notifications/3/read`, response `200`: the same object with `"read": true`.

---

## 10. Reports

The Reports page lists generated reports, lets the user generate a new one, and lets the user download a report. The PDF and Excel files are built in the browser by `src/utils/downloadReport.js`. So the backend only stores and returns the report list. No file endpoint is needed for now.

### 10.1 Report object

| Field | Type | Notes |
|---|---|---|
| id | number | Set by the backend. The mock uses a timestamp. |
| name | string | For example "Monthly Inventory Summary". |
| category | string | Sample values: Inventory, Suppliers, Purchases, Forecasting, Financial. |
| generatedDate | string | `YYYY-MM-DD`. Set by the backend to today. |
| type | string | `PDF` or `Excel`. These are the only values in the sample data. |
| size | string | Display text such as "1.2 MB" or "860 KB". Use "—" when no file is stored. |

Example:

    {
      "id": 1,
      "name": "Monthly Inventory Summary",
      "category": "Inventory",
      "generatedDate": "2025-05-01",
      "type": "PDF",
      "size": "1.2 MB"
    }

### 10.2 Endpoints

| Method | Path | Purpose |
|---|---|---|
| GET | /api/reports | List all reports. Returns an array. |
| POST | /api/reports | Generate (register) a new report. Returns 201 with the created report. |

POST request body (the frontend sends exactly these three fields):

    {
      "name": "Stock Valuation Report",
      "category": "Inventory",
      "type": "PDF"
    }

The backend sets `id`, `generatedDate` (today) and `size`. Because the file is built in the browser, `size` can be "—" for now.

POST response:

    {
      "id": 7,
      "name": "Stock Valuation Report",
      "category": "Inventory",
      "generatedDate": "2025-05-02",
      "type": "PDF",
      "size": "—"
    }

There is no delete, edit or download endpoint. The page has no control for any of them.

### 10.3 Notes for Tejas and Ashish

- Download: the page calls `downloadReport(report)` with the report row. That file reads orders, forecasts and similar data to build the document. It appears to read the sample data files directly rather than the services. At wiring time the frontend must change it to use the service functions. This is a frontend task, not a backend one.
- Open decision: if the backend should generate real files later, add `GET /api/reports/{id}/download` and return a real `size`. The frontend would then stop building files itself.
- Not checked in the frontend yet: the Category options in the Generate modal, whether the Format buttons offer anything besides PDF and Excel, and exactly how the page shows the returned report after Generate. Confirm these before treating the lists above as final.

## 11. Settings

The Settings page has three groups of saved data: the user's profile, the business details, and the notification preferences. Today each one is saved in the browser. The backend must store them instead. Password and email changes are handled by the auth endpoints in section 12, not here.

### 11.1 Profile

The profile belongs to the logged-in user.

| Field | Type | Notes |
|---|---|---|
| name | string | Full name. Shown in the top bar, the greeting and the profile menu. |
| email | string | The login email. See the note below. |
| phone | string | Free text, for example "+91 98765 43210". |
| role | string | "Admin" in the sample data. Treat as read-only (see 11.5). |
| initials | string | Two capital letters, for example "OW". |

Example:

    {
      "name": "Om Wairagade",
      "email": "tejas@enterprises.com",
      "phone": "+91 98765 43210",
      "role": "Admin",
      "initials": "OW"
    }

Initials rule used by the frontend: the first letter of the first word plus the first letter of the last word, in capitals. A single word gives one letter. The frontend recalculates `initials` from `name` whenever it saves, so the backend can either compute the same value or return what it computes. The frontend does not depend on the stored value being sent in.

Email: the profile `email` is the login email. In the mock it comes from the login credentials, not from the profile save. In the real API, `GET /api/settings/profile` should return the user's current login email. Changing it is done through the auth endpoint in section 12.

### 11.2 Business

The business belongs to the workspace.

| Field | Type | Notes |
|---|---|---|
| name | string | For example "Tejas Enterprises". |
| gstin | string | 15 character GST number. Sample: "27AAACT2727Q1ZV". |
| address | string | One free text line. |
| email | string | Business contact email. Not the login email. |
| phone | string | Free text. |
| currency | string | Display text. Sample: "INR (Rs)". |
| timezone | string | Display text. Sample: "Asia/Kolkata (GMT+5:30)". |

Example:

    {
      "name": "Tejas Enterprises",
      "gstin": "27AAACT2727Q1ZV",
      "address": "Plot 14, MIDC Industrial Area, Pune, Maharashtra 411019",
      "email": "contact@tejasenterprises.com",
      "phone": "+91 20 2712 3456",
      "currency": "INR (Rs)",
      "timezone": "Asia/Kolkata (GMT+5:30)"
    }

### 11.3 Notification preferences

This is an array of five switches. The `id` values are fixed. The frontend matches saved values to rows by `id`.

| id | label | description | Default |
|---|---|---|---|
| lowStock | Low stock alerts | Notify when a product falls below reorder point. | true |
| orderUpdates | Purchase order updates | Notify on status changes for purchase orders. | true |
| aiForecast | AI forecast reports | Notify when new demand forecasts are generated. | true |
| supplierReview | Supplier review reminders | Notify when a supplier review is due. | false |
| weeklyReport | Weekly summary report | Receive a weekly performance summary by email. | true |

Each item has this shape:

    {
      "id": "lowStock",
      "label": "Low stock alerts",
      "description": "Notify when a product falls below reorder point.",
      "enabled": true
    }

Only `enabled` can change. `label` and `description` are fixed text. The backend should return all five items every time. If a user has never saved, return the defaults above.

### 11.4 Endpoints

| Method | Path | Purpose |
|---|---|---|
| GET | /api/settings/profile | Get the current user's profile. |
| PUT | /api/settings/profile | Save the profile. Returns the saved profile. |
| GET | /api/settings/business | Get the business details. |
| PUT | /api/settings/business | Save the business details. Returns the saved business. |
| GET | /api/settings/notification-preferences | Get the array of five preferences. |
| PUT | /api/settings/notification-preferences | Save the preferences. Returns the full array of five. |

Rules:

- Each PUT replaces the saved values with the body. The frontend sends the whole object (or the whole array), so a full replace is fine.
- A PUT of preferences should read `id` and `enabled` from each item. Ignore unknown ids.
- Each response returns the same shape as its GET.

### 11.5 Notes for Tejas

- Role: the profile contains `role`, but a user should not be able to promote themselves. Ignore `role` in the PUT body and keep the stored value.
- Validation is light in the frontend today. Suggested server checks: `name` not empty, `gstin` 15 characters if provided, emails look like emails. Return errors as `{ "message": "..." }` with status 400 or 422 so the frontend can show them.
- `updatePassword` in `settingsService.js` is only a stub that returns `{ "success": true }`. Do not build an endpoint for it. The password change uses `POST /api/auth/change-password` in section 12.
- Profile name and login: the login response user object also contains `name`. The frontend merges the saved profile name at login, so the backend should use the profile name in the login user object too.
- Not checked in the frontend yet: the exact list of options in the Currency and Timezone fields, and exactly which fields the profile form sends. The mock saves whatever the form sends and adds `initials`. Confirm the profile and business bodies against a real request when wiring.

## 12. Auth

Auth covers login, logout, changing the password and changing the login email. There is one workspace and one demo user today. The mock keeps the credentials in the browser. The backend must keep them in the database with a hashed password.

### 12.1 User object

This is the user object returned by login and kept by the frontend while the user is signed in.

| Field | Type | Notes |
|---|---|---|
| id | string or number | Treated as an opaque value. The mock uses "u1". |
| name | string | Full name. Use the saved profile name from section 11. |
| email | string | The login email. |
| role | string | "Admin" in the sample data. |
| workspace | string | The business name shown in the top bar. Sample: "Tejas Enterprises". Use the business name from section 11. |

Example:

    {
      "id": "u1",
      "name": "Om Wairagade",
      "email": "tejas@enterprises.com",
      "role": "Admin",
      "workspace": "Tejas Enterprises"
    }

There is no `initials` field here. The frontend calculates initials from `name` for the top bar. The profile object in section 11 does contain `initials`.

### 12.2 Endpoints

| Method | Path | Auth needed | Purpose |
|---|---|---|---|
| POST | /api/auth/login | No | Check the email and password. Returns the user and a token. |
| POST | /api/auth/logout | Yes | End the session. Returns `{ "success": true }`. |
| POST | /api/auth/change-password | Yes | Change the password of the signed-in user. |
| PUT | /api/auth/email | Yes | Change the login email of the signed-in user. |

### 12.3 Login

Request body:

    {
      "email": "tejas@enterprises.com",
      "password": "admin123"
    }

Success, status 200:

    {
      "user": {
        "id": "u1",
        "name": "Om Wairagade",
        "email": "tejas@enterprises.com",
        "role": "Admin",
        "workspace": "Tejas Enterprises"
      },
      "token": "eyJhbGciOi..."
    }

Failure, status 401:

    {
      "message": "Invalid email or password"
    }

Use the same message for an unknown email and a wrong password. The login form shows the `message` text.

Demo account for the seed data: email `tejas@enterprises.com`, password `admin123`. This is only for development. Replace the password before any real use.

### 12.4 Token

- The token goes in the `Authorization: Bearer <token>` header on every request except login (see section 1).
- A JWT is the plan. The frontend does not read the inside of the token. It only stores it and sends it back.
- Suggested lifetime: a working day, for example 8 hours. There is no refresh endpoint and the frontend has none. When the token expires, the backend returns 401 and the frontend signs the user out and shows the login page.
- Logout: with a stateless JWT, the logout endpoint can simply return `{ "success": true }`. The frontend clears its own saved token either way.

### 12.5 Change password

Request body:

    {
      "currentPassword": "admin123",
      "newPassword": "newSecret123"
    }

Success, status 200:

    {
      "success": true
    }

Wrong current password, status 400:

    {
      "message": "Current password is incorrect"
    }

Important: return 400 (or 422) for a wrong current password, never 401. The frontend treats every 401 as an expired session and signs the user out. A 401 here would log the user out instead of showing the message.

Store only a hash of the new password (passlib with bcrypt is the plan). The mock has no rule on password length or strength. The Settings form may have its own checks, which were not reviewed for this document.

### 12.6 Change email

Request body:

    {
      "email": "new.address@example.com"
    }

Success, status 200:

    {
      "success": true
    }

Rules:

- The email must look like an email and must not belong to another user. If it is taken, return 400 or 409 with a `message`.
- The mock does not ask for the password again. The backend may require it later, but the frontend would then need a password field.
- After a successful change, `GET /api/settings/profile` (section 11) must return the new email, and the next login must use it.

### 12.7 Notes for Tejas

- Where the frontend saves the session: after login the frontend stores `{ user, token }` under the browser key `stocksync_auth`. The API client reads the token from a different key, `stocksync_token`. The mock never filled that key. When the login service is wired, the frontend must also save the token to `stocksync_token` and clear it on logout. This is a frontend task, listed here so the two sides do not get confused.
- Profile save: after the user saves the profile, Settings updates the in-memory user with the new name and email. The backend does not need a separate endpoint for that.
- Optional extra: `GET /api/auth/me` returning the user object would let the frontend check a saved session on page load. The frontend does not call it today, so it is not required.
- Not in scope: sign-up, forgot password and password reset. No page in the list of pages needs them. Whether the Login page shows a "Forgot password" link was not checked.
- Suggestion, not a frontend need: compare the email without regard to upper and lower case at login, and store it in lower case.
- Not checked: how the 401 handler behaves for a failed login. The login form reads `message` from the error, so a 401 with `message` should work. Confirm this when wiring.

## 13. Dashboard

The Dashboard page (`/`) shows four stat cards, an inventory value chart, a stock distribution chart, a "Needs Attention" list and an AI forecast summary. It is read-only. Every endpoint here is a GET.

Today the frontend calculates most of these numbers itself from the product, supplier and purchase order data (`src/services/dashboardService.js`). The backend must return the same numbers, using the same rules, so the page looks the same after wiring. Until these endpoints exist, the frontend keeps calculating.

### 13.1 Endpoints

| Method | Path | Purpose |
|---|---|---|
| GET | /api/dashboard/stats | The four stat cards. |
| GET | /api/dashboard/inventory-value | Inventory value total and the chart series. |
| GET | /api/dashboard/stock-distribution | Healthy, low and out-of-stock counts. |
| GET | /api/dashboard/alerts | The "Needs Attention" list. |
| GET | /api/dashboard/ai-forecast | The AI forecast summary card. |

### 13.2 Display strings, not numbers

Section 1 says money is a plain number. The dashboard is the one exception. The mock returns ready-to-show text such as `"Rs 6,24,200"`, and the cards show it as given (the Dashboard components were not opened for this document, so confirm when wiring). The backend should return the same kind of text:

- The prefix is `Rs ` (with a space).
- Digits use the Indian grouping: 6,24,200 and 28,43,920 (last three digits, then groups of two). Python's normal `{:,}` format gives 624,200, which is wrong here. Write a small helper for the lakh style.

The chart series values are plain numbers (see 13.4).

### 13.3 Stat cards

Endpoint: `GET /api/dashboard/stats`. Returns an array of exactly four items, in this order.

| key | label | value rule | color |
|---|---|---|---|
| inventory | Total Inventory Value | Sum of `currentStock * costPrice` over all products, shown as `Rs ...` | primary |
| suppliers | Active Suppliers | Number of suppliers with status `active` | info |
| orders | Open Purchase Orders | Number of orders whose status is not `delivered` and not `cancelled` (so pending, confirmed and shipped) | warning |
| lowstock | Low Stock Items | Number of products whose stock status is `low` (see below) | danger |

Item shape:

    {
      "key": "inventory",
      "label": "Total Inventory Value",
      "value": "Rs 6,24,200",
      "change": "12.6% vs last month",
      "trend": "up",
      "color": "primary"
    }

Fields:

- `value` is always a string, including the counts (`"3"`, not `3`).
- `change` is display text, for example `"12.6% vs last month"`. `trend` is `up` or `down`.
- Today `change` and `trend` are fixed sample text. The mock does not calculate them. The backend can either return fixed text for now or calculate a real month-on-month change later.
- `color` is one of `primary`, `info`, `warning`, `danger`. Keep the values above. The frontend uses `key` and `color` to pick the icon and style.

Sample values from the current data: `Rs 6,24,200`, `3`, `3`, `3`.

Stock value uses the cost price, not the selling price.

Stock status comes from section 2: `currentStock === 0` is `out`, `currentStock <= reorderPoint` is `low`, otherwise `healthy`. The "Low Stock Items" card counts only `low`. It does not include `out`.

### 13.4 Inventory value chart

Endpoint: `GET /api/dashboard/inventory-value`.

    {
      "total": "Rs 6,24,200",
      "changePercent": "12.6%",
      "badge": "Healthy",
      "series": [
        { "date": "Apr 01", "value": 2400000 },
        { "date": "Apr 08", "value": 2550000 },
        { "date": "Apr 15", "value": 2500000 },
        { "date": "Apr 22", "value": 2700000 },
        { "date": "Apr 30", "value": 2843920 }
      ]
    }

Fields:

- `total` is the same text as the inventory stat card.
- `changePercent` and `badge` are fixed sample text today ("12.6%" and "Healthy").
- `series` is a list of points for the line chart. `date` is a short display label such as "Apr 01". `value` is a plain rupee number.

The sample series above is made-up history. The mock scales it so the last point always equals the current total. A real backend needs stored history, for example a daily snapshot of the stock value. Until that exists, the backend can return a series whose last point equals the current total. The frontend only needs at least one point, and it plots whatever it receives.

### 13.5 Stock distribution

Endpoint: `GET /api/dashboard/stock-distribution`.

    {
      "healthyPercent": 56,
      "segments": [
        { "name": "Healthy", "value": 5, "color": "#2DD4BF" },
        { "name": "Low stock", "value": 3, "color": "#F59E0B" },
        { "name": "Out of stock", "value": 1, "color": "#F43F5E" }
      ]
    }

Rules:

- `value` in each segment is a count of products with that stock status.
- `healthyPercent` is `round(healthy / total products * 100)`, and 0 when there are no products. 5 of 9 gives 56.
- Return exactly three segments in the order Healthy, Low stock, Out of stock. The mock fills the counts by position, so the order matters.
- Keep the names and the colors above. The colors come from the frontend sample data today.

### 13.6 Needs Attention alerts

Endpoint: `GET /api/dashboard/alerts`. Returns an array of exactly three items, always, in this order. When a count is zero, the title changes to a "No ..." sentence.

| key | color | Title when count is above zero | Title when zero | sub |
|---|---|---|---|---|
| reorder | danger | "4 items at or below reorder point" | "No items below reorder point" | Smart Reorder System |
| po | warning | "1 purchase order needs review" or "2 purchase orders need review" | "No purchase orders need review" | Purchase Management |
| supplier | info | "1 supplier marked at-risk" or "2 suppliers marked at-risk" | "No suppliers marked at-risk" | Supplier Evaluation |

Counts:

- reorder: products with status `low` plus products with status `out`. The title uses "item" for 1 and "items" otherwise.
- po: orders with status `pending`.
- supplier: suppliers with status `at-risk`.

Item shape:

    {
      "key": "reorder",
      "color": "danger",
      "title": "4 items at or below reorder point",
      "sub": "Smart Reorder System"
    }

The frontend uses `key` to decide where a click goes: reorder to `/reorder`, po to `/purchases`, supplier to `/evaluation`. Do not rename the keys.

### 13.7 AI forecast summary

Endpoint: `GET /api/dashboard/ai-forecast`.

    {
      "confidence": 86,
      "confidenceLabel": "High confidence",
      "trendText": "Forecast accuracy is trending up",
      "lastRefreshed": "Model refreshed 1h ago"
    }

| Field | Type | Notes |
|---|---|---|
| confidence | number | 0 to 100. |
| confidenceLabel | string | Display text. Sample: "High confidence". |
| trendText | string | Display text about the accuracy trend. |
| lastRefreshed | string | Display text. The mock uses a fixed phrase. |

All of this is fixed sample data today. Ashish decides the source. It makes sense to derive it from the forecast data in section 6, for example from the accuracy in the forecast summary and the time of the last run. The frontend shows the text as given, so the backend must send finished phrases like "Model refreshed 1h ago". Turning a timestamp into that phrase is a backend job unless the frontend is changed to do it.

### 13.8 Notes for Tejas and Ashish

- Keep the dashboard numbers consistent with the other endpoints. If the Products page shows 3 low-stock products, the dashboard must also say 3. Use the same status rule in one shared function.
- The stat card says "3" for low stock while the alert says "4 items". That is how the page behaves today: the card counts `low` only, and the alert counts `low` plus `out`. If the team wants the card to include out-of-stock products, tell the frontend developer first, because both the backend and the mock need the same change.
- Performance is not a concern at this size, since these are a few counts and one sum. They can be computed on each request.
- Not checked: how the Dashboard components use `trend` and `color` to pick icons and arrow styles, and what they show when a list is empty. Use the values documented above exactly and the page will look the same as now.

_End of API contract._
