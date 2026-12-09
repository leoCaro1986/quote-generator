# Cobros

App de escritorio **local-first** para administrar clientes y emitir **cotizaciones** y **cuentas de cobro** en PDF, con control de cartera (quién te debe). Pensada para trabajos por encargo (imprenta, avisos, carpintería, etc.): cotizás, ejecutás y cobrás, sin depender de la nube ni de servicios online.

> Para **persona natural en Colombia**: se emiten **cuentas de cobro** (no factura fiscal). Sin IVA ni retención; valor plano en COP.

## Capturas

![Lista de cuentas de cobro](docs/screenshots/lista.png)

![Cuenta de cobro](docs/screenshots/cuenta.png)

![Cotización](docs/screenshots/cotizacion.png)

## Funcionalidades

- **Clientes**: catálogo (crear / editar / eliminar). Al emitir un documento para un cliente nuevo, se guarda solo y sin duplicar.
- **Cotizaciones**: ítems, **imagen del producto** y **condiciones** (vigencia en días con fecha de vencimiento, forma de pago, tiempo de entrega).
- **Cuentas de cobro**: ítems, total y **datos de pago** (banco, Nequi, QR Bre-B).
- **Numeración automática** por tipo (cotización / cuenta), consecutivo que **reinicia cada año**. En el documento se muestra solo el número.
- **Convertir** una cotización en cuenta de cobro (copia editable).
- **Cartera**: pagos/abonos, saldo y estado calculado (**pendiente / parcial / pagada**).
- **Búsqueda y filtros** por número, cliente y estado.
- **Duplicar** documentos (para trabajos repetidos) y **eliminar**.
- **Datos de empresa + logo + QR de pago (Bre-B)** configurables por instalación.
- **PDF de alta fidelidad** guardado directo en la carpeta *Documentos*.

## Stack tecnológico

- **Tauri 2** (Rust) — app de escritorio sobre WebView2.
- **React 19** + **TypeScript** + **Vite**.
- **SQLite** con `rusqlite` (bundled) — datos locales en `%APPDATA%\com.leocv.cobros\cobros.db`.
- **Vitest** (tests de frontend) y `cargo test` (tests de backend).
- **PDF** con **Microsoft Edge** en modo headless (renderiza el HTML real de la hoja).
- Empaquetado: instalador **NSIS** para Windows.

## Requisitos

- **Desarrollo**: Node.js 20+, Rust (stable) y las Build Tools de MSVC (Visual Studio).
- **PDF**: Microsoft Edge instalado (viene con Windows 10/11).

## Desarrollo

```bash
npm install
npm run tauri dev
```

## Build (instalador de Windows)

```bash
npm run tauri build
```

Salida: `src-tauri/target/release/bundle/nsis/Cobros_0.1.0_x64-setup.exe`

> El instalador no está firmado; SmartScreen puede advertir: *Más información → Ejecutar de todas formas*.

## Datos y privacidad

- Todo es **local**. Sin cuenta, sin nube, sin telemetría.
- Base de datos: `%APPDATA%\com.leocv.cobros\cobros.db`.

## Estructura del proyecto

```text
src/                     UI en React
  features/document/     hoja, editor, lista, pagos
  features/client/       catálogo de clientes
  features/settings/     configuración de empresa y logo
  lib/                   API tipada, dinero, fechas, PDF
src-tauri/src/           Backend Rust
  db.rs                  esquema y migraciones SQLite
  business.rs            datos de empresa
  client.rs              clientes
  document.rs            documentos e ítems (numeración, saldo)
  payment.rs             pagos / abonos
  commands.rs            comandos Tauri (IPC)
docs/screenshots/        capturas para el README
```

## Licencia

Proyecto personal.
