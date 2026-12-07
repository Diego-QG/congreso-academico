import { useState } from 'react';
import { Link } from 'react-router-dom';
import { EJES, ESTADOS, TIPOS } from './constantes';
import { norm, paginar, plural } from './utilidades';
import { Paginacion, Vacio } from './Comunes';
import { ModalAsignar } from './ModalAsignar';
import { ModalMotivo } from './ModalMotivo';
import { ModalRevisoresTrabajo } from './ModalRevisoresTrabajo';


export function Trabajos({ d, irA }) {
  const [f, setF] = useState({ eje: '', estado: '', tipo: '', texto: '' });
  const [pagina, setPagina] = useState(1);
  const [sel, setSel] = useState([]);
  const [modal, setModal] = useState(null);

  const k = {
    enviados: d.filas.filter((x) => x.estado !== 'Borrador').length,
    enRevision: d.filas.filter((x) => x.estado === 'En revisión').length,
    sin: d.filas.filter((x) => x.estado === 'Enviado' && x.asignados === 0).length,
    decision: d.filas.filter((x) => x.estado === 'Aceptado' || x.estado === 'Rechazado').length,
  };
  const borradores = d.filas.length - k.enviados;
  const q = norm(f.texto.trim());
  const filtrados = d.filas.filter(
    (x) => (!f.eje || x.eje === f.eje) && (!f.estado || x.estado === f.estado) && (!f.tipo || x.tipo === f.tipo) &&
      (!q || norm([x.codigo, x.titulo, x.autor.nombre, ...x.coautores.map((c) => c.nombre)].join(' ')).includes(q)),
  );
  const pg = paginar(filtrados, pagina);
  const asignable = (x) => x.estado === 'Enviado' || x.estado === 'En revisión';
  const idsOk = new Set(d.filas.filter(asignable).map((x) => x.id));
  const marcados = sel.filter((id) => idsOk.has(id));
  const delaPagina = pg.visibles.filter(asignable);
  const nMarc = delaPagina.filter((x) => marcados.includes(x.id)).length;
  const todos = delaPagina.length > 0 && nMarc === delaPagina.length;
  const chips = [f.eje && ['eje', `Eje: ${f.eje}`], f.estado && ['estado', `Estado: ${f.estado}`], f.tipo && ['tipo', `Tipo: ${f.tipo}`], f.texto.trim() && ['texto', `Búsqueda: «${f.texto.trim()}»`]].filter(Boolean);

  const cambiar = (campo, v) => { setF((p) => ({ ...p, [campo]: v })); setPagina(1); };
  const limpiar = () => { setF({ eje: '', estado: '', tipo: '', texto: '' }); setPagina(1); };
  const volver = (m) => setModal(m.volverA ? { tipo: 'revisores', trabajoId: m.volverA } : null);

  function exportar() {
    if (!filtrados.length) return d.avisar('error', 'No hay trabajos para exportar con los filtros actuales.');
    const c = (v) => `"${String(v).replace(/"/g, '""')}"`;
    const filas = filtrados.map((x) => [x.codigo, x.titulo, x.eje, x.tipo, x.asignados, x.entregadas, x.estado].map(c).join(','));
    const csv = ['Código,Título,Eje,Tipo,Revisores asignados,Revisiones entregadas,Estado', ...filas].join('\r\n');
    const url = URL.createObjectURL(new Blob([`\uFEFF${csv}`], { type: 'text/csv;charset=utf-8' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = 'trabajos-recibidos.csv';
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    d.avisar('exito', `Listado exportado: ${filtrados.length} ${plural(filtrados.length, 'trabajo', 'trabajos')}.`);
  }

  return (
    <>
      <div className="h4-head">
        <div>
          <h1 className="h4-titulo">Trabajos recibidos</h1>
          <p className="h4-sub">
            {d.filas.length === 0 ? 'Sin trabajos enviados por el momento' : `${d.filas.length} trabajos · ${k.enviados} ${plural(k.enviados, 'enviado', 'enviados')} · ${borradores} ${plural(borradores, 'borrador', 'borradores')} fuera de proceso`}
          </p>
        </div>
        <div className="h4-acciones">
          <button type="button" className="h4-btn sec" onClick={exportar} disabled={d.filas.length === 0}>Exportar listado</button>
          <button type="button" className="h4-btn pri" disabled={marcados.length === 0} onClick={() => setModal({ tipo: 'asignar', ids: marcados })}>
            {marcados.length > 0 ? `Asignar revisores (${marcados.length} ${plural(marcados.length, 'seleccionado', 'seleccionados')})` : 'Asignar revisores'}
          </button>
        </div>
      </div>

      {d.filas.length > 0 && (
        <div className="h4-kpis">
          {[['Enviados', k.enviados, 'var(--in)'], ['En revisión', k.enRevision, 'var(--wa)'], ['Sin revisores', k.sin, 'var(--ac)'], ['Con decisión', k.decision, 'var(--ok)']].map(([n, v, c]) => (
            <div key={n} className="h4-kpi" style={{ borderTopColor: c }}><small>{n}</small><b>{v}</b></div>
          ))}
        </div>
      )}

      <div className="h4-filtros">
        <div>
          <select className="h4-select" aria-label="Filtrar por eje temático" value={f.eje} onChange={(e) => cambiar('eje', e.target.value)}>
            <option value="">Eje: todos</option>
            {EJES.map((x) => <option key={x} value={x}>Eje: {x}</option>)}
          </select>
          <select className="h4-select" aria-label="Filtrar por estado" value={f.estado} onChange={(e) => cambiar('estado', e.target.value)}>
            <option value="">Estado: todos</option>
            {ESTADOS.map((x) => <option key={x} value={x}>Estado: {x}</option>)}
          </select>
          <select className="h4-select" aria-label="Filtrar por tipo de trabajo" value={f.tipo} onChange={(e) => cambiar('tipo', e.target.value)}>
            <option value="">Tipo: todos</option>
            {TIPOS.map((x) => <option key={x} value={x}>Tipo: {x}</option>)}
          </select>
        </div>
        <input type="search" className="h4-input h4-buscar" placeholder="Buscar por código, título o autor…" aria-label="Buscar por código, título o autor" value={f.texto} onChange={(e) => cambiar('texto', e.target.value)} />
      </div>

      {chips.length > 0 && (
        <div className="h4-chips">
          <span>Filtros activos:</span>
          {chips.map(([campo, texto]) => (
            <span key={campo} className="h4-chip">{texto}<button type="button" aria-label={`Quitar filtro ${texto}`} onClick={() => cambiar(campo, '')}>×</button></span>
          ))}
          <button type="button" className="h4-link" onClick={limpiar}>Limpiar todo</button>
        </div>
      )}

      {d.filas.length === 0 && (
        <Vacio titulo="Todavía no hay trabajos enviados" texto="Cuando los autores envíen sus trabajos aparecerán aquí para asignar revisores.">
          <button type="button" className="h4-btn sec" onClick={() => irA('configuracion')}>Revisar la configuración de la edición</button>
        </Vacio>
      )}
      {d.filas.length > 0 && filtrados.length === 0 && (
        <Vacio titulo="Ningún trabajo coincide con los filtros" texto="Pruebe con otros filtros o limpie la búsqueda para ver todos los trabajos.">
          <button type="button" className="h4-btn sec" onClick={limpiar}>Limpiar filtros</button>
        </Vacio>
      )}

      {filtrados.length > 0 && (
        <>
          <div className="h4-caja">
            <div className="h4-scroll">
              <table className="h4-tabla">
                <caption className="h4-solo">Trabajos recibidos</caption>
                <thead>
                  <tr>
                    <th className="chk">
                      <input type="checkbox" aria-label="Seleccionar todos los trabajos asignables de esta página" ref={(el) => { if (el) el.indeterminate = nMarc > 0 && !todos; }} checked={todos} disabled={delaPagina.length === 0}
                        onChange={(e) => { const ids = delaPagina.map((x) => x.id); setSel((p) => (e.target.checked ? [...new Set([...p, ...ids])] : p.filter((id) => !ids.includes(id)))); }} />
                    </th>
                    <th>Código</th><th>Título</th><th>Eje</th><th>Tipo</th><th>Revisores</th><th>Estado</th>
                  </tr>
                </thead>
                <tbody>
                  {pg.visibles.map((x) => {
                    const ok = asignable(x);
                    const marcado = marcados.includes(x.id);
                    return (
                      <tr key={x.id} className={marcado ? 'h4-sel' : ''}>
                        <td className="chk">
                          <input type="checkbox" checked={marcado} disabled={!ok} title={ok ? '' : `No se puede asignar: el trabajo está en estado «${x.estado}».`} aria-label={`Seleccionar ${x.codigo}`} onChange={() => setSel((p) => (p.includes(x.id) ? p.filter((id) => id !== x.id) : [...p, x.id]))} />
                        </td>
                        <td>{x.codigo}</td>
                        <td className="h4-bold">{x.titulo}</td>
                        <td>{x.eje}</td>
                        <td>{x.tipo}</td>
                        <td>
                          {x.asignados === 0 && ok && <button type="button" className="h4-celda-btn rojo" aria-label={`Asignar revisores a ${x.codigo}`} onClick={() => setModal({ tipo: 'asignar', ids: [x.id] })}>Sin asignar</button>}
                          {x.asignados === 0 && !ok && <span className="h4-suave">—</span>}
                          {x.asignados > 0 && (
                            <button type="button" className="h4-celda-btn" aria-label={`Ver revisores de ${x.codigo}`} onClick={() => setModal({ tipo: 'revisores', trabajoId: x.id })}>
                              {x.asignados} {plural(x.asignados, 'asignado', 'asignados')} · {x.entregadas} {plural(x.entregadas, 'entregada', 'entregadas')}
                            </button>
                          )}
                        </td>
                        <td>
                          <span className={`h4-badge ${x.estado === 'En revisión' ? 'revision' : x.estado}`}>{x.estado}</span>
                          {/* Con revisiones entregadas, el comité revisa el consolidado y decide (HU-5). */}
                          {x.entregadas > 0 && (
                            <Link className="h4-link" to={`/comite/trabajos/${x.id}/consolidado`} aria-label={`Ver consolidado y dictamen de ${x.codigo}`}> Consolidado</Link>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
          <Paginacion pagina={pg.actual} total={pg.total} inicio={pg.inicio} mostrados={pg.visibles.length} cantidad={filtrados.length} nombre={plural(filtrados.length, 'trabajo', 'trabajos')} extra={marcados.length ? `${marcados.length} ${plural(marcados.length, 'seleccionado', 'seleccionados')}` : ''} onCambiar={setPagina} />
        </>
      )}

      {modal?.tipo === 'asignar' && <ModalAsignar d={d} ids={modal.ids} onCerrar={() => volver(modal)} onHecho={(ids) => setSel((p) => p.filter((id) => !ids.includes(id)))} />}
      {modal?.tipo === 'revisores' && <ModalRevisoresTrabajo d={d} trabajoId={modal.trabajoId} onCerrar={() => setModal(null)} onAccion={(asigId, modo) => setModal({ tipo: 'motivo', modo, asigId, volverA: modal.trabajoId })} onAgregar={(id) => setModal({ tipo: 'asignar', ids: [id], volverA: id })} />}
      {modal?.tipo === 'motivo' && <ModalMotivo d={d} modo={modal.modo} asigId={modal.asigId} onCerrar={() => volver(modal)} />}
    </>
  );
}
