import { useEffect, useState } from 'react';
import { Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import { getCurrentParticipant } from '../../shared/cuentaServicio';
import {
  actualizarTrabajo,
  coautorDesdeApi,
  coautorParaApi,
  correoCorrespondencia,
  cuentaRegresiva,
  fechaCorta,
  obtenerEdicion,
  obtenerMiTrabajo,
  obtenerTipos,
  recepcionAbierta,
} from './trabajosServicio';
import './Trabajos.css';
import './Coautores.css';

function correoValido(correo) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo);
}

// Integrado en Nuevo trabajo (paso 3) recibe el trabajo por props;
// en su propia ruta (/nuevo-trabajo/coautores?trabajo=ID) lo pide al API.
export default function Coautores({
  integrado = false,
  trabajoIntegrado = null,
  onVolver,
  onBorradorActualizado,
}) {
  const [searchParams] = useSearchParams();
  const idParam = searchParams.get('trabajo');
  const registration = getCurrentParticipant();
  const isAuthor = ['autor', 'ambos'].includes(registration?.rolParticipacion);
  const [trabajoCargado, setTrabajoCargado] = useState(null);
  const [tipos, setTipos] = useState([]);
  const [edicion, setEdicion] = useState(null);
  const [cargando, setCargando] = useState(true);
  const [errorCarga, setErrorCarga] = useState('');
  const necesitaTrabajo = !integrado && Boolean(idParam);

  useEffect(() => {
    if (!isAuthor) return undefined;
    let activo = true;
    Promise.all([
      obtenerTipos(),
      obtenerEdicion(),
      necesitaTrabajo ? obtenerMiTrabajo(idParam) : Promise.resolve(null),
    ])
      .then(([tiposApi, edicionApi, trabajoApi]) => {
        if (!activo) return;
        setTipos(tiposApi);
        setEdicion(edicionApi);
        setTrabajoCargado(trabajoApi);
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
  }, [idParam, isAuthor, necesitaTrabajo]);

  if (!isAuthor) {
    return <Navigate to="/login" replace />;
  }

  if (!integrado && !idParam) {
    return <Navigate to="/nuevo-trabajo" replace />;
  }

  const trabajo = integrado ? trabajoIntegrado : trabajoCargado;

  if (cargando || errorCarga || !trabajo) {
    return (
      <section className={`coautores${integrado ? ' coautores--integrado' : ''}`}>
        {cargando
          ? <p className="coautores__mensaje" role="status">Cargando coautores…</p>
          : <p className="coautores__error-general" role="alert">{errorCarga || 'No se encontró el trabajo.'}</p>}
      </section>
    );
  }

  return (
    <EditorCoautores
      key={trabajo.id}
      integrado={integrado}
      trabajo={trabajo}
      tipos={tipos}
      edicion={edicion}
      registration={registration}
      onVolver={onVolver}
      onBorradorActualizado={onBorradorActualizado}
    />
  );
}

function EditorCoautores({
  integrado,
  trabajo,
  tipos,
  edicion,
  registration,
  onVolver,
  onBorradorActualizado,
}) {
  const navigate = useNavigate();
  const autorPrincipal = coautorDesdeApi(trabajo.autor);
  const email = autorPrincipal.correo || (registration?.email || registration?.correo || '').toLowerCase();

  const [coautores, setCoautores] = useState(() => (
    (Array.isArray(trabajo.coautores) ? trabajo.coautores.map(coautorDesdeApi) : [])
      .filter((coautor) => coautor.correo?.toLowerCase() !== email.toLowerCase())
  ));
  const [autorCorrespondencia, setAutorCorrespondencia] = useState(
    correoCorrespondencia(trabajo) || email
  );
  const [nuevoCoautor, setNuevoCoautor] = useState({
    nombre: '',
    correo: '',
    institucion: registration?.institucion || '',
  });
  const [errores, setErrores] = useState({});
  const [mensaje, setMensaje] = useState('');
  const [errorApi, setErrorApi] = useState('');
  const [guardando, setGuardando] = useState(false);
  const [editandoCorreo, setEditandoCorreo] = useState('');

  const autores = [
    {
      nombre: autorPrincipal.nombre || `${registration?.nombres || ''} ${registration?.apellidos || ''}`.trim(),
      correo: email,
      institucion: autorPrincipal.institucion || registration?.institucion || 'Universidad de Lima',
    },
    ...coautores,
  ];
  const tipo = tipos.find((item) => item.nombre === trabajo.tipo);
  const maxCoautores = tipo?.maximo ?? 4;
  const recepcion = edicion?.cronograma?.recepcion;
  const abierta = recepcionAbierta(edicion);
  const faltan = cuentaRegresiva(recepcion, '-');

  function actualizarNuevoCoautor(event) {
    const { name, value } = event.target;
    setNuevoCoautor((actual) => ({ ...actual, [name]: value }));
    setErrores((actuales) => ({ ...actuales, [name]: '' }));
    setMensaje('');
  }

  function agregarCoautor(event) {
    event.preventDefault();
    const nuevosErrores = {};
    const nombre = nuevoCoautor.nombre.trim();
    const correo = nuevoCoautor.correo.trim().toLowerCase();
    const institucion = nuevoCoautor.institucion.trim();

    if (!nombre) nuevosErrores.nombre = 'Ingrese el nombre completo.';
    if (!correo) {
      nuevosErrores.correo = 'Ingrese el correo del coautor.';
    } else if (!correoValido(correo)) {
      nuevosErrores.correo = 'Ingrese un correo válido.';
    } else if (autores.some((autor) => (
      autor.correo.toLowerCase() === correo && autor.correo !== editandoCorreo
    ))) {
      nuevosErrores.correo = 'Este correo ya figura entre los autores del trabajo.';
    }
    if (!institucion) nuevosErrores.institucion = 'Ingrese la institución.';
    if (!editandoCorreo && coautores.length >= maxCoautores) {
      nuevosErrores.limite = `El trabajo admite hasta ${maxCoautores} coautores además del autor principal.`;
    }

    setErrores(nuevosErrores);
    if (Object.keys(nuevosErrores).length > 0) return;

    if (editandoCorreo) {
      setCoautores((actuales) => actuales.map((autor) => (
        autor.correo === editandoCorreo ? { nombre, correo, institucion } : autor
      )));
      if (autorCorrespondencia === editandoCorreo) setAutorCorrespondencia(correo);
      setEditandoCorreo('');
    } else {
      setCoautores((actuales) => [...actuales, { nombre, correo, institucion }]);
    }
    setNuevoCoautor({
      nombre: '',
      correo: '',
      institucion: registration?.institucion || '',
    });
    setErrores({});
    setMensaje('');
  }

  function editarCoautor(autor) {
    setNuevoCoautor({
      nombre: autor.nombre,
      correo: autor.correo,
      institucion: autor.institucion,
    });
    setEditandoCorreo(autor.correo);
    setErrores({});
    setMensaje('');
  }

  async function guardarYContinuar() {
    if (!autores.some((autor) => autor.correo === autorCorrespondencia)) {
      setErrores({ correspondencia: 'Seleccione un autor de correspondencia.' });
      return;
    }

    setGuardando(true);
    setErrorApi('');
    setMensaje('');
    try {
      const actualizado = await actualizarTrabajo(trabajo.id, {
        coautores: coautores.map(coautorParaApi),
        autorCorrespondencia,
      });
      if (onBorradorActualizado) {
        onBorradorActualizado(actualizado);
      } else {
        navigate(`/nuevo-trabajo?trabajo=${encodeURIComponent(actualizado.id)}`);
      }
    } catch (error) {
      setErrorApi(error.message);
    } finally {
      setGuardando(false);
    }
  }

  function volverADatosGenerales() {
    if (onVolver) {
      onVolver();
      return;
    }

    navigate(`/nuevo-trabajo?trabajo=${encodeURIComponent(trabajo.id)}`, { state: { editarBorrador: true } });
  }

  return (
    <section className={`coautores${integrado ? ' coautores--integrado' : ''}`}>
      {!integrado && <div className="trabajos__aviso coautores__aviso">
        <span>
          <strong>{abierta ? 'Recepción abierta.' : 'Recepción cerrada.'}</strong>
          {' '}{abierta ? 'Cierra' : 'Cerró'} el {fechaCorta(recepcion?.fecha)} a las {recepcion?.hora}.
        </span>
        {abierta && faltan && <strong>{faltan}</strong>}
      </div>}

      <header className="coautores__encabezado">
        <div>
          <h1>Coautores</h1>
          <p>Paso 3 de 3 · {trabajo.codigo} · {trabajo.tipo || 'Tipo pendiente'} (hasta {maxCoautores} coautores)</p>
        </div>
        <div className="coautores__acciones">
          <button
            className="coautores__boton coautores__boton--secundario"
            type="button"
            onClick={volverADatosGenerales}
          >
            Volver a datos generales
          </button>
          <button
            className="coautores__boton coautores__boton--primario"
            type="button"
            onClick={guardarYContinuar}
            disabled={guardando || !abierta}
          >
            {guardando ? 'Guardando…' : 'Continuar'}
          </button>
        </div>
      </header>

      {mensaje && <p className="coautores__mensaje" role="status">{mensaje}</p>}
      {errorApi && <p className="coautores__error-general" role="alert">{errorApi}</p>}
      {errores.correspondencia && <p className="coautores__error-general" role="alert">{errores.correspondencia}</p>}

      <div className="coautores__contenido">
        <section className="trabajos__panel coautores__lista" aria-label="Autores del trabajo">
          <div className="coautores__tabla-cabecera" aria-hidden="true">
            <span>Nombre completo</span>
            <span>Correo</span>
            <span>Institución</span>
            <span>Correspondencia</span>
            <span />
          </div>

          {coautores.map((autor) => (
            <div className="coautores__fila" key={autor.correo}>
              <strong>{autor.nombre || 'Autor principal'}</strong>
              <span className="coautores__correo">{autor.correo}</span>
              <span>{autor.institucion}</span>
              <label className="coautores__seleccion-correspondencia">
                <input
                  type="radio"
                  name="autorCorrespondencia"
                  value={autor.correo}
                  checked={autorCorrespondencia === autor.correo}
                  onChange={() => {
                    setAutorCorrespondencia(autor.correo);
                    setErrores((actuales) => ({ ...actuales, correspondencia: '' }));
                  }}
                />
                <span>{autorCorrespondencia === autor.correo ? 'Autor de correspondencia' : 'Marcar'}</span>
              </label>
              <button
                className="coautores__accion-texto"
                type="button"
                onClick={() => editarCoautor(autor)}
                aria-label={`Editar a ${autor.nombre}`}
              >
                Editar
              </button>
            </div>
          ))}

          <form className="coautores__formulario" onSubmit={agregarCoautor} noValidate>
            <h2>Agregar coautor</h2>
            <div className="coautores__campos">
              <label>
                <span>Nombre completo</span>
                <input
                  className="trabajos__campo-control"
                  name="nombre"
                  value={nuevoCoautor.nombre}
                  onChange={actualizarNuevoCoautor}
                  aria-invalid={Boolean(errores.nombre)}
                />
                {errores.nombre && <small>{errores.nombre}</small>}
              </label>
              <label>
                <span>Correo</span>
                <input
                  className="trabajos__campo-control"
                  name="correo"
                  type="email"
                  value={nuevoCoautor.correo}
                  onChange={actualizarNuevoCoautor}
                  aria-invalid={Boolean(errores.correo)}
                />
                {errores.correo && <small>{errores.correo}</small>}
              </label>
              <label>
                <span>Institución</span>
                <input
                  className="trabajos__campo-control"
                  name="institucion"
                  value={nuevoCoautor.institucion}
                  onChange={actualizarNuevoCoautor}
                  aria-invalid={Boolean(errores.institucion)}
                />
                {errores.institucion && <small>{errores.institucion}</small>}
              </label>
              <button
                className="coautores__boton coautores__boton--secundario coautores__boton-agregar"
                type="submit"
                disabled={!editandoCorreo && coautores.length >= maxCoautores}
              >
                {editandoCorreo ? 'Guardar cambios' : 'Agregar'}
              </button>
            </div>
            {errores.limite && <small className="coautores__error-general">{errores.limite}</small>}
            {editandoCorreo && (
              <button
                className="coautores__accion-texto coautores__cancelar-edicion"
                type="button"
                onClick={() => {
                  setEditandoCorreo('');
                  setNuevoCoautor({ nombre: '', correo: '', institucion: registration?.institucion || '' });
                  setErrores({});
                }}
              >
                Cancelar edición
              </button>
            )}
          </form>

          <footer className="coautores__pie-lista">
            <span>{coautores.length} de {maxCoautores} coautores declarados; el autor principal se conserva en el trabajo.</span>
            <span>El orden de la lista es el orden de firma.</span>
          </footer>
        </section>

        <aside className="coautores__paneles">
          <section className="trabajos__panel coautores__panel">
            <h2>Autor de correspondencia</h2>
            <p>Recibe las notificaciones del comité y es responsable de la comunicación oficial. Debe haber exactamente uno.</p>
          </section>
          <section className="trabajos__panel coautores__panel coautores__panel--conflicto">
            <h2>Conflicto de revisión</h2>
            <p>Los coautores declarados no podrán ser asignados como revisores de este trabajo.</p>
          </section>
        </aside>
      </div>
    </section>
  );
}
