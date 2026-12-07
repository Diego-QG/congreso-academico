import { useState } from 'react';
import PestanasConfig from './PestanasConfig';
import DialogoConfirmacion from '../../shared/DialogoConfirmacion';
import './ConfiguracionEdicion.css';
import { FORMATOS } from './datosConfiguracion.js';
import * as servicio from './edicionServicio.js';
import useCarga from './useCarga.js';
import EstadoCarga from './EstadoCarga.jsx';

const FORMULARIO_VACIO = { id: null, nombre: '', extension: '', formato: 'PDF', admite: false, maximo: '1' };

const cargarTipos = () => servicio.listar('tipos');

function TiposTrabajo() {
  const { datos, setDatos: setTipos, cargando, error, recargar } = useCarga(cargarTipos);
  const tipos = datos ?? [];
  const [modal, setModal] = useState(null);
  const [errores, setErrores] = useState({});
  const [guardando, setGuardando] = useState(false);
  const [mensaje, setMensaje] = useState('');

  const evitarEnvio = (e) => {
    e.preventDefault();
  };

  const abrirNuevo = () => {
    setErrores({});
    setModal(FORMULARIO_VACIO);
  };

  const abrirEditar = (tipo) => {
    setErrores({});
    setModal({ ...tipo, extension: tipo.extension ?? '', formato: tipo.formato ?? 'PDF', maximo: `${tipo.maximo}` });
  };

  const cerrarModal = () => {
    setModal(null);
    setErrores({});
  };

  const cambiarCampo = (campo, valor) => {
    setModal({ ...modal, [campo]: valor });
  };

  const guardarTipo = async () => {
    const nuevosErrores = {};

    if (modal.nombre.trim() === '') {
      nuevosErrores.nombre = 'Ingrese el nombre del tipo de trabajo.';
    }
    if (modal.extension === '') {
      nuevosErrores.extension = 'Ingrese la extensión máxima.';
    } else if (modal.extension < 1) {
      nuevosErrores.extension = 'La extensión debe ser mayor a cero.';
    }
    if (modal.admite && modal.maximo < 1) {
      nuevosErrores.maximo = 'Ingrese un número mayor o igual a 1.';
    }

    setErrores(nuevosErrores);
    if (Object.keys(nuevosErrores).length > 0) {
      return;
    }

    const datosTipo = {
      nombre: modal.nombre.trim(),
      extension: `${modal.extension}`.trim(),
      formato: modal.formato,
      admite: modal.admite,
      maximo: modal.admite ? modal.maximo * 1 : 0,
    };

    setGuardando(true);
    try {
      const tipoGuardado = modal.id === null
        ? await servicio.crear('tipos', datosTipo)
        : await servicio.actualizar('tipos', modal.id, datosTipo);
      setTipos(modal.id === null
        ? [...tipos, tipoGuardado]
        : tipos.map((t) => (t.id === modal.id ? tipoGuardado : t)));
      cerrarModal();
    } catch (e) {
      setErrores({ general: servicio.mensajeDeError(e) });
    } finally {
      setGuardando(false);
    }
  };

  const [porEliminar, setPorEliminar] = useState(null);

  const eliminarTipo = async (id) => {
    setPorEliminar(null);
    try {
      await servicio.eliminar('tipos', id);
      setTipos(tipos.filter((t) => t.id !== id));
      setMensaje('');
    } catch (e) {
      setMensaje(servicio.mensajeDeError(e));
    }
  };

  return (
    <div className="pagina-configuracion">

      <div className="contenido">
        <div className="contenedor">
          <div className="pagina-cabecera">
            <div>
              <h1 className="pagina-titulo">Tipos de trabajo</h1>
              <p className="texto-auxiliar">{cargando || error ? '' : `${tipos.length} tipos habilitados para esta edición`}</p>
            </div>
            <div className="pagina-acciones">
              <button type="button" className="btn btn-primario" onClick={abrirNuevo}>
                Nuevo tipo de trabajo
              </button>
            </div>
          </div>

          <PestanasConfig activa="Tipos de trabajo" />

          {mensaje !== '' ? (
            <div className="aviso-error aviso-separado" role="alert">{mensaje}</div>
          ) : null}

          {cargando || error ? (
            <EstadoCarga cargando={cargando} error={error} onReintentar={recargar} />
          ) : (
          <div className="tabla-contenedor">
            <table className="tabla">
              <thead>
                <tr>
                  <th>NOMBRE</th>
                  <th>EXTENSIÓN MÁXIMA</th>
                  <th>FORMATO ESPERADO</th>
                  <th>ADMITE COAUTORES</th>
                  <th className="columna-acciones">ACCIONES</th>
                </tr>
              </thead>
              <tbody>
                {tipos.map((tipo) => (
                  <tr key={tipo.id}>
                    <td className="celda-nombre">{tipo.nombre}</td>
                    <td>{tipo.extension}</td>
                    <td>{tipo.formato}</td>
                    <td className={tipo.admite ? 'texto-ok' : ''}>
                      {tipo.admite ? `Sí · hasta ${tipo.maximo}` : 'No'}
                    </td>
                    <td className="columna-acciones">
                      <button type="button" className="enlace-accion" onClick={() => abrirEditar(tipo)}>Editar</button>
                      {' · '}
                      <button type="button" className="enlace-accion" onClick={() => setPorEliminar(tipo)}>Eliminar</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          )}

          <div className="aviso aviso-arriba">
            <p>
              El alta y la edición de un tipo de trabajo se realizan en modal, con los mismos campos
              de la tabla y validación de extensión mayor a cero.
            </p>
          </div>
        </div>
      </div>

      {modal !== null ? (
        <div className="modal-fondo">
          <div className="modal">
            <div className="modal-cabecera">
              <h2 className="modal-titulo">
                {modal.id === null ? 'Nuevo tipo de trabajo' : 'Editar tipo de trabajo'}
              </h2>
              <button type="button" className="modal-cerrar" onClick={cerrarModal}>✕</button>
            </div>

            <div className="modal-cuerpo">
              <form className="formulario" onSubmit={evitarEnvio}>
                <div className="campo">
                  <label className="etiqueta" htmlFor="tipo-nombre">NOMBRE *</label>
                  <input
                    type="text"
                    id="tipo-nombre"
                    className={`entrada ${errores.nombre ? 'entrada-error' : ''}`}
                    value={modal.nombre}
                    onChange={(e) => cambiarCampo('nombre', e.target.value)}
                  />
                  {errores.nombre ? <p className="mensaje-error">{errores.nombre}</p> : null}
                </div>

                <div className="fila-campos-iguales">
                  <div className="campo">
                    <label className="etiqueta" htmlFor="tipo-extension">EXTENSIÓN MÁXIMA *</label>
                    <input
                      type="text"
                      id="tipo-extension"
                      className={`entrada ${errores.extension ? 'entrada-error' : ''}`}
                      value={modal.extension}
                      onChange={(e) => cambiarCampo('extension', e.target.value)}
                    />
                    {errores.extension ? <p className="mensaje-error">{errores.extension}</p> : null}
                  </div>
                  <div className="campo">
                    <label className="etiqueta" htmlFor="tipo-formato">FORMATO ESPERADO *</label>
                    <select
                      id="tipo-formato"
                      className="entrada"
                      value={modal.formato}
                      onChange={(e) => cambiarCampo('formato', e.target.value)}
                    >
                      {FORMATOS.map((f) => (
                        <option key={f} value={f}>{f}</option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="campo">
                  <label className="etiqueta">COAUTORES</label>
                  <label className="casilla">
                    <input
                      type="checkbox"
                      checked={modal.admite}
                      onChange={(e) => cambiarCampo('admite', e.target.checked)}
                    />
                    Admite coautores
                  </label>
                </div>

                {modal.admite ? (
                  <div className="campo">
                    <label className="etiqueta" htmlFor="tipo-maximo">NÚMERO MÁXIMO DE COAUTORES</label>
                    <input
                      type="number"
                      id="tipo-maximo"
                      min="1"
                      className={`entrada ${errores.maximo ? 'entrada-error' : ''}`}
                      value={modal.maximo}
                      onChange={(e) => cambiarCampo('maximo', e.target.value)}
                    />
                    {errores.maximo ? <p className="mensaje-error">{errores.maximo}</p> : null}
                  </div>
                ) : null}
                {errores.general ? <p className="mensaje-error" role="alert">{errores.general}</p> : null}
              </form>
            </div>

            <div className="modal-pie">
              <button type="button" className="btn btn-secundario" onClick={cerrarModal}>Cancelar</button>
              <button type="button" className="btn btn-primario" onClick={guardarTipo} disabled={guardando}>
                {guardando ? 'Guardando…' : 'Guardar tipo'}
              </button>
            </div>
          </div>
        </div>
      ) : null}

      <DialogoConfirmacion
        abierto={porEliminar !== null}
        titulo="¿Eliminar el tipo de trabajo?"
        mensaje={porEliminar ? `Se eliminará «${porEliminar.nombre}». Esta acción no se puede deshacer.` : ''}
        textoConfirmar="Eliminar"
        onConfirmar={() => eliminarTipo(porEliminar.id)}
        onCancelar={() => setPorEliminar(null)}
      />
    </div>
  );
}

export default TiposTrabajo;
