import { useId, useState } from 'react';
import { CIERRE_REVISION, HOY } from './constantes';
import { conflictoLote, errFecha, errMotivo, fmt, limites, norm, plural } from './utilidades';
import { Alerta, Modal } from './Comunes';


export function ModalAsignar({ d, ids, onCerrar, onHecho }) {
  const idFecha = useId();
  const idJust = useId();
  const [busca, setBusca] = useState('');
  const [sel, setSel] = useState([]);
  const [forzar, setForzar] = useState(false);
  const [just, setJust] = useState('');
  const [fecha, setFecha] = useState(CIERRE_REVISION);
  const [intento, setIntento] = useState(false);

  const trabajos = d.filas.filter((f) => ids.includes(f.id));
  const lim = limites(trabajos, d.asig);
  const ejes = [...new Set(trabajos.map((t) => t.eje))];
  const info = [...d.revs]
    .sort((a, b) => ejes.filter((e) => b.lineas.includes(e)).length - ejes.filter((e) => a.lineas.includes(e)).length || a.pendientes - b.pendientes || a.nombre.localeCompare(b.nombre, 'es'))
    .map((r) => ({ r, c: conflictoLote(trabajos, r), ya: d.asig.some((a) => a.revisorId === r.id && ids.includes(a.trabajoId)) }));
  const q = norm(busca.trim());
  const visibles = info.filter(({ r }) => !q || norm([r.nombre, r.inst, ...r.lineas].join(' ')).includes(q));

  const libres = info.filter((i) => !i.ya);
  const nBloq = libres.filter((i) => i.c.tipo === 'bloqueo').length;
  const nAdv = libres.filter((i) => i.c.tipo === 'adv').length;
  const pideJust = info.some((i) => sel.includes(i.r.id) && i.c.tipo === 'adv');
  const eFecha = errFecha(fecha);
  const eJust = pideJust ? errMotivo(just) : '';
  const faltan = !lim.error && sel.length < lim.min;
  const sobran = !lim.error && sel.length > lim.max;
  const puede = !lim.error && !faltan && !sobran;

  function alternarForzar(v) {
    setForzar(v);
    if (!v) setSel((p) => p.filter((id) => info.find((i) => i.r.id === id)?.c.tipo !== 'adv'));
  }

  async function enviar() {
    setIntento(true);
    if (!puede || eFecha || eJust) return;
    if (!(await d.asignar({ trabajoIds: ids, revisorIds: sel, fecha, justificacion: pideJust ? just.trim() : '' }))) return;
    d.avisar('exito', `Revisores asignados a ${trabajos.length} ${plural(trabajos.length, 'trabajo', 'trabajos')}. Se notificó a ${sel.length} ${plural(sel.length, 'revisor', 'revisores')}.`);
    onHecho(ids);
    onCerrar();
  }

  if (!trabajos.length) return null;
  let pie = `${sel.length} ${plural(sel.length, 'revisor seleccionado', 'revisores seleccionados')}`;
  if (lim.error) pie = 'No es posible asignar con la selección actual.';
  else if (faltan) pie = `Seleccione al menos ${lim.min} ${plural(lim.min, 'revisor', 'revisores')} sin conflicto`;
  else if (sobran) pie = `Seleccione como máximo ${lim.max} ${plural(lim.max, 'revisor', 'revisores')}`;
  const partes = [];
  if (nBloq) partes.push(`${nBloq} ${plural(nBloq, 'revisor figura', 'revisores figuran')} como autor o coautor ${trabajos.length === 1 ? 'del trabajo' : 'de alguno de los trabajos'}`);
  if (nAdv) partes.push(`${nAdv} ${plural(nAdv, 'pertenece', 'pertenecen')} a la misma institución de los autores`);

  return (
    <Modal
      ancho
      titulo="Asignar revisores"
      subtitulo={trabajos.length === 1 ? `${trabajos[0].codigo} · ${trabajos[0].titulo} · ${trabajos[0].eje}` : `${trabajos.length} trabajos seleccionados · ${trabajos.map((t) => t.codigo).join(', ')}`}
      onCerrar={onCerrar}
      pie={
        <>
          <span style={{ color: lim.error || faltan || sobran ? 'var(--er)' : undefined }}>{pie}</span>
          <div className="h4-acciones">
            <button type="button" className="h4-btn sec" onClick={onCerrar}>Cancelar</button>
            <button type="button" className="h4-btn pri" disabled={!puede} onClick={enviar}>Asignar y notificar</button>
          </div>
        </>
      }
    >
      {lim.error && <Alerta nivel="error">{lim.error}</Alerta>}
      {partes.length > 0 && (
        <Alerta nivel={nBloq ? 'error' : 'aviso'}>
          <strong>Conflicto detectado:</strong> {partes.join(' y ')}.{nBloq ? ' No es posible asignar a un autor o coautor.' : ''}
        </Alerta>
      )}
      <div className="h4-fila">
        <input type="search" className="h4-input" placeholder="Buscar revisor por nombre, institución o línea de interés…" aria-label="Buscar revisor por nombre, institución o línea de interés" value={busca} onChange={(e) => setBusca(e.target.value)} />
        {!lim.error && <span className="h4-ayuda" style={{ whiteSpace: 'nowrap' }}>Mínimo {lim.min} · máximo {lim.max} {plural(lim.max, 'revisor', 'revisores')}</span>}
      </div>
      <div className="h4-lista">
        <table className="h4-tabla">
          <thead>
            <tr><th className="chk"><span className="h4-solo">Seleccionar</span></th><th>Revisor</th><th>Líneas de interés</th><th>Carga actual</th><th>Conflicto</th></tr>
          </thead>
          <tbody>
            {visibles.length === 0 && <tr><td colSpan={5} className="h4-suave">Ningún revisor coincide con la búsqueda.</td></tr>}
            {visibles.map(({ r, c, ya }) => {
              const marcado = sel.includes(r.id);
              const sinCupo = !marcado && sel.length >= lim.max;
              const off = Boolean(lim.error) || ya || c.tipo === 'bloqueo' || (c.tipo === 'adv' && !forzar) || sinCupo;
              let clase = '';
              if (marcado) clase = 'h4-sel';
              else if (!ya && c.tipo === 'bloqueo') clase = 'h4-bloq';
              else if (!ya && c.tipo === 'adv') clase = 'h4-adv';
              let ayuda = '';
              if (ya) ayuda = 'Ya está asignado a este trabajo.';
              else if (c.tipo === 'bloqueo') ayuda = 'No es posible asignar a un autor o coautor del trabajo.';
              else if (c.tipo === 'adv' && !forzar) ayuda = 'Active la excepción de misma institución para elegirlo.';
              else if (sinCupo) ayuda = `Ya eligió el máximo de ${lim.max} revisores.`;
              const claseConf = { ok: 'h4-verde', adv: 'h4-ambar', bloqueo: 'h4-rojo' }[c.tipo];
              return (
                <tr key={r.id} className={clase}>
                  <td className="chk">
                    <input type="checkbox" checked={marcado} disabled={off} title={ayuda} aria-label={`Seleccionar a ${r.nombre}`} onChange={() => setSel((p) => (p.includes(r.id) ? p.filter((x) => x !== r.id) : [...p, r.id]))} />
                  </td>
                  <td><strong>{r.nombre}</strong><br /><span className="h4-suave">{r.inst}</span></td>
                  <td className="h4-suave">{r.lineas.join(' · ')}</td>
                  <td>{r.pendientes} {plural(r.pendientes, 'pendiente', 'pendientes')}</td>
                  <td>{ya ? <span className="h4-suave">Ya asignado</span> : <span className={claseConf}>{c.texto}</span>}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      {nAdv > 0 && (
        <div className="h4-caja-adv">
          <label className="h4-chk">
            <input type="checkbox" checked={forzar} onChange={(e) => alternarForzar(e.target.checked)} />
            <span>Asignar de todos modos al revisor de la misma institución (requiere justificación del comité).</span>
          </label>
          {forzar && (
            <div className="h4-campo">
              <label htmlFor={idJust}>Justificación del comité{pideJust ? ' *' : ''}</label>
              <textarea id={idJust} className={`h4-area${intento && eJust ? ' h4-err' : ''}`} value={just} aria-invalid={intento && Boolean(eJust)} onChange={(e) => setJust(e.target.value)} placeholder="Ejemplo: no hay otro revisor disponible en este eje temático." />
              {intento && eJust && <span className="h4-msg-err">{eJust}</span>}
            </div>
          )}
        </div>
      )}
      <div className="h4-campo">
        <label htmlFor={idFecha}>Fecha límite de la revisión *</label>
        <input id={idFecha} type="date" className={`h4-input${eFecha ? ' h4-err' : ''}`} style={{ maxWidth: 220 }} min={HOY} max={CIERRE_REVISION} value={fecha} aria-invalid={Boolean(eFecha)} onChange={(e) => setFecha(e.target.value)} />
        {eFecha ? <span className="h4-msg-err">{eFecha}</span> : <span className="h4-ayuda">Cierre de la etapa de revisión: {fmt(CIERRE_REVISION)}.</span>}
      </div>
    </Modal>
  );
}
