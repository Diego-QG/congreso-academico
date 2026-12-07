import { useCallback, useEffect, useState } from 'react';
import {
  cargarDatosRevision,
  actualizarRevisionEnCache,
  guardarRevisionEnApi,
  guardarDictamenEnApi,
} from './revisionesServicio';
import { RevisionesContexto } from './revisionesContexto';

// Reemplaza el elemento con el mismo valor en `campo`, o lo agrega al final si no existe.
function reemplazarOAgregar(lista, elemento, campo) {
  const existe = lista.some((x) => x[campo] === elemento[campo]);
  return existe ? lista.map((x) => (x[campo] === elemento[campo] ? elemento : x)) : [...lista, elemento];
}

export default function RevisionesProvider({ children }) {
  const [revisiones, setRevisiones] = useState([]);
  const [dictamenes, setDictamenes] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [errorCarga, setErrorCarga] = useState('');

  // Trae del backend las revisiones, los dictámenes y lo que necesitan las pantallas
  // (criterios, trabajos, revisores y el revisor de la sesión). Las pantallas de la
  // HU-5 lo vuelven a pedir al abrirse, porque la sesión pudo cambiar.
  const recargar = useCallback(async () => {
    setCargando(true);
    setErrorCarga('');
    try {
      const { revisiones: listaRevisiones, dictamenes: listaDictamenes } = await cargarDatosRevision();
      setRevisiones(listaRevisiones);
      setDictamenes(listaDictamenes);
    } catch (error) {
      setErrorCarga(error.message);
    } finally {
      setCargando(false);
    }
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- carga inicial de datos del API
    recargar();
  }, [recargar]);

  // Guarda en el backend y, si sale bien, actualiza la lista con lo que devolvió.
  // Si falla, el error llega a la pantalla para que muestre el mensaje.
  async function guardarRevision(revision) {
    const respuesta = await guardarRevisionEnApi(revision);
    // La respuesta no trae la asignación: se conserva la que ya teníamos.
    const guardada = { ...revision, ...respuesta, asignacion: revision.asignacion };
    actualizarRevisionEnCache(guardada);
    setRevisiones((lista) => reemplazarOAgregar(lista, guardada, 'id'));
    return guardada;
  }

  async function guardarDictamen(dictamen) {
    const guardado = await guardarDictamenEnApi(dictamen);
    setDictamenes((lista) => reemplazarOAgregar(lista, guardado, 'trabajoId'));
    return guardado;
  }

  return (
    <RevisionesContexto.Provider
      value={{ revisiones, guardarRevision, dictamenes, guardarDictamen, cargando, errorCarga, recargar }}
    >
      {children}
    </RevisionesContexto.Provider>
  );
}
