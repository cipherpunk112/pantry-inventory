/* Pantry Inventory: Express API with MongoDB persistence. */
require("dotenv").config();
const express = require("express");
const cors = require("cors");
const mongoose = require("mongoose");
const path = require("path");
const app = express();
const origins = (process.env.CORS_ORIGIN || "*")
  .split(",")
  .map((s) => s.trim());
app.use(cors({ origin: origins.includes("*") ? "*" : origins }));
app.use(express.json({ limit: "16kb" }));
app.use(express.static(path.join(__dirname, "public")));

const productSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 80 },
    category: {
      type: String,
      enum: ["Grains", "Dairy", "Produce", "Other"],
      default: "Other",
    },
    quantity: {
      type: Number,
      required: true,
      min: 0,
      validate: {
        validator: Number.isInteger,
        message: "Quantity must be a whole number",
      },
    },
    minimum: {
      type: Number,
      required: true,
      min: 0,
      validate: {
        validator: Number.isInteger,
        message: "Minimum must be a whole number",
      },
    },
    unit: { type: String, enum: ["pcs", "packs", "kg"], default: "pcs" },
  },
  { timestamps: true },
);
const Product = mongoose.model("Product", productSchema);
const editable = ["name", "category", "quantity", "minimum", "unit"];
function selected(body) {
  return Object.fromEntries(
    editable
      .filter((key) => Object.prototype.hasOwnProperty.call(body || {}, key))
      .map((key) => [key, body[key]]),
  );
}
function validId(req, res, next) {
  if (!mongoose.isValidObjectId(req.params.id))
    return res.status(400).json({ error: "Invalid product ID" });
  next();
}
app.get("/api/health", (_req, res) =>
  res.json({ status: "ok", db: mongoose.connection.readyState === 1 }),
);
app.get("/api/products", async (_req, res, next) => {
  try {
    res.json(await Product.find().sort({ name: 1 }));
  } catch (error) {
    next(error);
  }
});
app.get("/api/products/:id", validId, async (req, res, next) => {
  try {
    const item = await Product.findById(req.params.id);
    if (!item) return res.status(404).json({ error: "Product not found" });
    res.json(item);
  } catch (error) {
    next(error);
  }
});
app.post("/api/products", async (req, res, next) => {
  try {
    res.status(201).json(await Product.create(selected(req.body)));
  } catch (error) {
    next(error);
  }
});
app.put("/api/products/:id", validId, async (req, res, next) => {
  try {
    const changes = selected(req.body);
    if (!Object.keys(changes).length)
      return res.status(400).json({ error: "No editable fields supplied" });
    const item = await Product.findByIdAndUpdate(
      req.params.id,
      { $set: changes },
      { new: true, runValidators: true },
    );
    if (!item) return res.status(404).json({ error: "Product not found" });
    res.json(item);
  } catch (error) {
    next(error);
  }
});

// Atomically add or remove one item. A conditional query rejects removal when
// stock is zero, even if another request changes the quantity simultaneously.
app.patch("/api/products/:id/adjust", validId, async (req, res, next) => {
  try {
    const { delta } = req.body || {};
    if (delta !== 1 && delta !== -1)
      return res.status(400).json({ error: "delta must be 1 or -1" });
    const query = { _id: req.params.id };
    if (delta < 0) query.quantity = { $gte: 1 };
    const item = await Product.findOneAndUpdate(
      query,
      { $inc: { quantity: delta } },
      { new: true, runValidators: true },
    );
    if (item) return res.json(item);
    if (!(await Product.exists({ _id: req.params.id })))
      return res.status(404).json({ error: "Product not found" });
    res.status(409).json({ error: "Quantity cannot go below zero" });
  } catch (error) {
    next(error);
  }
});
app.delete("/api/products/:id", validId, async (req, res, next) => {
  try {
    const item = await Product.findByIdAndDelete(req.params.id);
    if (!item) return res.status(404).json({ error: "Product not found" });
    res.status(204).end();
  } catch (error) {
    next(error);
  }
});
app.use("/api", (_req, res) =>
  res.status(404).json({ error: "Route not found" }),
);
app.use((error, _req, res, _next) => {
  if (
    error.name === "ValidationError" ||
    error.name === "CastError" ||
    error instanceof SyntaxError
  )
    return res.status(400).json({ error: error.message });
  console.error(error);
  res.status(500).json({ error: "Server error" });
});
async function start() {
  await mongoose.connect(
    process.env.MONGO_URI || "mongodb://127.0.0.1:27017/pantry_inventory_lab",
  );
  return app.listen(process.env.PORT || 5001, () =>
    console.log("Pantry Inventory ready"),
  );
}
if (require.main === module)
  start().catch((error) => {
    console.error("MongoDB connection failed:", error.message);
    process.exitCode = 1;
  });
module.exports = { app, start, Product };
