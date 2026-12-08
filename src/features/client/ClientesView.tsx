import { useEffect, useState, type FormEvent } from "react";
import {
  createClient,
  deleteClient,
  listClients,
  updateClient,
  type Client,
  type ClientInput,
} from "../../lib/api";
import "./ClientesView.css";

const EMPTY: ClientInput = { nombre: "", nit: "", telefono: "", direccion: "" };

export default function ClientesView() {
  const [clients, setClients] = useState<Client[]>([]);
  const [form, setForm] = useState<ClientInput>(EMPTY);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    void load();
  }, []);

  async function load() {
    try {
      setClients(await listClients());
    } catch (err) {
      setError(typeof err === "string" ? err : "No se pudieron cargar los clientes.");
    }
  }

  function startEdit(client: Client) {
    setEditingId(client.id);
    setForm({
      nombre: client.nombre,
      nit: client.nit,
      telefono: client.telefono,
      direccion: client.direccion,
    });
    setError("");
  }

  function reset() {
    setEditingId(null);
    setForm(EMPTY);
    setError("");
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (!form.nombre.trim()) {
      setError("El nombre es obligatorio.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      if (editingId) {
        await updateClient(editingId, form);
      } else {
        await createClient(form);
      }
      reset();
      await load();
    } catch (err) {
      setError(typeof err === "string" ? err : "No se pudo guardar.");
    } finally {
      setBusy(false);
    }
  }

  async function remove(id: number) {
    try {
      await deleteClient(id);
      if (editingId === id) reset();
      await load();
    } catch (err) {
      setError(typeof err === "string" ? err : "No se pudo eliminar.");
    }
  }

  return (
    <div className="clients-view">
      <h1 className="list-title">Clientes</h1>
      <p className="list-sub">
        Guardalos una vez y reusalos en cotizaciones y cuentas.
      </p>

      <form className="client-form" onSubmit={handleSubmit}>
        <div className="client-form-grid">
          <label className="field-row">
            <span>Nombre</span>
            <input
              value={form.nombre}
              onChange={(e) => setForm({ ...form, nombre: e.target.value })}
              required
            />
          </label>
          <label className="field-row">
            <span>NIT/CC</span>
            <input
              className="mono"
              value={form.nit}
              onChange={(e) => setForm({ ...form, nit: e.target.value })}
            />
          </label>
          <label className="field-row">
            <span>Teléfono</span>
            <input
              className="mono"
              value={form.telefono}
              onChange={(e) => setForm({ ...form, telefono: e.target.value })}
            />
          </label>
          <label className="field-row">
            <span>Dirección</span>
            <input
              value={form.direccion}
              onChange={(e) => setForm({ ...form, direccion: e.target.value })}
            />
          </label>
        </div>
        <div className="client-form-actions">
          <button type="submit" className="btn-primary" disabled={busy}>
            {editingId ? "Guardar cambios" : "Agregar cliente"}
          </button>
          {editingId && (
            <button type="button" className="btn-ghost" onClick={reset}>
              Cancelar
            </button>
          )}
          {error && <span className="status-error">{error}</span>}
        </div>
      </form>

      {clients.length === 0 ? (
        <p className="clients-empty">Todavía no guardaste clientes.</p>
      ) : (
        <table className="list-table">
          <thead>
            <tr>
              <th>Nombre</th>
              <th>NIT/CC</th>
              <th>Teléfono</th>
              <th>Dirección</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {clients.map((client) => (
              <tr key={client.id}>
                <td>{client.nombre}</td>
                <td className="mono">{client.nit}</td>
                <td className="mono">{client.telefono}</td>
                <td>{client.direccion}</td>
                <td className="row-actions">
                  <button type="button" className="btn-link" onClick={() => startEdit(client)}>
                    Editar
                  </button>
                  <button
                    type="button"
                    className="btn-link danger"
                    onClick={() => remove(client.id)}
                  >
                    Eliminar
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}
