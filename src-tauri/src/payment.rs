use rusqlite::{params, Connection};
use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Payment {
    pub id: i64,
    pub document_id: i64,
    pub monto: i64,
    pub fecha: String,
    pub nota: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct PaymentInput {
    pub monto: i64,
    pub fecha: String,
    pub nota: String,
}

pub fn add(
    connection: &Connection,
    document_id: i64,
    input: &PaymentInput,
) -> rusqlite::Result<()> {
    connection.execute(
        "INSERT INTO payment (document_id, monto, fecha, nota) VALUES (?1, ?2, ?3, ?4)",
        params![document_id, input.monto, input.fecha, input.nota],
    )?;
    Ok(())
}

pub fn list(connection: &Connection, document_id: i64) -> rusqlite::Result<Vec<Payment>> {
    let mut statement = connection.prepare(
        "SELECT id, document_id, monto, fecha, nota
         FROM payment WHERE document_id = ?1 ORDER BY fecha, id",
    )?;
    let rows = statement.query_map([document_id], |row| {
        Ok(Payment {
            id: row.get(0)?,
            document_id: row.get(1)?,
            monto: row.get(2)?,
            fecha: row.get(3)?,
            nota: row.get(4)?,
        })
    })?;
    rows.collect()
}

pub fn total_paid(connection: &Connection, document_id: i64) -> rusqlite::Result<i64> {
    connection.query_row(
        "SELECT COALESCE(SUM(monto), 0) FROM payment WHERE document_id = ?1",
        [document_id],
        |row| row.get(0),
    )
}
