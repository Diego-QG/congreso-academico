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

El backend de HU-1 corre en un repositorio separado, normalmente en `http://localhost:3000`.
El frontend apunta a `http://localhost:3000/api` por defecto; `VITE_API_BASE_URL` permite
configurar otra dirección.

Las operaciones de cuenta consumidas por `shared/cuentaServicio.js` son:

```text
POST /api/usuarios/register
POST /api/usuarios/login
GET  /api/usuarios/me
PUT  /api/usuarios/me
PUT  /api/usuarios/me/password
POST /api/usuarios/password-recovery
POST /api/usuarios/password-recovery/reset
```

El token de sesión se envía como `Authorization: Bearer ...`. El cierre de sesión elimina el
token del almacenamiento del navegador. En desarrollo, el enlace de recuperación se imprime
en la terminal del backend; todavía no se envía correo. Los botones de acceso como comité y
revisor siguen siendo demostraciones locales para otras historias, no autenticación del servidor.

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
