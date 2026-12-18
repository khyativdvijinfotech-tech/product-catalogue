# Product Catalogue API

A standalone Node.js and Express API for the existing Vite frontend. The backend
uses ES modules, connects to MongoDB at startup, and includes Mongoose User
and Product models plus JWT-based registration and login.

## Requirements

- Node.js 20 or newer
- npm

## Install and run

From the repository root:

```powershell
cd backend
npm install
if (-not (Test-Path .env)) { Copy-Item .env.example .env }
npm run dev
```

Make sure MongoDB is running at the URI in `.env` first. Generate a local JWT
secret in PowerShell with:

```powershell
node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
```

Replace the `JWT_SECRET` example value in `.env` with the generated value.
Never commit `.env` or use the example secret in a deployed environment.

The API starts at `http://localhost:5000`. Check it at
`http://localhost:5000/api/v1/health`. For a normal start without file watching,
run `npm start` from the `backend` directory.

Set `CLIENT_ORIGINS` to a comma-separated list of frontend origins when needed,
for example `http://localhost:5173,https://catalogue.example.com`. Do not commit
the `.env` file; production deployments should provide environment variables
through their hosting platform.

## Environment variables with dotenv

`dotenv` reads key-value pairs from the backend's `.env` file and places them
in Node.js's `process.env`. This keeps machine-specific settings out of source
code. The local `.env` is ignored by Git; commit `.env.example` instead, and
never put passwords, API keys, or other secrets in the example file.

The checked-in `backend/.env.example` contains these development defaults.
Replace the JWT placeholder in your local `.env` before starting the server:

```env
PORT=5000
NODE_ENV=development
CLIENT_ORIGINS=http://localhost:5173
MONGODB_URI=mongodb://127.0.0.1:27017/product_catalogue
JWT_SECRET=replace-this-with-a-random-secret-of-at-least-32-bytes
JWT_EXPIRES_IN=1m
JWT_REFRESH_EXPIRES_IN=3m
STRIPE_SECRET_KEY=sk_test_replace-with-your-test-secret-key
STRIPE_WEBHOOK_SECRET=
CLOUDINARY_CLOUD_NAME=your-cloud-name
CLOUDINARY_API_KEY=your-api-key
CLOUDINARY_API_SECRET=your-api-secret
```

- `PORT` is the HTTP port used by the server.
- `NODE_ENV` identifies the environment. This project uses `development`
  locally and can use `production` when deployed.
- `CLIENT_ORIGINS` is used by the existing CORS configuration to allow the
  Vite frontend.
- `MONGODB_URI` tells Mongoose where the database is. Use your own protected
  URI in production.
- `JWT_SECRET` signs and verifies tokens. It must be a random value with at
  least 32 bytes of entropy; the example is only a placeholder.
- `JWT_EXPIRES_IN` controls access-token lifetime using `jsonwebtoken`
  duration syntax, such as `1m`.
- `JWT_REFRESH_EXPIRES_IN` controls refresh-token lifetime using the same
  syntax, such as `3m`.
- `STRIPE_SECRET_KEY` must be a Stripe test-mode secret key beginning with
  `sk_test_`. Live-mode keys are rejected by the backend configuration.
- `STRIPE_WEBHOOK_SECRET` is optional in local development and required in
  production. It is the signing secret for the checkout webhook endpoint.
  Use the value shown by Stripe CLI or your Stripe webhook endpoint settings.
- `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, and
  `CLOUDINARY_API_SECRET` configure product image storage. They are required
  when uploading product image files and should be provided through the local
  `.env` or the deployment environment, never committed.

### What the config code does

`src/config/env.js` is loaded by the server before it starts listening:

```js
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';

const configDirectory = dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: resolve(configDirectory, '../../.env') });

const port = Number(process.env.PORT ?? 5000);

if (!Number.isInteger(port) || port < 1 || port > 65535) {
  throw new Error('PORT must be an integer between 1 and 65535');
}

const clientOrigins = (process.env.CLIENT_ORIGINS ?? 'http://localhost:5173')
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean);

