# Backend · Congreso Académico Estudiantil

API en Node.js con Express y Sequelize, sobre PostgreSQL. Sigue la estructura del proyecto de clase (`my-api`).

## Cómo correrlo

1. En pgAdmin, crea una base de datos vacía llamada `congreso_academico`.
2. Copia `.env.example` como `.env`, pon tu contraseña de PostgreSQL y un `JWT_SECRET`. El `.env` no se sube a GitHub.
3. En la terminal:

```bash
# en la carpeta del repositorio
npm install
npm run dev
```

Debe salir `Aplicación corriendo en el puerto 3005`, y en `http://localhost:3005/` debe verse `{"message":"OK"}`.

| Comando | Qué hace |
| --- | --- |
| `npm run dev` | Prende la API y la reinicia sola al guardar un archivo. Crea las tablas que falten. |
| `npm start` | Prende la API sin reiniciarse sola. |
| `npm run init` | Borra todas las tablas y las crea de nuevo. **Se pierden los datos.** |

## Cómo agregar tu entidad

Los mismos pasos de la práctica de clase. El ejemplo usa `revisiones`; cambia el nombre por el de tu entidad.

1. **Modelo** · `src/models/revision.js`: las columnas, según `docs/contrato-datos.md` (repositorio del frontend). Pon `tableName` para que Sequelize no invente el plural en inglés.
2. **Repositorio** · `src/repositories/revisiones.repository.js`: `new RepositoryBase(Revision)`.
3. **Servicio** (si tu historia tiene reglas) · `src/services/revisiones.service.js`: las validaciones y reglas de negocio.
4. **Controlador** · `src/controllers/revisiones.controller.js`: lee `req.params` y `req.body` y responde con el código HTTP correcto.
5. **Rutas** · `src/routes/revisiones.routes.js`: cada URL con su función del controlador.
6. **`app.js`**: `app.use('/revisiones', revisionesRouter)`.
7. **Pruebas** · `src/tests/revisiones.http`: una petición por ruta, incluidos los casos de error.

## Reglas

- El controlador no toca la base de datos: eso lo hace el repositorio.
- Nadie escribe sobre las tablas de otro. Si necesitas datos de otra historia, los lees.
- Nada de contraseñas en el código: van en `.env`.
- Códigos HTTP: `200` consulta o actualización correcta, `201` creado, `400` datos inválidos, `401` sin sesión, `403` sin permiso, `404` no existe, `500` error del servidor.

## HU-1 · Cuenta y acceso

| Método y ruta | Sesión | Función |
| --- | --- | --- |
| `POST /usuarios/register` | No | Crear cuenta (correo `@aloe.ulima.edu.pe`) |
| `POST /usuarios/login` | No | Devuelve usuario y token |
| `GET /usuarios/me` · `PUT /usuarios/me` | Sí | Ver y editar perfil |
| `PUT /usuarios/me/password` | Sí | Cambiar contraseña |
| `POST /usuarios/password-recovery` | No | Genera el enlace de recuperación |
| `POST /usuarios/password-recovery/reset` | No | Cambia la contraseña con el token |

Pruebas en `src/tests/usuarios.http`.

## Despliegue en Vercel con Neon

1. **Base de datos:** Storage → Create Database → Neon, plan Free. Copia `DATABASE_URL`.
2. **API:** Add New → Project → este repositorio (Backend-Proeycto). Root Directory: `./`. Variables:

   | Variable | Valor |
   | --- | --- |
   | `DATABASE_URL` | la cadena de Neon |
   | `JWT_SECRET` | texto largo y aleatorio |
   | `FRONTEND_URL` | URL del front (agrégala después del paso 3 y vuelve a desplegar) |
   | `MOSTRAR_ENLACE_RECUPERACION` | opcional, `true` solo para demostrar la recuperación |

3. **Front:** otro Project con el repositorio del frontend. **Root Directory: `frontend`**. Variable
   `VITE_API_BASE_URL` = URL del API. Vite la lee al construir: si la cambias, vuelve a desplegar.

Las tablas se crean con la primera petición al API (abre su URL una vez). `sync()` crea las
tablas que faltan, pero no modifica columnas de tablas existentes.

## HU-4 · Asignación de revisiones

Todas las rutas piden sesión de una cuenta **comité**.

| Ruta | Función |
| --- | --- |
| `GET /asignaciones` | Lista las asignaciones |
| `GET /asignaciones/historial` | Historial de cambios |
| `POST /asignaciones` | Asigna revisores a uno o varios trabajos |
| `PUT /asignaciones/:id/reasignar` | Cambia de revisor |
| `DELETE /asignaciones/:id` | Retira al revisor, con motivo |

La primera vez se cargan las asignaciones de `src/data/datos-iniciales.json`.

### Crear una cuenta de comité

El registro público no permite ese rol. Registre una cuenta normal y ejecute en el SQL Editor
de Neon (o en pgAdmin), con su correo:

```sql
UPDATE usuarios SET rol_participacion = 'comite' WHERE email = 'correo@aloe.ulima.edu.pe';
```

Después cierre sesión y vuelva a entrar.
