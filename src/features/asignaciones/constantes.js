// "Hoy" es la fecha real en Lima. El cierre de la revisión, los ejes y los tipos
// vienen de la configuración de la edición (HU-2): asignacionesServicio.js los
// carga del API antes de mostrar la pantalla.
export const HOY = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Lima' }).format(new Date());
export let CIERRE_REVISION = HOY;
export let EJES = [];
export let TIPOS = [];

export function establecerConfiguracionEdicion({ cierre, ejes, tipos }) {
  CIERRE_REVISION = cierre;
  EJES = ejes;
  TIPOS = tipos;
}
export const ESTADOS = ['Borrador', 'Enviado', 'En revisión', 'Aceptado', 'Rechazado'];

export const MIN_REV = 2;
export const MAX_REV = 3;
export const POR_PAGINA = 8;

// Cada vista del comité tiene su propia dirección; el menú está en el encabezado común.
export const RUTAS = {
  configuracion: '/comite/edicion',
  trabajos: '/comite/asignaciones',
  revisores: '/comite/revisores',
  seguimiento: '/comite/seguimiento',
};