const mongoUri = process.env.MONGODB_URI;

if (!mongoUri) {
  throw new Error('MONGODB_URI is required');
}

const jwtSecret = process.env.JWT_SECRET;

if (
  !jwtSecret ||
  jwtSecret.startsWith('replace-this') ||
  Buffer.byteLength(jwtSecret, 'utf8') < 32
) {
  throw new Error('Set JWT_SECRET to a random value of at least 32 bytes');
}

export const env = Object.freeze({
  nodeEnv: process.env.NODE_ENV ?? 'development',
  port,
  clientOrigins,
  mongoUri,
  jwtSecret,
  jwtExpiresIn: process.env.JWT_EXPIRES_IN ?? '1h'
});
```

Line by line:

1. The first two imports use Node's path and URL utilities to find this config
   file's directory in a platform-independent way.
2. `import dotenv` loads the package that reads `.env` files.
3. `fileURLToPath(import.meta.url)` converts this module's URL to a filesystem
   path; `dirname(...)` keeps only its directory.
4. `resolve(..., '../../.env')` builds the path to `backend/.env`. Passing that
   path to `dotenv.config` means the file is found even if Node is started from
   a different working directory. Existing process environment values are not
   overwritten by dotenv by default.
5. `process.env` is Node's object containing environment variables. Values
   read from it are strings, so `Number(...)` converts `PORT` to a number.
   `?? 5000` uses the fallback only when `PORT` is missing or `null`.
6. The `if` statement rejects a port that is not an integer from 1 through
   65535, so the server fails clearly instead of starting with an invalid
   setting.
7. `CLIENT_ORIGINS` is read (or given a local default), split at commas,
   trimmed, and emptied entries are removed. This supports one or more
   frontend origins.
8. The `MONGODB_URI` check makes the database location required for these
   register/login endpoints.
9. The `JWT_SECRET` checks require a configured secret with at least 32 bytes
   and reject the documented placeholder. `Buffer.byteLength` measures bytes,
   not characters.
10. The exported frozen `env` object centralizes settings. `JWT_EXPIRES_IN`
    uses a one-hour default if not configured.

## Structure

```text
backend/
  src/
    config/
      database.js
      env.js
    controllers/
      authController.js
      healthController.js
      profileController.js
      productController.js
      orderController.js
    middleware/
      authenticateToken.js
      errorHandler.js
      notFound.js
      requireAdmin.js
    routes/
      authRoutes.js
      healthRoutes.js
      index.js
      profileRoutes.js
      productRoutes.js
      orderRoutes.js
    models/
      Order.js
      Product.js
      User.js
    utils/
      ApiError.js
      generateToken.js
    app.js
  .env.example
  package.json
  package-lock.json
  seedProducts.js
  server.js
  README.md
