import { useRef, useState, type ChangeEvent, type FormEvent } from "react";
import { saveBusiness, type Business } from "../../lib/api";
import "./BusinessSettings.css";

type Props = {
  business: Business;
  onSaved: (business: Business) => void;
};

export default function BusinessSettings({ business, onSaved }: Props) {
  const [form, setForm] = useState<Business>(business);
  const [status, setStatus] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const [error, setError] = useState("");
  const fileInput = useRef<HTMLInputElement>(null);
  const qrInput = useRef<HTMLInputElement>(null);

  function update<K extends keyof Business>(key: K, value: string) {
    setForm({ ...form, [key]: value });
    setStatus("idle");
  }

  function handleLogoChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") update("logo", reader.result);
    };
    reader.readAsDataURL(file);
    event.target.value = "";
  }

  function handleQrChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") update("qr", reader.result);
    };
    reader.readAsDataURL(file);
    event.target.value = "";
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setStatus("saving");
    setError("");
    try {
      const saved = await saveBusiness(form);
      onSaved(saved);
      setStatus("saved");
    } catch (err) {
      setStatus("error");
      setError(
        typeof err === "string" ? err : "No se pudo guardar. Intenta de nuevo."
      );
    }
  }

  return (
    <form className="settings" onSubmit={handleSubmit}>
      <h1 className="settings-title">Empresa</h1>
      <p className="settings-sub">
        Estos datos aparecen en tus cotizaciones y cuentas de cobro.
      </p>

      <section className="settings-group">
        <h2 className="group-label">Logo</h2>
        <div className="logo-row">
          <div className="logo-preview">
            {form.logo ? (
              <img src={form.logo} alt="Logo de la empresa" />
            ) : (
              <span className="logo-empty">Sin logo</span>
            )}
          </div>
          <div className="logo-actions">
            <button
              type="button"
              className="btn-secondary"
              onClick={() => fileInput.current?.click()}
            >
              Elegir logo…
            </button>
            {form.logo && (
              <button
                type="button"
                className="btn-link"
                onClick={() => update("logo", "")}
              >
                Quitar
              </button>
            )}
            <input
              ref={fileInput}
              type="file"
              accept="image/png,image/jpeg,image/svg+xml"
              hidden
              onChange={handleLogoChange}
            />
          </div>
        </div>
      </section>

      <section className="settings-group">
        <h2 className="group-label">Datos de la empresa</h2>
        <label className="field-row">
          <span>Nombre</span>
          <input
            value={form.nombre}
            onChange={(e) => update("nombre", e.target.value)}
            required
          />
        </label>
        <label className="field-row">
          <span>NIT</span>
          <input
            className="mono"
            value={form.nit}
            onChange={(e) => update("nit", e.target.value)}
          />
        </label>
        <label className="field-row">
          <span>Teléfono</span>
          <input
            className="mono"
            value={form.telefono}
            onChange={(e) => update("telefono", e.target.value)}
          />
        </label>
        <label className="field-row">
          <span>Dirección</span>
          <input
            value={form.direccion}
            onChange={(e) => update("direccion", e.target.value)}
          />
        </label>
      </section>

      <section className="settings-group">
        <h2 className="group-label">Métodos de pago</h2>
        <label className="field-row">
          <span>Banco</span>
          <input
            value={form.banco}
            onChange={(e) => update("banco", e.target.value)}
          />
        </label>
        <label className="field-row">
          <span>Cuenta</span>
          <input
            className="mono"
            value={form.cuenta}
            onChange={(e) => update("cuenta", e.target.value)}
          />
        </label>
        <label className="field-row">
          <span>Nequi</span>
          <input
            className="mono"
            value={form.nequi}
            onChange={(e) => update("nequi", e.target.value)}
          />
        </label>
      </section>

      <section className="settings-group">
        <h2 className="group-label">QR de pago (Bre-B)</h2>
        <div className="logo-row">
          <div className="logo-preview">
            {form.qr ? (
              <img src={form.qr} alt="QR de pago" />
            ) : (
              <span className="logo-empty">Sin QR</span>
            )}
          </div>
          <div className="logo-actions">
            <button
              type="button"
              className="btn-secondary"
              onClick={() => qrInput.current?.click()}
            >
              Elegir QR…
            </button>
            {form.qr && (
              <button type="button" className="btn-link" onClick={() => update("qr", "")}>
                Quitar
              </button>
            )}
            <input
              ref={qrInput}
              type="file"
              accept="image/png,image/jpeg,image/svg+xml"
              hidden
              onChange={handleQrChange}
            />
          </div>
        </div>
        <p className="group-hint">
          Subí el QR que genera tu banco o Nequi (Bre-B). Usá una imagen nítida y, para
          imprimir, calidad alta (no borrador) y al menos 3 cm para que escanee.
        </p>
      </section>

      <div className="settings-actions">
        <button type="submit" className="btn-primary" disabled={status === "saving"}>
          {status === "saving" ? "Guardando…" : "Guardar cambios"}
        </button>
        {status === "saved" && <span className="status-ok">Guardado.</span>}
        {status === "error" && <span className="status-error">{error}</span>}
      </div>
    </form>
  );
}
