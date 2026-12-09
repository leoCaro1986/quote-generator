import { invoke } from "@tauri-apps/api/core";

export type Business = {
  nombre: string;
  nit: string;
  telefono: string;
  direccion: string;
  banco: string;
  cuenta: string;
  nequi: string;
  logo: string;
  qr: string;
};

export const DEFAULT_BUSINESS: Business = {
  nombre: "LC Gráficas",
  nit: "1020394703-3",
  telefono: "300 811 3422",
  direccion: "diag. 67 # 31-150 int. 2317, Bello Ant.",
  banco: "Bancolombia",
  cuenta: "000-000000-00",
  nequi: "300 811 3422",
  logo: "",
  qr: "",
};

export type DocumentItem = {
  descripcion: string;
  cantidad: number;
  valorUnitario: number;
};

export type Document = {
  id: number;
  tipo: string;
  numero: number;
  anio: number;
  fecha: string;
  clienteNombre: string;
  clienteNit: string;
  clienteTelefono: string;
  clienteDireccion: string;
  notas: string;
  estado: string;
  vigenciaDias: number;
  formaPago: string;
  tiempoEntrega: string;
  imagen: string;
  items: DocumentItem[];
  total: number;
  pagado: number;
  saldo: number;
};

export type DocumentSummary = {
  id: number;
  tipo: string;
  numero: number;
  anio: number;
  fecha: string;
  clienteNombre: string;
  estado: string;
  total: number;
  pagado: number;
  saldo: number;
};

export type DocumentInput = {
  tipo: string;
  fecha: string;
  clienteNombre: string;
  clienteNit: string;
  clienteTelefono: string;
  clienteDireccion: string;
  notas: string;
  estado: string;
  vigenciaDias: number;
  formaPago: string;
  tiempoEntrega: string;
  imagen: string;
  items: DocumentItem[];
};

export type Payment = {
  id: number;
  documentId: number;
  monto: number;
  fecha: string;
  nota: string;
};

/** True only when the frontend is running inside the Tauri shell. */
export function isTauri(): boolean {
  return typeof window !== "undefined" && "__TAURI_INTERNALS__" in window;
}

/** Returns the stored business, or null when running in a plain browser. */
export async function getBusiness(): Promise<Business | null> {
  if (!isTauri()) return null;
  return invoke<Business | null>("get_business");
}

export async function saveBusiness(business: Business): Promise<Business> {
  return invoke<Business>("save_business", { business });
}

export async function listDocuments(tipo?: string): Promise<DocumentSummary[]> {
  if (!isTauri()) return [];
  return invoke<DocumentSummary[]>("list_documents", { tipo: tipo ?? null });
}

export async function getDocument(id: number): Promise<Document | null> {
  if (!isTauri()) return null;
  return invoke<Document | null>("get_document", { id });
}

export async function createDocument(input: DocumentInput): Promise<Document> {
  return invoke<Document>("create_document", { input });
}

export async function updateDocument(id: number, input: DocumentInput): Promise<Document> {
  return invoke<Document>("update_document", { id, input });
}

export async function deleteDocument(id: number): Promise<void> {
  return invoke<void>("delete_document", { id });
}

export async function addPayment(
  id: number,
  monto: number,
  fecha: string,
  nota: string
): Promise<Document> {
  return invoke<Document>("add_payment", { id, monto, fecha, nota });
}

export async function listPayments(id: number): Promise<Payment[]> {
  if (!isTauri()) return [];
  return invoke<Payment[]>("list_payments", { id });
}

export type Client = {
  id: number;
  nombre: string;
  nit: string;
  telefono: string;
  direccion: string;
};

export type ClientInput = {
  nombre: string;
  nit: string;
  telefono: string;
  direccion: string;
};

export async function listClients(): Promise<Client[]> {
  if (!isTauri()) return [];
  return invoke<Client[]>("list_clients");
}

export async function createClient(input: ClientInput): Promise<Client> {
  return invoke<Client>("create_client", { input });
}

export async function updateClient(id: number, input: ClientInput): Promise<Client> {
  return invoke<Client>("update_client", { id, input });
}

export async function deleteClient(id: number): Promise<void> {
  return invoke<void>("delete_client", { id });
}

/** Adds the client to the catalog if it does not exist yet (deduped). */
export async function ensureClient(input: ClientInput): Promise<void> {
  return invoke<void>("ensure_client", { input });
}

/** Renders the given HTML to a PDF in the Documents folder; returns its path. */
export async function savePdf(html: string, name: string): Promise<string> {
  return invoke<string>("save_pdf", { html, name });
}
