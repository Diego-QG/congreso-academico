import { useState } from 'react';
import PestanasConfig from './PestanasConfig';
import DialogoConfirmacion from '../../shared/DialogoConfirmacion';
import './ConfiguracionEdicion.css';
import * as servicio from './edicionServicio.js';
import useCarga from './useCarga.js';
import EstadoCarga from './EstadoCarga.jsx';

const FORMULARIO_VACIO = { id: null, nombre: '', descripcion: '', peso: '' };

function textoPuntos(cantidad) {
  return cantidad === 1 ? '1 punto' : `${cantidad} puntos`;
}

const cargarCriterios = () => servicio.listar('criterios');

// Los criterios nuevos (aún sin guardar) llevan un id temporal.
const esNuevo = (criterio) => String(criterio.id).startsWith('nuevo-');

function CriteriosEvaluacion() {
  // datos = lo guardado en el backend; cambios = la lista editada y aún sin guardar
  const { datos, setDatos, cargando, error, recargar } = useCarga(cargarCriterios);
  const [cambios, setCambios] = useState(null);
  const criterios = cambios ?? datos ?? [];
  const setCriterios = setCambios;
  const [modal, setModal] = useState(null);
  const [errores, setErrores] = useState({});
  const [guardado, setGuardado] = useState(false);
  const [guardando, setGuardando] = useState(false);
  const [errorApi, setErrorApi] = useState('');

  const total = criterios.reduce((suma, c) => suma + c.peso, 0);
  const diferencia = 100 - total;

  const evitarEnvio = (e) => {
    e.preventDefault();
  };

  const abrirNuevo = () => {
    setErrores({});
    setModal(FORMULARIO_VACIO);
  };

  const abrirEditar = (criterio) => {
    setErrores({});
    setModal({ ...criterio, descripcion: criterio.descripcion ?? '', peso: `${criterio.peso}` });
  };

  const cerrarModal = () => {
    setModal(null);
    setErrores({});
  };

  const cambiarCampo = (campo, valor) => {
    setModal({ ...modal, [campo]: valor });
  };

  const guardarCriterio = () => {
    const nuevosErrores = {};
    const peso = modal.peso * 1;

    if (modal.nombre.trim() === '') {
      nuevosErrores.nombre = 'Ingrese el nombre del criterio.';
    }
    if (peso < 1 || peso > 100) {
      nuevosErrores.peso = 'Ingrese un peso entre 1 y 100.';
    }

    setErrores(nuevosErrores);
    if (Object.keys(nuevosErrores).length > 0) {
      return;
    }

    const criterioGuardado = {
      id: modal.id,
      nombre: modal.nombre.trim(),
      descripcion: modal.descripcion,
      peso: peso,
    };

    if (modal.id === null) {
      criterioGuardado.id = `nuevo-${Date.now()}`;
      setCriterios([...criterios, criterioGuardado]);
    } else {
      setCriterios(criterios.map((c) => (c.id === modal.id ? criterioGuardado : c)));
    }
    setGuardado(false);
    cerrarModal();
  };

  const [porEliminar, setPorEliminar] = useState(null);

  const eliminarCriterio = (id) => {
    setPorEliminar(null);
    setCriterios(criterios.filter((c) => c.id !== id));
    setGuardado(false);
  };

  // Sincroniza con el backend: elimina los quitados, crea los nuevos y actualiza los cambiados.
  const guardarCriterios = async () => {
    if (guardando) return;
    setGuardando(true);
    setErrorApi('');
    try {
      const guardados = datos ?? [];
      const quitados = guardados.filter((g) => !criterios.some((c) => c.id === g.id));
      for (const c of quitados) {
        await servicio.eliminar('criterios', c.id);
      }
      for (const c of criterios) {
        const valores = { nombre: c.nombre, descripcion: c.descripcion ?? '', peso: c.peso };
        if (esNuevo(c)) {
          await servicio.crear('criterios', valores);
        } else {
          const antes = guardados.find((g) => g.id === c.id);
          if (antes && (antes.nombre !== c.nombre || (antes.descripcion ?? '') !== valores.descripcion || antes.peso !== c.peso)) {
            await servicio.actualizar('criterios', c.id, valores);
          }
        }
      }
      setDatos(await servicio.listar('criterios'));
      setCambios(null);
      setGuardado(true);
    } catch (e) {
      setGuardado(false);
      setErrorApi(servicio.mensajeDeError(e));
      // Lo que alcanzó a guardarse queda en el backend: se vuelve a leer.
      try {
        setDatos(await servicio.listar('criterios'));
      } catch {
        // se mantiene lo que había
      }
    } finally {
      setGuardando(false);
    }
  };

  return (
    <div className="pagina-configuracion">

      <div className="contenido">
        <div className="contenedor">
          <div className="pagina-cabecera">
            <div>
              <h1 className="pagina-titulo">Criterios de evaluación</h1>
              <p className="texto-auxiliar">Los pesos de todos los criterios deben sumar 100.</p>
            </div>
            <div className="pagina-acciones">
              <button type="button" className="btn btn-secundario" onClick={abrirNuevo}>
                Nuevo criterio
              </button>
              <button type="button" className="btn btn-primario" onClick={guardarCriterios} disabled={guardando || cargando || Boolean(error)}>
                {guardando ? 'Guardando…' : 'Guardar criterios'}
              </button>
            </div>
          </div>

          <PestanasConfig activa="Criterios de evaluación" />

          {errorApi !== '' ? (
            <div className="aviso-error aviso-separado" role="alert">{errorApi}</div>
          ) : null}

          {cargando || error ? (
            <EstadoCarga cargando={cargando} error={error} onReintentar={recargar} />
          ) : (
          <>

          {total === 100 ? (
            <div className="banner-pesos banner-pesos-ok">
              <span>
                <strong>Pesos completos:</strong> los criterios suman 100 de 100. Ya puede abrir la etapa de revisión.
              </span>
              <strong>✓ 100 / 100</strong>
            </div>
          ) : (
            <div className="banner-pesos banner-pesos-alerta">
              <span>
                <strong>Advertencia:</strong> los pesos suman {total} de 100. Ajuste los criterios antes de abrir la etapa de revisión.
              </span>
              <strong>
                {diferencia > 0 ? `Faltan ${textoPuntos(diferencia)}` : `Sobran ${textoPuntos(-diferencia)}`}
              </strong>
            </div>
          )}

          {guardado ? (
            <div className="aviso-exito aviso-separado">
              ✓ Criterios guardados correctamente.
            </div>
          ) : null}

          {/* Los cambios se envían juntos al API: hasta guardar, solo están en esta pantalla. */}
          {cambios !== null ? (
            <div className="aviso-error aviso-separado" role="status">
              <strong>Cambios sin guardar.</strong> Pulse «Guardar criterios» para registrarlos; si sale o recarga la página, se pierden.
            </div>
          ) : null}

          <div className="tabla-contenedor">
            <table className="tabla">
              <thead>
                <tr>
                  <th>CRITERIO</th>
                  <th>DESCRIPCIÓN</th>
                  <th className="columna-numero">PESO</th>
                  <th className="columna-acciones">ACCIONES</th>
                </tr>
              </thead>
              <tbody>
                {criterios.map((criterio) => (
                  <tr key={criterio.id}>
                    <td className="celda-nombre">{criterio.nombre}</td>
                    <td className="celda-gris">{criterio.descripcion}</td>
                    <td className="columna-numero celda-nombre">{criterio.peso}</td>
                    <td className="columna-acciones">
                      <button type="button" className="enlace-accion" onClick={() => abrirEditar(criterio)}>Editar</button>
                      {' · '}
                      <button type="button" className="enlace-accion" onClick={() => setPorEliminar(criterio)}>Eliminar</button>
                    </td>
                  </tr>
                ))}
                <tr className="fila-total">
                  <td>Total</td>
                  <td></td>
                  <td className={`columna-numero ${total === 100 ? 'total-ok' : 'total-alerta'}`}>{total}</td>
                  <td></td>
                </tr>
              </tbody>
            </table>
          </div>
          </>
          )}
        </div>
      </div>

      {modal !== null ? (
        <div className="modal-fondo">
          <div className="modal">
            <div className="modal-cabecera">
              <h2 className="modal-titulo">
                {modal.id === null ? 'Nuevo criterio' : 'Editar criterio'}
              </h2>
              <button type="button" className="modal-cerrar" onClick={cerrarModal}>✕</button>
            </div>

            <div className="modal-cuerpo">
              <form className="formulario" onSubmit={evitarEnvio}>
                <div className="campo">
                  <label className="etiqueta" htmlFor="criterio-nombre">NOMBRE *</label>
                  <input
                    type="text"
                    id="criterio-nombre"
                    className={`entrada ${errores.nombre ? 'entrada-error' : ''}`}
                    value={modal.nombre}
                    onChange={(e) => cambiarCampo('nombre', e.target.value)}
                  />
                  {errores.nombre ? <p className="mensaje-error">{errores.nombre}</p> : null}
                </div>

                <div className="campo">
                  <label className="etiqueta" htmlFor="criterio-descripcion">DESCRIPCIÓN</label>
                  <textarea
                    id="criterio-descripcion"
                    className="entrada entrada-area"
                    value={modal.descripcion}
                    onChange={(e) => cambiarCampo('descripcion', e.target.value)}
                  />
                </div>

                <div className="campo">
                  <label className="etiqueta" htmlFor="criterio-peso">PESO (1 A 100) *</label>
                  <input
                    type="number"
                    id="criterio-peso"
                    min="1"
                    max="100"
                    className={`entrada ${errores.peso ? 'entrada-error' : ''}`}
                    value={modal.peso}
                    onChange={(e) => cambiarCampo('peso', e.target.value)}
                  />
                  {errores.peso ? <p className="mensaje-error">{errores.peso}</p> : null}
                </div>
              </form>
            </div>

            <div className="modal-pie">
              <button type="button" className="btn btn-secundario" onClick={cerrarModal}>Cancelar</button>
              <button type="button" className="btn btn-primario" onClick={guardarCriterio}>Guardar criterio</button>
            </div>
          </div>
        </div>
      ) : null}

      <DialogoConfirmacion
        abierto={porEliminar !== null}
        titulo="¿Eliminar el criterio?"
        mensaje={porEliminar ? `Se quitará «${porEliminar.nombre}» de la lista. El cambio se registra al pulsar «Guardar criterios».` : ''}
        textoConfirmar="Eliminar"
        onConfirmar={() => eliminarCriterio(porEliminar.id)}
        onCancelar={() => setPorEliminar(null)}
      />
    </div>
  );
}

export default CriteriosEvaluacion;
