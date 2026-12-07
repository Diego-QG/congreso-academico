import { MAX_REV } from './constantes';
import { estadoAsig, fmt } from './utilidades';
import { BadgeRevision, Modal } from './Comunes';


export function ModalRevisoresTrabajo({ d, trabajoId, onCerrar, onAccion, onAgregar }) {
  const t = d.filas.find((f) => f.id === trabajoId);
  if (!t) return null;
  const nombre = (id) => d.revisores.find((r) => r.id === id)?.nombre ?? id;
  const propias = d.asig.filter((a) => a.trabajoId === trabajoId);
  const eventos = d.historial.filter((h) => h.trabajoId === trabajoId);
  const puedeAgregar = ['Enviado', 'En revisión'].includes(t.estado) && propias.length < MAX_REV;
  const describir = (h) => {
    if (h.accion === 'retirada') return `Se retiró a ${nombre(h.revisorId)}. Motivo: ${h.motivo}`;
    if (h.accion === 'reasignada') return `Se reasignó de ${nombre(h.revisorId)} a ${nombre(h.nuevoId)}. Motivo: ${h.motivo}`;
    return `Se asignó a ${nombre(h.revisorId)}.${h.motivo ? ` Justificación: ${h.motivo}` : ''}`;
  };
  return (
    <Modal
      ancho
      titulo="Revisores del trabajo"
      subtitulo={`${t.codigo} · ${t.titulo}`}
      onCerrar={onCerrar}
      pie={
        <>
          <span>{propias.length} de {MAX_REV} revisores asignados</span>
          <div className="h4-acciones">
            {puedeAgregar && <button type="button" className="h4-btn sec" onClick={() => onAgregar(trabajoId)}>Asignar {propias.length === 0 ? 'revisores' : 'más revisores'}</button>}
            <button type="button" className="h4-btn pri" onClick={onCerrar}>Cerrar</button>
          </div>
        </>
      }
    >
      {propias.length === 0 ? (
        <p className="h4-suave">Este trabajo no tiene revisores asignados.</p>
      ) : (
        <div className="h4-caja">
          <div className="h4-scroll">
            <table className="h4-tabla">
              <thead><tr><th>Revisor</th><th>Fecha límite</th><th>Estado</th><th>Acciones</th></tr></thead>
              <tbody>
                {propias.map((a) => {
                  const r = d.revs.find((x) => x.id === a.revisorId);
                  const e = estadoAsig(a);
                  return (
                    <tr key={a.id} className={e.tipo === 'vencida' ? 'h4-venc' : ''}>
                      <td><strong>{r?.nombre}</strong><br /><span className="h4-suave">{r?.inst}</span></td>
                      <td className={e.tipo === 'vencida' ? 'h4-rojo' : ''}>{fmt(a.fecha)}</td>
                      <td><BadgeRevision e={e} /></td>
                      <td>
                        {a.estado === 'pendiente' ? (
                          <span style={{ display: 'flex', gap: 16 }}>
                            <button type="button" className="h4-link" onClick={() => onAccion(a.id, 'reasignar')}>Reasignar</button>
                            <button type="button" className="h4-link" onClick={() => onAccion(a.id, 'retirar')}>Retirar</button>
                          </span>
                        ) : (
                          <span className="h4-suave" title="Una revisión entregada no se puede modificar.">—</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
      {eventos.length > 0 && (
        <section>
          <h3 style={{ font: "600 16px 'Source Serif 4',serif", marginBottom: 8 }}>Historial de cambios</h3>
          <ul className="h4-hist">
            {eventos.map((h) => (
              <li key={h.id}><span className="h4-suave">{fmt(h.fecha)} · </span>{describir(h)}</li>
            ))}
          </ul>
        </section>
      )}
    </Modal>
  );
}