```

## Files and folders

- `package.json` defines the backend's independent dependencies and start
  scripts, separate from the Vite frontend's package manifest.
- `package-lock.json` is generated by npm to pin the resolved dependency tree;
  keep it committed and use `npm ci` for repeatable deployment installs.
- `.env.example` documents the supported local environment variables. Copy it
  to `.env` for development; actual secrets and environment-specific values
  belong outside version control.
- `server.js` loads the app and validated configuration, starts the HTTP
  listener after MongoDB connects, and closes the HTTP server and database
  gracefully on termination signals.
- `src/app.js` configures Express: security headers with Helmet, CORS, request
  logging, bounded JSON/form bodies, versioned routes, and final error
  middleware.
- `src/config/env.js` loads dotenv and parses/validates environment settings,
  including the MongoDB URI and JWT secret.
- `src/config/database.js` connects to and disconnects from MongoDB through
  Mongoose.
- `src/models/Product.js` defines and validates the catalogue product fields.
- `src/models/Order.js` stores the order owner, product/price snapshots, total,
  and lifecycle status.
- `src/controllers/productController.js` validates product input and query
  parameters, applies database filters, and handles product CRUD operations.
- `src/controllers/orderController.js` validates order requests, calculates
  totals from current product prices, enforces order ownership, and updates
  admin-managed status.
- `src/routes/productRoutes.js` declares public read routes and admin-only
  product write routes.
- `src/routes/orderRoutes.js` protects order routes with JWT authentication
  and admin authorization where required.
- `seedProducts.js` validates the existing sample product data and inserts
  missing records into MongoDB without overwriting existing products.
- `src/controllers/authController.js` validates register/login input, hashes
  passwords, checks credentials, and builds authentication responses.
- `src/controllers/profileController.js` loads the authenticated user's
  password-free profile and validates allowed profile updates.
- `src/middleware/authenticateToken.js` checks bearer tokens and attaches
  verified identity/role claims to `req.auth`.
- `src/middleware/requireAdmin.js` blocks protected product writes unless the
  authenticated JWT has the `admin` role.
- `src/routes/authRoutes.js` declares registration, login, and protected
  current-token routes, with a rate limit on authentication attempts.
- `src/routes/profileRoutes.js` declares the protected profile GET and PATCH
  endpoints.
- `src/routes/productRoutes.js` declares product CRUD routes; `index.js` mounts
  them under `/api/v1`.
- `src/routes/orderRoutes.js` declares authenticated order routes; users can
  access their own orders, while admin-only endpoints list all orders and
  update statuses.
- `src/utils/generateToken.js` signs expiring JWTs with the configured secret.
- `src/controllers/` contains request handlers. `healthController.js` returns
  API status and a timestamp without claiming database readiness.
- `src/routes/` maps URLs to controllers. `index.js` mounts API routes under
  `/api/v1`; `healthRoutes.js` defines `GET /health`.
- `src/middleware/` contains shared request/response behavior.
  `notFound.js` turns unmatched URLs into a 404, and `errorHandler.js`
  standardizes error responses while hiding internal error messages in
  production.
- `src/models/User.js` defines the User schema and Mongoose model. Registration
  hashes passwords before storing them; the model itself is still just the
  schema.
- `src/utils/ApiError.js` provides a small HTTP error type for consistent
  expected errors from routes and controllers.

## Health endpoint

`GET /api/v1/health` responds with HTTP 200 and JSON containing `status`,
`service`, and `timestamp`. The server starts listening only after MongoDB has
connected; the health response itself remains a simple process liveness check.
Add a separate database-readiness endpoint if monitoring needs that distinction.

## Product model and seed data

`src/models/Product.js` stores the fields used by the product catalogue UI:
numeric `id`, `title`, `description`, `price`, `rating`, `category`, an
`images` array, a parallel `image_visibility` boolean array, and a `thumbnail`
path selected from the visible images. A product must have 1–8 image URLs or
`/uploads/...` paths and at least one visible image. The schema requires a
positive price and constrains ratings to 0–5. MongoDB also assigns its regular
`_id` to each product. Legacy `thumbnail` and `product_image` fields remain
readable and are exposed alongside `images`.

The seed script reads the existing `../src/data/products.json` file. It maps
its `name` and `image` properties to the model's `title` and a one-item
`images` array. Run it from the `backend` directory:

```powershell
npm run seed:products
```

The script validates every seed record, then upserts by numeric `id`. Running
it again does not create duplicates and leaves records already in the database
unchanged. It requires the MongoDB settings in `backend/.env` and does not
delete any data. The product API below supports listing and CRUD operations.

### List products

`GET /api/v1/products` fetches products from MongoDB. Optional filters can be
combined with pagination:

| Query parameter | Meaning | Example |
| --- | --- | --- |
| `category` | Exact product category to match. | `category=smartphones` |
| `minPrice` | Inclusive minimum price; must be a non-negative number. | `minPrice=100` |
| `maxPrice` | Inclusive maximum price; must be a non-negative number and at least `minPrice`. | `maxPrice=1000` |
| `rating` | Exact rating to match, from 0 to 5. | `rating=4.5` |
| `page` | One-based page number; positive integer, defaults to `1`. | `page=2` |
| `limit` | Products per page; positive integer, defaults to `10`. | `limit=5` |

For example:

```text
GET /api/v1/products?category=smartphones&minPrice=100&maxPrice=1000&rating=4.5&page=1&limit=10
```

The successful response contains `products`, `totalProducts`, `totalPages`,
`currentPage`, and `limit`. Invalid or repeated numeric parameters, invalid
ratings, and a `minPrice` greater than `maxPrice` return HTTP 400. Database
errors are passed to the existing error handler.

Example response:

```json
{
  "products": [
    {
      "_id": "665f1a2b3c4d5e6f78901234",
      "id": 1,
      "title": "Wireless Headphones",
      "description": "Wireless Headphones with clear sound and long battery life.",
      "price": 5499,
      "rating": 4.5,
      "category": "Electronics",
      "images": [
        "https://example.com/headphones.jpg"
      ]
    }
  ],
  "totalProducts": 8,
  "totalPages": 1,
  "currentPage": 1,
  "limit": 10
}
```

### Product CRUD endpoints

The product routes are mounted at `/api/v1/products`. Listing products and
reading a product by MongoDB `_id` are public. Creating, updating, and deleting
products require an admin Bearer token; authentication runs before the admin
role check, so a missing/invalid token returns 401 and an authenticated
non-admin receives 403.

| Method and path | Access | Behavior |
| --- | --- | --- |
| `POST /api/v1/products` | Admin | Create a product. |
| `GET /api/v1/products` | Public | List products with filters and pagination. |
| `GET /api/v1/products/:id` | Public | Get one product by MongoDB `_id`. |
| `PUT /api/v1/products/:id` | Admin | Replace product fields. |
| `DELETE /api/v1/products/:id` | Admin | Delete a product. |

The create and update request bodies use the Product model's field names.
`id`, `title`, `price`, and `category` are required; `id` is a positive
numeric catalogue ID and must be unique. `description` and `rating` are
optional (`""` and `0` defaults on create/replace). Updates accept the complete
required field set, consistent with PUT. Other fields, including MongoDB-managed
`_id`, are rejected. Product IDs in the URL are MongoDB ObjectIds, not the
numeric catalogue `id`.

Create and update requests can use `multipart/form-data` with the
`product_images` file field. Up to 8 JPG, JPEG, PNG, or WEBP files are accepted
and each file must be 5 MB or smaller. Uploaded files are stored in Cloudinary
and their secure URLs are saved in the product `images` array. A create request
must include at least one image. Send `thumbnail_index` to select the featured
image by its index in the final `images` array. The selected index must be
visible. If omitted, the first visible image becomes the thumbnail.
On update, send `existing_images` as a JSON array containing the paths that
should remain; uploaded files are appended. Omit an existing path to remove it,
or replace it by omitting it and uploading a new file. If `existing_images` is
omitted, existing images are preserved. Send `image_visibility` as a JSON
boolean array with one entry per final image. If omitted, existing visibility
is preserved and newly uploaded images are visible. If a selected thumbnail
is hidden or removed, the first visible image becomes the thumbnail.

JSON requests can provide `images` as an array of 1–8 URLs or legacy
`/uploads/...` paths, `image_visibility` as a parallel boolean array, and
`thumbnail` as a visible path from that array. The legacy `thumbnail` and
`product_image` fields are also accepted. A standalone `thumbnail` or
`product_image` value is converted to a one-item `images` array.

Create a product:

```powershell
Invoke-RestMethod -Uri 'http://localhost:5000/api/v1/products' `
  -Method Post -ContentType 'application/json' `
  -Headers @{ Authorization = "Bearer $adminToken" } `
  -Body '{"id":9,"title":"Phone","description":"Example phone","price":499,"rating":4.5,"category":"smartphones","images":["https://example.com/phone.jpg"]}'
```

