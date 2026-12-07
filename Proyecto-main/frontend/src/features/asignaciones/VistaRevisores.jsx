import { useId, useState } from 'react';
import { EJES } from './constantes';
import { errCorreo, norm, paginar, plural } from './utilidades';
import { Modal, Paginacion, Vacio } from './Comunes';

export function Revisores({ d }) {
  const [f, setF] = useState({ linea: '', inst: '', venc: false, texto: '' });
  const [pagina, setPagina] = useState(1);
  const [invitando, setInvitando] = useState(false);
  const [correo, setCorreo] = useState('');
  const [intento, setIntento] = useState(false);
  const idCorreo = useId();

  const asignadas = d.revs.reduce((s, r) => s + r.asignadas, 0);
  const vencidas = d.revs.reduce((s, r) => s + r.vencidas, 0);
  const conVenc = d.revs.filter((r) => r.vencidas > 0).length;
  const instituciones = [...new Set(d.revs.map((r) => r.inst))].sort((a, b) => a.localeCompare(b, 'es'));
  const q = norm(f.texto.trim());
  const filtrados = d.revs.filter((r) => (!f.linea || r.lineas.includes(f.linea)) && (!f.inst || r.inst === f.inst) && (!f.venc || r.vencidas > 0) && (!q || norm([r.nombre, r.inst, ...r.lineas].join(' ')).includes(q)));
  const pg = paginar(filtrados, pagina);
  const hayFiltros = Boolean(f.linea || f.inst || f.venc || f.texto.trim());
  const cambiar = (campo, v) => { setF((p) => ({ ...p, [campo]: v })); setPagina(1); };
  const eCorreo = errCorreo(correo);

  function invitar(ev) {
    ev.preventDefault();
    setIntento(true);
    if (eCorreo) return;
    d.avisar('exito', `Invitación enviada a ${correo.trim()}.`);
    setInvitando(false);
    setCorreo('');
    setIntento(false);
  }

  return (
    <>
      <div className="h4-head">
        <div>
          <h1 className="h4-titulo">Revisores</h1>
          <p className="h4-sub">{d.revs.length} {plural(d.revs.length, 'revisor registrado', 'revisores registrados')} · {asignadas} {plural(asignadas, 'revisión asignada', 'revisiones asignadas')} · {vencidas} {plural(vencidas, 'vencida', 'vencidas')}</p>
        </div>
        <div className="h4-acciones"><button type="button" className="h4-btn sec" onClick={() => setInvitando(true)}>Invitar revisor</button></div>
      </div>

      <div className="h4-filtros">
        <div>
          <select className="h4-select" aria-label="Filtrar por línea de interés" value={f.linea} onChange={(e) => cambiar('linea', e.target.value)}>
            <option value="">Línea: todas</option>
            {EJES.map((x) => <option key={x} value={x}>Línea: {x}</option>)}
          </select>
          <select className="h4-select" aria-label="Filtrar por institución" value={f.inst} onChange={(e) => cambiar('inst', e.target.value)}>
            <option value="">Institución: todas</option>
            {instituciones.map((x) => <option key={x} value={x}>Institución: {x}</option>)}
          </select>
          <button type="button" className={`h4-toggle${f.venc ? ' on' : ''}`} aria-pressed={f.venc} onClick={() => cambiar('venc', !f.venc)}>Con revisiones vencidas · {conVenc}</button>
        </div>
        <input type="search" className="h4-input h4-buscar" placeholder="Buscar revisor…" aria-label="Buscar revisor por nombre, institución o línea de interés" value={f.texto} onChange={(e) => cambiar('texto', e.target.value)} />
      </div>

      {filtrados.length === 0 ? (
        <Vacio titulo={hayFiltros ? 'Ningún revisor coincide con los filtros' : 'Todavía no hay revisores registrados'} texto={hayFiltros ? 'Pruebe con otros filtros o limpie la búsqueda para ver a todos los revisores.' : 'Invite a los primeros revisores para poder asignarles trabajos.'}>
          {hayFiltros && <button type="button" className="h4-btn sec" onClick={() => { setF({ linea: '', inst: '', venc: false, texto: '' }); setPagina(1); }}>Limpiar filtros</button>}
        </Vacio>
      ) : (
        <>
          <div className="h4-caja">
            <div className="h4-scroll">
              <table className="h4-tabla">
                <caption className="h4-solo">Revisores y su carga de revisiones</caption>
                <thead><tr><th>Revisor</th><th>Institución</th><th>Líneas de interés</th><th className="num">Asignadas</th><th className="num">Entregadas</th><th className="num">Vencidas</th></tr></thead>
                <tbody>
                  {pg.visibles.map((r) => (
                    <tr key={r.id}>
                      <td><strong>{r.nombre}</strong></td>
                      <td>{r.inst}</td>
                      <td className="h4-suave">{r.lineas.join(' · ')}</td>
                      <td className="num">{r.asignadas}</td>
                      <td className={`num${r.entregadas > 0 ? ' h4-verde' : ''}`}>{r.entregadas}</td>
                      <td className={`num${r.vencidas > 0 ? ' h4-rojo' : ''}`}>{r.vencidas}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
          <Paginacion pagina={pg.actual} total={pg.total} inicio={pg.inicio} mostrados={pg.visibles.length} cantidad={filtrados.length} nombre={plural(filtrados.length, 'revisor', 'revisores')} onCambiar={setPagina} />
        </>
      )}

      {invitando && (
        <Modal titulo="Invitar revisor" subtitulo="Le enviaremos un enlace para crear su cuenta como revisor." onCerrar={() => setInvitando(false)}
          pie={<div className="h4-acciones"><button type="button" className="h4-btn sec" onClick={() => setInvitando(false)}>Cancelar</button><button type="submit" form={`${idCorreo}-f`} className="h4-btn pri">Enviar invitación</button></div>}>
          <form id={`${idCorreo}-f`} onSubmit={invitar} noValidate>
            <div className="h4-campo">
              <label htmlFor={idCorreo}>Correo del revisor *</label>
              <input id={idCorreo} type="email" className={`h4-input${intento && eCorreo ? ' h4-err' : ''}`} value={correo} aria-invalid={intento && Boolean(eCorreo)} onChange={(e) => setCorreo(e.target.value)} placeholder="nombre@universidad.edu.pe" />
              {intento && eCorreo && <span className="h4-msg-err">{eCorreo}</span>}
            </div>
          </form>
        </Modal>
      )}
    </>
  );
}
