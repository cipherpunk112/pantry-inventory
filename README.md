# Pantry Inventory

A lightweight, full-stack pantry inventory tracker built with Node.js, Express, MongoDB, and vanilla JavaScript. Add pantry products, track quantities, and quickly identify items that need restocking.

## Features

- Create, view, update, and delete pantry items.
- Organize products by category and measurement unit.
- Increase or decrease stock using one-click quantity controls.
- Prevent stock quantities from becoming negative.
- Display low-stock alerts and filter the inventory to see items requiring restocking.
- Store products persistently in MongoDB.
- Basic API validation and automated tests.

## Technology stack

| Layer | Technology |
| --- | --- |
| Frontend | HTML, CSS, vanilla JavaScript |
| Backend | Node.js, Express |
| Database | MongoDB, Mongoose |
| Testing | Node.js built-in test runner |

## Project structure

```text
pantry-inventory/
├── public/
│   ├── index.html
│   ├── app.js
│   └── style.css
├── tests/
│   └── api.test.js
├── .env.example
├── .gitignore
├── package.json
├── package-lock.json
├── server.js
└── README.md
```

## Getting started

### Prerequisites

- Node.js 20 or later with npm
- A running local MongoDB instance or a MongoDB Atlas database

### Installation

From the project directory:

```bash
npm ci
```

Create a local environment file.

**Windows PowerShell:**

```powershell
Copy-Item .env.example .env
```

**Linux/macOS:**

```bash
cp .env.example .env
```

The example configuration uses a local MongoDB instance:

```dotenv
PORT=5001
MONGO_URI=mongodb://127.0.0.1:27017/pantry_inventory_lab
CORS_ORIGIN=*
```

If you use MongoDB Atlas, enter your own connection string in the local `.env` file. Do not commit that file or real credentials. Start MongoDB before starting the app.

```bash
npm start
```

Open [http://localhost:5001](http://localhost:5001).

Use `npm run dev` for automatic restarts during development.

## REST API

| Method | Endpoint | Purpose |
| --- | --- | --- |
| GET | `/api/health` | Check API/database status |
| GET | `/api/products` | List all products |
| GET | `/api/products/:id` | Retrieve a product |
| POST | `/api/products` | Create a product |
| PUT | `/api/products/:id` | Update a product |
| PATCH | `/api/products/:id/adjust` | Change quantity by +1 or -1 |
| DELETE | `/api/products/:id` | Remove a product |

Example product request body:

```json
{
  "name": "Rice",
  "category": "Grains",
  "quantity": 3,
  "minimum": 2,
  "unit": "kg"
}
```

A product is flagged as low stock when its quantity is less than or equal to its minimum threshold. MongoDB's atomic quantity update checks stock before applying a decrement.

## Testing

```bash
npm test
```

The tests use an in-memory adapter for HTTP routes and schema validation; they do not require a running MongoDB server. To check real persistence, create a product in the running app, restart the server, and confirm the product still appears.

## Security and privacy

This project is a local demonstration, not a production-ready multi-user service. It does not implement authentication or user-specific access control. Run it on a trusted local machine; do not expose it to the public internet without adding appropriate authentication and network restrictions. Keep private environment settings, credentials, and real inventory data out of Git.
