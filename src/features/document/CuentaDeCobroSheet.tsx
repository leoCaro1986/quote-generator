import { formatCOP } from "../../lib/money";
import { addDaysISO } from "../../lib/documents";
import type { Business, Document } from "../../lib/api";
import "./CuentaDeCobroSheet.css";

type Props = {
  business: Business;
  doc: Document;
};

export default function CuentaDeCobroSheet({ business, doc }: Props) {
  const isCot = doc.tipo === "cotizacion";
  const vence = addDaysISO(doc.fecha, doc.vigenciaDias);

  return (
    <main className="sheet">
      {/* Membrete */}
      <header className="masthead">
        <div className="brand">
          <img
            className="logo"
            src={business.logo || "/logo.png"}
            alt={business.nombre}
            onError={(e) => {
              e.currentTarget.classList.add("hide");
              e.currentTarget.parentElement?.classList.add("no-logo");
            }}
          />
          <span className="logo-fallback" aria-hidden="true">LC</span>
          <div className="brand-meta">
            <p className="brand-name">{business.nombre}</p>
            <p>{business.direccion}</p>
            <p>Tel: {business.telefono}</p>
            <p>NIT: {business.nit}</p>
          </div>
        </div>
        <div className="doc-id">
          <p className="doc-type">{isCot ? "Cotización" : "Cuenta de cobro"}</p>
          <p className="doc-num">N.º {doc.numero}</p>
          <p className="doc-date">Fecha: {doc.fecha}</p>
          {isCot && <p className="doc-date">Válida hasta: {vence}</p>}
        </div>
      </header>
      <hr className="rule" />

      {/* Cliente */}
      <section className="client">
        <h2 className="block-label">Datos del cliente</h2>
        <dl className="client-grid">
          <div className="field full">
            <dt>Nombre</dt>
            <dd>{doc.clienteNombre}</dd>
          </div>
          <div className="field">
            <dt>NIT/CC</dt>
            <dd className="mono">{doc.clienteNit}</dd>
          </div>
          <div className="field">
            <dt>Teléfono</dt>
            <dd className="mono">{doc.clienteTelefono}</dd>
          </div>
          <div className="field full">
            <dt>Dirección</dt>
            <dd>{doc.clienteDireccion}</dd>
          </div>
        </dl>
      </section>

      {/* Ítems */}
      <section className="items">
        <table>
          <thead>
            <tr>
              <th className="c-desc">Descripción</th>
              <th className="c-qty">Cant.</th>
              <th className="c-unit">Valor unit.</th>
              <th className="c-total">Total</th>
            </tr>
          </thead>
          <tbody>
            {doc.items.map((item, index) => (
              <tr key={index}>
                <td className="c-desc">{item.descripcion}</td>
                <td className="c-qty mono">{item.cantidad}</td>
                <td className="c-unit mono">{formatCOP(item.valorUnitario)}</td>
                <td className="c-total mono">
                  {formatCOP(item.cantidad * item.valorUnitario)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <div className="totals">
          <span className="totals-label">Total</span>
          <span className="totals-value">{formatCOP(doc.total)}</span>
        </div>
      </section>

      {isCot && doc.imagen && (
        <img className="product-image" src={doc.imagen} alt="Producto cotizado" />
      )}

      {isCot ? (
        <section className="conditions">
          <h2 className="block-label">Condiciones</h2>
          <ul className="conditions-list">
            <li>
              <span className="k">Vigencia</span>
              <span className="v">
                {doc.vigenciaDias} días (hasta {vence})
              </span>
            </li>
            {doc.formaPago && (
              <li>
                <span className="k">Forma de pago</span>
                <span className="v">{doc.formaPago}</span>
              </li>
            )}
            {doc.tiempoEntrega && (
              <li>
                <span className="k">Tiempo de entrega</span>
                <span className="v">{doc.tiempoEntrega}</span>
              </li>
            )}
            {doc.notas && (
              <li>
                <span className="k">Observaciones</span>
                <span className="v">{doc.notas}</span>
              </li>
            )}
          </ul>
        </section>
      ) : (
        <section className="pay">
          <div className="pay-info">
            <h2 className="block-label">Pago</h2>
            <div className="pay-cols">
              <div className="field">
                <dt>{business.banco}</dt>
                <dd>
                  Ahorros · {business.cuenta}
                  <br />
                  <span className="muted">Titular: {business.nombre}</span>
                </dd>
              </div>
              <div className="field">
                <dt>Nequi</dt>
                <dd className="mono">{business.nequi}</dd>
              </div>
            </div>
            <p className="pay-note">
              Envíe el comprobante de pago por WhatsApp al {business.telefono}.
              Gracias por su pago.
            </p>
          </div>
          <div className="qr">
            {business.qr ? (
              <img className="qr-img" src={business.qr} alt="QR de pago (Bre-B)" />
            ) : (
              <div className="qr-box">
                QR
                <br />
                Bre-B
              </div>
            )}
            <p className="qr-cap mono">Escanea para pagar</p>
          </div>
        </section>
      )}

      {!isCot && doc.notas && (
        <section className="notes">
          <h2 className="block-label">Observaciones</h2>
          <p className="notes-text">{doc.notas}</p>
        </section>
      )}

      {/* Pie */}
      <footer className="colophon">
        <div className="cmyk-bar" aria-hidden="true">
          <span style={{ background: "var(--cyan)" }} />
          <span style={{ background: "var(--magenta)" }} />
          <span style={{ background: "var(--yellow)" }} />
          <span style={{ background: "var(--key)" }} />
        </div>
        <span className="reg-mark" aria-hidden="true">
          <svg width="16" height="16" viewBox="0 0 20 20" fill="none" stroke="#1E2A44" strokeWidth="1">
            <circle cx="10" cy="10" r="6" />
            <line x1="10" y1="0" x2="10" y2="4" />
            <line x1="10" y1="16" x2="10" y2="20" />
            <line x1="0" y1="10" x2="4" y2="10" />
            <line x1="16" y1="10" x2="20" y2="10" />
          </svg>
        </span>
        <p className="colophon-text mono">
          {business.nombre} · NIT {business.nit} · {isCot ? "Cotización" : "Cuenta de cobro"}{" "}
          {doc.numero}
        </p>
        <p className="colophon-page mono">1 / 1</p>
      </footer>
    </main>
  );
}
