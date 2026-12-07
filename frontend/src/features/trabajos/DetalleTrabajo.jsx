import { useEffect, useState } from 'react';
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom';
import { useRevisiones } from '../revisiones/revisionesContexto';
import { calcularConsolidado, unDecimal } from '../revisiones/consolidado';
import { usePrograma } from '../programa/programaContexto';
import { horaDeTrabajo } from '../programa/programaServicio';
import { formatoFecha } from '../../shared/fechas';
import DialogoConfirmacion from '../../shared/DialogoConfirmacion';
import { getCurrentParticipant } from '../../shared/cuentaServicio';
import {
  autoresDeTrabajo,
  correoCorrespondencia,
  fechaCorta,
  fechaLegible,
  obtenerCriterios,
  obtenerDictamenPublicado,
  obtenerEdicion,
  obtenerMiTrabajo,
  recepcionAbierta,
  retirarTrabajo,
} from './trabajosServicio';
import './Trabajos.css';
import './DetalleTrabajo.css';

export default function DetalleTrabajo() {
  const { trabajoId } = useParams();
  const navigate = useNavigate();
  const registration = getCurrentParticipant();
  const isAuthor = ['autor', 'ambos'].includes(registration?.rolParticipacion);
  const revisionesContexto = useRevisiones();
  const programaContexto = usePrograma();
  const [datos, setDatos] = useState({
    trabajo: null, dictamen: null, criterios: [], edicion: null,
  });
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState(null);
  const [confirmarRetiro, setConfirmarRetiro] = useState(false);
  const [retirando, setRetirando] = useState(false);
  const [errorAccion, setErrorAccion] = useState('');

  useEffect(() => {
    if (!isAuthor) return undefined;
    let activo = true;
    Promise.all([
      obtenerMiTrabajo(trabajoId),
      obtenerDictamenPublicado(trabajoId),
      obtenerCriterios(),
      obtenerEdicion(),
    ])
      .then(([trabajoApi, dictamenApi, criteriosApi, edicionApi]) => {
        if (!activo) return;
        setDatos({ trabajo: trabajoApi, dictamen: dictamenApi, criterios: criteriosApi, edicion: edicionApi });
        setError(null);
        setCargando(false);
      })
      .catch((errorApi) => {
        if (!activo) return;
        setError(errorApi);
        setCargando(false);
      });
    return () => {
      activo = false;
    };
  }, [trabajoId, isAuthor]);

  if (!isAuthor) {
    return <Navigate to="/login" replace />;
  }

  const { trabajo, dictamen, criterios, edicion } = datos;

  if (cargando || error || !trabajo) {
    const noExiste = !cargando && (!error || ['WORK_NOT_FOUND', 'NOT_FOUND'].includes(error.code));
    return (
      <section className="detalle-trabajo">
        <nav className="detalle-trabajo__miga" aria-label="Ruta de navegación">
          <Link to="/mis-trabajos">Mis trabajos</Link>
          <span aria-hidden="true">›</span>
          <span>Detalle del trabajo</span>
        </nav>
        <div className="detalle-trabajo__no-disponible" role={error && !noExiste ? 'alert' : 'status'}>
          {cargando ? (
            <h1>Cargando el trabajo…</h1>
          ) : (
            <>
              <h1>{noExiste ? 'Trabajo no disponible' : 'No se pudo cargar el trabajo'}</h1>
              <p>{noExiste ? 'El trabajo no existe o no pertenece a su cuenta.' : error.message}</p>
              <Link to="/mis-trabajos">Volver a Mis trabajos</Link>
            </>
          )}
        </div>
      </section>
    );
  }

  async function retirar() {
    setRetirando(true);
    setErrorAccion('');
    try {
      await retirarTrabajo(trabajo.id);
      navigate('/mis-trabajos', { replace: true });
    } catch (errorApi) {
      setErrorAccion(errorApi.message);
      setConfirmarRetiro(false);
      setRetirando(false);
    }
  }

  const enRevision = trabajo.estado === 'En revisión';
  const soloLectura = trabajo.estado === 'Enviado';
  const abierta = recepcionAbierta(edicion);
  // Borrador y Enviado se pueden editar o retirar mientras la recepción siga abierta.
  const editable = abierta && ['Borrador', 'Enviado'].includes(trabajo.estado);
  const cronograma = edicion?.cronograma || {};
  const cierreRecepcion = `${fechaCorta(cronograma.recepcion?.fecha)} a las ${cronograma.recepcion?.hora || ''}`;
  const fechaResultados = fechaCorta(cronograma.resultados?.fecha);
  const dictamenPublicado = Boolean(dictamen && dictamen.estado === 'publicado');
  const decisionAceptada = dictamenPublicado
    && ['aceptado', 'aceptado_con_observaciones'].includes(dictamen.decision);
  const aceptado = trabajo.estado === 'Aceptado' || decisionAceptada;
  const rechazado = trabajo.estado === 'Rechazado'
    || (dictamenPublicado && dictamen.decision === 'rechazado');
  const revisionesEnviadas = trabajo
    ? (revisionesContexto?.revisiones || []).filter(
      (revision) => revision.trabajoId === trabajo.id && revision.estado === 'enviada'
    )
    : [];
  const consolidado = calcularConsolidado(revisionesEnviadas, criterios);
  const sesiones = programaContexto?.sesiones || [];
  const sesionAsignada = trabajo && programaContexto?.programa.publicado
    ? sesiones.find((sesion) => sesion.trabajos.includes(trabajo.id))
    : null;
  const posicionEnSesion = sesionAsignada?.trabajos.indexOf(trabajo.id) ?? -1;
  // El API guarda la fecha del último cambio: al enviar, coincide con la fecha de envío.
  const fechaEnvio = trabajo.estado === 'Borrador' ? '' : fechaLegible(trabajo.updatedAt, true);
  const fechaGuardado = fechaLegible(trabajo.updatedAt, true);
  const autorCorrespondencia = correoCorrespondencia(trabajo)
    || registration.email
    || registration.correo;
  const autores = autoresDeTrabajo(trabajo);
  const palabrasClave = Array.isArray(trabajo.palabrasClave) ? trabajo.palabrasClave : [];

  return (
    <section className="detalle-trabajo">
      <nav className="detalle-trabajo__miga" aria-label="Ruta de navegación">
        <Link to="/mis-trabajos">Mis trabajos</Link>
        <span aria-hidden="true">›</span>
        <span>{trabajo.codigo}</span>
      </nav>

      {errorAccion && (
        <p className="detalle-trabajo__error" role="alert">{errorAccion}</p>
      )}

      {soloLectura && !abierta && (
        <div className="detalle-trabajo__aviso-cerrado" role="status">
          <strong>La recepción cerró el {cierreRecepcion}.</strong>
          <span>Este trabajo se muestra en modo lectura y ya no admite cambios. Si necesita corregir un dato, escriba al comité organizador.</span>
        </div>
      )}

      <header className="detalle-trabajo__encabezado">
        <div className="detalle-trabajo__titulo">
          <div className="detalle-trabajo__identificador">
            <span>{trabajo.codigo}</span>
            <span className={`detalle-trabajo__estado${soloLectura ? ' detalle-trabajo__estado--enviado' : enRevision ? ' detalle-trabajo__estado--revision' : aceptado ? ' detalle-trabajo__estado--aceptado' : rechazado ? ' detalle-trabajo__estado--rechazado' : ''}`}>
              {trabajo.estado}
            </span>
            {soloLectura && !abierta && <span className="detalle-trabajo__solo-lectura">Solo lectura</span>}
          </div>
          <h1>{trabajo.titulo?.trim() || 'Trabajo sin título'}</h1>
        </div>
        <div className="detalle-trabajo__acciones">
        {soloLectura && !abierta && (
          <button className="detalle-trabajo__editar" type="button" disabled>
            Editar (no disponible)
          </button>
        )}
        {editable && (
          <>
            <button
              className="detalle-trabajo__retirar"
              type="button"
              onClick={() => setConfirmarRetiro(true)}
              disabled={retirando}
            >
              {retirando ? 'Retirando…' : 'Retirar trabajo'}
            </button>
            <Link
              className="detalle-trabajo__presentacion"
              to={`/nuevo-trabajo?trabajo=${encodeURIComponent(trabajo.id)}`}
            >
              Seguir editando
            </Link>
          </>
        )}
        {aceptado && (
          sesionAsignada ? (
            <Link className="detalle-trabajo__presentacion" to="/programa">
              Ver mi presentación
            </Link>
          ) : (
            <button className="detalle-trabajo__presentacion" type="button" disabled>
              Presentación por asignar
            </button>
          )
        )}
        </div>
      </header>

      {soloLectura ? (
        <div className="detalle-trabajo__columnas detalle-trabajo__columnas--solo-lectura">
          <div className="detalle-trabajo__principal">
            <section className="trabajos__panel detalle-trabajo__panel detalle-trabajo__datos">
              <h2>Datos del trabajo</h2>
              <dl className="detalle-trabajo__metadatos">
                <div>
                  <dt>Tipo</dt>
                  <dd>{trabajo.tipo || 'No especificado'}</dd>
                </div>
                <div>
                  <dt>Eje temático</dt>
                  <dd>{trabajo.eje || 'No especificado'}</dd>
                </div>
                <div>
                  <dt>Enviado</dt>
                  <dd>{fechaEnvio || fechaGuardado || 'Fecha no disponible'}</dd>
                </div>
              </dl>
              <div className="detalle-trabajo__resumen">
                <h3>Resumen</h3>
                <p>{trabajo.resumen?.trim() || 'No se registró un resumen para este trabajo.'}</p>
              </div>
              {palabrasClave.length > 0 && (
                <ul className="detalle-trabajo__etiquetas" aria-label="Palabras clave">
                  {palabrasClave.map((palabra) => <li key={palabra}>{palabra}</li>)}
                </ul>
              )}
              <div className="detalle-trabajo__autores-lectura">
                <h3>Coautores</h3>
                <p>
                  {autores.map((autor, index) => (
                    <span key={autor.correo || autor.nombre}>
                      {index > 0 && ' · '}
                      {autor.nombre}
                      {(autor.correo || '').toLocaleLowerCase() === (autorCorrespondencia || '').toLocaleLowerCase()
                        ? ' (correspondencia)'
                        : ''}
                    </span>
                  ))}
                </p>
              </div>
            </section>
          </div>

          <aside className="detalle-trabajo__lateral">
            <section className="trabajos__panel detalle-trabajo__panel detalle-trabajo__campos-bloqueados">
              <span className="detalle-trabajo__sobrelinea">Campos bloqueados</span>
              <p>
                {abierta
                  ? `Puede editarlo o retirarlo hasta el ${cierreRecepcion}. Si lo edita, vuelve a borrador y debe enviarlo otra vez.`
                  : 'Título, tipo, eje temático, resumen, palabras clave, coautores y enlace al documento.'}
              </p>
            </section>
            <section className="trabajos__panel detalle-trabajo__panel detalle-trabajo__que-sigue">
              <span className="detalle-trabajo__sobrelinea">Qué sigue</span>
              <p>El comité asignará revisores. Recibirá un correo cuando se publique la decisión, el {fechaResultados}.</p>
            </section>
          </aside>
        </div>
      ) : aceptado ? (
        <div className="detalle-trabajo__columnas detalle-trabajo__columnas--aceptado">
          <div className="detalle-trabajo__principal">
            <section className="detalle-trabajo__resultado">
              <span className="detalle-trabajo__sobrelinea">
                Resultado publicado{dictamen?.fecha ? ` el ${formatoFecha(dictamen.fecha)}` : ''}
              </span>
              <h2>Trabajo aceptado para el programa del congreso</h2>
              <p>
                {dictamen?.retroalimentacion
                  || 'El comité ha aceptado este trabajo. Consulte los comentarios de los revisores y atiéndalos para preparar su presentación.'}
              </p>
              {sesionAsignada && (
                <p className="detalle-trabajo__sesion">
                  Sesión asignada: {sesionAsignada.nombre}, {formatoFecha(sesionAsignada.fecha)},
                  {' '}{horaDeTrabajo(sesionAsignada, posicionEnSesion)}, Sala {sesionAsignada.sala}.
                </p>
              )}
            </section>

            <section className="trabajos__panel detalle-trabajo__panel detalle-trabajo__retroalimentacion">
              <h2>Retroalimentación consolidada de los revisores</h2>
              {consolidado.filas.length > 0 ? (
                <ul>
                  {consolidado.filas.map((revision, index) => (
                    <li key={revision.id}>
                      <span>Revisor {index + 1} · {revision.recomendacion.replaceAll('_', ' ')}</span>
                      <p>{revision.comentarioAutor?.trim() || 'Sin comentarios para el autor.'}</p>
                    </li>
                  ))}
                </ul>
              ) : (
                <p>No hay comentarios de revisión disponibles para este trabajo.</p>
              )}
            </section>
          </div>

          <aside className="detalle-trabajo__lateral">
            <section className="trabajos__panel detalle-trabajo__panel detalle-trabajo__puntajes">
              <span className="detalle-trabajo__sobrelinea">Puntaje por criterio</span>
              {consolidado.filas.length > 0 ? (
                <>
                  <dl>
                    {criterios.map((criterio, index) => (
                      <div key={criterio.id}>
                        <dt>{criterio.nombre} ({criterio.peso} %)</dt>
                        <dd>{unDecimal(consolidado.promedioPorCriterio[index])}</dd>
                      </div>
                    ))}
                  </dl>
                  <div className="detalle-trabajo__promedio">
                    <span>Promedio ponderado</span>
                    <strong>{unDecimal(consolidado.promedio)}</strong>
                  </div>
                </>
              ) : (
                <p>Los puntajes de evaluación no están disponibles.</p>
              )}
            </section>

            <section className="trabajos__panel detalle-trabajo__panel detalle-trabajo__siguiente-paso">
              <span className="detalle-trabajo__sobrelinea">Siguiente paso</span>
              <p>
                {sesionAsignada
                  ? 'Prepare su presentación para la sesión asignada. La entrega de la versión final todavía no está habilitada.'
                  : 'La información de presentación y entrega de versión final todavía no está disponible.'}
              </p>
              <button type="button" disabled title="La carga de versiones finales aún no está habilitada.">
                Subir versión final
              </button>
            </section>
          </aside>
        </div>
      ) : rechazado ? (
        <div className="detalle-trabajo__columnas detalle-trabajo__columnas--rechazado">
          <div className="detalle-trabajo__principal">
            <section className="detalle-trabajo__resultado detalle-trabajo__resultado--rechazado">
              <span className="detalle-trabajo__sobrelinea">
                Resultado publicado{dictamen?.fecha ? ` el ${formatoFecha(dictamen.fecha)}` : ''}
              </span>
              <h2>Trabajo no aceptado en esta edición</h2>
              <p>
                {dictamen?.retroalimentacion
                  || 'El comité no ha aceptado este trabajo en esta edición. Revise las observaciones de los evaluadores para futuras convocatorias.'}
              </p>
            </section>

            <section className="trabajos__panel detalle-trabajo__panel detalle-trabajo__retroalimentacion">
              <h2>Retroalimentación consolidada de los revisores</h2>
              {consolidado.filas.length > 0 ? (
                <ul>
                  {consolidado.filas.map((revision, index) => (
                    <li key={revision.id}>
                      <span>Revisor {index + 1} · {revision.recomendacion.replaceAll('_', ' ')}</span>
                      <p>{revision.comentarioAutor?.trim() || 'Sin comentarios para el autor.'}</p>
                    </li>
                  ))}
                </ul>
              ) : (
                <p>No hay comentarios de revisión disponibles para este trabajo.</p>
              )}
            </section>
          </div>

          <aside className="detalle-trabajo__lateral">
            <section className="trabajos__panel detalle-trabajo__panel detalle-trabajo__puntajes detalle-trabajo__puntajes--rechazado">
              <span className="detalle-trabajo__sobrelinea">Puntaje por criterio</span>
              {consolidado.filas.length > 0 ? (
                <>
                  <dl>
                    {criterios.map((criterio, index) => (
                      <div key={criterio.id}>
                        <dt>{criterio.nombre} ({criterio.peso} %)</dt>
                        <dd>{unDecimal(consolidado.promedioPorCriterio[index])}</dd>
                      </div>
                    ))}
                  </dl>
                  <div className="detalle-trabajo__promedio">
                    <span>Promedio ponderado</span>
                    <strong>{unDecimal(consolidado.promedio)}</strong>
                  </div>
                </>
              ) : (
                <p>Los puntajes de evaluación no están disponibles.</p>
              )}
            </section>

            <section className="trabajos__panel detalle-trabajo__panel detalle-trabajo__siguiente-paso detalle-trabajo__aclaracion">
              <span className="detalle-trabajo__sobrelinea">¿Tiene dudas?</span>
              <p>
                Puede solicitar una aclaración al comité organizador dentro de los 5 días siguientes a la publicación.
              </p>
              <a href={`mailto:congreso@ulima.edu.pe?subject=${encodeURIComponent(`Aclaración de dictamen · ${trabajo.codigo}`)}`}>
                Escribir al comité
              </a>
            </section>
          </aside>
        </div>
      ) : (
      <div className="detalle-trabajo__columnas">
        <div className="detalle-trabajo__principal">
          <section className="trabajos__panel detalle-trabajo__panel detalle-trabajo__datos">
            <h2>Datos del trabajo</h2>
            <dl className="detalle-trabajo__metadatos">
              <div>
                <dt>Tipo</dt>
                <dd>{trabajo.tipo || 'No especificado'}</dd>
              </div>
              <div>
                <dt>Eje temático</dt>
                <dd>{trabajo.eje || 'No especificado'}</dd>
              </div>
              <div>
                <dt>{enRevision ? 'Enviado' : 'Guardado'}</dt>
                <dd>{enRevision ? (fechaEnvio || 'Fecha no disponible') : (fechaGuardado || 'Fecha no disponible')}</dd>
              </div>
            </dl>
            <div className="detalle-trabajo__resumen">
              <h3>Resumen</h3>
              <p>{trabajo.resumen?.trim() || 'No se registró un resumen para este trabajo.'}</p>
            </div>
            {palabrasClave.length > 0 && (
              <ul className="detalle-trabajo__etiquetas" aria-label="Palabras clave">
                {palabrasClave.map((palabra) => <li key={palabra}>{palabra}</li>)}
              </ul>
            )}
          </section>

          <section className="trabajos__panel detalle-trabajo__panel detalle-trabajo__autores">
            <h2>Autores</h2>
            <ul>
              {autores.map((autor) => (
                <li key={autor.correo || autor.nombre}>
                  <span>
                    <strong>{autor.nombre}</strong>
                    {autor.institucion && <span> · {autor.institucion}</span>}
                  </span>
                  <small>
                    {(autor.correo || '').toLocaleLowerCase() === (autorCorrespondencia || '').toLocaleLowerCase()
                      ? 'Autor de correspondencia'
                      : 'Coautor'}
                  </small>
                </li>
              ))}
            </ul>
          </section>
        </div>

        <aside className="detalle-trabajo__lateral">
          <section className={`trabajos__panel detalle-trabajo__dictamen${enRevision ? ' detalle-trabajo__dictamen--revision' : ''}`}>
            <span className="detalle-trabajo__sobrelinea">Dictamen</span>
            <h2>{enRevision ? 'En revisión' : 'Borrador'}</h2>
            <p>
              {enRevision
                ? `La retroalimentación se mostrará aquí cuando el comité publique la decisión, el ${fechaResultados} a las ${cronograma.resultados?.hora || ''}.`
                : 'Este trabajo todavía no se ha enviado al comité. Puede continuar editándolo desde Nuevo trabajo.'}
            </p>
          </section>

          <section className="trabajos__panel detalle-trabajo__panel detalle-trabajo__seguimiento">
            <span className="detalle-trabajo__sobrelinea">Seguimiento</span>
            <ol>
              {enRevision ? (
                <>
                  <li className="completado">
                    <strong>Enviado al comité</strong>
                    <span>{fechaEnvio || 'Fecha de envío no disponible'}</span>
                  </li>
                  <li className="activo">
                    <strong>Revisión en curso</strong>
                    <span>El trabajo está pendiente de dictamen.</span>
                  </li>
                  <li>
                    <strong>Publicación de resultados</strong>
                    <span>{fechaResultados}</span>
                  </li>
                </>
              ) : (
                <li className="activo">
                  <strong>Borrador guardado</strong>
                  <span>{fechaGuardado || 'Fecha de guardado no disponible'}</span>
                </li>
              )}
            </ol>
          </section>
        </aside>
      </div>
      )}

      <DialogoConfirmacion
        abierto={confirmarRetiro}
        titulo="¿Retirar este trabajo?"
        mensaje={`Se eliminará «${trabajo.titulo?.trim() || trabajo.codigo}» de sus trabajos. Esta acción no se puede deshacer.`}
        textoConfirmar={retirando ? 'Retirando…' : 'Retirar trabajo'}
        textoCancelar="Cancelar"
        onConfirmar={retirar}
        onCancelar={() => setConfirmarRetiro(false)}
      />
    </section>
  );
}
