import {
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type FormEvent,
} from "react";
import {
  createDocument,
  ensureClient,
  listClients,
  updateDocument,
  type Client,
  type Document,
  type DocumentInput,
  type DocumentItem,
} from "../../lib/api";
import { computeTotal, emptyItem, todayISO } from "../../lib/documents";
import { formatCOP } from "../../lib/money";
import "./DocumentEditor.css";

type Tipo = "cuenta" | "cotizacion";

type Props = {
  tipo: Tipo;
  initial: Document | null;
  onSaved: (doc: Document) => void;
  onCancel: () => void;
};

export default function DocumentEditor({ tipo, initial, onSaved, onCancel }: Props) {
  const [fecha, setFecha] = useState(initial?.fecha ?? todayISO());
  const [clienteNombre, setClienteNombre] = useState(initial?.clienteNombre ?? "");
  const [clienteNit, setClienteNit] = useState(initial?.clienteNit ?? "");
  const [clienteTelefono, setClienteTelefono] = useState(initial?.clienteTelefono ?? "");
  const [clienteDireccion, setClienteDireccion] = useState(initial?.clienteDireccion ?? "");
  const [notas, setNotas] = useState(initial?.notas ?? "");
  const [items, setItems] = useState<DocumentItem[]>(initial?.items ?? [emptyItem()]);
  const [vigenciaDias, setVigenciaDias] = useState(initial?.vigenciaDias ?? 30);
  const [formaPago, setFormaPago] = useState(initial?.formaPago ?? "");
  const [tiempoEntrega, setTiempoEntrega] = useState(initial?.tiempoEntrega ?? "");
  const [imagen, setImagen] = useState(initial?.imagen ?? "");
  const [status, setStatus] = useState<"idle" | "saving" | "error">("idle");
  const [error, setError] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);
  const [clients, setClients] = useState<Client[]>([]);

  useEffect(() => {
    listClients()
      .then(setClients)
      .catch(() => {
        /* ignore: picker is optional */
      });
  }, []);

  function applyClient(id: string) {
    const client = clients.find((c) => String(c.id) === id);
    if (!client) return;
    setClienteNombre(client.nombre);
    setClienteNit(client.nit);
    setClienteTelefono(client.telefono);
    setClienteDireccion(client.direccion);
  }

  const isCot = tipo === "cotizacion";
  const total = computeTotal(items);

  function updateItem(index: number, patch: Partial<DocumentItem>) {
    setItems(items.map((item, i) => (i === index ? { ...item, ...patch } : item)));
  }

  function addItem() {
    setItems([...items, emptyItem()]);
  }

  function removeItem(index: number) {
    setItems(items.filter((_, i) => i !== index));
  }

  function handleImage(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") setImagen(reader.result);
    };
    reader.readAsDataURL(file);
    event.target.value = "";
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    const cleanItems = items
      .filter((item) => item.descripcion.trim() !== "")
      .map((item) => ({
        descripcion: item.descripcion.trim(),
        cantidad: Math.max(1, Math.round(item.cantidad) || 1),
        valorUnitario: Math.max(0, Math.round(item.valorUnitario) || 0),
      }));

    if (cleanItems.length === 0) {
      setStatus("error");
      setError("Agrega al menos un ítem con descripción.");
      return;
    }

    const input: DocumentInput = {
      tipo,
      fecha,
      clienteNombre: clienteNombre.trim(),
      clienteNit,
      clienteTelefono,
      clienteDireccion,
      notas,
      estado: "pendiente",
      vigenciaDias,
      formaPago,
      tiempoEntrega,
      imagen,
      items: cleanItems,
    };

    setStatus("saving");
    setError("");
    try {
      const saved = initial?.id
        ? await updateDocument(initial.id, input)
        : await createDocument(input);
      // Keep the client catalog in sync (no-op if the client already exists).
      await ensureClient({
        nombre: clienteNombre.trim(),
        nit: clienteNit,
        telefono: clienteTelefono,
        direccion: clienteDireccion,
      }).catch(() => undefined);
      onSaved(saved);
    } catch (err) {
      setStatus("error");
      const message =
        typeof err === "string"
          ? err
          : err instanceof Error
            ? err.message
            : JSON.stringify(err);
      setError(`No se pudo guardar: ${message}`);
    }
  }

  return (
    <form className="editor" onSubmit={handleSubmit}>
      <h1 className="editor-title">
        {initial
          ? `Editar ${isCot ? "cotización" : "cuenta de cobro"} N.º ${initial.numero}`
          : isCot
            ? "Nueva cotización"
            : "Nueva cuenta de cobro"}
      </h1>
      <p className="editor-sub">
        {isCot
          ? "El número se asigna al guardar. La vigencia se cuenta desde la fecha."
          : "El número se asigna solo al guardar. El estado se calcula según los pagos."}
      </p>

      <section className="editor-group">
        <h2 className="group-label">Cliente</h2>
        {clients.length > 0 && (
          <label className="field-row">
            <span>Cliente guardado</span>
            <select defaultValue="" onChange={(e) => applyClient(e.target.value)}>
              <option value="">— Elegir o escribir abajo —</option>
              {clients.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.nombre}
                </option>
              ))}
            </select>
          </label>
        )}
        <label className="field-row">
          <span>Nombre</span>
          <input value={clienteNombre} onChange={(e) => setClienteNombre(e.target.value)} required />
        </label>
        <label className="field-row">
          <span>NIT/CC</span>
          <input className="mono" value={clienteNit} onChange={(e) => setClienteNit(e.target.value)} />
        </label>
        <label className="field-row">
          <span>Teléfono</span>
          <input className="mono" value={clienteTelefono} onChange={(e) => setClienteTelefono(e.target.value)} />
        </label>
        <label className="field-row">
          <span>Dirección</span>
          <input value={clienteDireccion} onChange={(e) => setClienteDireccion(e.target.value)} />
        </label>
        <label className="field-row">
          <span>Fecha</span>
          <input type="date" value={fecha} onChange={(e) => setFecha(e.target.value)} required />
        </label>
      </section>

      <section className="editor-group">
        <h2 className="group-label">Ítems</h2>
        <table className="items-editor">
          <thead>
            <tr>
              <th>Descripción</th>
              <th>Cant.</th>
              <th>Valor unit.</th>
              <th className="right">Total</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {items.map((item, index) => (
              <tr key={index}>
                <td>
                  <input
                    value={item.descripcion}
                    onChange={(e) => updateItem(index, { descripcion: e.target.value })}
                    placeholder="Descripción"
                  />
                </td>
                <td>
                  <input
                    className="num"
                    type="number"
                    min={1}
                    value={item.cantidad}
                    onChange={(e) => updateItem(index, { cantidad: parseInt(e.target.value, 10) || 0 })}
                  />
                </td>
                <td>
                  <input
                    className="num"
                    type="number"
                    min={0}
                    value={item.valorUnitario}
                    onChange={(e) => updateItem(index, { valorUnitario: parseInt(e.target.value, 10) || 0 })}
                  />
                </td>
                <td className="right mono">{formatCOP(item.cantidad * item.valorUnitario)}</td>
                <td>
                  <button
                    type="button"
                    className="btn-remove"
                    onClick={() => removeItem(index)}
                    disabled={items.length === 1}
                    title="Quitar ítem"
                  >
                    ×
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <button type="button" className="btn-add" onClick={addItem}>
          + Agregar ítem
        </button>
        <div className="editor-total">
          <span>Total</span>
          <span>{formatCOP(total)}</span>
        </div>
      </section>

      {isCot && (
        <section className="editor-group">
          <h2 className="group-label">Condiciones de la cotización</h2>
          <label className="field-row">
            <span>Vigencia (días)</span>
            <input
              className="mono"
              type="number"
              min={1}
              value={vigenciaDias}
              onChange={(e) => setVigenciaDias(parseInt(e.target.value, 10) || 0)}
            />
          </label>
          <label className="field-row">
            <span>Forma de pago</span>
            <input
              value={formaPago}
              onChange={(e) => setFormaPago(e.target.value)}
              placeholder="Ej. 50% anticipo / 50% contra entrega"
            />
          </label>
          <label className="field-row">
            <span>Tiempo de entrega</span>
            <input
              value={tiempoEntrega}
              onChange={(e) => setTiempoEntrega(e.target.value)}
              placeholder="Ej. 10 días hábiles"
            />
          </label>
        </section>
      )}

      {isCot && (
        <section className="editor-group">
          <h2 className="group-label">Imagen del producto</h2>
          <div className="logo-row">
            <div className="logo-preview">
              {imagen ? (
                <img src={imagen} alt="Producto" />
              ) : (
                <span className="logo-empty">Sin imagen</span>
              )}
            </div>
            <div className="logo-actions">
              <button
                type="button"
                className="btn-secondary"
                onClick={() => fileRef.current?.click()}
              >
                Elegir imagen…
              </button>
              {imagen && (
                <button type="button" className="btn-link" onClick={() => setImagen("")}>
                  Quitar
                </button>
              )}
              <input
                ref={fileRef}
                type="file"
                accept="image/png,image/jpeg,image/svg+xml"
                hidden
                onChange={handleImage}
              />
            </div>
          </div>
        </section>
      )}

      <section className="editor-group">
        <h2 className="group-label">Notas</h2>
        <textarea
          className="notes-input"
          value={notas}
          onChange={(e) => setNotas(e.target.value)}
          rows={3}
          placeholder="Observaciones (opcional)"
        />
      </section>

      <div className="editor-actions">
        <button type="submit" className="btn-primary" disabled={status === "saving"}>
          {status === "saving"
            ? "Guardando…"
            : isCot
              ? "Guardar cotización"
              : "Guardar cuenta"}
        </button>
        <button type="button" className="btn-ghost" onClick={onCancel}>
          Cancelar
        </button>
        {status === "error" && <span className="status-error">{error}</span>}
      </div>
    </form>
  );
}
