# SAFEPARK
Control de acceso vehicular RFID · UTVM Tezontepec.

## Estructura (MVC en el frontend)
Backend (sin cambios de lógica): `server.js`, `src/` (config, db, routes, middleware, services, lib), `database/schema.sql`.

Frontend (`public/`), scripts clásicos sin bundler, todo cuelga de `window.SP`:
- `js/config/` constantes y menús · `js/core/` ciclo de vida de la pantalla · `js/utils/` formato y formularios.
- `js/models/` **Modelos**: datos y llamadas a la API (ApiClient, Session, Auth, Account, Parking, Users, History, Rfid). No tocan el DOM.
- `js/views/` **Vistas**: una por pantalla; reciben datos y devuelven HTML. Sin eventos ni llamadas a la API.
- `js/controllers/` **Controladores**: dibujan la vista, enlazan eventos y coordinan modelos y vistas (Router, Auth, Shell, Dashboard, Users, History, Rfid, StudentHome, Config, Photo, LiveEvents).
- `js/components/` piezas reutilizables: Sidebar, Table/Pager/Badge, Avatar, Modal, Toast, MovementPopup, Fields, AuthLayout.
- `css/` estilos por responsabilidad (base, auth, forms, layout, components, responsive, branding, avatars, popup).
- `assets/` recursos institucionales · `index.html` define el orden de carga (config → utils → models → components → views → controllers → main).

Flujo: Router → Controlador → Modelo (API) → Vista (HTML) → Controlador enlaza eventos. Para agregar una pantalla: modelo (si necesita datos), vista, controlador, y registrarla en `Router.js`, `constants.js` (menú) e `index.html`.

## Uso
`npm install` → copiar `.env.example` a `.env` → `npm start`.
La cámara del navegador requiere HTTPS o `localhost`.

## Probar la ventana de entrada/salida sin hardware
Asigna una tarjeta a un estudiante, deja abierto el panel de administrador y ejecuta:
`curl -X POST http://localhost:3000/api/device/scan -H "x-api-key: TU_CLAVE" -H "Content-Type: application/json" -d '{"uid":"A1B2C3D4"}'`
