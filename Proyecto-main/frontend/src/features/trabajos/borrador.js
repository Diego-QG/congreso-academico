// Lee el borrador del navegador. Si está dañado o incompleto se ignora, para no romper la pantalla.
export function leerBorrador(clave) {
  try {
    const borrador = JSON.parse(window.localStorage.getItem(clave));
    if (!borrador?.formulario) return null;
    return {
      ...borrador,
      formulario: { titulo: '', eje: '', resumen: '', enlace: '', ...borrador.formulario },
      palabrasClave: Array.isArray(borrador.palabrasClave) ? borrador.palabrasClave : [],
    };
  } catch {
    return null;
  }
}
