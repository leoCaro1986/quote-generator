use rusqlite::{params, Connection, OptionalExtension};
use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Client {
    pub id: i64,
    pub nombre: String,
    pub nit: String,
    pub telefono: String,
    pub direccion: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ClientInput {
    pub nombre: String,
    pub nit: String,
    pub telefono: String,
    pub direccion: String,
}

pub fn list(connection: &Connection) -> rusqlite::Result<Vec<Client>> {
    let mut statement = connection.prepare(
        "SELECT id, nombre, nit, telefono, direccion FROM client ORDER BY nombre COLLATE NOCASE, id",
    )?;
    let rows = statement.query_map([], |row| {
        Ok(Client {
            id: row.get(0)?,
            nombre: row.get(1)?,
            nit: row.get(2)?,
            telefono: row.get(3)?,
            direccion: row.get(4)?,
        })
    })?;
    rows.collect()
}

pub fn get(connection: &Connection, id: i64) -> rusqlite::Result<Option<Client>> {
    connection
        .query_row(
            "SELECT id, nombre, nit, telefono, direccion FROM client WHERE id = ?1",
            [id],
            |row| {
                Ok(Client {
                    id: row.get(0)?,
                    nombre: row.get(1)?,
                    nit: row.get(2)?,
                    telefono: row.get(3)?,
                    direccion: row.get(4)?,
                })
            },
        )
        .optional()
}

pub fn create(connection: &Connection, input: &ClientInput) -> rusqlite::Result<Client> {
    connection.execute(
        "INSERT INTO client (nombre, nit, telefono, direccion) VALUES (?1, ?2, ?3, ?4)",
        params![input.nombre, input.nit, input.telefono, input.direccion],
    )?;
    let id = connection.last_insert_rowid();
    get(connection, id)?.ok_or(rusqlite::Error::QueryReturnedNoRows)
}

pub fn update(connection: &Connection, id: i64, input: &ClientInput) -> rusqlite::Result<Client> {
    connection.execute(
        "UPDATE client SET nombre = ?1, nit = ?2, telefono = ?3, direccion = ?4 WHERE id = ?5",
        params![input.nombre, input.nit, input.telefono, input.direccion, id],
    )?;
    get(connection, id)?.ok_or(rusqlite::Error::QueryReturnedNoRows)
}

pub fn delete(connection: &Connection, id: i64) -> rusqlite::Result<()> {
    connection.execute("DELETE FROM client WHERE id = ?1", [id])?;
    Ok(())
}

/// Adds a client only if one with the same NIT (or, when NIT is empty, the
/// same name, case-insensitive) does not already exist.
pub fn ensure(connection: &Connection, input: &ClientInput) -> rusqlite::Result<()> {
    let nit = input.nit.trim();
    let exists: bool = if !nit.is_empty() {
        connection.query_row(
            "SELECT EXISTS(SELECT 1 FROM client WHERE trim(nit) = ?1)",
            [nit],
            |row| row.get(0),
        )?
    } else {
        connection.query_row(
            "SELECT EXISTS(SELECT 1 FROM client WHERE nombre = ?1 COLLATE NOCASE)",
            [input.nombre.trim()],
            |row| row.get(0),
        )?
    };

    if !exists {
        connection.execute(
            "INSERT INTO client (nombre, nit, telefono, direccion) VALUES (?1, ?2, ?3, ?4)",
            params![
                input.nombre.trim(),
                input.nit.trim(),
                input.telefono.trim(),
                input.direccion.trim(),
            ],
        )?;
    }
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::db;

    fn sample(nombre: &str) -> ClientInput {
        ClientInput {
            nombre: nombre.into(),
            nit: "901.482.738".into(),
            telefono: "324 477 6507".into(),
            direccion: "Diagonal 67 #31-150".into(),
        }
    }

    #[test]
    fn creates_lists_and_updates() {
        let connection = db::open_in_memory().expect("db");
        let created = create(&connection, &sample("Cerro Claro")).expect("create");
        assert_eq!(created.nombre, "Cerro Claro");

        let mut changed = sample("Cerro Claro P.H.");
        changed.telefono = "300 000 0000".into();
        let updated = update(&connection, created.id, &changed).expect("update");
        assert_eq!(updated.nombre, "Cerro Claro P.H.");
        assert_eq!(updated.telefono, "300 000 0000");

        let all = list(&connection).expect("list");
        assert_eq!(all.len(), 1);
    }

    #[test]
    fn deletes_a_client() {
        let connection = db::open_in_memory().expect("db");
        let created = create(&connection, &sample("Cliente")).expect("create");
        delete(&connection, created.id).expect("delete");
        assert!(get(&connection, created.id).expect("get").is_none());
    }

    #[test]
    fn ensures_without_duplicates() {
        let connection = db::open_in_memory().expect("db");
        let input = sample("Cerro Claro");
        ensure(&connection, &input).expect("ensure 1");
        ensure(&connection, &input).expect("ensure 2");
        assert_eq!(list(&connection).expect("list").len(), 1, "dedup por NIT");

        let mut by_name = sample("Otro Cliente");
        by_name.nit = "".into();
        ensure(&connection, &by_name).expect("ensure 3");
        ensure(&connection, &by_name).expect("ensure 4");
        assert_eq!(
            list(&connection).expect("list").len(),
            2,
            "dedup por nombre cuando no hay NIT"
        );
    }
}
