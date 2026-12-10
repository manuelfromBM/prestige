// Modelos de dominio. No dependen de Prisma ni de Next: los repositorios
// traducen desde/hacia la base de datos y las rutas API los exponen como JSON.

export interface WorkingHours {
  weekday: number; // 0 = domingo … 6 = sábado
  startMinute: number;
  endMinute: number;
  breakStart: number | null;
  breakEnd: number | null;
}

export interface Barber {
  id: number;
  name: string;
  role: string;
  imageUrl: string;
  schedule: WorkingHours[];
}

// Tipo dentro de un servicio (Degradado, Taper…), con fotos de referencia
export interface ServiceVariant {
  id: number;
  serviceId: number;
  name: string;
  description: string;
  images: string[];
  durationMin: number;
  price: number;
}

// Servicio reservable: si tiene tipos se elige entre ellos; si no, se reserva
// directamente con su precio y duración (ambos no nulos en ese caso).
export interface Service {
  id: number;
  name: string;
  description: string;
  imageUrl: string;
  durationMin: number | null;
  price: number | null;
  variants: ServiceVariant[];
}

// Lo que elige el cliente: un servicio sin tipos (variantId = null) o un tipo concreto
export interface Selection {
  serviceId: number;
  variantId: number | null;
}

// Servicio/tipo dentro de una cita; nombre, precio y duración copiados al reservar
export interface AppointmentItem {
  serviceId: number;
  variantId: number | null;
  name: string;
  durationMin: number;
  price: number;
}

export type AppointmentStatus = "CONFIRMED" | "CANCELLED";

export interface Appointment {
  id: string;
  barberId: number;
  items: AppointmentItem[];
  date: string; // YYYY-MM-DD, hora local de la barbería
  startMinute: number;
  durationMin: number; // suma de los ítems
  price: number; // suma de los ítems
  status: AppointmentStatus;
  clientName: string;
  clientPhone: string;
  clientEmail: string;
  source: "WEB" | "SEED";
  createdAt: string; // ISO
}

export type NewAppointment = Omit<Appointment, "id" | "status" | "createdAt">;

export type EmailStatus = "sent" | "simulated" | "failed";
