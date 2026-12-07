import { useNavigate } from 'react-router-dom';
import { cargarAsignaciones, crearAsignaciones, reasignarRevision, retirarRevisor } from './asignacionesServicio';
import './AsignacionRevisores.css';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { RUTAS } from './constantes';
import { estadoAsig } from './utilidades';
import { Alerta, Aviso } from './Comunes';
import { Trabajos } from './VistaTrabajos';
import { Revisores } from './VistaRevisores';
import { Seguimiento } from './VistaSeguimiento';

function AsignacionRevisores({ vistaInicial: vista = 'trabajos' }) {
  const navegar = useNavigate();
  const [asig, setAsig] = useState([]);
  const [trabajos, setTrabajos] = useState([]);
  const [revisores, setRevisores] = useState([]);
  const [historial, setHistorial] = useState([]);
  const [carga, setCarga] = useState({ lista: false, error: '' });
  const [avisos, setAvisos] = useState([]);
  const contador = useRef(0);
  const guardando = useRef(false); // evita enviar dos veces con doble clic

  const recargar = useCallback(
    () => cargarAsignaciones().then(
      (d) => {
        setAsig(d.asignaciones);
        setTrabajos(d.trabajos);
        setRevisores(d.revisores);
        setHistorial(d.historial);
        setCarga({ lista: true, error: '' });
      },
      (error) => setCarga({ lista: false, error: error.message }),
    ),
    [],
  );
  useEffect(() => {
    recargar();
  }, [recargar]);

  const avisar = useCallback((tipo, texto) => {
    contador.current += 1;
    const id = contador.current;
    setAvisos((p) => [...p, { id, tipo, texto }]);
  }, []);
  const quitarAviso = useCallback((id) => setAvisos((p) => p.filter((a) => a.id !== id)), []);

  const filas = useMemo(
    () => trabajos.map((t) => {
      const mias = asig.filter((a) => a.trabajoId === t.id);
      const fijo = ['Borrador', 'Aceptado', 'Rechazado'].includes(t.estado);
      return { ...t, estado: fijo ? t.estado : mias.length ? 'En revisión' : 'Enviado', asignados: mias.length, entregadas: mias.filter((a) => a.estado === 'entregada').length };
    }),
    [asig, trabajos],
  );
  const revs = useMemo(
    () => revisores.map((r) => {
      const m = asig.filter((a) => a.revisorId === r.id);
      const ent = m.filter((a) => a.estado === 'entregada').length;
      return { ...r, asignadas: m.length, entregadas: ent, pendientes: m.length - ent, vencidas: m.filter((a) => estadoAsig(a).tipo === 'vencida').length };
    }),
    [asig, revisores],
  );

  // Cada operación devuelve true/false: la interfaz nunca anuncia un éxito que no ocurrió.
  // Las reglas se validan de nuevo en el backend, que es el que guarda.
  async function guardar(operacion) {
    if (guardando.current) return false;
    guardando.current = true;
    try {
      await operacion();
      await recargar();
      return true;
    } catch (error) {
      avisar('error', error.message);
      return false;
    } finally {
      guardando.current = false;
    }
  }
  const asignar = (datos) => guardar(() => crearAsignaciones(datos));
  const retirar = (asigId, motivo) => guardar(() => retirarRevisor(asigId, motivo));
  const reasignar = (asigId, datos) => guardar(() => reasignarRevision(asigId, datos));

  const d = { asig, trabajos, revisores, filas, revs, historial, asignar, retirar, reasignar, avisar };

  function irA(id) {
    if (RUTAS[id]) navegar(RUTAS[id]);
  }

  return (
    <div className="h4-app">
      <div className="h4-main">
        <div className="h4-in">
          {carga.error && (
            <Alerta nivel="error" accion={<button type="button" className="h4-link" onClick={recargar}>Reintentar</button>}>
              {carga.error}
            </Alerta>
          )}
          {!carga.lista && !carga.error && <p role="status">Cargando asignaciones…</p>}
          {carga.lista && vista === 'trabajos' && <Trabajos d={d} irA={irA} />}
          {carga.lista && vista === 'revisores' && <Revisores d={d} />}
          {carga.lista && vista === 'seguimiento' && <Seguimiento d={d} setVista={irA} />}
        </div>
      </div>

      <div className="h4-avisos" aria-live="polite">
        {avisos.map((a) => <Aviso key={a.id} aviso={a} onQuitar={quitarAviso} />)}
      </div>
    </div>
  );
}

export default AsignacionRevisores;
