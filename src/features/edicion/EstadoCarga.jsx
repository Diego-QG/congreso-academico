// Mensaje mientras la configuración se carga del API, o si falló la conexión.
export default function EstadoCarga({ cargando, error, onReintentar }) {
  if (cargando) {
    return (
      <div className="estado-vacio" role="status">
        <p className="texto-auxiliar">Cargando la configuración…</p>
      </div>
    );
  }
  return (
    <div className="aviso-error" role="alert">
      <p className="aviso-titulo">No se pudo cargar la configuración</p>
      <p>{error}</p>
      <p>
        <button type="button" className="btn btn-secundario" onClick={onReintentar}>
          Reintentar
        </button>
      </p>
    </div>
  );
}
