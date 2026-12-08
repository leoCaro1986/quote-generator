mod business;
mod client;
mod commands;
mod db;
mod document;
mod payment;

use std::sync::Mutex;

use rusqlite::Connection;
use tauri::Manager;

pub struct AppState {
    pub db: Mutex<Connection>,
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .setup(|app| {
            let data_dir = app.path().app_data_dir()?;
            std::fs::create_dir_all(&data_dir)?;
            let connection = db::open(data_dir.join("cobros.db"))?;
            app.manage(AppState {
                db: Mutex::new(connection),
            });
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            commands::get_business,
            commands::save_business,
            commands::list_documents,
            commands::get_document,
            commands::create_document,
            commands::update_document,
            commands::delete_document,
            commands::add_payment,
            commands::list_payments,
            commands::list_clients,
            commands::create_client,
            commands::update_client,
            commands::delete_client,
            commands::ensure_client,
            commands::save_pdf,
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
