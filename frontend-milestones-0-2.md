# Frontend Handoff: Milestones 0-2

Build only the UI needed to exercise the current Factory OS backend.

## Runtime

- API base URL: `http://localhost:5000` or the API launch URL.
- Health check: `GET /healthz`.
- Swagger is available in Development.
- Auth uses JWT Bearer tokens from `POST /api/factory/auth/login`.
- For every mutating request except login, send `Idempotency-Key: <uuid>`.

## Screens To Build

1. Login
   - Fields: username, password.
   - Call `POST /api/factory/auth/login`.
   - Store `token`, `username`, `role`, `expiresAtUtc`.
   - Send `Authorization: Bearer <token>` after login.

2. Shell
   - Left nav: Dashboard, Suppliers, SKUs, Attachments, Notifications, Inventory.
   - Top bar: logged-in username/role, unread notification count.
   - Dashboard only needs API health status and quick counts from loaded suppliers/SKUs.

3. Suppliers
   - List, create, edit, view, deactivate.
   - Include an `includeInactive` toggle.
   - Deactivate is `DELETE`, not hard delete.

4. SKUs
   - List, create, edit, view, deactivate.
   - Load classifications from `GET /api/factory/skus/classifications`.
   - Filters: classification, include inactive.
   - Supplier field should be a dropdown from active suppliers.
   - SKU names are bilingual: English and Arabic.

5. Attachments
   - Upload a single file with multipart form field name `file`.
   - Show returned metadata.
   - Allow download by attachment id.

6. Notifications
   - Poll unread count.
   - Show recent notifications.
   - Mark one notification read.
   - Mark all read.

7. Inventory
   - Build as feature-flagged/disabled for now.
   - Prepare UI tabs only: Current Stock, Post Stock Movements, Movement Ledger, Recompute Stock.

## API Contracts

### Health

`GET /healthz`

Returns:

```json
{
  "status": "healthy",
  "timestamp": "2026-05-20T00:00:00Z",
  "version": "Phase 1 - Factory OS"
}
```

### Auth

`POST /api/factory/auth/login`

```json
{
  "username": "admin",
  "password": "password"
}
```

Returns:

```json
{
  "token": "jwt",
  "username": "admin",
  "role": "General Manager",
  "expiresAtUtc": "2026-05-20T12:00:00Z"
}
```

Backend must provide a seeded/created user for login.

### Suppliers

Routes:

- `GET /api/factory/suppliers?includeInactive=false`
- `GET /api/factory/suppliers/{id}`
- `POST /api/factory/suppliers`
- `PUT /api/factory/suppliers/{id}`
- `DELETE /api/factory/suppliers/{id}`

Create body:

```json
{
  "code": "SUP-001",
  "name": "Supplier Name",
  "contactPerson": "Contact",
  "phone": "01000000000",
  "email": "supplier@example.com",
  "address": "Address"
}
```

Update body:

```json
{
  "name": "Supplier Name",
  "contactPerson": "Contact",
  "phone": "01000000000",
  "email": "supplier@example.com",
  "address": "Address"
}
```

Response fields:

`id`, `code`, `name`, `contactPerson`, `phone`, `email`, `address`, `isActive`, `createdAtUtc`, `updatedAtUtc`.

### SKUs

Routes:

- `GET /api/factory/skus/classifications`
- `GET /api/factory/skus?includeInactive=false&classification=Raw`
- `GET /api/factory/skus/{id}`
- `POST /api/factory/skus`
- `PUT /api/factory/skus/{id}`
- `DELETE /api/factory/skus/{id}`

Classifications:

```json
["Raw", "Packaging", "Finished", "Consumable"]
```

Create body:

```json
{
  "code": "SKU-001",
  "nameEn": "Flour",
  "nameAr": "دقيق",
  "classification": "Raw",
  "unitOfMeasure": "kg",
  "supplierId": null
}
```

Update body:

```json
{
  "nameEn": "Flour",
  "nameAr": "دقيق",
  "unitOfMeasure": "kg",
  "supplierId": null
}
```

Response fields:

`id`, `code`, `nameEn`, `nameAr`, `classification`, `unitOfMeasure`, `supplierId`, `supplierName`, `isActive`, `createdAtUtc`, `updatedAtUtc`.

### Attachments

Routes:

- `POST /api/factory/attachments`
- `GET /api/factory/attachments/{id}`

Upload request:

- `Content-Type: multipart/form-data`
- form field: `file`

### Notifications

Routes:

- `GET /api/factory/notifications/unread-count`
- `GET /api/factory/notifications/recent?limit=50`
- `POST /api/factory/notifications/{id}/read`
- `POST /api/factory/notifications/mark-all-read`

## Error Handling

- `401`: redirect to login or show session expired.
- `400`: show validation/message from response.
- `404`: show not found state.
- `409`: show conflict message.
- Missing idempotency key returns:

```json
{
  "error": "missing_idempotency_key",
  "message": "Mutating endpoints require Idempotency-Key."
}
```

## Smoke Test

1. Load app and verify `/healthz`.
2. Login and store token.
3. Create supplier.
4. Create SKU linked to supplier.
5. Edit supplier and SKU.
6. Deactivate supplier/SKU and confirm inactive toggle shows them.
7. Upload an attachment and download it.
8. Poll notifications.
9. Confirm Inventory tabs are disabled until Milestone 2 endpoints exist.
