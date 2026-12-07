import { useEffect, useState } from 'react';
import {
  cargarRevisiones,
  cargarDictamenes,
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

  // Al abrir la aplicación, trae del backend las revisiones y los dictámenes.
  useEffect(() => {
    Promise.all([cargarRevisiones(), cargarDictamenes()])
      .then(([listaRevisiones, listaDictamenes]) => {
        setRevisiones(listaRevisiones);
        setDictamenes(listaDictamenes);
      })
      .catch((error) => setErrorCarga(error.message))
      .finally(() => setCargando(false));
  }, []);

  // Guarda en el backend y, si sale bien, actualiza la lista con lo que devolvió.
  // Si falla, el error llega a la pantalla para que muestre el mensaje.
  async function guardarRevision(revision) {
    const guardada = await guardarRevisionEnApi(revision);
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
      value={{ revisiones, guardarRevision, dictamenes, guardarDictamen, cargando, errorCarga }}
    >
      {children}
    </RevisionesContexto.Provider>
  );
}
