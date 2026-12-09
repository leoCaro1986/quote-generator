use std::path::Path;

use rusqlite::params;
use rusqlite::Connection;

const SCHEMA: &str = r#"
CREATE TABLE IF NOT EXISTS business (
    id          INTEGER PRIMARY KEY CHECK (id = 1),
    nombre      TEXT    NOT NULL,
    nit         TEXT    NOT NULL DEFAULT '',
    telefono    TEXT    NOT NULL DEFAULT '',
    direccion   TEXT    NOT NULL DEFAULT '',
    banco       TEXT    NOT NULL DEFAULT '',
    cuenta      TEXT    NOT NULL DEFAULT '',
    nequi       TEXT    NOT NULL DEFAULT '',
    logo        TEXT    NOT NULL DEFAULT '',
    qr          TEXT    NOT NULL DEFAULT '',
    updated_at  TEXT    NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS client (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    nombre      TEXT    NOT NULL,
    nit         TEXT    NOT NULL DEFAULT '',
    telefono    TEXT    NOT NULL DEFAULT '',
    direccion   TEXT    NOT NULL DEFAULT '',
    created_at  TEXT    NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS document (
    id                 INTEGER PRIMARY KEY AUTOINCREMENT,
    tipo               TEXT    NOT NULL CHECK (tipo IN ('cotizacion', 'cuenta')),
    numero             INTEGER NOT NULL,
    anio               INTEGER NOT NULL,
    fecha              TEXT    NOT NULL,
    cliente_nombre     TEXT    NOT NULL,
    cliente_nit        TEXT    NOT NULL DEFAULT '',
    cliente_telefono   TEXT    NOT NULL DEFAULT '',
    cliente_direccion  TEXT    NOT NULL DEFAULT '',
    notas              TEXT    NOT NULL DEFAULT '',
    estado             TEXT    NOT NULL DEFAULT 'pendiente'
                               CHECK (estado IN ('pendiente', 'pagada', 'parcial')),
    vigencia_dias      INTEGER NOT NULL DEFAULT 30,
    forma_pago         TEXT    NOT NULL DEFAULT '',
    tiempo_entrega     TEXT    NOT NULL DEFAULT '',
    imagen             TEXT    NOT NULL DEFAULT '',
    created_at         TEXT    NOT NULL DEFAULT (datetime('now')),
    UNIQUE (tipo, anio, numero)
);

CREATE TABLE IF NOT EXISTS document_item (
    id               INTEGER PRIMARY KEY AUTOINCREMENT,
    document_id      INTEGER NOT NULL REFERENCES document (id) ON DELETE CASCADE,
    posicion         INTEGER NOT NULL,
    descripcion      TEXT    NOT NULL,
    cantidad         INTEGER NOT NULL CHECK (cantidad > 0),
    valor_unitario   INTEGER NOT NULL CHECK (valor_unitario >= 0)
);

CREATE TABLE IF NOT EXISTS payment (
    id           INTEGER PRIMARY KEY AUTOINCREMENT,
    document_id  INTEGER NOT NULL REFERENCES document (id) ON DELETE CASCADE,
    monto        INTEGER NOT NULL CHECK (monto > 0),
    fecha        TEXT    NOT NULL,
    nota         TEXT    NOT NULL DEFAULT '',
    created_at   TEXT    NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_document_tipo_anio ON document (tipo, anio);
CREATE INDEX IF NOT EXISTS idx_document_item_document ON document_item (document_id);
CREATE INDEX IF NOT EXISTS idx_payment_document ON payment (document_id);
"#;

/// Opens the on-disk database and applies the schema.
pub fn open(path: impl AsRef<Path>) -> rusqlite::Result<Connection> {
    let connection = Connection::open(path)?;
    configure(&connection)?;
    Ok(connection)
}

/// Opens a throwaway in-memory database. Used by the tests.
#[cfg(test)]
pub fn open_in_memory() -> rusqlite::Result<Connection> {
    let connection = Connection::open_in_memory()?;
    configure(&connection)?;
    Ok(connection)
}

fn configure(connection: &Connection) -> rusqlite::Result<()> {
    connection.pragma_update(None, "foreign_keys", "ON")?;
    connection.execute_batch(SCHEMA)?;

    // Additive migrations for databases created by earlier versions.
    ensure_column(
        connection,
        "business",
        "logo",
        "logo TEXT NOT NULL DEFAULT ''",
    )?;
    ensure_column(connection, "business", "qr", "qr TEXT NOT NULL DEFAULT ''")?;
    ensure_column(
        connection,
        "document",
        "vigencia_dias",
        "vigencia_dias INTEGER NOT NULL DEFAULT 30",
    )?;
    ensure_column(
        connection,
        "document",
        "forma_pago",
        "forma_pago TEXT NOT NULL DEFAULT ''",
    )?;
    ensure_column(
        connection,
        "document",
        "tiempo_entrega",
        "tiempo_entrega TEXT NOT NULL DEFAULT ''",
    )?;
    ensure_column(
        connection,
        "document",
        "imagen",
        "imagen TEXT NOT NULL DEFAULT ''",
    )?;

    seed_business(connection)?;
    Ok(())
}

/// Adds a nullable/defaulted column to an existing table when an older
/// database does not have it yet.
fn ensure_column(
    connection: &Connection,
    table: &str,
    column: &str,
    definition: &str,
) -> rusqlite::Result<()> {
    let already_exists = {
        let mut statement = connection.prepare(&format!("PRAGMA table_info({table})"))?;
        let columns = statement.query_map([], |row| row.get::<_, String>(1))?;
        let mut found = false;
        for name in columns {
            if name? == column {
                found = true;
            }
        }
        found
    };

    if !already_exists {
        connection.execute(&format!("ALTER TABLE {table} ADD COLUMN {definition}"), [])?;
    }

    Ok(())
}

/// Seeds a default business row (id = 1) once, so a fresh install has
/// something to edit. INSERT OR IGNORE keeps a user's data intact.
fn seed_business(connection: &Connection) -> rusqlite::Result<()> {
    connection.execute(
        "INSERT OR IGNORE INTO business
            (id, nombre, nit, telefono, direccion, banco, cuenta, nequi)
         VALUES (1, ?1, ?2, ?3, ?4, ?5, ?6, ?7)",
        params![
            "LC Gráficas",
            "1020394703-3",
            "300 811 3422",
            "diag. 67 # 31-150 int. 2317, Bello Ant.",
            "Bancolombia",
            "000-000000-00",
            "300 811 3422",
        ],
    )?;
    Ok(())
}
