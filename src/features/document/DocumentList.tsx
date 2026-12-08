import { useMemo, useState } from "react";
import type { DocumentSummary } from "../../lib/api";
import { formatCOP } from "../../lib/money";
import "./DocumentList.css";

type Tipo = "cuenta" | "cotizacion";

type Props = {
  tipo: Tipo;
  documents: DocumentSummary[];
  onCreate: () => void;
  onOpen: (id: number) => void;
};

function estadoLabel(estado: string): string {
  if (estado === "pendiente") return "Pendiente";
  if (estado === "parcial") return "Parcial";
  if (estado === "pagada") return "Pagada";
  return estado;
}

export default function DocumentList({ tipo, documents, onCreate, onOpen }: Props) {
  const [query, setQuery] = useState("");
  const [estado, setEstado] = useState("todos");

  const isCot = tipo === "cotizacion";

  const filtered = useMemo(() => {
    const term = query.trim().toLowerCase();
    return documents.filter((doc) => {
      const matchesEstado = isCot || estado === "todos" || doc.estado === estado;
      const matchesTerm =
        term === "" ||
        String(doc.numero).includes(term) ||
        doc.clienteNombre.toLowerCase().includes(term);
      return matchesEstado && matchesTerm;
    });
  }, [documents, query, estado, isCot]);

  const porCobrar = documents.reduce((sum, doc) => sum + doc.saldo, 0);
  const pendientes = documents.filter((doc) => doc.estado !== "pagada").length;

  return (
    <div className="list-view">
      <div className="list-head">
        <div>
          <h1 className="list-title">{isCot ? "Cotizaciones" : "Cuentas de cobro"}</h1>
          <p className="list-sub">
            {isCot ? (
              <>
                {documents.length} {documents.length === 1 ? "cotización" : "cotizaciones"}
              </>
            ) : (
              <>
                Por cobrar: <strong>{formatCOP(porCobrar)}</strong> · {pendientes}{" "}
                {pendientes === 1 ? "cuenta" : "cuentas"}
              </>
            )}
          </p>
        </div>
        <button type="button" className="btn-print" onClick={onCreate}>
          {isCot ? "Nueva cotización" : "Nueva cuenta"}
        </button>
      </div>

      <div className="list-filters">
        <input
          className="list-search"
          placeholder="Buscar por número o cliente…"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        {!isCot && (
          <select value={estado} onChange={(e) => setEstado(e.target.value)}>
            <option value="todos">Todas</option>
            <option value="pendiente">Pendientes</option>
            <option value="parcial">Parciales</option>
            <option value="pagada">Pagadas</option>
          </select>
        )}
      </div>

      {documents.length === 0 ? (
        <div className="list-empty">
          <h2>{isCot ? "Aún no tienes cotizaciones" : "Aún no tienes cuentas de cobro"}</h2>
          <p>
            {isCot
              ? "Crea la primera con imagen y condiciones."
              : "Crea la primera y quedará numerada y guardada."}
          </p>
          <button type="button" className="btn-print" onClick={onCreate}>
            {isCot ? "Crear la primera" : "Crear la primera"}
          </button>
        </div>
      ) : (
        <table className="list-table">
          <thead>
            <tr>
              <th>N.º</th>
              <th>Fecha</th>
              <th>Cliente</th>
              <th className="right">Total</th>
              {!isCot && <th className="right">Saldo</th>}
              {!isCot && <th>Estado</th>}
            </tr>
          </thead>
          <tbody>
            {filtered.map((doc) => (
              <tr key={doc.id} onClick={() => onOpen(doc.id)}>
                <td className="mono">{doc.numero}</td>
                <td className="mono">{doc.fecha}</td>
                <td>{doc.clienteNombre}</td>
                <td className="right mono">{formatCOP(doc.total)}</td>
                {!isCot && <td className="right mono">{formatCOP(doc.saldo)}</td>}
                {!isCot && (
                  <td>
                    <span className={`estado estado-${doc.estado}`}>
                      {estadoLabel(doc.estado)}
                    </span>
                  </td>
                )}
              </tr>
            ))}
            {filtered.length === 0 && (
              <tr>
                <td colSpan={isCot ? 4 : 6} className="list-none">
                  Sin resultados.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      )}
    </div>
  );
}
