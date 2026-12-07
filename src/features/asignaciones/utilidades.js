import { CIERRE_REVISION, HOY, MAX_REV, MIN_REV, POR_PAGINA } from './constantes';

export const fmt = (iso) => iso.split('-').reverse().join('/');
export const plural = (n, uno, varios) => (n === 1 ? uno : varios);
export const norm = (t) => String(t).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
export const diasEntre = (a, b) => {
  const [y1, m1, d1] = a.split('-').map(Number);
  const [y2, m2, d2] = b.split('-').map(Number);
  return Math.round((Date.UTC(y2, m2 - 1, d2) - Date.UTC(y1, m1 - 1, d1)) / 864e5);
};
export const nDias = (n) => `${n} ${plural(n, 'día', 'días')}`;

/** entregada | vencida (días de atraso) | pendiente (días que faltan) */
export function estadoAsig(a) {
  if (a.estado === 'entregada') return { tipo: 'entregada', dias: 0 };
  const d = diasEntre(HOY, a.fecha);
  return d < 0 ? { tipo: 'vencida', dias: -d } : { tipo: 'pendiente', dias: d };
}

/** Coautoría/autoría BLOQUEA; misma institución ADVIERTE y exige justificación. */
export function conflicto(t, r) {
  if (t.autor.revisorId === r.id) return { tipo: 'bloqueo', texto: 'Autoría del trabajo' };
  if (t.coautores.some((c) => c.revisorId === r.id)) return { tipo: 'bloqueo', texto: 'Coautoría del trabajo' };
  if ([t.autor.inst, ...t.coautores.map((c) => c.inst)].includes(r.inst)) return { tipo: 'adv', texto: 'Misma institución' };
  return { tipo: 'ok', texto: 'Sin conflicto' };
}
export const PESO = { ok: 0, adv: 1, bloqueo: 2 };
export const conflictoLote = (ts, r) => ts.map((t) => conflicto(t, r)).reduce((p, c) => (PESO[c.tipo] > PESO[p.tipo] ? c : p), { tipo: 'ok', texto: 'Sin conflicto' });

/** Cuántos revisores NUEVOS hay que elegir para que cada trabajo quede entre 2 y 3. */
export function limites(ts, asig) {
  const ex = ts.map((t) => asig.filter((a) => a.trabajoId === t.id).length);
  const min = Math.max(1, ...ex.map((n) => MIN_REV - n));
  const max = Math.min(...ex.map((n) => MAX_REV - n));
  let error = '';
  if (max < 1) error = 'Alguno de los trabajos seleccionados ya tiene el máximo de revisores.';
  else if (min > max) error = 'Los trabajos seleccionados tienen distinta cantidad de revisores. Asígnelos por separado.';
  return { min, max, error };
}

export const errMotivo = (t) => {
  const s = (t || '').trim();
  if (!s) return 'Ingrese el motivo.';
  return s.length < 10 ? 'Describa el motivo con al menos 10 caracteres.' : '';
};
export const errFecha = (f) => {
  if (!f) return 'Ingrese la fecha límite de la revisión.';
  if (f < HOY) return 'La fecha límite no puede ser anterior a hoy.';
  if (f > CIERRE_REVISION) return `La fecha límite no puede superar el cierre de la etapa de revisión (${fmt(CIERRE_REVISION)}).`;
  return '';
};
export const errCorreo = (t) => {
  const s = (t || '').trim();
  if (!s) return 'Ingrese el correo del revisor.';
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(s) ? '' : 'Ingrese un correo válido, por ejemplo nombre@universidad.edu.pe.';
};

export function paginar(lista, pagina) {
  const total = Math.max(1, Math.ceil(lista.length / POR_PAGINA));
  const actual = Math.min(Math.max(1, pagina), total);
  const inicio = (actual - 1) * POR_PAGINA;
  return { actual, total, inicio, visibles: lista.slice(inicio, inicio + POR_PAGINA) };
}
