# Congreso Académico Estudiantil

Proyecto de Programación Web 2026-2 · Universidad de Lima · Tema 6

## Cómo correrlo

El proyecto tiene dos partes:

- `frontend/`: la aplicación en React (Vite).
- `backend/`: los servicios web en Express, en un repositorio separado.

Para usar las funciones de cuenta, ejecuta ambos proyectos en terminales separadas. Primero inicia el backend desde la carpeta de su repositorio:

```bash
npm run dev
```

Debe quedar disponible en `http://localhost:3005`. Después inicia el frontend:

```bash
cd frontend
npm install
npm run dev
```

La URL de la API predeterminada es `http://localhost:3005`; puede cambiarse con `VITE_API_BASE_URL`
(ver `frontend/.env.example`). En Vercel, esa variable se configura en el proyecto del frontend.

Usan el backend la HU-1 (cuenta) y la HU-6 (programa: sesiones, asignación de trabajos,
publicación, programa público y «Mi presentación»). Las demás historias todavía pueden usar
datos de demostración del frontend.

En desarrollo, el enlace para recuperar la contraseña aparece en la terminal del backend; no se envía un correo real. Los botones «Entrar como comité» y «Entrar como revisor» son accesos locales de demostración para otras historias, no cuentas reales ni accesos de producción.

## Historias

| Historia | Responsable | Carpeta |
| --- | --- | --- |
| HU-1 · Cuenta y acceso | Hugo | `frontend/src/features/cuenta` |
| HU-2 · Configuración de la edición | Josué | `frontend/src/features/edicion` |
| HU-3 · Envío de trabajos | Carlos | `frontend/src/features/trabajos` |
| HU-4 · Asignación de revisiones | Alonso | `frontend/src/features/asignaciones` |
| HU-5 · Revisión y dictamen | Diego-QG | `frontend/src/features/revisiones` |
| HU-6 · Programa del congreso | Sacha | `frontend/src/features/programa` |
| HU-7 · Métricas y usuarios | - | `frontend/src/features/metricas` |

La estructura del código y sus reglas están en [`docs/arquitectura.md`](docs/arquitectura.md).
El formato de los datos compartidos está en [`docs/contrato-datos.md`](docs/contrato-datos.md).

## Reglas del equipo

1. Nadie sube directo a `main`.
2. Antes de empezar: `git checkout main` → `git pull` → crear rama.
3. Ramas con el formato `tipo/descripcion` (ej. `feat/mis-trabajos`, `fix/login`, `refactor/estructura`).
4. Todo entra por Pull Request revisado por otro integrante.
5. Nunca se suben archivos copiados o descargados encima del repo: siempre se trabaja en la carpeta clonada.
6. Lo que está en `frontend/src/shared` se cambia solo avisando al grupo.
