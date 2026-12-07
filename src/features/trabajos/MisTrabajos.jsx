import { useEffect, useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { getCurrentParticipant } from '../../shared/cuentaServicio';
import {
  autoresDeTrabajo,
  cuentaRegresiva,
  diasRestantes,
  fechaCorta,
  fechaLegible,
  obtenerEdicion,
  obtenerMisTrabajos,
} from './trabajosServicio';
import './Trabajos.css';
import './MisTrabajos.css';

const filtros = ['Todos', 'Borrador', 'Enviado', 'En revisión', 'Aceptado'];

// Trabajo del API -> datos que muestra la tarjeta.
function paraTarjeta(trabajo) {
  const fecha = fechaLegible(trabajo.updatedAt);
  const esBorrador = trabajo.estado === 'Borrador';
  return {
    id: trabajo.id,
    codigo: trabajo.codigo || trabajo.id,
    titulo: trabajo.titulo?.trim() || 'Trabajo sin título',
    autores: autoresDeTrabajo(trabajo).map((autor) => autor.nombre).join(', '),
    eje: trabajo.eje || 'Eje temático pendiente',
    tipo: trabajo.tipo || 'Tipo pendiente',
    estado: trabajo.estado || 'Borrador',
    detalle: esBorrador
      ? `No enviado · borrador guardado${fecha ? ` el ${fecha}` : ''}`
      : `Enviado el ${fecha || 'fecha no disponible'}`,
  };
}

export default function MisTrabajos() {
  const registration = getCurrentParticipant();
  const isAuthor = ['autor', 'ambos'].includes(registration?.rolParticipacion);
  const [trabajos, setTrabajos] = useState([]);
  const [recepcion, setRecepcion] = useState(null);
  const [edicion, setEdicion] = useState(null);
  const [cargando, setCargando] = useState(true);
  const [errorCarga, setErrorCarga] = useState('');
  const [filtro, setFiltro] = useState('Todos');
  const [busqueda, setBusqueda] = useState('');

  useEffect(() => {
    if (!isAuthor) return undefined;
    let activo = true;
    Promise.all([obtenerMisTrabajos(), obtenerEdicion()])
      .then(([respuesta, edicionApi]) => {
        if (!activo) return;
        setTrabajos((respuesta.trabajos || []).map(paraTarjeta));
        setRecepcion(respuesta.recepcion || null);
        setEdicion(edicionApi);
        setCargando(false);
      })
      .catch((error) => {
        if (!activo) return;
        setErrorCarga(error.message);
        setCargando(false);
      });
    return () => {
      activo = false;
    };
  }, [isAuthor]);

  const sinTrabajos = !cargando && trabajos.length === 0 && !errorCarga;
  const recepcionAbierta = Boolean(recepcion?.abierta);
  const etapaRecepcion = { fecha: recepcion?.fechaLimite, hora: recepcion?.horaLimite };
  const resultados = edicion?.cronograma?.resultados;
  const faltanRecepcion = cuentaRegresiva(etapaRecepcion, '·');
  const diasResultados = diasRestantes(resultados);
  const cierre = `${fechaCorta(etapaRecepcion.fecha)} a las ${etapaRecepcion.hora || ''}`;

  const consulta = busqueda.trim().toLocaleLowerCase();
  const trabajosVisibles = trabajos.filter((trabajo) => {
    const coincideEstado = filtro === 'Todos' || trabajo.estado === filtro;
    const coincideBusqueda = !consulta
      || `${trabajo.codigo} ${trabajo.titulo}`.toLocaleLowerCase().includes(consulta);
    return coincideEstado && coincideBusqueda;
  });

  if (!isAuthor) {
    return <Navigate to="/login" replace />;
  }

  return (
    <section className="mis-trabajos">
      <div className={`trabajos__aviso mis-trabajos__aviso${recepcionAbierta ? ' mis-trabajos__aviso--abierta' : ''}`}>
        {cargando ? (
          <span>Cargando el cronograma de la edición…</span>
        ) : recepcionAbierta ? (
          <>
            <span><strong>Recepción abierta.</strong> Cierra el {cierre}.</span>
            {faltanRecepcion && <strong>{faltanRecepcion}</strong>}
          </>
        ) : (
          <>
            <span>
              <strong>Etapa de revisión.</strong> Los resultados se publican el {fechaCorta(resultados?.fecha)} a las {resultados?.hora}.
            </span>
            {diasResultados !== null && (
              <strong>{diasResultados === 1 ? 'Falta 1 día' : `Faltan ${diasResultados} días`}</strong>
            )}
          </>
        )}
      </div>

      {cargando ? (
        <>
          <header className="mis-trabajos__encabezado">
            <h1>Mis trabajos</h1>
          </header>
          <p className="trabajos__panel mis-trabajos__vacio" role="status">Cargando sus trabajos…</p>
        </>
      ) : errorCarga ? (
        <>
          <header className="mis-trabajos__encabezado">
            <h1>Mis trabajos</h1>
          </header>
          <p className="trabajos__panel mis-trabajos__vacio" role="alert">{errorCarga}</p>
        </>
      ) : sinTrabajos ? (
        <>
          <header className="mis-trabajos__encabezado mis-trabajos__encabezado--vacio">
            <div>
              <h1>Mis trabajos</h1>
              <p>Aún no registra trabajos en esta edición</p>
            </div>
            {recepcionAbierta ? (
              <Link className="mis-trabajos__nuevo" to="/nuevo-trabajo">Nuevo trabajo</Link>
            ) : (
              <button className="mis-trabajos__nuevo" type="button" disabled>
                Nuevo trabajo (recepción cerrada)
              </button>
            )}
          </header>

          <section className="trabajos__panel mis-trabajos__estado-vacio" aria-labelledby="mis-trabajos-vacio-titulo">
            <span className="mis-trabajos__icono-vacio" aria-hidden="true">✎</span>
            <h2 id="mis-trabajos-vacio-titulo">Todavía no tiene trabajos registrados</h2>
            <p>
              Registre su trabajo antes del {cierre}. Puede guardarlo<br />
              como borrador y completarlo después.
            </p>
            <Link className="mis-trabajos__registrar" to="/nuevo-trabajo">
              Registrar mi primer trabajo
            </Link>
            <a className="mis-trabajos__bases" href="/#bases">Revisar las bases del congreso</a>
          </section>
        </>
      ) : (
        <>
          <header className="mis-trabajos__encabezado">
            <div>
              <h1>Mis trabajos</h1>
              <p>{trabajos.length} trabajo{trabajos.length === 1 ? '' : 's'} registrado{trabajos.length === 1 ? '' : 's'} como autor o coautor</p>
            </div>
            {recepcionAbierta ? (
              <Link className="mis-trabajos__nuevo" to="/nuevo-trabajo">Nuevo trabajo</Link>
            ) : (
              <button className="mis-trabajos__nuevo" type="button" disabled>
                Nuevo trabajo (recepción cerrada)
              </button>
            )}
          </header>

          <div className="mis-trabajos__herramientas">
            <div className="mis-trabajos__filtros" aria-label="Filtrar trabajos por estado">
              {filtros.map((opcion) => {
                const total = opcion === 'Todos'
                  ? trabajos.length
                  : trabajos.filter((trabajo) => trabajo.estado === opcion).length;
                return (
                  <button
                    className={filtro === opcion ? 'activo' : ''}
                    type="button"
                    key={opcion}
                    aria-pressed={filtro === opcion}
                    onClick={() => setFiltro(opcion)}
                  >
                    {opcion} · {total}
                  </button>
                );
              })}
            </div>
            <label className="mis-trabajos__busqueda">
              <span className="visually-hidden">Buscar por título o código</span>
              <input
                className="trabajos__campo-control"
                type="search"
                placeholder="Buscar por título o código..."
                value={busqueda}
                onChange={(event) => setBusqueda(event.target.value)}
              />
            </label>
          </div>

          {trabajosVisibles.length > 0 ? (
            <div className="mis-trabajos__lista">
              {trabajosVisibles.map((trabajo) => (
                <article className="trabajos__superficie mis-trabajos__tarjeta" key={trabajo.id}>
                  <div className="mis-trabajos__meta">
                    <span>{trabajo.codigo}</span>
                    <span className={`mis-trabajos__estado mis-trabajos__estado--${trabajo.estado.toLocaleLowerCase().replace(' ', '-')}`}>
                      {trabajo.estado}
                    </span>
                  </div>
                  <h2>
                    <Link to={`/mis-trabajos/${encodeURIComponent(trabajo.id)}`}>
                      {trabajo.titulo}
                    </Link>
                  </h2>
                  <p className="mis-trabajos__autores">{trabajo.autores}</p>
                  <div className="mis-trabajos__etiquetas">
                    <span>{trabajo.eje}</span>
                    <span>{trabajo.tipo}</span>
                  </div>
                  <footer className="mis-trabajos__pie-tarjeta">
                    <span className={trabajo.estado === 'Borrador' ? 'pendiente' : ''}>
                      {trabajo.detalle}
                    </span>
                    <Link
                      className="mis-trabajos__ver-detalle"
                      to={`/mis-trabajos/${encodeURIComponent(trabajo.id)}`}
                    >
                      Ver detalle
                    </Link>
                  </footer>
                </article>
              ))}
            </div>
          ) : (
            <p className="trabajos__panel mis-trabajos__vacio">No se encontraron trabajos con esos criterios.</p>
          )}

          <footer className="trabajos__panel mis-trabajos__paginacion">
            <span>Mostrando {trabajosVisibles.length} de {trabajos.length} trabajos</span>
            <div>
              <button type="button" disabled>Anterior</button>
              <button className="activo" type="button" aria-current="page">1</button>
              <button type="button" disabled>Siguiente</button>
            </div>
          </footer>
        </>
      )}
    </section>
  );
}
