import { formatCOP, isWholesaleQuantity } from "./cart.js";
import { SHOP } from "./products.js";

export const PAYMENT_LABELS = Object.freeze({
  por_acordar: "Por acordar con el negocio",
  efectivo: "Efectivo (por confirmar)",
  transferencia: "Transferencia (por confirmar)",
});

export const DELIVERY_LABELS = Object.freeze({
  domicilio: "Domicilio (sujeto a confirmación)",
  recogida: "Recoger (sujeto a confirmación)",
});

export function todayLocalISO(now = new Date()) {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

/** Comprueba fechas reales: por ejemplo, 31 de febrero no existe. */
export function isRealISODate(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value || "")) return false;
  const [year, month, day] = value.split("-").map(Number);
  const d = new Date(0);
  d.setFullYear(year, month - 1, day);
  return d.getFullYear() === year && d.getMonth() === month - 1 && d.getDate() === day;
}

export function validateOrder(data, lines, today = todayLocalISO()) {
  const errors = {};
  if (!Array.isArray(lines) || lines.length === 0) errors.cart = "Agrega al menos un boli a tu pedido.";
  if (!data.name?.trim() || data.name.trim().length < 2) errors.name = "Escribe tu nombre (mínimo 2 caracteres).";
  if (!/^[\d\s()+-]{7,20}$/.test(data.phone?.trim() || "") || (data.phone.match(/\d/g) || []).length < 7) {
    errors.phone = "Escribe un número de contacto válido.";
  }
  if (!isRealISODate(data.date) || data.date < today) {
    errors.date = "Elige una fecha válida de hoy en adelante.";
  }
  if (!Object.hasOwn(DELIVERY_LABELS, data.delivery)) errors.delivery = "Selecciona una modalidad.";
  if (data.delivery === "domicilio" && (!data.address?.trim() || data.address.trim().length < 6)) {
    errors.address = "Indica una dirección de al menos 6 caracteres.";
  }
  if (!Object.hasOwn(PAYMENT_LABELS, data.payment)) errors.payment = "Selecciona cómo prefieres pagar.";
  return errors;
}

export function buildOrderMessage(lines, data, total) {
  const rows = lines.map((item) => `• ${item.name}: ${item.quantity} × ${formatCOP(item.price)} = ${formatCOP(item.subtotal)}`);
  const delivery = DELIVERY_LABELS[data.delivery] || "Por confirmar";
  const payment = PAYMENT_LABELS[data.payment] || "Por acordar";
  const count = lines.reduce((sum, item) => sum + item.quantity, 0);
  const wholesale = isWholesaleQuantity(count);
  const rateLabel = wholesale
    ? `Al por mayor (desde ${SHOP.wholesaleThreshold} bolis)`
    : `Precio por unidad (hasta ${SHOP.wholesaleThreshold - 1} bolis)`;
  const unitPrice = wholesale ? SHOP.wholesalePrice : SHOP.retailPrice;
  const savings = wholesale ? count * (SHOP.retailPrice - SHOP.wholesalePrice) : 0;
  return [
    "🍧 *¡Hola, Capi Bolis!*",
    "Quisiera consultar disponibilidad para este pedido:",
    "",
    "*Mis bolis:*",
    ...rows,
    "",
    `*Unidades:* ${count}`,
    `*Tarifa:* ${rateLabel}`,
    `*Precio por unidad:* ${formatCOP(unitPrice)}`,
    ...(wholesale ? [`*Ahorro por mayor:* ${formatCOP(savings)}`] : []),
    `*Total estimado:* ${formatCOP(total)}`,
    "",
    "*Mis datos:*",
    `Nombre: ${data.name.trim()}`,
    `Contacto: ${data.phone.trim()}`,
    `Fecha solicitada: ${data.date}`,
    `Modalidad: ${delivery}`,
    ...(data.delivery === "domicilio" ? [`Dirección: ${data.address.trim()}`] : []),
    `Pago preferido: ${payment}`,
    ...(data.notes?.trim() ? [`Notas: ${data.notes.trim().slice(0, 240)}`] : []),
    "",
    "Entiendo que el pedido, la entrega, la disponibilidad y el valor final requieren su confirmación. ¡Gracias!",
  ].join("\n");
}

export function buildWhatsAppURL(number, message) {
  const digits = String(number || "").replace(/\D/g, "");
  if (!/^\d{10,15}$/.test(digits)) throw new Error("Número de WhatsApp inválido.");
  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
}
