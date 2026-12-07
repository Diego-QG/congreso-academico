import { useState } from 'react';
import { CIERRE_REVISION } from './constantes';
import { estadoAsig, fmt, plural } from './utilidades';
import { Alerta, BadgeRevision, Modal, Vacio } from './Comunes';
import { ModalMotivo } from './ModalMotivo';

export function Seguimiento({ d, setVista }) {
  const [soloVenc, setSoloVenc] = useState(false);
  const [modal, setModal] = useState(null);

  const filas = d.asig
    .filter((a) => a.estado === 'pendiente')
    .map((a) => ({ a, t: d.trabajos.find((x) => x.id === a.trabajoId), r: d.revisores.find((x) => x.id === a.revisorId), e: estadoAsig(a) }))
    .sort((x, y) => (x.e.tipo === 'vencida' ? 0 : 1) - (y.e.tipo === 'vencida' ? 0 : 1) || x.a.fecha.localeCompare(y.a.fecha) || x.t.codigo.localeCompare(y.t.codigo));
  const venc = filas.filter((x) => x.e.tipo === 'vencida').length;
  const verSolo = soloVenc && venc > 0;
  const lista = verSolo ? filas.filter((x) => x.e.tipo === 'vencida') : filas;
  const entregadas = d.asig.filter((a) => a.estado === 'entregada').length;
  const nRevisores = new Set(filas.map((x) => x.a.revisorId)).size;

  return (
    <>
      <div className="h4-head">
        <div>
          <h1 className="h4-titulo">Seguimiento de revisiones</h1>
          <p className="h4-sub">Pendientes ordenadas por fecha límite · cierre de la etapa: {fmt(CIERRE_REVISION)}</p>
        </div>
        <div className="h4-acciones"><button type="button" className="h4-btn sec" disabled={filas.length === 0} onClick={() => setModal({ tipo: 'todos' })}>Recordatorio a todos los pendientes</button></div>
      </div>

      {venc > 0 && (
        <div style={{ marginBottom: 16 }}>
          <Alerta nivel="error" accion={<button type="button" className="h4-btn pel" aria-pressed={verSolo} onClick={() => setSoloVenc(!verSolo)}>{verSolo ? 'Ver todas' : 'Ver solo vencidas'}</button>}>
            <strong>{venc} {plural(venc, 'revisión vencida', 'revisiones vencidas')}.</strong> Considere reasignar para no retrasar la publicación de resultados.
          </Alerta>
        </div>
      )}

      {filas.length === 0 ? (
        <Vacio titulo={d.asig.length === 0 ? 'Todavía no hay revisiones asignadas' : 'No hay revisiones pendientes'} texto={d.asig.length === 0 ? 'Cuando asigne revisores a los trabajos recibidos, el avance aparecerá aquí.' : 'Todas las revisiones asignadas ya fueron entregadas.'}>
          {d.asig.length === 0 && <button type="button" className="h4-btn sec" onClick={() => setVista('trabajos')}>Ir a trabajos recibidos</button>}
        </Vacio>
      ) : (
        <div className="h4-caja">
          <div className="h4-scroll">
            <table className="h4-tabla">
              <caption className="h4-solo">Revisiones pendientes</caption>
              <thead><tr><th>Código</th><th>Trabajo</th><th>Revisor</th><th>Fecha límite</th><th>Estado</th><th className="num">Acción</th></tr></thead>
              <tbody>
                {lista.map(({ a, t, r, e }) => (
                  <tr key={a.id} className={e.tipo === 'vencida' ? 'h4-venc' : ''}>
                    <td>{t.codigo}</td>
                    <td className="h4-bold">{t.titulo}</td>
                    <td>{r.nombre}</td>
                    <td className={e.tipo === 'vencida' ? 'h4-rojo' : ''}>{fmt(a.fecha)}</td>
                    <td><BadgeRevision e={e} /></td>
                    <td className="num">
                      {e.tipo === 'vencida' ? (
                        <button type="button" className="h4-link" aria-label={`Reasignar la revisión de ${t.codigo} a otro revisor`} onClick={() => setModal({ tipo: 'reasignar', asigId: a.id })}>Reasignar</button>
                      ) : (
                        <button type="button" className="h4-link" aria-label={`Recordar a ${r.nombre} la revisión de ${t.codigo}`} onClick={() => d.avisar('exito', `Recordatorio enviado a ${r.nombre} por ${t.codigo}.`)}>Recordar</button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <div className="h4-resumen">
        <div>Revisiones entregadas<b className="h4-verde">{entregadas} de {d.asig.length}</b></div>
        <div>Pendientes en plazo<b className="h4-ambar">{filas.length - venc}</b></div>
        <div>Vencidas<b className={venc > 0 ? 'h4-rojo' : ''}>{venc}</b></div>
      </div>

      {modal?.tipo === 'reasignar' && <ModalMotivo d={d} modo="reasignar" asigId={modal.asigId} onCerrar={() => setModal(null)} />}
      {modal?.tipo === 'todos' && (
        <Modal titulo="Recordatorio a todos los pendientes" onCerrar={() => setModal(null)}
          pie={<div className="h4-acciones"><button type="button" className="h4-btn sec" onClick={() => setModal(null)}>Cancelar</button><button type="button" className="h4-btn pri" onClick={() => { d.avisar('exito', `Recordatorio enviado a ${nRevisores} ${plural(nRevisores, 'revisor', 'revisores')} con ${filas.length} ${plural(filas.length, 'revisión pendiente', 'revisiones pendientes')}.`); setModal(null); }}>Enviar recordatorios</button></div>}>
          <p>Se enviará un recordatorio a {nRevisores} {plural(nRevisores, 'revisor', 'revisores')} por {filas.length} {plural(filas.length, 'revisión pendiente', 'revisiones pendientes')}, incluidas las vencidas. ¿Desea continuar?</p>
        </Modal>
      )}
    </>
  );
}
