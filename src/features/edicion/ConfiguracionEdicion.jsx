import { useState } from 'react';
import PestanasConfig from './PestanasConfig';
import './ConfiguracionEdicion.css';
import { TRANSICIONES_ESTADO, avisoEstado } from './datosConfiguracion.js';
import * as servicio from './edicionServicio.js';
import useCarga from './useCarga.js';
import EstadoCarga from './EstadoCarga.jsx';

// La edición completa (con ejes, tipos y criterios) y, para los resúmenes,
// los trabajos recibidos y los revisores registrados.
async function cargarConfiguracion() {
  const [edicion, trabajos, revisores] = await Promise.all([
    servicio.obtenerEdicion(),
    servicio.obtenerTrabajos(),
    servicio.obtenerRevisores(),
  ]);
  return { edicion, trabajos, revisores };
}

// Texto del resumen lateral: "6 · listo" o lo que falta.
function resumenCatalogos(edicion) {
  const sumaPesos = edicion.criterios.reduce((suma, c) => suma + c.peso, 0);
  const admitidos = edicion.tipos.filter((t) => t.admite).length;
  const fechasCompletas = Object.values(edicion.cronograma).filter((e) => e.fecha && e.hora).length;
  return [
    { nombre: 'Ejes temáticos', listo: edicion.ejes.length > 0, texto: edicion.ejes.length > 0 ? `${edicion.ejes.length} · listo` : 'Pendiente: sin ejes' },
    { nombre: 'Tipos de trabajo', listo: admitidos > 0, texto: admitidos > 0 ? `${edicion.tipos.length} · listo` : 'Pendiente: ninguno admitido' },
    { nombre: 'Fechas límite', listo: fechasCompletas === 3, texto: fechasCompletas === 3 ? '3 · listo' : `Pendiente: ${fechasCompletas} de 3` },
    { nombre: 'Criterios de evaluación', listo: sumaPesos === 100 && edicion.criterios.length > 0, texto: sumaPesos === 100 && edicion.criterios.length > 0 ? `${edicion.criterios.length} · listo` : `Pendiente: pesos suman ${sumaPesos}` },
  ];
}

