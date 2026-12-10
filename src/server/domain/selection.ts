import { DomainError } from "./errors";
import type { AppointmentItem, Selection, Service } from "./types";

// Máximo de servicios/tipos en una sola reserva
export const MAX_ITEMS = 6;

// Codificación compacta para la URL: "4" = servicio 4 sin tipos, "4.12" = tipo 12 del servicio 4
export const encodeSelection = (list: Selection[]) =>
  list.map((s) => (s.variantId === null ? `${s.serviceId}` : `${s.serviceId}.${s.variantId}`)).join(",");

export function parseSelection(raw: string): Selection[] {
  return raw
    .split(",")
    .filter(Boolean)
    .map((token) => {
      const [serviceId, variantId = null] = token.split(".").map(Number);
      const valid = (n: number | null) => n === null || (Number.isInteger(n) && n > 0);
      if (!valid(serviceId) || !valid(variantId)) throw new DomainError("VALIDATION", "Selección de servicios inválida.");
      return { serviceId, variantId };
    });
}

export const itemName = (service: string, variant?: string) => (variant ? `${service} · ${variant}` : service);

// Convierte lo elegido en ítems con precio y duración del catálogo actual.
// Rechaza servicios/tipos ocultos, inexistentes o repetidos.
export function resolveSelection(catalog: Service[], selection: Selection[]): AppointmentItem[] {
  if (selection.length === 0) throw new DomainError("VALIDATION", "Elige al menos un servicio.");
  if (selection.length > MAX_ITEMS) {
    throw new DomainError("VALIDATION", `Puedes elegir hasta ${MAX_ITEMS} servicios por reserva.`);
  }
  const seen = new Set<string>();
  return selection.map(({ serviceId, variantId }) => {
    const key = `${serviceId}:${variantId}`;
    if (seen.has(key)) throw new DomainError("VALIDATION", "Elegiste el mismo servicio dos veces.");
    seen.add(key);

    const service = catalog.find((s) => s.id === serviceId);
    if (!service) throw new DomainError("NOT_FOUND", "Uno de los servicios elegidos ya no está disponible.");
    if (variantId === null) {
      if (service.variants.length > 0 || service.price === null || service.durationMin === null) {
        throw new DomainError("VALIDATION", `Elige un tipo de ${service.name}.`);
      }
      return { serviceId, variantId: null, name: service.name, durationMin: service.durationMin, price: service.price };
    }
    const variant = service.variants.find((v) => v.id === variantId);
    if (!variant) throw new DomainError("NOT_FOUND", "Uno de los tipos elegidos ya no está disponible.");
    return {
      serviceId,
      variantId,
      name: itemName(service.name, variant.name),
      durationMin: variant.durationMin,
      price: variant.price,
    };
  });
}

export const totals = (items: AppointmentItem[]) => ({
  durationMin: items.reduce((sum, i) => sum + i.durationMin, 0),
  price: items.reduce((sum, i) => sum + i.price, 0),
});