Update or delete a product by its returned MongoDB `_id`:

```powershell
Invoke-RestMethod -Uri "http://localhost:5000/api/v1/products/$productId" `
  -Method Put -ContentType 'application/json' `
  -Headers @{ Authorization = "Bearer $adminToken" } `
  -Body '{"id":9,"title":"Updated Phone","price":449,"category":"smartphones","images":["https://example.com/phone.jpg"]}'

Invoke-RestMethod -Uri "http://localhost:5000/api/v1/products/$productId" `
  -Method Delete -Headers @{ Authorization = "Bearer $adminToken" }
```

Create returns HTTP 201 and the product. Read/update return HTTP 200 and the
product. Delete returns HTTP 200 with the deleted product. Invalid request
fields/values or malformed MongoDB IDs return HTTP 400; valid IDs for missing
products return HTTP 404; duplicate numeric catalogue IDs return HTTP 409.
Mongoose validation and database errors are handled by the product controller
and shared error middleware.

Example create response:

```json
{
  "status": "success",
  "data": {
    "product": {
      "_id": "665f1a2b3c4d5e6f78901234",
      "id": 9,
      "title": "Phone",
      "description": "Example phone",
      "price": 499,
      "rating": 4.5,
      "category": "smartphones",
      "images": [
        "https://example.com/phone.jpg"
      ]
    }
  }
}
```

