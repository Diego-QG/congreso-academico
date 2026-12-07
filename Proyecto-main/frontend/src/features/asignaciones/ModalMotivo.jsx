import { useId, useState } from 'react';
import { CIERRE_REVISION, HOY, MIN_REV } from './constantes';
import { conflicto, errFecha, errMotivo, estadoAsig, fmt, plural } from './utilidades';
import { Alerta, BadgeRevision, Modal } from './Comunes';

export function ModalMotivo({ d, modo, asigId, onCerrar }) {
  const idMotivo = useId();
  const idNuevo = useId();
  const idFecha = useId();
  const idJust = useId();
  const [nuevoId, setNuevoId] = useState('');
  const [motivo, setMotivo] = useState('');
  const [fecha, setFecha] = useState(CIERRE_REVISION);
  const [excepcion, setExcepcion] = useState(false);
  const [just, setJust] = useState('');
  const [intento, setIntento] = useState(false);

  const a = d.asig.find((x) => x.id === asigId);
  const t = a && d.filas.find((f) => f.id === a.trabajoId);
  const actual = a && d.revs.find((r) => r.id === a.revisorId);
  if (!a || !t || !actual || a.estado !== 'pendiente') return null;

  const reasignar = modo === 'reasignar';
  const candidatos = [...d.revs]
    .filter((r) => r.id !== a.revisorId)
    .sort((x, y) => (y.lineas.includes(t.eje) ? 1 : 0) - (x.lineas.includes(t.eje) ? 1 : 0) || x.pendientes - y.pendientes)
    .map((r) => ({ r, c: conflicto(t, r), ya: d.asig.some((x) => x.trabajoId === t.id && x.revisorId === r.id) }));
  const elegido = candidatos.find((x) => x.r.id === nuevoId);
  const pideExc = reasignar && elegido?.c.tipo === 'adv';
  const e = {
    nuevo: reasignar && !nuevoId ? 'Seleccione el nuevo revisor.' : '',
    motivo: errMotivo(motivo),
    fecha: reasignar ? errFecha(fecha) : '',
    exc: pideExc && !excepcion ? 'Marque la excepción de misma institución para continuar.' : '',
    just: pideExc && excepcion ? errMotivo(just) : '',
  };
  const ver = (k) => (intento ? e[k] : '');
  const restantes = d.asig.filter((x) => x.trabajoId === t.id).length - 1;

  async function confirmar() {
    setIntento(true);
    if (Object.values(e).some(Boolean)) return;
    if (reasignar) {
      const datos = { nuevoId, fecha, motivo: motivo.trim(), justificacion: pideExc ? just.trim() : '' };
      if (!(await d.reasignar(asigId, datos))) return;
      d.avisar('exito', `Revisión reasignada de ${actual.nombre} a ${elegido.r.nombre}. Motivo registrado.`);
    } else {
      if (!(await d.retirar(asigId, motivo.trim()))) return;
      d.avisar('exito', `Se retiró a ${actual.nombre} del trabajo ${t.codigo}. Motivo registrado.`);
    }
    onCerrar();
  }

  return (
    <Modal
      titulo={reasignar ? 'Reasignar revisión' : 'Retirar revisor'}
      subtitulo={`${t.codigo} · ${t.titulo}`}
      onCerrar={onCerrar}
      pie={
        <>
          <span>El motivo queda registrado en el historial del trabajo.</span>
          <div className="h4-acciones">
            <button type="button" className="h4-btn sec" onClick={onCerrar}>Cancelar</button>
            <button type="button" className={`h4-btn ${reasignar ? 'pri' : 'pel'}`} onClick={confirmar}>{reasignar ? 'Reasignar revisión' : 'Retirar revisor'}</button>
          </div>
        </>
      }
    >
      <div className="h4-fila">
        <p><span className="h4-etq">Revisor actual</span><br /><strong>{actual.nombre}</strong><br /><span className="h4-suave">Fecha límite: {fmt(a.fecha)}</span></p>
        <BadgeRevision e={estadoAsig(a)} />
      </div>
      {!reasignar && (
        <>
          <Alerta nivel="aviso">Esta acción no se puede deshacer: {actual.nombre} dejará de ver este trabajo en su bandeja.</Alerta>
          {restantes < MIN_REV && <Alerta nivel="aviso">Después del retiro el trabajo quedará con {restantes} {plural(restantes, 'revisor', 'revisores')}. Se necesitan al menos {MIN_REV} para consolidar el dictamen.</Alerta>}
        </>
      )}
      {reasignar && (
        <>
          <div className="h4-campo">
            <label htmlFor={idNuevo}>Nuevo revisor *</label>
            <select id={idNuevo} className={`h4-select${ver('nuevo') ? ' h4-err' : ''}`} style={{ width: '100%' }} value={nuevoId} aria-invalid={Boolean(ver('nuevo'))} onChange={(ev) => { setNuevoId(ev.target.value); setExcepcion(false); }}>
              <option value="">Seleccione un revisor…</option>
              {candidatos.map(({ r, c, ya }) => (
                <option key={r.id} value={r.id} disabled={ya || c.tipo === 'bloqueo'}>
                  {r.nombre} · {r.inst} · {r.pendientes} {plural(r.pendientes, 'pendiente', 'pendientes')}{ya ? ' · ya asignado a este trabajo' : c.tipo !== 'ok' ? ` · ${c.texto}` : ''}
                </option>
              ))}
            </select>
            {ver('nuevo') && <span className="h4-msg-err">{ver('nuevo')}</span>}
          </div>
          {pideExc && (
            <div className="h4-caja-adv">
              <label className="h4-chk">
                <input type="checkbox" checked={excepcion} onChange={(ev) => setExcepcion(ev.target.checked)} />
                <span>Asignar de todos modos al revisor de la misma institución (requiere justificación del comité).</span>
              </label>
              {ver('exc') && <span className="h4-msg-err">{ver('exc')}</span>}
              {excepcion && (
                <div className="h4-campo">
                  <label htmlFor={idJust}>Justificación del comité *</label>
                  <textarea id={idJust} className={`h4-area${ver('just') ? ' h4-err' : ''}`} value={just} onChange={(ev) => setJust(ev.target.value)} />
                  {ver('just') && <span className="h4-msg-err">{ver('just')}</span>}
                </div>
              )}
            </div>
          )}
          <div className="h4-campo">
            <label htmlFor={idFecha}>Nueva fecha límite *</label>
            <input id={idFecha} type="date" className={`h4-input${ver('fecha') ? ' h4-err' : ''}`} style={{ maxWidth: 220 }} min={HOY} max={CIERRE_REVISION} value={fecha} onChange={(ev) => setFecha(ev.target.value)} />
            {ver('fecha') && <span className="h4-msg-err">{ver('fecha')}</span>}
          </div>
        </>
      )}
      <div className="h4-campo">
        <label htmlFor={idMotivo}>Motivo {reasignar ? 'de la reasignación' : 'del retiro'} *</label>
        <textarea id={idMotivo} className={`h4-area${ver('motivo') ? ' h4-err' : ''}`} value={motivo} aria-invalid={Boolean(ver('motivo'))} onChange={(ev) => setMotivo(ev.target.value)} placeholder={reasignar ? 'Ejemplo: la revisión está vencida y el revisor no respondió al recordatorio.' : 'Ejemplo: el revisor informó un conflicto de interés.'} />
        {ver('motivo') && <span className="h4-msg-err">{ver('motivo')}</span>}
      </div>
    </Modal>
  );
}
