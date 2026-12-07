import { formatoFecha } from '../../shared/fechas';

// Solo textos y etiquetas de presentación. Los datos de la edición (ejes, tipos,
// fechas, criterios y estado) se leen del backend: ver edicionServicio.js.

export const FORMATOS = ['PDF', 'PDF · plantilla IEEE', 'PDF · orientación vertical'];

export const ETAPAS = [
  { clave: 'recepcion', etiqueta: 'CIERRE DE RECEPCIÓN DE TRABAJOS', punto: 'punto-primario' },
  { clave: 'revision', etiqueta: 'CIERRE DE LA ETAPA DE REVISIÓN', punto: 'punto-acento' },
  { clave: 'resultados', etiqueta: 'PUBLICACIÓN DE RESULTADOS', punto: 'punto-exito' },
];

export const PESTANAS = [
  { texto: 'Edición', ruta: '/comite/edicion' },
  { texto: 'Ejes temáticos', ruta: '/comite/edicion/ejes' },
  { texto: 'Tipos de trabajo', ruta: '/comite/edicion/tipos' },
  { texto: 'Fechas límite', ruta: '/comite/edicion/fechas' },
  { texto: 'Criterios de evaluación', ruta: '/comite/edicion/criterios' },
];

export const OPCIONES_MENU = [
  'Configuración',
  'Trabajos recibidos',
  'Revisores',
  'Seguimiento',
  'Programa',
  'Tablero',
  'Usuarios',
];

export const TRANSICIONES_ESTADO = {
  'En preparación': {
    siguiente: 'Recepción abierta',
    titulo: 'Abrir la recepción de trabajos',
    aviso: () => 'Los autores podrán registrar y enviar trabajos hasta la fecha de cierre de la recepción.',
    casilla: 'Entiendo que la edición quedará abierta para los autores.',
    palabra: 'ABRIR',
    boton: 'Abrir la recepción',
  },
  'Recepción abierta': {
    siguiente: 'En revisión',
    titulo: 'Cerrar la recepción de trabajos',
    // borradores y enviados se cuentan con los trabajos del API
    aviso: ({ borradores, enviados }) =>
      `Los autores ya no podrán editar ni enviar trabajos. ${textoCantidad(borradores, 'borrador sin enviar quedará', 'borradores sin enviar quedarán')} fuera del proceso y ${textoCantidad(enviados, 'trabajo enviado pasará', 'trabajos enviados pasarán', true)} a la etapa de asignación de revisores.`,
    casilla: 'Entiendo que los autores ya no podrán editar sus trabajos.',
    palabra: 'CERRAR',
    boton: 'Cerrar la recepción',
  },
  'En revisión': {
    siguiente: 'Resultados publicados',
    titulo: 'Publicar los resultados',
    aviso: () =>
      'Los autores podrán ver el dictamen de sus trabajos y recibirán un correo con la decisión. La publicación no se puede deshacer.',
    casilla: 'Entiendo que los resultados serán visibles para los autores.',
    palabra: 'PUBLICAR',
    boton: 'Publicar resultados',
  },
};

// Texto del aviso de cada estado, con las fechas del cronograma guardado en el backend.
export function avisoEstado(estado, cronograma) {
  const { recepcion, revision } = cronograma;
  switch (estado) {
    case 'En preparación':
      return 'Defina ejes, tipos, fechas y criterios antes de abrir la recepción de trabajos.';
    case 'Recepción abierta':
      return `Cierra el ${formatoFecha(recepcion.fecha)} a las ${recepcion.hora}. Mientras esté abierta, los autores pueden editar sus trabajos.`;
    case 'En revisión':
      return `La recepción cerró. Los revisores evalúan los trabajos hasta el ${formatoFecha(revision.fecha)} a las ${revision.hora}.`;
    case 'Resultados publicados':
      return 'Los resultados ya fueron publicados. Los autores pueden consultar su dictamen.';
    default:
      return '';
  }
}

// 1 → "El 1 borrador sin enviar quedará"; 3 → "Los 3 borradores sin enviar quedarán"
function textoCantidad(n, singular, plural, minuscula = false) {
  const texto = n === 1 ? `el 1 ${singular}` : `los ${n} ${plural}`;
  return minuscula ? texto : texto.charAt(0).toUpperCase() + texto.slice(1);
}
