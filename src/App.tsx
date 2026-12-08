import { useEffect, useState } from "react";
import CuentaDeCobroSheet from "./features/document/CuentaDeCobroSheet";
import DocumentEditor from "./features/document/DocumentEditor";
import DocumentList from "./features/document/DocumentList";
import PaymentPanel from "./features/document/PaymentPanel";
import BusinessSettings from "./features/settings/BusinessSettings";
import ClientesView from "./features/client/ClientesView";
import {
  DEFAULT_BUSINESS,
  createDocument,
  deleteDocument,
  getBusiness,
  getDocument,
  listDocuments,
  savePdf,
  type Business,
  type Document,
  type DocumentSummary,
} from "./lib/api";
import { buildDocumentHtml } from "./lib/pdf";
import { todayISO } from "./lib/documents";

type Tipo = "cuenta" | "cotizacion";
type View = "lista" | "documento" | "editar" | "clientes" | "ajustes";

function errorText(error: unknown): string {
  if (typeof error === "string") return error;
  if (error instanceof Error) return error.message;
  try {
    return JSON.stringify(error);
  } catch {
    return "Error desconocido.";
  }
}

export default function App() {
  const [business, setBusiness] = useState<Business>(DEFAULT_BUSINESS);
  const [view, setView] = useState<View>("lista");
  const [listTipo, setListTipo] = useState<Tipo>("cuenta");
  const [documents, setDocuments] = useState<DocumentSummary[]>([]);
  const [current, setCurrent] = useState<Document | null>(null);
  const [editing, setEditing] = useState<Document | null>(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    void bootstrap();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function bootstrap() {
    try {
      const stored = await getBusiness();
      if (stored) setBusiness(stored);
    } catch {
      /* plain browser: keep defaults */
    }
    await refreshList("cuenta");
  }

  async function refreshList(tipo: Tipo) {
    try {
      setDocuments(await listDocuments(tipo));
    } catch (err) {
      setError(errorText(err));
    }
  }

  async function openList(tipo: Tipo) {
    setListTipo(tipo);
    setView("lista");
    await refreshList(tipo);
  }

  async function openDocument(id: number) {
    try {
      const doc = await getDocument(id);
      if (doc) {
        setCurrent(doc);
        setListTipo(doc.tipo as Tipo);
        setView("documento");
      }
    } catch (err) {
      setError(errorText(err));
    }
  }

  function startNew() {
    setEditing(null);
    setView("editar");
  }

  function startEdit() {
    setEditing(current);
    setView("editar");
  }

  async function handleSaved(doc: Document) {
    setError("");
    setCurrent(doc);
    setEditing(null);
    setListTipo(doc.tipo as Tipo);
    setView("documento");
    await refreshList(doc.tipo as Tipo);
  }

  async function handlePaid(doc: Document) {
    setCurrent(doc);
    await refreshList("cuenta");
  }

  async function handleDelete() {
    if (!current) return;
    const label = current.tipo === "cotizacion" ? "la cotización" : "la cuenta de cobro";
    if (!window.confirm(`¿Eliminar ${label} N.º ${current.numero}? No se puede deshacer.`)) {
      return;
    }
    const tipo = current.tipo as Tipo;
    try {
      await deleteDocument(current.id);
      setCurrent(null);
      setListTipo(tipo);
      setView("lista");
      await refreshList(tipo);
    } catch (err) {
      setError(errorText(err));
    }
  }

  async function handleDuplicate() {
    if (!current) return;
    try {
      const doc = await createDocument({
        tipo: current.tipo,
        fecha: todayISO(),
        clienteNombre: current.clienteNombre,
        clienteNit: current.clienteNit,
        clienteTelefono: current.clienteTelefono,
        clienteDireccion: current.clienteDireccion,
        notas: current.notas,
        estado: "pendiente",
        vigenciaDias: current.vigenciaDias,
        formaPago: current.formaPago,
        tiempoEntrega: current.tiempoEntrega,
        imagen: current.imagen,
        items: current.items,
      });
      setCurrent(doc);
      setListTipo(doc.tipo as Tipo);
      setView("documento");
      await refreshList(doc.tipo as Tipo);
    } catch (err) {
      setError(errorText(err));
    }
  }

  async function convertToCuenta() {
    if (!current || current.tipo !== "cotizacion") return;
    try {
      const cuenta = await createDocument({
        tipo: "cuenta",
        fecha: todayISO(),
        clienteNombre: current.clienteNombre,
        clienteNit: current.clienteNit,
        clienteTelefono: current.clienteTelefono,
        clienteDireccion: current.clienteDireccion,
        notas: current.notas,
        estado: "pendiente",
        vigenciaDias: 30,
        formaPago: current.formaPago,
        tiempoEntrega: current.tiempoEntrega,
        imagen: "",
        items: current.items,
      });
      setCurrent(cuenta);
      setListTipo("cuenta");
      setView("documento");
      await refreshList("cuenta");
    } catch (err) {
      setError(errorText(err));
    }
  }

  async function handleSavePdf() {
    if (!current) return;
    try {
      const html = buildDocumentHtml();
      const name = `${current.tipo === "cotizacion" ? "Cotizacion" : "Cuenta"}-${current.numero}`;
      const path = await savePdf(html, name);
      setError("");
      setNotice(`PDF guardado en: ${path}`);
    } catch (err) {
      setNotice("");
      setError(errorText(err));
    }
  }

  function cancelEdit() {
    setView(current ? "documento" : "lista");
  }

  const editorTipo: Tipo = (editing?.tipo ?? listTipo) as Tipo;
  const isCotDoc = current?.tipo === "cotizacion";

  return (
    <div className="app">
      <header className="topbar">
        <div className="topbar-brand">
          <span className="topbar-mark">Cobros</span>
        </div>

        <div className="topbar-right">
          <nav className="topbar-nav">
            <a
              href="#"
              className={(view === "lista" || view === "documento" || view === "editar") && listTipo === "cuenta" ? "active" : undefined}
              onClick={(e) => {
                e.preventDefault();
                void openList("cuenta");
              }}
            >
              Cuentas de cobro
            </a>
            <a
              href="#"
              className={(view === "lista" || view === "documento" || view === "editar") && listTipo === "cotizacion" ? "active" : undefined}
              onClick={(e) => {
                e.preventDefault();
                void openList("cotizacion");
              }}
            >
              Cotizaciones
            </a>
            <a
              href="#"
              className={view === "clientes" ? "active" : undefined}
              onClick={(e) => {
                e.preventDefault();
                setView("clientes");
              }}
            >
              Clientes
            </a>
            <a
              href="#"
              className={view === "ajustes" ? "active" : undefined}
              onClick={(e) => {
                e.preventDefault();
                setView("ajustes");
              }}
            >
              Ajustes
            </a>
          </nav>

          {view === "documento" && current && (
            <button type="button" className="btn-print" onClick={() => void handleSavePdf()}>
              Guardar PDF
            </button>
          )}
        </div>
      </header>

      <div className="workarea">
        {error && (
          <div className="banner-error">
            <span>{error}</span>
            <button type="button" onClick={() => setError("")} title="Cerrar">
              ×
            </button>
          </div>
        )}

        {notice && (
          <div className="banner-ok">
            <span>{notice}</span>
            <button type="button" onClick={() => setNotice("")} title="Cerrar">
              ×
            </button>
          </div>
        )}

        {view === "lista" && (
          <DocumentList
            tipo={listTipo}
            documents={documents}
            onCreate={startNew}
            onOpen={openDocument}
          />
        )}

        {view === "documento" && current && (
          <>
            <div className="doc-toolbar">
              <button type="button" className="btn-ghost" onClick={() => void openList(listTipo)}>
                ← Volver
              </button>
              <div className="doc-toolbar-actions">
                {isCotDoc && (
                  <button type="button" className="btn-ghost" onClick={() => void convertToCuenta()}>
                    Convertir a cuenta de cobro
                  </button>
                )}
                <button
                  type="button"
                  className="btn-ghost danger"
                  onClick={() => void handleDelete()}
                >
                  Eliminar
                </button>
                <button type="button" className="btn-ghost" onClick={() => void handleDuplicate()}>
                  Duplicar
                </button>
                <button type="button" className="btn-ghost" onClick={startEdit}>
                  Editar
                </button>
              </div>
            </div>

            {current.tipo === "cuenta" && (
              <PaymentPanel doc={current} onPaid={handlePaid} />
            )}
            <CuentaDeCobroSheet business={business} doc={current} />
          </>
        )}

        {view === "documento" && !current && (
          <div className="empty">
            <h2>No hay documento seleccionado</h2>
            <p>Volvé a la lista y elegí uno.</p>
            <button type="button" className="btn-print" onClick={() => void openList(listTipo)}>
              Volver a la lista
            </button>
          </div>
        )}

        {view === "clientes" && <ClientesView />}

        {view === "editar" && (
          <DocumentEditor
            tipo={editorTipo}
            initial={editing}
            onSaved={handleSaved}
            onCancel={cancelEdit}
          />
        )}

        {view === "ajustes" && (
          <BusinessSettings business={business} onSaved={setBusiness} />
        )}
      </div>
    </div>
  );
}
