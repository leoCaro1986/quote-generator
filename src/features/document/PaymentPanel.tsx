import { useState, type FormEvent } from "react";
import { addPayment, type Document } from "../../lib/api";
import { todayISO } from "../../lib/documents";
import { formatCOP } from "../../lib/money";
import "./PaymentPanel.css";

type Props = {
  doc: Document;
  onPaid: (doc: Document) => void;
};

function estadoLabel(estado: string): string {
  if (estado === "pendiente") return "Pendiente";
  if (estado === "parcial") return "Parcial";
  if (estado === "pagada") return "Pagada";
  return estado;
}

export default function PaymentPanel({ doc, onPaid }: Props) {
  const [monto, setMonto] = useState("");
  const [fecha, setFecha] = useState(todayISO());
  const [nota, setNota] = useState("");
  const [status, setStatus] = useState<"idle" | "saving" | "error">("idle");
  const [error, setError] = useState("");

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    const value = Math.round(Number(monto));
    if (!value || value <= 0) {
      setStatus("error");
      setError("Ingresá un monto mayor a 0.");
      return;
    }
    setStatus("saving");
    setError("");
    try {
      const updated = await addPayment(doc.id, value, fecha, nota);
      onPaid(updated);
      setMonto("");
      setNota("");
      setStatus("idle");
    } catch (err) {
      setStatus("error");
      setError(typeof err === "string" ? err : "No se pudo registrar el pago.");
    }
  }

  return (
    <div className="pay-panel">
      <div className="pay-summary">
        <div>
          <span className="pay-k">Total</span>
          <span className="pay-v mono">{formatCOP(doc.total)}</span>
        </div>
        <div>
          <span className="pay-k">Pagado</span>
          <span className="pay-v mono">{formatCOP(doc.pagado)}</span>
        </div>
        <div>
          <span className="pay-k">Saldo</span>
          <span className="pay-v mono">{formatCOP(doc.saldo)}</span>
        </div>
        <div>
          <span className="pay-k">Estado</span>
          <span className={`estado estado-${doc.estado}`}>{estadoLabel(doc.estado)}</span>
        </div>
      </div>

      {doc.estado !== "pagada" && (
        <form className="pay-form" onSubmit={handleSubmit}>
          <input
            className="pay-monto"
            type="number"
            min={1}
            placeholder="Monto abonado"
            value={monto}
            onChange={(e) => setMonto(e.target.value)}
          />
          <input type="date" value={fecha} onChange={(e) => setFecha(e.target.value)} />
          <input
            className="pay-nota"
            placeholder="Nota (opcional)"
            value={nota}
            onChange={(e) => setNota(e.target.value)}
          />
          <button type="submit" className="btn-primary" disabled={status === "saving"}>
            {status === "saving" ? "Registrando…" : "Registrar pago"}
          </button>
          {status === "error" && <span className="status-error">{error}</span>}
        </form>
      )}
    </div>
  );
}
