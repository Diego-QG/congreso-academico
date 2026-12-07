import { mensajeDeError } from './edicionServicio';
import { useCallback, useEffect, useState } from 'react';

// Carga datos del API al abrir la pantalla y expone estado de carga y error.
// `cargar` debe ser una función estable (definida fuera del componente).
export default function useCarga(cargar) {
  const [datos, setDatos] = useState(null);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState(null);

  const recargar = useCallback(async () => {
    setCargando(true);
    setError(null);
    try {
      setDatos(await cargar());
    } catch (e) {
      setError(mensajeDeError(e));
    } finally {
      setCargando(false);
    }
  }, [cargar]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- carga inicial de datos del API
    recargar();
  }, [recargar]);

  return { datos, setDatos, cargando, error, recargar };
}
