use rusqlite::{params, Connection, OptionalExtension};
use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
pub struct Business {
    pub nombre: String,
    pub nit: String,
    pub telefono: String,
    pub direccion: String,
    pub banco: String,
    pub cuenta: String,
    pub nequi: String,
    /// Data URL of the company logo (e.g. "data:image/png;base64,...") or "".
    pub logo: String,
    /// Data URL of the payment QR (Bre-B) or "".
    pub qr: String,
}

pub fn get(connection: &Connection) -> rusqlite::Result<Option<Business>> {
    connection
        .query_row(
            "SELECT nombre, nit, telefono, direccion, banco, cuenta, nequi, logo, qr
             FROM business WHERE id = 1",
            [],
            |row| {
                Ok(Business {
                    nombre: row.get(0)?,
                    nit: row.get(1)?,
                    telefono: row.get(2)?,
                    direccion: row.get(3)?,
                    banco: row.get(4)?,
                    cuenta: row.get(5)?,
                    nequi: row.get(6)?,
                    logo: row.get(7)?,
                    qr: row.get(8)?,
                })
            },
        )
        .optional()
}

pub fn save(connection: &Connection, business: &Business) -> rusqlite::Result<Business> {
    connection.execute(
        "INSERT INTO business
            (id, nombre, nit, telefono, direccion, banco, cuenta, nequi, logo, qr, updated_at)
         VALUES (1, ?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, datetime('now'))
         ON CONFLICT(id) DO UPDATE SET
            nombre = excluded.nombre,
            nit = excluded.nit,
            telefono = excluded.telefono,
            direccion = excluded.direccion,
            banco = excluded.banco,
            cuenta = excluded.cuenta,
            nequi = excluded.nequi,
            logo = excluded.logo,
            qr = excluded.qr,
            updated_at = datetime('now')",
        params![
            business.nombre,
            business.nit,
            business.telefono,
            business.direccion,
            business.banco,
            business.cuenta,
            business.nequi,
            business.logo,
            business.qr,
        ],
    )?;
    Ok(business.clone())
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::db;

    #[test]
    fn seeds_a_default_business() {
        let connection = db::open_in_memory().expect("in-memory database");
        let business = get(&connection).expect("query").expect("seeded");
        assert_eq!(business.nombre, "LC Gráficas");
        assert_eq!(business.nit, "1020394703-3");
        assert_eq!(business.logo, "");
        assert_eq!(business.qr, "");
    }

    #[test]
    fn saves_and_reads_business() {
        let connection = db::open_in_memory().expect("in-memory database");
        let mut business = get(&connection).expect("query").expect("seeded");
        business.nombre = "Avisos del Norte".into();
        business.nequi = "300 000 0000".into();
        business.logo = "data:image/png;base64,AAAA".into();
        business.qr = "data:image/png;base64,BBBB".into();
        save(&connection, &business).expect("save");

        let reloaded = get(&connection).expect("query").expect("present");
        assert_eq!(reloaded.nombre, "Avisos del Norte");
        assert_eq!(reloaded.nequi, "300 000 0000");
        assert_eq!(reloaded.logo, "data:image/png;base64,AAAA");
        assert_eq!(reloaded.qr, "data:image/png;base64,BBBB");
    }
}
