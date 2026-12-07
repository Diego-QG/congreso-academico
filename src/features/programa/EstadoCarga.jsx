import { usePrograma } from './programaContexto';
import './EstadoCarga.css';

// Mensaje mientras el programa se carga del API, o si falló la conexión.
// Devuelve null cuando los datos ya están listos.
export default function EstadoCarga() {
  const { cargando, error, recargar } = usePrograma();

  if (cargando) {
    return (
      <div className="programa-estado" role="status">
        <span className="programa-estado-indicador" aria-hidden="true" />
        <p>Cargando el programa…</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="programa-estado programa-estado-error" role="alert">
        <h2>No se pudo cargar el programa</h2>
        <p>{error}</p>
        <button type="button" className="boton-secundario" onClick={recargar}>
          Reintentar
        </button>
      </div>
    );
  }

  return null;
}
