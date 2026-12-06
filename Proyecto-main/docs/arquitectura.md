# Arquitectura del proyecto

## Estructura

El frontend está en `frontend/`. El backend Express se desarrolla en un repositorio separado. Dentro del frontend:

```
frontend/src/
├── main.jsx                punto de entrada
├── App.jsx                 solo rutas
├── data/
│   └── seed.json           datos semilla (ver contrato-datos.md)
├── shared/                 módulo compartido: se hace una sola vez y lo usan todos
└── features/               una carpeta por entidad del negocio
    ├── publico/            inicio, portada, página 404
    ├── cuenta/             registro, inicio de sesión, mi cuenta, rutas por rol   (HU-1)
    ├── edicion/            ejes, tipos de trabajo, fechas, criterios              (HU-2)
    ├── trabajos/           envío y edición de trabajos                            (HU-3)
    ├── asignaciones/       asignación de revisores                                (HU-4)
    ├── revisiones/         bandeja, evaluación, consolidado y dictamen            (HU-5)
    └── programa/           sesiones y programa público                            (HU-6)
```

Las carpetas van por **entidad** (lo que maneja el sistema), no por número de historia.
Dentro de cada entidad los archivos van sueltos. Si una entidad pasa de unos 12 archivos,
recién ahí se le agregan subcarpetas (`components/`, `pages/`).

## Reglas

1. **Los servicios median el acceso a los datos.** Las pantallas piden los datos al servicio o al contexto.
   En HU-1, `shared/cuentaServicio.js` consume la API mediante `shared/api.js`. Solo se conserva en
   `sessionStorage` o `localStorage` el token y una copia de los datos del participante para mantener
   la sesión de interfaz; las contraseñas y cuentas se guardan en el backend.
2. **Una entidad no importa archivos de otra.** Solo puede importar de `shared/` y `data/`.
   Si dos entidades necesitan lo mismo, va a `shared/`.
3. **Componentes comunes en `shared/`:** encabezado, navegación, pie, formulario de evaluación por
   criterios, tarjetas de trabajo, etiquetas de estado y diálogos de confirmación.
4. **El CSS es global: cada clase lleva un prefijo propio.** En Vite todos los `.css` se aplican a
   todas las páginas, así que dos historias con una clase `.tarjeta` o `.modal-fondo` se pisan entre sí.
   Cada pantalla usa su prefijo (`bandeja-`, `consolidado-`, `decision-`…). Nadie define `body`, `*`,
   el encabezado ni el pie fuera de `shared/`.
5. **Tema común en `shared/tema.css`:** fuentes (incluidas en el proyecto), colores, escala de tamaños y
   espaciado como variables (`var(--color-primary)`, `var(--texto-xl)`, `var(--espacio-4)`), y las
   clases comunes `.boton-primario`, `.boton-secundario` e `.insignia` (`-exito`, `-aviso`, `-peligro`,
   `-neutra`). Se usan las variables en vez de escribir colores o tamaños sueltos.
6. **Nombres**
   - Carpetas técnicas en inglés (`features`, `shared`, `data`); dominio en español (`trabajos`, `Registro`).
   - Componentes: `PascalCase.jsx`, con su `.css` al lado y el mismo nombre.
   - Servicios y contextos: `camelCase` con sufijo (`revisionesServicio.js`, `revisionesContexto.js`).
   - El nombre dice qué hace (`MisTrabajos`, no `Historia3`).

## Integración HU-1 con el backend

El backend de HU-1 corre en un repositorio separado, normalmente en `http://localhost:3005`.
El frontend apunta a `http://localhost:3005` por defecto; `VITE_API_BASE_URL` permite
configurar otra dirección.

Las operaciones de cuenta consumidas por `shared/cuentaServicio.js` son:

```text
POST /usuarios/register
POST /usuarios/login
GET  /usuarios/me
PUT  /usuarios/me
PUT  /usuarios/me/password
POST /usuarios/password-recovery
POST /usuarios/password-recovery/reset
```

El token de sesión se envía como `Authorization: Bearer ...`. El cierre de sesión elimina el
token del almacenamiento del navegador. En desarrollo, el enlace de recuperación se imprime
en la terminal del backend; todavía no se envía correo. Los botones de acceso como comité y
revisor siguen siendo demostraciones locales para otras historias, no autenticación del servidor.

## Integración HU-6 con el backend

`features/programa/programaServicio.js` llama al API con `shared/api.js` (fetch + async/await).
`ProgramaProvider.jsx` carga en paralelo (`Promise.all`, dentro de `useEffect`) el programa, las
sesiones, los trabajos aceptados, los trabajos (para la lista de ejes) y los revisores, y guarda
todo en `useState`. Expone `cargando` y `error`; las pantallas muestran `EstadoCarga.jsx` mientras
tanto. Las operaciones del comité devuelven `{ ok, error }` y envían el token de la sesión.

```text
GET    /programa                PATCH /programa            (comité)
GET    /sesiones                POST  /sesiones            (comité)
GET    /sesiones/:id            PUT   /sesiones/:id        (comité)
GET    /trabajos/aceptados      DELETE /sesiones/:id       (comité)
GET    /trabajos                PUT   /sesiones/:id/trabajos (comité)
GET    /revisores
```

Las acciones del comité necesitan una cuenta real con rol `comite` (el botón «Entrar como comité»
es solo una sesión local sin token, y el API responde 401).

La estructura propuesta para el backend conserva las capas por entidad:

```
backend/src/
├── routes/         revisionesRoutes.js        URL → controlador
├── controllers/    revisionesController.js    recibe la petición y responde
├── services/       revisionesService.js       reglas de negocio
├── repositories/   revisionesRepository.js    único acceso a la base de datos
├── middlewares/    autenticación por rol, validación, errores
├── config/         conexión y variables de entorno (sin credenciales en el repo)
├── app.js
└── server.js
```

Cada entidad recorre el sistema con el mismo nombre:
`features/revisiones/revisionesServicio.js` → `GET /api/revisiones` → `revisionesController` →
`revisionesService` → `revisionesRepository` → tabla `revisiones`.