function ConfiguracionEdicion() {
  const { datos, setDatos, cargando, error: errorCarga, recargar } = useCarga(cargarConfiguracion);
  // Cambios del formulario aún sin guardar (null = se muestra lo guardado en el backend)
  const [formulario, setFormulario] = useState(null);
  const [exito, setExito] = useState('');
  const [error, setError] = useState('');
  const [procesando, setProcesando] = useState(false);

  const [modalAbierto, setModalAbierto] = useState(false);
  const [entiende, setEntiende] = useState(false);
  const [palabra, setPalabra] = useState('');

  const edicion = formulario ?? datos?.edicion;
  const estado = datos?.edicion.estado;
  const transicion = TRANSICIONES_ESTADO[estado]; // undefined si ya no hay más estados
  const puedeConfirmar =
    transicion !== undefined && entiende && palabra.trim().toUpperCase() === transicion.palabra;

  const evitarEnvio = (e) => {
    e.preventDefault();
  };

  const cambiarCampo = (campo, valor) => {
    setFormulario({ ...edicion, [campo]: valor });
    setExito('');
    setError('');
  };

  const guardarCambios = async () => {
    if (edicion.nombre.trim() === '' || edicion.anio.trim() === '' || edicion.sede.trim() === '') {
      setExito('');
      setError('Complete el nombre, el año y la sede de la edición antes de guardar.');
      return;
    }
    setProcesando(true);
    try {
      const guardada = await servicio.actualizarEdicion({
        nombre: edicion.nombre,
        anio: edicion.anio,
        sede: edicion.sede,
        descripcion: edicion.descripcion,
      });
      setDatos({ ...datos, edicion: { ...datos.edicion, ...guardada } });
      setFormulario(null);
      setError('');
      setExito('✓ Cambios guardados correctamente.');
    } catch (e) {
      setExito('');
      setError(servicio.mensajeDeError(e));
    } finally {
      setProcesando(false);
    }
  };

  const abrirModal = () => {
    setEntiende(false);
    setPalabra('');
    setModalAbierto(true);
  };

  const cerrarModal = () => {
    setModalAbierto(false);
  };

  const confirmarCambioEstado = async () => {
    if (!puedeConfirmar || procesando) {
      return;
    }
    setProcesando(true);
    try {
      const actualizada = await servicio.avanzarEstado();
      setDatos({ ...datos, edicion: { ...datos.edicion, estado: actualizada.estado } });
      setExito(`✓ Estado de la edición actualizado: ${actualizada.estado}.`);
      setError('');
    } catch (e) {
      setExito('');
      setError(servicio.mensajeDeError(e));
    } finally {
      setProcesando(false);
      setModalAbierto(false);
    }
  };

  if (cargando || errorCarga) {
    return (
      <div className="pagina-configuracion">
        <div className="contenido">
          <div className="contenedor">
            <div className="pagina-cabecera">
              <div>
                <h1 className="pagina-titulo">Configuración de la edición</h1>
              </div>
            </div>
            <PestanasConfig activa="Edición" />
            <EstadoCarga cargando={cargando} error={errorCarga} onReintentar={recargar} />
          </div>
        </div>
      </div>
    );
  }

  const resumen = resumenCatalogos(datos.edicion);
  const borradores = datos.trabajos.filter((t) => t.estado === 'Borrador').length;
  const conteoTrabajos = { borradores, enviados: datos.trabajos.length - borradores };

  return (
    <div className="pagina-configuracion">

      <div className="contenido">
        <div className="contenedor">
          <div className="pagina-cabecera">
            <div>
              <h1 className="pagina-titulo">Configuración de la edición</h1>
              <p className="texto-auxiliar">Defina la edición vigente antes de abrir la recepción de trabajos.</p>
            </div>
            <div className="pagina-acciones">
              <button
                type="button"
                className={transicion ? 'btn btn-secundario' : 'btn btn-secundario btn-deshabilitado'}
                disabled={!transicion}
                onClick={abrirModal}
              >
                Cambiar estado de la edición
              </button>
              <button type="button" className="btn btn-primario" onClick={guardarCambios} disabled={procesando}>
                {procesando ? 'Guardando…' : 'Guardar cambios'}
              </button>
            </div>
          </div>

          <PestanasConfig activa="Edición" />

          {error !== '' ? <div className="aviso-error">{error}</div> : null}
          {exito !== '' ? <div className="aviso-exito aviso-separado">{exito}</div> : null}

          <div className="fila-config">
            <section className="tarjeta">
              <div className="tarjeta-cabecera">
                <h2 className="tarjeta-titulo">Datos generales</h2>
                <span className="insignia-estado">Estado: {estado.toLowerCase()}</span>
              </div>

              <form className="formulario" onSubmit={evitarEnvio}>
                <div className="fila-campos">
                  <div className="campo campo-grande">
                    <label className="etiqueta" htmlFor="nombre">NOMBRE DE LA EDICIÓN</label>
                    <input
                      type="text"
                      id="nombre"
                      className="entrada"
                      value={edicion.nombre}
                      onChange={(e) => cambiarCampo('nombre', e.target.value)}
                    />
                  </div>
                  <div className="campo">
                    <label className="etiqueta" htmlFor="anio">AÑO</label>
                    <input
                      type="text"
                      id="anio"
                      className="entrada"
                      value={edicion.anio}
                      onChange={(e) => cambiarCampo('anio', e.target.value)}
                    />
                  </div>
                </div>

                <div className="campo">
                  <label className="etiqueta" htmlFor="sede">SEDE</label>
                  <input
                    type="text"
                    id="sede"
                    className="entrada"
                    value={edicion.sede}
                    onChange={(e) => cambiarCampo('sede', e.target.value)}
                  />
                </div>

                <div className="campo">
                  <label className="etiqueta" htmlFor="descripcion">DESCRIPCIÓN PÚBLICA</label>
                  <textarea
                    id="descripcion"
                    className="entrada entrada-area"
                    maxLength={400}
                    value={edicion.descripcion}
                    onChange={(e) => cambiarCampo('descripcion', e.target.value)}
                  />
                  <p className="texto-auxiliar">Se muestra en la página pública del congreso. Máximo 400 caracteres.</p>
                </div>
              </form>
            </section>

            <aside className="lateral">
              <div className="tarjeta">
                <p className="etiqueta">RESUMEN DE LO CONFIGURADO</p>
                {resumen.map((r) => (
                  <div className="resumen-fila" key={r.nombre}>
                    <span>{r.nombre}</span>
                    <strong className={r.listo ? 'ok' : 'pendiente'}>{r.texto}</strong>
                  </div>
                ))}
              </div>

              <div className="aviso">
                <p className="aviso-titulo">{estado}</p>
                <p>{avisoEstado(estado, datos.edicion.cronograma)}</p>
              </div>

              <div className="tarjeta">
                <p className="etiqueta">ACTIVIDAD</p>
                <div className="resumen-fila"><span>Trabajos recibidos</span><strong>{datos.trabajos.length}</strong></div>
                <div className="resumen-fila"><span>Revisores registrados</span><strong>{datos.revisores.length}</strong></div>
              </div>
            </aside>
          </div>
        </div>
      </div>

      {modalAbierto && transicion ? (
        <div className="modal-fondo">
          <div className="modal">
            <div className="modal-cabecera">
              <h2 className="modal-titulo">{transicion.titulo}</h2>
              <button type="button" className="modal-cerrar" onClick={cerrarModal}>✕</button>
            </div>

            <div className="modal-cuerpo">
              <form className="formulario" onSubmit={evitarEnvio}>
                <div className="transicion-estado">
                  <span className="chip-estado chip-estado-actual">{estado}</span>
                  <span>→</span>
                  <span className="chip-estado chip-estado-siguiente">{transicion.siguiente}</span>
                </div>

                <div className="aviso-error">
                  <p className="aviso-titulo">Esta acción tiene efectos inmediatos</p>
                  <p>{transicion.aviso(conteoTrabajos)}</p>
                </div>

                <label className="casilla">
                  <input
                    type="checkbox"
                    checked={entiende}
                    onChange={(e) => setEntiende(e.target.checked)}
                  />
                  {transicion.casilla}
                </label>

                <div className="campo">
                  <label className="etiqueta" htmlFor="palabra-confirmacion">
                    ESCRIBA {transicion.palabra} PARA CONFIRMAR
                  </label>
                  <input
                    type="text"
                    id="palabra-confirmacion"
                    className="entrada"
                    value={palabra}
                    onChange={(e) => setPalabra(e.target.value)}
                  />
                </div>
              </form>
            </div>

            <div className="modal-pie">
              <button type="button" className="btn btn-secundario" onClick={cerrarModal}>Cancelar</button>
              <button
                type="button"
                className={puedeConfirmar && !procesando ? 'btn btn-peligro' : 'btn btn-deshabilitado'}
                disabled={!puedeConfirmar || procesando}
                onClick={confirmarCambioEstado}
              >
                {transicion.boton}
              </button>
            </div>
          </div>
        </div>
      ) : null}

    </div>
  );
}

export default ConfiguracionEdicion;
