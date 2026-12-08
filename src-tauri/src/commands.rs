use tauri::{AppHandle, Manager, State};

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

/// Renders standalone HTML to a PDF file using the installed Microsoft Edge
/// (headless). Saves it in the user's Documents folder and returns the path.
#[tauri::command]
pub fn save_pdf(app: AppHandle, html: String, name: String) -> Result<String, String> {
    let stamp = std::time::SystemTime::now()
        .duration_since(std::time::UNIX_EPOCH)
        .map(|d| d.as_millis())
        .unwrap_or(0);
    let html_path = std::env::temp_dir().join(format!("cobros_{stamp}.html"));
    std::fs::write(&html_path, html).map_err(|e| e.to_string())?;

    let dir = app.path().document_dir().map_err(|e| e.to_string())?;
    let _ = std::fs::create_dir_all(&dir);
    let mut target = dir.join(format!("{name}.pdf"));
    let mut counter = 2;
    while target.exists() {
        target = dir.join(format!("{name}-{counter}.pdf"));
        counter += 1;
    }

    let candidates = [
        r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe",
        r"C:\Program Files\Microsoft\Edge\Application\msedge.exe",
    ];
    let edge = candidates
        .iter()
        .find(|path| std::path::Path::new(path).exists())
        .ok_or_else(|| "No se encontró Microsoft Edge para generar el PDF.".to_string())?;

    let file_uri = format!(
        "file:///{}",
        html_path.display().to_string().replace('\\', "/")
    );
    let args = vec![
        "--headless=new".to_string(),
        "--disable-gpu".to_string(),
        "--no-margins".to_string(),
        "--no-pdf-header-footer".to_string(),
        format!("--print-to-pdf={}", target.display()),
        file_uri,
    ];
    let status = std::process::Command::new(edge)
        .args(&args)
        .status()
        .map_err(|e| e.to_string())?;

    let _ = std::fs::remove_file(&html_path);

    if !target.exists() {
        return Err(format!("No se generó el PDF (código de Edge: {status})."));
    }
    Ok(target.display().to_string())
}
