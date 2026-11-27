import test from "node:test";
import assert from "node:assert/strict";
import { clampQuantity, changeQuantity, getCartTotals, formatCOP } from "../js/cart.js";
import { PRODUCTS, SHOP } from "../js/products.js";

test("el catálogo incluye los sabores del negocio", () => {
  assert.deepEqual(PRODUCTS.map(p=>p.name), [
    "Maracuyá", "Oreo", "Capuccino", "Pie de limón", "Arequipe", "Mango biche", "Fresa", "Chicle"
  ]);
  assert.ok(PRODUCTS.every(product => product.price === 3000));
});

test("cantidad inválida, negativa y fraccionaria no se acepta", () => {
  assert.equal(clampQuantity(-2), 0);
  assert.equal(clampQuantity(1.2), 0);
  assert.equal(clampQuantity("a"), 0);
  assert.equal(clampQuantity(150), 99);
});

test("agregar y restar unidades cambia el carrito", () => {
  const one = changeQuantity({}, "fresa", 1, PRODUCTS);
  const two = changeQuantity(one, "fresa", 1, PRODUCTS);
  assert.equal(two.fresa, 2);
  const zero = changeQuantity(two, "fresa", -2, PRODUCTS);
  assert.deepEqual(zero, {});
});

test("un sabor desconocido no altera el carrito", () => {
  assert.deepEqual(changeQuantity({}, "inventado", 1, PRODUCTS), {});
});

test("10 unidades combinadas cuestan 3000 COP por boli", () => {
  const t = getCartTotals({ fresa: 5, chicle: 5 }, PRODUCTS);
  assert.equal(t.count, 10);
  assert.equal(t.total, 30000);
  assert.equal(t.savings, 0);
  assert.equal(t.isWholesale, false);
  assert.equal(t.remainingToWholesale, 1);
  assert.equal(t.unitPrice, SHOP.retailPrice);
  assert.equal(t.lines.find(x=>x.id==="fresa").subtotal, 15000);
});

test("11 unidades combinadas cuestan 2500 COP por cada boli del pedido", () => {
  const t = getCartTotals({ chicle: 4, oreo: 7 }, PRODUCTS);
  assert.equal(t.count, 11);
  assert.equal(t.total, 27500);
  assert.equal(t.regularTotal, 33000);
  assert.equal(t.savings, 5500);
  assert.equal(t.isWholesale, true);
  assert.equal(t.unitPrice, SHOP.wholesalePrice);
  assert.equal(t.remainingToWholesale, 0);
  assert.equal(t.lines.find(x=>x.id==="oreo").subtotal, 17500);
  assert.equal(t.lines.find(x=>x.id==="chicle").subtotal, 10000);
});

test("12 bolis de un solo sabor conservan el precio al por mayor", () => {
  const t = getCartTotals({ chicle: 12 }, PRODUCTS);
  assert.equal(t.total, 30000);
  assert.equal(t.savings, 6000);
});

test("al bajar de 11 a 10 se recupera el precio por unidad", () => {
  const prev = { fresa: 6, chicle: 5 };
  assert.equal(getCartTotals(prev, PRODUCTS).total, 27500);
  const next = changeQuantity(prev, "chicle", -1, PRODUCTS);
  const t = getCartTotals(next, PRODUCTS);
  assert.equal(t.count, 10);
  assert.equal(t.total, 30000);
  assert.equal(t.savings, 0);
  assert.equal(t.unitPrice, 3000);
});

test("pedido vacío tiene cero unidades y total cero", () => {
  const t = getCartTotals({}, PRODUCTS);
  assert.equal(t.count, 0);
  assert.equal(t.total, 0);
  assert.equal(t.savings, 0);
  assert.equal(t.remainingToWholesale, 11);
  assert.deepEqual(t.lines, []);
});

test("formato de precios en pesos colombianos", () => {
  assert.match(formatCOP(27500), /27\.500/);
});

test("Maracuyá mantiene su fotografía real", () => {
  const maracuya=PRODUCTS.find(p=>p.id==="maracuya");
  assert.equal(maracuya.image,"./assets/images/maracuya-real.webp");
  assert.ok(maracuya.imageAlt.includes("Foto real"));
});

test("Oreo, pie de limón y fresa tienen fotos reales optimizadas", () => {
  const expected = {
    oreo: "./assets/images/oreo-real.webp",
    "pie-limon": "./assets/images/pie-limon-real.webp",
    fresa: "./assets/images/fresa-real.webp",
  };
  for (const [id, path] of Object.entries(expected)) {
    const product = PRODUCTS.find(item => item.id === id);
    assert.equal(product.image, path);
    assert.equal(product.imageFrame, "framed");
    assert.match(product.imageAlt, /Foto real/);
  }
  assert.ok(PRODUCTS.filter(p => !["maracuya", "oreo", "pie-limon", "fresa"].includes(p.id)).every(p => !p.image));
});