## Orders module

Orders are mounted at `/api/v1/orders`. Every order route requires a valid
Bearer token. Users can create orders, list their own orders, and read only
their own order details. An attempt to read another user's order returns 404
so the API does not reveal whether that order exists. Admins can list all
orders, read any order, and update order statuses.

| Method and path | Access | Behavior |
| --- | --- | --- |
| `POST /api/v1/orders` | Authenticated user/admin | Create an order. |
| `GET /api/v1/orders/my` | Authenticated user/admin | List the signed-in user's orders. |
| `PATCH /api/v1/orders/:id/cancel` | Authenticated user/admin | Cancel an owned order and mark a paid order for refund. |
| `GET /api/v1/orders/:id` | Owner or admin | Get order details. |
| `GET /api/v1/orders` | Admin | List all orders. |
| `PATCH /api/v1/orders/:id/status` | Admin | Change the order status. |

Create an order by sending MongoDB product `_id` values and positive integer
quantities. The API reads current prices from the Product collection and
calculates `totalAmount`; clients cannot supply the owner, total, or status.
Product titles and unit prices are saved as order snapshots. Duplicate product
lines are rejected.

```powershell
Invoke-RestMethod -Uri 'http://localhost:5000/api/v1/orders' `
  -Method Post -ContentType 'application/json' `
  -Headers @{ Authorization = "Bearer $userToken" } `
  -Body '{"products":[{"productId":"665f1a2b3c4d5e6f78901234","quantity":2}]}'

Invoke-RestMethod -Uri 'http://localhost:5000/api/v1/orders/my' `
  -Headers @{ Authorization = "Bearer $userToken" }
```

An order starts with `pending`. Admins can set the status to `pending`,
`processing`, `shipped`, `delivered`, or `cancelled`:

```powershell
Invoke-RestMethod -Uri "http://localhost:5000/api/v1/orders/$orderId/status" `
  -Method Patch -ContentType 'application/json' `
  -Headers @{ Authorization = "Bearer $adminToken" } `
  -Body '{"status":"processing"}'

Invoke-RestMethod -Uri 'http://localhost:5000/api/v1/orders' `
  -Headers @{ Authorization = "Bearer $adminToken" }
```

Users can cancel their own order with `PATCH /api/v1/orders/:id/cancel`.
Cancelled paid orders with no pending or completed refund are marked with
`refundStatus: "required"`. Unpaid orders are cancelled without creating a
refund requirement. Cancellation does not initiate a Stripe refund; the admin
refund endpoint remains responsible for starting refunds.

Create responds with HTTP 201; successful reads and status updates respond
with HTTP 200. Malformed IDs, missing/invalid product lines, or unsupported
statuses return HTTP 400. Missing users, products, or orders return HTTP 404.
Unauthenticated requests return HTTP 401; authenticated non-admins receive
HTTP 403 on all-orders and status-update endpoints. Database validation errors
are converted to HTTP 400; unexpected database failures reach the shared error
handler.

