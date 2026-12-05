# Backend · Congreso Académico Estudiantil

API en Node.js con Express y Sequelize, sobre PostgreSQL. Sigue la estructura del proyecto de clase (`my-api`).

## Cómo correrlo

1. En pgAdmin, crea una base de datos vacía llamada `congreso_academico`.
2. Copia `.env.example` como `.env` y pon tu contraseña de PostgreSQL. El `.env` no se sube a GitHub.
3. En la terminal:

```bash
cd backend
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

1. **Modelo** · `src/models/revision.js`: las columnas, según `docs/contrato-datos.md`. Pon `tableName` para que Sequelize no invente el plural en inglés.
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