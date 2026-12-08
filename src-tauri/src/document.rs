use rusqlite::{params, Connection, OptionalExtension};
use serde::{Deserialize, Serialize};

fn default_vigencia() -> i64 {
    30
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ItemInput {
    pub descripcion: String,
    pub cantidad: i64,
    pub valor_unitario: i64,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct DocumentInput {
    /// "cotizacion" | "cuenta"
    pub tipo: String,
    /// YYYY-MM-DD
    pub fecha: String,
    pub cliente_nombre: String,
    pub cliente_nit: String,
    pub cliente_telefono: String,
    pub cliente_direccion: String,
    pub notas: String,
    /// Kept for compatibility; the visible state is derived from payments.
    #[serde(default)]
    pub estado: String,
    /// Cotización: number of days the quote is valid (defaults to 30).
    #[serde(default = "default_vigencia")]
    pub vigencia_dias: i64,
    #[serde(default)]
    pub forma_pago: String,
    #[serde(default)]
    pub tiempo_entrega: String,
    /// Cotización: product image as a data URL (or "").
    #[serde(default)]
    pub imagen: String,
    pub items: Vec<ItemInput>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct DocumentItem {
    pub descripcion: String,
    pub cantidad: i64,
    pub valor_unitario: i64,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Document {
    pub id: i64,
    pub tipo: String,
    pub numero: i64,
    pub anio: i64,
    pub fecha: String,
    pub cliente_nombre: String,
    pub cliente_nit: String,
    pub cliente_telefono: String,
    pub cliente_direccion: String,
    pub notas: String,
    pub estado: String,
    pub vigencia_dias: i64,
    pub forma_pago: String,
    pub tiempo_entrega: String,
    pub imagen: String,
    pub items: Vec<DocumentItem>,
    pub total: i64,
    pub pagado: i64,
    pub saldo: i64,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct DocumentSummary {
    pub id: i64,
    pub tipo: String,
    pub numero: i64,
    pub anio: i64,
    pub fecha: String,
    pub cliente_nombre: String,
    pub estado: String,
    pub total: i64,
    pub pagado: i64,
    pub saldo: i64,
}

/// The visible state is derived from how much has been paid.
fn derive_estado(total: i64, pagado: i64) -> String {
    if pagado <= 0 {
        "pendiente".into()
    } else if pagado < total {
        "parcial".into()
    } else {
        "pagada".into()
    }
}

fn year_of(fecha: &str) -> rusqlite::Result<i64> {
    fecha
        .get(0..4)
        .and_then(|year| year.parse::<i64>().ok())
        .ok_or(rusqlite::Error::InvalidQuery)
}

fn next_numero(connection: &Connection, tipo: &str, anio: i64) -> rusqlite::Result<i64> {
    let max: i64 = connection.query_row(
        "SELECT COALESCE(MAX(numero), 0) FROM document WHERE tipo = ?1 AND anio = ?2",
        params![tipo, anio],
        |row| row.get(0),
    )?;
    Ok(max + 1)
}

fn insert_items(
    connection: &Connection,
    document_id: i64,
    items: &[ItemInput],
) -> rusqlite::Result<()> {
    for (position, item) in items.iter().enumerate() {
        connection.execute(
            "INSERT INTO document_item
                (document_id, posicion, descripcion, cantidad, valor_unitario)
             VALUES (?1, ?2, ?3, ?4, ?5)",
            params![
                document_id,
                position as i64,
                item.descripcion,
                item.cantidad,
                item.valor_unitario,
            ],
        )?;
    }
    Ok(())
}

fn load_items(connection: &Connection, document_id: i64) -> rusqlite::Result<Vec<DocumentItem>> {
    let mut statement = connection.prepare(
        "SELECT descripcion, cantidad, valor_unitario
         FROM document_item WHERE document_id = ?1 ORDER BY posicion, id",
    )?;
    let rows = statement.query_map([document_id], |row| {
        Ok(DocumentItem {
            descripcion: row.get(0)?,
            cantidad: row.get(1)?,
            valor_unitario: row.get(2)?,
        })
    })?;
    rows.collect()
}

pub fn create(connection: &Connection, input: &DocumentInput) -> rusqlite::Result<Document> {
    let anio = year_of(&input.fecha)?;
    let transaction = connection.unchecked_transaction()?;

    let numero = next_numero(&transaction, &input.tipo, anio)?;
    transaction.execute(
        "INSERT INTO document
            (tipo, numero, anio, fecha, cliente_nombre, cliente_nit,
             cliente_telefono, cliente_direccion, notas, estado,
             vigencia_dias, forma_pago, tiempo_entrega, imagen)
         VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, 'pendiente',
             ?10, ?11, ?12, ?13)",
        params![
            input.tipo,
            numero,
            anio,
            input.fecha,
            input.cliente_nombre,
            input.cliente_nit,
            input.cliente_telefono,
            input.cliente_direccion,
            input.notas,
            input.vigencia_dias,
            input.forma_pago,
            input.tiempo_entrega,
            input.imagen,
        ],
    )?;

    let id = transaction.last_insert_rowid();
    insert_items(&transaction, id, &input.items)?;
    transaction.commit()?;

    get(connection, id)?.ok_or(rusqlite::Error::QueryReturnedNoRows)
}

pub fn update(
    connection: &Connection,
    id: i64,
    input: &DocumentInput,
) -> rusqlite::Result<Document> {
    let transaction = connection.unchecked_transaction()?;

    transaction.execute(
        "UPDATE document SET
            fecha = ?1, cliente_nombre = ?2, cliente_nit = ?3,
            cliente_telefono = ?4, cliente_direccion = ?5, notas = ?6,
            vigencia_dias = ?7, forma_pago = ?8, tiempo_entrega = ?9, imagen = ?10
         WHERE id = ?11",
        params![
            input.fecha,
            input.cliente_nombre,
            input.cliente_nit,
            input.cliente_telefono,
            input.cliente_direccion,
            input.notas,
            input.vigencia_dias,
            input.forma_pago,
            input.tiempo_entrega,
            input.imagen,
            id,
        ],
    )?;

    transaction.execute("DELETE FROM document_item WHERE document_id = ?1", [id])?;
    insert_items(&transaction, id, &input.items)?;

    // Refresh the stored state from the new total and the existing payments.
    let total: i64 = input
        .items
        .iter()
        .map(|item| item.cantidad * item.valor_unitario)
        .sum();
    let pagado = crate::payment::total_paid(&transaction, id)?;
    transaction.execute(
        "UPDATE document SET estado = ?1 WHERE id = ?2",
        params![derive_estado(total, pagado), id],
    )?;
    transaction.commit()?;

    get(connection, id)?.ok_or(rusqlite::Error::QueryReturnedNoRows)
}

pub fn get(connection: &Connection, id: i64) -> rusqlite::Result<Option<Document>> {
    let mut statement = connection.prepare(
        "SELECT id, tipo, numero, anio, fecha, cliente_nombre, cliente_nit,
                cliente_telefono, cliente_direccion, notas, estado,
                vigencia_dias, forma_pago, tiempo_entrega, imagen
         FROM document WHERE id = ?1",
    )?;

    let document = statement
        .query_row([id], |row| {
            Ok(Document {
                id: row.get(0)?,
                tipo: row.get(1)?,
                numero: row.get(2)?,
                anio: row.get(3)?,
                fecha: row.get(4)?,
                cliente_nombre: row.get(5)?,
                cliente_nit: row.get(6)?,
                cliente_telefono: row.get(7)?,
                cliente_direccion: row.get(8)?,
                notas: row.get(9)?,
                estado: row.get(10)?,
                vigencia_dias: row.get(11)?,
                forma_pago: row.get(12)?,
                tiempo_entrega: row.get(13)?,
                imagen: row.get(14)?,
                items: Vec::new(),
                total: 0,
                pagado: 0,
                saldo: 0,
            })
        })
        .optional()?;
    drop(statement);

    match document {
        Some(mut found) => {
            found.items = load_items(connection, id)?;
            found.total = found
                .items
                .iter()
                .map(|item| item.cantidad * item.valor_unitario)
                .sum();
            found.pagado = crate::payment::total_paid(connection, id)?;
            found.saldo = (found.total - found.pagado).max(0);
            found.estado = derive_estado(found.total, found.pagado);
            Ok(Some(found))
        }
        None => Ok(None),
    }
}

fn summary_from_row(row: &rusqlite::Row<'_>) -> rusqlite::Result<DocumentSummary> {
    let total: i64 = row.get(7)?;
    let pagado: i64 = row.get(8)?;
    Ok(DocumentSummary {
        id: row.get(0)?,
        tipo: row.get(1)?,
        numero: row.get(2)?,
        anio: row.get(3)?,
        fecha: row.get(4)?,
        cliente_nombre: row.get(5)?,
        estado: derive_estado(total, pagado),
        total,
        pagado,
        saldo: (total - pagado).max(0),
    })
}

const LIST_BASE: &str = "SELECT d.id, d.tipo, d.numero, d.anio, d.fecha, d.cliente_nombre, d.estado,
        COALESCE((SELECT SUM(cantidad * valor_unitario) FROM document_item WHERE document_id = d.id), 0),
        COALESCE((SELECT SUM(monto) FROM payment WHERE document_id = d.id), 0)
     FROM document d";

pub fn list(connection: &Connection, tipo: Option<&str>) -> rusqlite::Result<Vec<DocumentSummary>> {
    match tipo {
        Some(filter) => {
            let mut statement = connection.prepare(&format!(
                "{LIST_BASE} WHERE d.tipo = ?1 ORDER BY d.fecha DESC, d.id DESC"
            ))?;
            let rows = statement.query_map([filter], summary_from_row)?;
            rows.collect()
        }
        None => {
            let mut statement =
                connection.prepare(&format!("{LIST_BASE} ORDER BY d.fecha DESC, d.id DESC"))?;
            let rows = statement.query_map([], summary_from_row)?;
            rows.collect()
        }
    }
}

pub fn delete(connection: &Connection, id: i64) -> rusqlite::Result<()> {
    connection.execute("DELETE FROM document WHERE id = ?1", [id])?;
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::db;
    use crate::payment::{self, PaymentInput};

    fn sample(tipo: &str, fecha: &str) -> DocumentInput {
        DocumentInput {
            tipo: tipo.into(),
            fecha: fecha.into(),
            cliente_nombre: "Cliente de prueba".into(),
            cliente_nit: "".into(),
            cliente_telefono: "".into(),
            cliente_direccion: "".into(),
            notas: "".into(),
            estado: "pendiente".into(),
            vigencia_dias: 30,
            forma_pago: "".into(),
            tiempo_entrega: "".into(),
            imagen: "".into(),
            items: vec![ItemInput {
                descripcion: "Item".into(),
                cantidad: 2,
                valor_unitario: 1000,
            }],
        }
    }

    fn pay(connection: &Connection, id: i64, monto: i64) {
        payment::add(
            connection,
            id,
            &PaymentInput {
                monto,
                fecha: "2025-03-18".into(),
                nota: "".into(),
            },
        )
        .expect("payment");
    }

    #[test]
    fn numbers_consecutively_per_type_and_year() {
        let connection = db::open_in_memory().expect("db");
        let a = create(&connection, &sample("cuenta", "2025-03-17")).expect("a");
        let b = create(&connection, &sample("cuenta", "2025-04-01")).expect("b");
        let cot = create(&connection, &sample("cotizacion", "2025-04-02")).expect("cot");
        let next_year = create(&connection, &sample("cuenta", "2026-01-05")).expect("next");

        assert_eq!(a.numero, 1);
        assert_eq!(b.numero, 2);
        assert_eq!(cot.numero, 1, "cotizaciones tienen su propia serie");
        assert_eq!(next_year.numero, 1, "reinicia cada año");
    }

    #[test]
    fn computes_total_and_reads_items() {
        let connection = db::open_in_memory().expect("db");
        let created = create(&connection, &sample("cuenta", "2025-03-17")).expect("create");
        assert_eq!(created.total, 2000);
        assert_eq!(created.saldo, 2000);
        assert_eq!(created.estado, "pendiente");

        let found = get(&connection, created.id).expect("get").expect("present");
        assert_eq!(found.items.len(), 1);
    }

    #[test]
    fn derivates_estado_from_payments() {
        let connection = db::open_in_memory().expect("db");
        let created = create(&connection, &sample("cuenta", "2025-03-17")).expect("create");

        pay(&connection, created.id, 800);
        let partial = get(&connection, created.id).expect("get").expect("present");
        assert_eq!(partial.pagado, 800);
        assert_eq!(partial.saldo, 1200);
        assert_eq!(partial.estado, "parcial");

        pay(&connection, created.id, 1200);
        let paid = get(&connection, created.id).expect("get").expect("present");
        assert_eq!(paid.pagado, 2000);
        assert_eq!(paid.saldo, 0);
        assert_eq!(paid.estado, "pagada");
    }

    #[test]
    fn stores_cotizacion_fields() {
        let connection = db::open_in_memory().expect("db");
        let mut input = sample("cotizacion", "2025-03-17");
        input.vigencia_dias = 15;
        input.forma_pago = "50% anticipo".into();
        input.tiempo_entrega = "10 días".into();
        input.imagen = "data:image/png;base64,AAAA".into();

        let created = create(&connection, &input).expect("create");
        assert_eq!(created.tipo, "cotizacion");
        assert_eq!(created.vigencia_dias, 15);
        assert_eq!(created.forma_pago, "50% anticipo");

        let found = get(&connection, created.id).expect("get").expect("present");
        assert_eq!(found.tiempo_entrega, "10 días");
        assert_eq!(found.imagen, "data:image/png;base64,AAAA");
    }

    #[test]
    fn update_replaces_items_and_keeps_numero() {
        let connection = db::open_in_memory().expect("db");
        let created = create(&connection, &sample("cuenta", "2025-03-17")).expect("create");

        let mut changed = sample("cuenta", "2025-03-17");
        changed.items = vec![
            ItemInput {
                descripcion: "A".into(),
                cantidad: 1,
                valor_unitario: 500,
            },
            ItemInput {
                descripcion: "B".into(),
                cantidad: 2,
                valor_unitario: 300,
            },
        ];
        let updated = update(&connection, created.id, &changed).expect("update");

        assert_eq!(updated.items.len(), 2);
        assert_eq!(updated.total, 1100);
        assert_eq!(updated.numero, created.numero);
    }

    #[test]
    fn list_filters_by_type_and_includes_total() {
        let connection = db::open_in_memory().expect("db");
        create(&connection, &sample("cuenta", "2025-03-17")).expect("cuenta");
        create(&connection, &sample("cotizacion", "2025-03-18")).expect("cotizacion");

        let cuentas = list(&connection, Some("cuenta")).expect("list");
        assert_eq!(cuentas.len(), 1);
        assert_eq!(cuentas[0].total, 2000);
        assert_eq!(cuentas[0].saldo, 2000);
    }
}