Example create response:

```json
{
  "status": "success",
  "data": {
    "order": {
      "_id": "665f1a2b3c4d5e6f78909999",
      "user": "665f1a2b3c4d5e6f78900001",
      "products": [
        {
          "product": "665f1a2b3c4d5e6f78901234",
          "title": "Phone",
          "quantity": 2,
          "unitPrice": 499
        }
      ],
      "totalAmount": 998,
      "status": "pending",
      "createdAt": "2026-12-04T06:00:00.000Z",
      "updatedAt": "2026-12-04T06:00:00.000Z"
    }
  }
}
```

## User schema and model

### Schema vs. model

A **schema** describes a document's shape and rules: which fields it has, their
types, validation, defaults, and options. A **model** is the object created from
that schema. Once connected to MongoDB, application code can use the model to
create, find, update, and delete User documents. Creating this model does not
connect to MongoDB.

### Walkthrough of `src/models/User.js`

```js
import mongoose from 'mongoose';
```

Imports Mongoose so this file can create a schema and model.

```js
const userSchema = new mongoose.Schema(
  {
```

Creates a schema named `userSchema`. The object that follows defines fields and
their rules.

```js
    name: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 80
    },
```

Defines the user's display name. It must be text, is required, is trimmed of
surrounding whitespace, and must be 2–80 characters after trimming.

```js
    email: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
      maxlength: 254,
      match: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
      unique: true
    },
```

Defines the email used to identify a user. It is required, trimmed, converted to
lowercase, capped at 254 characters, and checked against a basic email pattern.
`unique: true` asks MongoDB to create a unique index when the database is
connected; it is not a normal Mongoose validator, so duplicate-key errors must
be handled separately when database operations are added.

```js
    password: {
      type: String,
      required: true,
      minlength: 8,
      select: false
    },
```

Defines the required password string and enforces a minimum of eight
characters. `select: false` excludes it from ordinary database queries. The
`toJSON` transform below also removes it from serialized documents. The model
does not hash passwords itself; `authController.js` hashes passwords before
calling `User.create`.

```js
    role: {
      type: String,
      enum: ['admin', 'user'],
      default: 'user'
    }
```

Restricts the role to `admin` or `user`. New users default to the less privileged
`user` role.

```js
  },
  {
    timestamps: true
  }
);
```

Closes the fields object and passes schema options. `timestamps: true` tells
Mongoose to maintain `createdAt` and `updatedAt` on documents.

```js
userSchema.set('toJSON', {
  transform(_document, returnedObject) {
    delete returnedObject.password;
    delete returnedObject.__v;
    return returnedObject;
  }
});
```

Customizes conversion to JSON. It removes the password as a second safeguard
against accidental exposure and removes Mongoose's internal version key,
`__v`, from JSON responses. `_document` is the original Mongoose document; the
underscore indicates it is intentionally unused.

```js
const User = mongoose.model('User', userSchema);

export default User;
```

Creates the `User` model from the schema and exports it for later use by
controllers or services. Mongoose will use the `users` collection by default.

### Using the model

The authentication controller imports the model with
`import User from '../models/User.js'`. Registration hashes the password
before saving, and login explicitly selects the normally hidden password hash
so it can compare the submitted password.

## JWT authentication walkthrough

### Endpoints

- `POST /api/v1/auth/register` accepts a JSON object with `name`, `email`, and
  `password` fields,
  hashes the password, creates a regular `user`, and responds with the public
  user data. It does not issue a token; log in after registration.
- `POST /api/v1/auth/login` accepts `{ "email", "password" }`. On success it
  returns an access token, a refresh token, and public user data. Invalid
  credentials get the same 401 response whether the email or password was
  wrong.
- `POST /api/v1/auth/refresh` accepts `{ "refreshToken" }`. It verifies the
  refresh token and returns a new access token and refresh token. The previous
  refresh token remains valid until its original expiry.
