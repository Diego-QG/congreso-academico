export const HOY = '2026-10-12'; // fecha de referencia fija para que el demo sea reproducible
export const CIERRE_REVISION = '2026-10-20';
export const EJES = ['Inteligencia artificial y datos', 'Ingeniería de software', 'Sostenibilidad y ciudad', 'Innovación y emprendimiento', 'Salud y sociedad', 'Economía y mercados'];
export const TIPOS = ['Artículo completo', 'Resumen extendido', 'Póster', 'Caso de estudio'];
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
