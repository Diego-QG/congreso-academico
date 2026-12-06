import { apiRequest } from '../../shared/api';
import { getAccessToken } from '../../shared/cuentaServicio';

// Regla del congreso (la misma que valida el backend): cada trabajo dura 20 minutos.
export const DURACION_TRABAJO = 20;

// Las operaciones del comité envían el token de la sesión iniciada.
function comoComite(opciones) {
  return { ...opciones, token: getAccessToken() };
}

// ---- Lectura (pública) ----

// Estado del programa y su configuración: días del congreso, salas y jornada.
export function obtenerPrograma() {
  return apiRequest('/programa');
}

export function obtenerSesiones() {
  return apiRequest('/sesiones');
}

// Trabajos con dictamen de aceptación publicado (HU-5): los únicos que entran al programa.
export function obtenerTrabajosAceptados() {
  return apiRequest('/trabajos/aceptados');
}

export function obtenerTrabajos() {
  return apiRequest('/trabajos');
}

// Los moderadores se sugieren entre los revisores de la edición.
export function obtenerRevisores() {
  return apiRequest('/revisores');
}

// ---- Escritura (solo comité) ----

export function crearSesion(sesion) {
  return apiRequest('/sesiones', comoComite({ method: 'POST', body: sesion }));
}

export function actualizarSesion(id, sesion) {
  return apiRequest(`/sesiones/${id}`, comoComite({ method: 'PUT', body: sesion }));
}

export function eliminarSesion(id) {
  return apiRequest(`/sesiones/${id}`, comoComite({ method: 'DELETE' }));
}

// El orden del arreglo es el orden de exposición.
export function guardarTrabajosDeSesion(id, trabajos) {
  return apiRequest(`/sesiones/${id}/trabajos`, comoComite({ method: 'PUT', body: { trabajos } }));
}

export function cambiarPublicacion(publicado) {
  return apiRequest('/programa', comoComite({ method: 'PATCH', body: { publicado } }));
}

// Mensaje claro para los errores de permisos; el resto viene del backend.
export function mensajeDeError(error) {
  if (error.status === 401) return 'Su sesión venció o no ha iniciado sesión. Inicie sesión con una cuenta del comité.';
  if (error.status === 403) return 'Solo una cuenta del comité puede hacer este cambio.';
  return error.message;
}

// ---- Cálculos de horario y formato ----

export function aMinutos(hora) {
  const [h, m] = hora.split(':').map(Number);
  return h * 60 + m;
}

export function aHora(minutos) {
  const h = String(Math.floor(minutos / 60)).padStart(2, '0');
  const m = String(minutos % 60).padStart(2, '0');
  return `${h}:${m}`;
}

// Hora de inicio del trabajo según su posición en la sesión.
export function horaDeTrabajo(sesion, posicion) {
  return aHora(aMinutos(sesion.horaInicio) + posicion * DURACION_TRABAJO);
}

export function capacidadDeSesion(sesion) {
  return Math.floor((aMinutos(sesion.horaFin) - aMinutos(sesion.horaInicio)) / DURACION_TRABAJO);
}

export function formatearFecha(fecha) {
  const [a, m, d] = fecha.split('-');
  return `${d}/${m}/${a}`;
}

const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto',
  'septiembre', 'octubre', 'noviembre', 'diciembre'];

// "12 y 13 de noviembre de 2026" (los días del congreso están en el mismo mes).
export function textoDiasCongreso(diasCongreso) {
  if (!diasCongreso?.length) return '';
  const partes = diasCongreso.map((f) => f.split('-').map(Number));
  const [anio, mes] = partes[0];
  const dias = partes.map(([, , d]) => d);
  const lista = dias.length > 1 ? `${dias.slice(0, -1).join(', ')} y ${dias.at(-1)}` : `${dias[0]}`;
  return `${lista} de ${MESES[mes - 1]} de ${anio}`;
}

const DIAS = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];

export function nombreDelDia(fecha) {
  const [a, m, d] = fecha.split('-').map(Number);
  return DIAS[new Date(a, m - 1, d).getDay()];
}

const PISOS = ['', 'primer', 'segundo', 'tercer', 'cuarto', 'quinto'];

// "B-201" → "Edificio B, segundo piso" (letra del edificio y primer dígito del piso).
export function descripcionSala(sala) {
  const [edificio, numero] = sala.split('-');
  const piso = PISOS[Number(numero?.[0])];
  return piso ? `Edificio ${edificio}, ${piso} piso` : `Edificio ${edificio}`;
}

function normalizarNombre(texto) {
  return texto.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();
}

// Presentaciones del participante: trabajos aceptados donde figura como autor o coautor
// y que ya están en una sesión. El Trabajo aún no guarda el id del autor, por eso se compara
// el nombre completo con el de la cuenta (pendiente de la entidad Trabajo en el contrato).
export function presentacionesDe(participante, sesiones, trabajosAceptados) {
  const nombre = normalizarNombre(`${participante?.nombres ?? ''} ${participante?.apellidos ?? ''}`);
  if (!nombre) return { aceptados: [], presentaciones: [] };
  const propios = trabajosAceptados.filter((t) =>
    [t.autor, ...t.coautores].some((p) => normalizarNombre(p.nombre) === nombre),
  );
  const presentaciones = propios.flatMap((trabajo) => {
    const sesion = sesiones.find((s) => s.trabajos.includes(trabajo.id));
    return sesion ? [{ trabajo, sesion, posicion: sesion.trabajos.indexOf(trabajo.id) }] : [];
  });
  return { aceptados: propios, presentaciones };
}

// Evento de calendario (.ics) de una presentación. Lima es UTC-5 todo el año.
export function eventoCalendario({ trabajo, sesion, posicion }) {
  const [a, m, d] = sesion.fecha.split('-').map(Number);
  const inicio = aMinutos(sesion.horaInicio) + posicion * DURACION_TRABAJO;
  const utc = (minutos) =>
    new Date(Date.UTC(a, m - 1, d, 5, minutos)).toISOString().replace(/[-:]/g, '').slice(0, 15) + 'Z';
  const texto = (s) => s.replace(/[\\;,]/g, (c) => '\\' + c);
  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Congreso Academico Estudiantil//Programa//ES',
    'BEGIN:VEVENT',
    `UID:${trabajo.id}-${sesion.id}@congreso.ulima.edu.pe`,
    `DTSTAMP:${utc(inicio)}`,
    `DTSTART:${utc(inicio)}`,
    `DTEND:${utc(inicio + DURACION_TRABAJO)}`,
    `SUMMARY:${texto(`Presentación ${trabajo.codigo} · ${sesion.nombre}`)}`,
    `LOCATION:${texto(`Sala ${sesion.sala} · Universidad de Lima`)}`,
    `DESCRIPTION:${texto(trabajo.titulo)}`,
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n');
}

// Abrevia los autores, por ejemplo: "R. Quispe y 2 más".
export function autoresAbreviados(trabajo) {
  const [nombre, apellido] = trabajo.autor.nombre.split(' ');
  const principal = `${nombre[0]}. ${apellido}`;
  const otros = trabajo.coautores.length;
  return otros === 0 ? principal : `${principal} y ${otros} más`;
}