- `GET /api/v1/auth/me` is a small example of a protected route. Send
  `Authorization: Bearer <token>`; it returns the identity and role verified
  from that token. Access-token claims remain valid until token expiry.
- `GET /api/v1/profile` returns the authenticated user's database profile,
  excluding the password. It returns HTTP 404 if that user no longer exists.
- `PATCH /api/v1/profile` accepts a JSON object containing `name`, `email`, or
  both. It validates and normalizes those values, rejects every other field
  (including `role` and `password`), and returns HTTP 409 if the email is
  already in use.

The public registration endpoint intentionally ignores a client-provided
`role`. New accounts receive the schema's `user` default. Grant admin access
only through a trusted administrative process.

### Request examples

```json
{
  "name": "Ada Lovelace",
  "email": "ada@example.com",
  "password": "a-long-example-password"
}
```

```powershell
Invoke-RestMethod -Uri 'http://localhost:5000/api/v1/auth/register' `
  -Method Post -ContentType 'application/json' `
  -Body '{"name":"Ada Lovelace","email":"ada@example.com","password":"a-long-example-password"}'
```

Use the returned token on the protected endpoint:

```powershell
Invoke-RestMethod -Uri 'http://localhost:5000/api/v1/auth/me' `
  -Headers @{ Authorization = "Bearer $token" }
```

Get and update the signed-in user's profile:

```powershell
Invoke-RestMethod -Uri 'http://localhost:5000/api/v1/profile' `
  -Headers @{ Authorization = "Bearer $token" }

Invoke-RestMethod -Uri 'http://localhost:5000/api/v1/profile' `
  -Method Patch -ContentType 'application/json' `
  -Headers @{ Authorization = "Bearer $token" } `
  -Body '{"name":"Ada Byron","email":"ada.byron@example.com"}'
