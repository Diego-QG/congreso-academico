import { useCallback, useEffect, useState } from 'react';
import * as servicio from './programaServicio';
import { ProgramaContexto } from './programaContexto';

// Valor mientras carga: las pantallas pueden leer programa.publicado sin romperse.
const PROGRAMA_VACIO = { publicado: false, fechaPublicacion: null, dias: [], salas: [], jornadaInicio: '08:00', jornadaFin: '19:00' };

export default function ProgramaProvider({ children }) {
  const [sesiones, setSesiones] = useState([]);
  const [programa, setPrograma] = useState(PROGRAMA_VACIO);
  const [trabajosAceptados, setTrabajosAceptados] = useState([]);
  const [ejes, setEjes] = useState([]);
  const [moderadores, setModeradores] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState(null);

  // Trae todo del API en paralelo. Se vuelve a llamar con «Reintentar».
  const cargar = useCallback(async () => {
    setCargando(true);
    setError(null);
    try {
      const [programaApi, sesionesApi, aceptadosApi, trabajosApi, revisoresApi] = await Promise.all([
        servicio.obtenerPrograma(),
        servicio.obtenerSesiones(),
        servicio.obtenerTrabajosAceptados(),
        servicio.obtenerTrabajos(),
        servicio.obtenerRevisores(),
      ]);
      setPrograma(programaApi);
      setSesiones(sesionesApi);
      setTrabajosAceptados(aceptadosApi);
      setEjes([...new Set(trabajosApi.map((t) => t.eje).filter(Boolean))].sort());
      setModeradores(revisoresApi.map((r) => r.nombre));
    } catch (e) {
      setError(e.message);
    } finally {
      setCargando(false);
    }
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- carga inicial de datos del API
    cargar();
  }, [cargar]);

  // Cada operación devuelve { ok: true } o { ok: false, error } para avisar en pantalla.
  async function ejecutar(operacion) {
    try {
      await operacion();
      return { ok: true };
    } catch (e) {
      return { ok: false, error: servicio.mensajeDeError(e) };
    }
  }

  function reemplazar(sesion) {
    setSesiones((actuales) => actuales.map((s) => (s.id === sesion.id ? sesion : s)));
  }

  function guardarSesion(sesion) {
    const { id, nombre, eje, fecha, horaInicio, horaFin, sala, moderador } = sesion;
    const datos = { nombre, eje, fecha, horaInicio, horaFin, sala, moderador };
    return ejecutar(async () => {
      if (id) {
        reemplazar(await servicio.actualizarSesion(id, datos));
      } else {
        const creada = await servicio.crearSesion(datos);
        setSesiones((actuales) => [...actuales, creada]);
      }
    });
  }

  function eliminarSesion(sesionId) {
    return ejecutar(async () => {
      await servicio.eliminarSesion(sesionId);
      setSesiones((actuales) => actuales.filter((s) => s.id !== sesionId));
    });
  }

  // Guarda la lista de trabajos de una sesión; su orden es el orden de exposición.
  function guardarTrabajosDeSesion(sesionId, trabajos) {
    return ejecutar(async () => {
      reemplazar(await servicio.guardarTrabajosDeSesion(sesionId, trabajos));
    });
  }

  // El backend registra la fecha de publicación.
  function cambiarPublicacion(publicado) {
    return ejecutar(async () => {
      setPrograma(await servicio.cambiarPublicacion(publicado));
    });
  }

  const valor = {
    sesiones,
    programa,
    trabajosAceptados,
    ejes,
    moderadores,
    cargando,
    error,
    recargar: cargar,
    guardarSesion,
    eliminarSesion,
    guardarTrabajosDeSesion,
    cambiarPublicacion,
  };

  return <ProgramaContexto.Provider value={valor}>{children}</ProgramaContexto.Provider>;
}
