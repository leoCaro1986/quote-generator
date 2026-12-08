use tauri::State;

use crate::business::Business;
use crate::client::{Client, ClientInput};
use crate::document::{Document, DocumentInput, DocumentSummary};
use crate::payment::{Payment, PaymentInput};
use crate::AppState;

#[tauri::command]
pub fn get_business(state: State<'_, AppState>) -> Result<Option<Business>, String> {
    let connection = state.db.lock().map_err(|error| error.to_string())?;
    crate::business::get(&connection).map_err(|error| error.to_string())
}

#[tauri::command]
pub fn save_business(state: State<'_, AppState>, business: Business) -> Result<Business, String> {
    let connection = state.db.lock().map_err(|error| error.to_string())?;
    crate::business::save(&connection, &business).map_err(|error| error.to_string())
}

#[tauri::command]
pub fn list_documents(
    state: State<'_, AppState>,
    tipo: Option<String>,
) -> Result<Vec<DocumentSummary>, String> {
    let connection = state.db.lock().map_err(|error| error.to_string())?;
    crate::document::list(&connection, tipo.as_deref()).map_err(|error| error.to_string())
}

#[tauri::command]
pub fn get_document(state: State<'_, AppState>, id: i64) -> Result<Option<Document>, String> {
    let connection = state.db.lock().map_err(|error| error.to_string())?;
    crate::document::get(&connection, id).map_err(|error| error.to_string())
}

#[tauri::command]
pub fn create_document(
    state: State<'_, AppState>,
    input: DocumentInput,
) -> Result<Document, String> {
    let connection = state.db.lock().map_err(|error| error.to_string())?;
    crate::document::create(&connection, &input).map_err(|error| error.to_string())
}

#[tauri::command]
pub fn update_document(
    state: State<'_, AppState>,
    id: i64,
    input: DocumentInput,
) -> Result<Document, String> {
    let connection = state.db.lock().map_err(|error| error.to_string())?;
    crate::document::update(&connection, id, &input).map_err(|error| error.to_string())
}

#[tauri::command]
pub fn delete_document(state: State<'_, AppState>, id: i64) -> Result<(), String> {
    let connection = state.db.lock().map_err(|error| error.to_string())?;
    crate::document::delete(&connection, id).map_err(|error| error.to_string())
}

#[tauri::command]
pub fn add_payment(
    state: State<'_, AppState>,
    id: i64,
    monto: i64,
    fecha: String,
    nota: String,
) -> Result<Document, String> {
    let connection = state.db.lock().map_err(|error| error.to_string())?;
    let input = PaymentInput { monto, fecha, nota };
    crate::payment::add(&connection, id, &input).map_err(|error| error.to_string())?;
    crate::document::get(&connection, id)
        .map_err(|error| error.to_string())?
        .ok_or_else(|| "Documento no encontrado".to_string())
}

#[tauri::command]
pub fn list_payments(state: State<'_, AppState>, id: i64) -> Result<Vec<Payment>, String> {
    let connection = state.db.lock().map_err(|error| error.to_string())?;
    crate::payment::list(&connection, id).map_err(|error| error.to_string())
}

#[tauri::command]
pub fn list_clients(state: State<'_, AppState>) -> Result<Vec<Client>, String> {
    let connection = state.db.lock().map_err(|error| error.to_string())?;
    crate::client::list(&connection).map_err(|error| error.to_string())
}

#[tauri::command]
pub fn create_client(state: State<'_, AppState>, input: ClientInput) -> Result<Client, String> {
    let connection = state.db.lock().map_err(|error| error.to_string())?;
    crate::client::create(&connection, &input).map_err(|error| error.to_string())
}

#[tauri::command]
pub fn update_client(
    state: State<'_, AppState>,
    id: i64,
    input: ClientInput,
) -> Result<Client, String> {
    let connection = state.db.lock().map_err(|error| error.to_string())?;
    crate::client::update(&connection, id, &input).map_err(|error| error.to_string())
}

#[tauri::command]
pub fn delete_client(state: State<'_, AppState>, id: i64) -> Result<(), String> {
    let connection = state.db.lock().map_err(|error| error.to_string())?;
    crate::client::delete(&connection, id).map_err(|error| error.to_string())
}

#[tauri::command]
pub fn ensure_client(state: State<'_, AppState>, input: ClientInput) -> Result<(), String> {
    let connection = state.db.lock().map_err(|error| error.to_string())?;
    crate::client::ensure(&connection, &input).map_err(|error| error.to_string())
}