```

The profile PATCH endpoint only accepts `name` and `email`. It returns HTTP
400 for an empty body, unsupported fields, or invalid values. A successful
response contains the updated user; the password and internal `__v` field are
not included.

### How the files work, step by step

#### `src/config/env.js`

The dotenv path setup loads the backend `.env` before the application starts.
`MONGODB_URI` is required because registration and login read/write the User
collection. `JWT_SECRET` is required and checked for at least 32 bytes; the
example placeholder is rejected. `JWT_EXPIRES_IN` defaults to `1h` if absent,
and `JWT_REFRESH_EXPIRES_IN` defaults to `3m` if absent. The exported frozen
`env` object is the single source of these settings.

#### `src/config/database.js`

`connectDatabase()` calls `mongoose.connect` with the configured URI and a
five-second server-selection timeout. The server waits for this promise before
listening, so auth requests are not accepted while the database is unavailable.
`disconnectDatabase()` closes the Mongoose connection during shutdown.

#### `src/utils/generateToken.js`

1. Import `jsonwebtoken` and the validated environment settings.
2. `generateToken(user)` receives the Mongoose user after successful login.
3. `jwt.sign` creates a signed token containing the user's role.
4. `algorithm: 'HS256'` explicitly selects the HMAC-SHA-256 signing algorithm.
5. `expiresIn` limits token lifetime; `subject` stores the user id in the
   standard `sub` claim.
6. The token is returned to the controller. The signing secret stays on the
   server and is never sent to the client.

#### `src/controllers/authController.js`

1. Import `bcryptjs`, the existing User model, the shared `ApiError`, and the
   token utility.
2. `emailPattern` applies basic email syntax checking before querying MongoDB.
3. `bcryptSaltRounds` controls hashing cost. A higher cost takes longer; 12 is
   the configured starting point.
4. `bcryptMaxBytes` enforces bcrypt's 72-byte input limit so different longer
   passwords cannot silently hash as the same truncated value.
5. `registerUser` reads `name`, `email`, and `password` from the parsed request
   body. It does not accept a role from the client.
6. Type, trimmed name length, normalized email, password length, and UTF-8 byte
   length are checked before database work. Invalid input returns HTTP 400.
7. `User.findOne` checks for an existing normalized email and returns HTTP 409
   if found. The unique MongoDB index is still needed to handle simultaneous
   registrations safely.
8. `bcrypt.hash` stores a one-way password hash, never the submitted password.
9. `User.create` stores the name, normalized email, and hash; the schema assigns
   the default `user` role. Duplicate-key errors from a race are converted to
   HTTP 409; other errors continue to Express's error handler.
10. The register response is HTTP 201 and `user.toJSON()` removes password and
    internal version fields.
11. `loginUser` checks that email/password are strings, normalizes the email,
    and rejects malformed email or unsupported password length.
12. `select('+password')` explicitly loads the hash because the User schema
    normally excludes it from queries.
13. `bcrypt.compare` checks the submitted password against the stored hash.
    Missing users and wrong passwords share one HTTP 401 message to avoid
    revealing which emails are registered.
14. `generateToken(user)` runs only after a successful password comparison.
    The HTTP 200 response contains the token and password-free user object.
15. `getAuthenticatedUser` returns the identity claims already checked by the
    middleware; it does not query MongoDB again.

#### `src/middleware/authenticateToken.js`

1. Import `jsonwebtoken`, the secret configuration, and `ApiError`.
2. `allowedRoles` lists the role values accepted in a token.
3. The middleware splits the `Authorization` header into its scheme and token.
   The scheme comparison is case-insensitive; a missing token or extra header
   parts produce HTTP 401.
4. `jwt.verify` validates the signature and expiry, and only allows `HS256`.
5. The payload must contain a string subject and an allowed role. This prevents
   malformed claims from being treated as an authenticated user.
6. Verified claims are placed in `req.auth` for the downstream route.
7. Missing, invalid, and expired tokens all produce HTTP 401; protected route
   handlers run only when verification succeeds.

#### `src/routes/authRoutes.js`, `src/routes/profileRoutes.js`, and `src/routes/index.js`

1. `authRoutes.js` creates an Express router and applies a shared limiter to
   register and login: at most 10 attempts per IP per 15 minutes.
2. Standard rate-limit headers are enabled; legacy headers are disabled. The
   custom handler returns a JSON 429 response.
3. `POST /register` and `POST /login` connect URLs to their controller
   functions. `GET /me` runs `authenticateToken` before its controller.
4. `profileRoutes.js` runs the same `authenticateToken` middleware before both
   profile handlers, so requests without a valid Bearer token cannot read or
   update a profile.
5. `index.js` mounts the auth and profile routers under `/auth` and `/profile`;
   the existing app mounts the index router under `/api/v1`. Together these
   produce the full endpoint paths shown above.
5. The default rate-limit store is in-memory. Use a shared store and configure
   trusted proxy handling when deploying multiple server instances behind a
   proxy.

#### `src/config/database.js` and `server.js`

1. `server.js` calls `connectDatabase()` before `app.listen`, so registration
   and login only become available after MongoDB connects.
2. Startup connection errors are logged and prevent the API from pretending it
   is ready.
3. On `SIGINT` or `SIGTERM`, the server stops accepting requests, waits for
   active requests to finish, then disconnects Mongoose.
4. If shutdown or database disconnection fails, the process exit code is set
   to indicate failure.

#### `package.json` and `.env.example`

`jsonwebtoken` signs/verifies JWTs, `bcryptjs` hashes passwords, and
`express-rate-limit` limits authentication attempts. `.env.example` lists the
required configuration names, but its JWT secret is only a placeholder.

### Important production notes

- Use HTTPS so bearer tokens cannot be read in transit.
- Keep JWT secrets and database credentials in the hosting provider's secret
  manager. Rotate the example/local secret before deployment.
- The `admin` role in a signed token is not a complete authorization system;
  add role checks to admin-only routes.
- Provision the unique email index in production and handle duplicate-key
  errors. Do not rely only on the pre-check in the controller.
- The auth rate limiter uses an in-memory store by default; configure a shared
  store for multiple instances.
