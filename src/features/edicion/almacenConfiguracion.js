// Guarda la configuración de la edición en el navegador para que no se pierda al cambiar de pantalla.
const PREFIJO = 'congreso.configuracion.';

export function leerConfiguracion(clave, valorInicial) {
  try {
    const guardado = localStorage.getItem(PREFIJO + clave);
    return guardado ? JSON.parse(guardado) : valorInicial;
  } catch {
    return valorInicial;
  }
}

// Devuelve false si el navegador no permitió guardar.
export function guardarConfiguracion(clave, valor) {
  try {
    localStorage.setItem(PREFIJO + clave, JSON.stringify(valor));
    return true;
  } catch {
    return false;
  }
}
