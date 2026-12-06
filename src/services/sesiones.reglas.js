// Reglas de la HU-6 que no dependen de la base de datos.
// Son las mismas que valida el frontend (features/programa/validaciones.js):
// el servidor las repite porque nunca debe confiar solo en lo que envía el navegador.

export const DURACION_TRABAJO = 20; // minutos por trabajo

export function aMinutos(hora) {
  const [h, m] = hora.split(':').map(Number);
  return h * 60 + m;
}

export function capacidadDeSesion(sesion) {
  return Math.floor((aMinutos(sesion.horaFin) - aMinutos(sesion.horaInicio)) / DURACION_TRABAJO);
}

// Dos sesiones se solapan si comparten fecha y sala y sus horarios se cruzan.
export function seSolapan(a, b) {
  return (
    String(a.id) !== String(b.id) &&
    a.fecha === b.fecha &&
    a.sala === b.sala &&
    aMinutos(a.horaInicio) < aMinutos(b.horaFin) &&
    aMinutos(b.horaInicio) < aMinutos(a.horaFin)
  );
}

export function conflictosDeSala(sesiones) {
  const pares = [];
  sesiones.forEach((a, i) => {
    sesiones.slice(i + 1).forEach((b) => {
      if (seSolapan(a, b)) pares.push([a, b]);
    });
  });
  return pares;
}
