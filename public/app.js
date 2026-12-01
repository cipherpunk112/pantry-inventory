const $ = (id) => document.getElementById(id);
let products = [];
async function api(path, options = {}) {
  const response = await fetch("/api" + path, {
    ...options,
    headers: { "Content-Type": "application/json" },
  });
  if (response.status === 204) return null;
  const result = await response.json();
  if (!response.ok) throw new Error(result.error || "Request failed");
  return result;
}
function resetForm() {
  $("product-form").reset();
  $("quantity").value = "1";
  $("minimum").value = "2";
  $("edit-id").value = "";
  $("form-heading").textContent = "Add a pantry item";
  $("save").textContent = "Add item";
  $("cancel").hidden = true;
}
function button(text, action, className = "") {
  const b = document.createElement("button");
  b.textContent = text;
  b.className = className;
  b.type = "button";
  b.addEventListener("click", action);
  return b;
}
function render() {
  const low = products.filter((p) => p.quantity <= p.minimum);
  $("total").textContent = products.length;
  $("low").textContent = low.length;
  $("categories").textContent = new Set(products.map((p) => p.category)).size;
  const visible = $("filter").value === "low" ? low : products;
  const list = $("list");
  list.replaceChildren();
  if (!visible.length) {
    const empty = document.createElement("div");
    empty.className = "empty";
    empty.textContent = "No products in this view yet.";
    list.append(empty);
  }
  for (const product of visible) {
    const row = document.createElement("article");
    row.className = "item";
    const info = document.createElement("div");
    info.className = "item-name";
    const name = document.createElement("strong");
    name.textContent = product.name;
    const subtitle = document.createElement("span");
    subtitle.textContent = `${product.category} · Alert at ${product.minimum} ${product.unit}`;
    info.append(name, subtitle);
    if (product.quantity <= product.minimum) {
      const status = document.createElement("div");
      status.className = "status";
      status.textContent = "LOW STOCK";
      info.append(status);
    }
    const controls = document.createElement("div");
    controls.className = "controls";
    const adjust = async (delta) => {
      try {
        await api("/products/" + product._id + "/adjust", {
          method: "PATCH",
          body: JSON.stringify({ delta }),
        });
        await load();
      } catch (e) {
        showError(e);
      }
    };
    const qty = document.createElement("span");
    qty.className = "qty";
    qty.textContent = `${product.quantity} ${product.unit}`;
    controls.append(
      button("−", () => adjust(-1)),
      qty,
      button("+", () => adjust(1)),
    );
    controls.append(
      button(
        "Edit",
        () => {
          $("edit-id").value = product._id;
          $("name").value = product.name;
          $("category").value = product.category;
          $("quantity").value = product.quantity;
          $("minimum").value = product.minimum;
          $("unit").value = product.unit;
          $("form-heading").textContent = "Edit pantry item";
          $("save").textContent = "Save changes";
          $("cancel").hidden = false;
          $("name").focus();
        },
        "edit",
      ),
    );
    controls.append(
      button(
        "Delete",
        async () => {
          if (!confirm(`Delete "${product.name}"?`)) return;
          try {
            await api("/products/" + product._id, { method: "DELETE" });
            if ($("edit-id").value === product._id) resetForm();
            await load();
          } catch (e) {
            showError(e);
          }
        },
        "delete",
      ),
    );
    row.append(info, controls);
    list.append(row);
  }
}
function showError(e) {
  $("message").textContent = e.message;
}
async function load() {
  try {
    products = await api("/products");
    $("connection").textContent = "MongoDB connected";
    $("message").textContent = "";
    render();
  } catch (e) {
    $("connection").textContent = "Connection unavailable";
    showError(e);
  }
}
$("product-form").addEventListener("submit", async (event) => {
  event.preventDefault();
  const id = $("edit-id").value;
  const data = {
    name: $("name").value,
    category: $("category").value,
    quantity: Number($("quantity").value),
    minimum: Number($("minimum").value),
    unit: $("unit").value,
  };
  try {
    await api(id ? "/products/" + id : "/products", {
      method: id ? "PUT" : "POST",
      body: JSON.stringify(data),
    });
    resetForm();
    await load();
  } catch (e) {
    showError(e);
  }
});
$("cancel").addEventListener("click", resetForm);
$("filter").addEventListener("change", render);
load();
