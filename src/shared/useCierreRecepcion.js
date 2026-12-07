import { useEffect, useState } from 'react';
import { apiRequest } from './api';
import { formatoFecha } from './fechas';

// Texto con el cierre de la recepción de trabajos ("10/12/2026 a las 23:59"),
// leído del cronograma de la edición (HU-2). Mientras carga devuelve ''.
export default function useCierreRecepcion() {
  const [texto, setTexto] = useState('');
  useEffect(() => {
    let vigente = true;
    apiRequest('/edicion/fechas')
      .then(({ cronograma }) => {
        const { fecha, hora } = cronograma.recepcion;
        if (vigente) setTexto(`${formatoFecha(fecha)} a las ${hora}`);
      })
      .catch(() => {});
    return () => { vigente = false; };
  }, []);
  return texto;
}
