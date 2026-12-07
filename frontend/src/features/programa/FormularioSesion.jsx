import { useEffect, useId, useRef, useState } from 'react';
import { formatearFecha, nombreDelDia } from './programaServicio';
import { usePrograma } from './programaContexto';
import { validarSesion } from './validaciones';

const VACIA = {
  nombre: '',
  eje: '',
  fecha: '',
  horaInicio: '',
  horaFin: '',
  sala: '',
  moderador: '',
};

export default function FormularioSesion({ sesion, otrasSesiones, onGuardar, onCerrar }) {
  // Ejes, moderadores, días y salas vienen del API a través del contexto.
  const { ejes, moderadores, programa } = usePrograma();
  const [datos, setDatos] = useState(sesion ?? { ...VACIA, fecha: programa.dias[0] ?? '' });
  const [errores, setErrores] = useState({});
  const [guardando, setGuardando] = useState(false);
  const ventanaRef = useRef(null);
  const cerrarRef = useRef(onCerrar);
  const id = useId();

  useEffect(() => {
    cerrarRef.current = onCerrar;
  }, [onCerrar]);

  // Foco en el primer campo, Escape cierra y Tab no sale de la ventana.
  useEffect(() => {
    const ventana = ventanaRef.current;
    ventana.querySelector('input, select')?.focus();
    function alPresionar(e) {
      if (e.key === 'Escape') cerrarRef.current();
      if (e.key !== 'Tab') return;
      const enfocables = [...ventana.querySelectorAll('input, select, button')];
      const [primero, ultimo] = [enfocables[0], enfocables[enfocables.length - 1]];
      if (e.shiftKey && document.activeElement === primero) {
        e.preventDefault();
        ultimo.focus();
      } else if (!e.shiftKey && document.activeElement === ultimo) {
        e.preventDefault();
        primero.focus();
      }
    }
    window.addEventListener('keydown', alPresionar);
    return () => window.removeEventListener('keydown', alPresionar);
  }, []);

  function cambiar(e) {
    const { name, value } = e.target;
    setDatos((d) => ({ ...d, [name]: value }));
    if (errores[name] || errores.general || (errores.horario && ['horaInicio', 'horaFin', 'sala', 'fecha'].includes(name))) {
      setErrores((er) => ({ ...er, [name]: undefined, horario: undefined, general: undefined }));
    }
  }

  // Primero valida en el navegador; luego el backend vuelve a validar y guarda.
  async function enviar(e) {
    e.preventDefault();
    if (guardando) return;
    const limpia = { ...datos, nombre: datos.nombre.trim(), moderador: datos.moderador.trim() };
    const encontrados = validarSesion(limpia, otrasSesiones);
    setErrores(encontrados);
    if (Object.keys(encontrados).length > 0) return;

    setGuardando(true);
    const resultado = await onGuardar(limpia);
    if (!resultado.ok) {
      setErrores({ general: resultado.error });
      setGuardando(false);
    }
  }

  // Props comunes de cada campo: enlazan el mensaje de error para lectores de pantalla.
  function campo(nombre) {
    return {
      id: `${id}-${nombre}`,
      name: nombre,
      value: datos[nombre],
      onChange: cambiar,
      'aria-invalid': Boolean(errores[nombre]),
      'aria-describedby': errores[nombre] ? `${id}-${nombre}-error` : undefined,
    };
  }

  function error(nombre) {
    return errores[nombre] && (
      <span id={`${id}-${nombre}-error`} className="armado-form-error">{errores[nombre]}</span>
    );
  }

  return (
    <div className="armado-fondo">
      <div className="armado-ventana" ref={ventanaRef} role="dialog" aria-modal="true" aria-labelledby={`${id}-titulo`}>
        <header className="armado-ventana-cabecera">
          <h2 id={`${id}-titulo`}>{sesion ? 'Editar sesión' : 'Nueva sesión'}</h2>
          <button type="button" className="armado-cerrar" aria-label="Cerrar" onClick={onCerrar}>×</button>
        </header>

        <form className="armado-form" onSubmit={enviar} noValidate>
          <div className="armado-form-campo armado-form-ancho">
            <label htmlFor={`${id}-nombre`}>Nombre de la sesión</label>
            <input type="text" maxLength={80} {...campo('nombre')} />
            {error('nombre')}
          </div>

          <div className="armado-form-campo armado-form-ancho">
            <label htmlFor={`${id}-eje`}>Eje temático</label>
            <select {...campo('eje')}>
              <option value="">Elija un eje</option>
              {ejes.map((e) => <option key={e}>{e}</option>)}
            </select>
            {error('eje')}
          </div>

          <div className="armado-form-campo">
            <label htmlFor={`${id}-fecha`}>Fecha</label>
            <select {...campo('fecha')}>
              {programa.dias.map((d) => (
                <option key={d} value={d}>{nombreDelDia(d)} {formatearFecha(d)}</option>
              ))}
            </select>
            {error('fecha')}
          </div>

          <div className="armado-form-campo">
            <label htmlFor={`${id}-sala`}>Sala</label>
            <select {...campo('sala')}>
              <option value="">Elija una sala</option>
              {programa.salas.map((s) => <option key={s}>{s}</option>)}
            </select>
            {error('sala')}
          </div>

          <div className="armado-form-campo">
            <label htmlFor={`${id}-horaInicio`}>Hora de inicio</label>
            <input
              type="time"
              step={300}
              {...campo('horaInicio')}
              aria-invalid={Boolean(errores.horario)}
              aria-describedby={errores.horario ? `${id}-horario-error` : undefined}
            />
          </div>

          <div className="armado-form-campo">
            <label htmlFor={`${id}-horaFin`}>Hora de fin</label>
            <input
              type="time"
              step={300}
              {...campo('horaFin')}
              aria-invalid={Boolean(errores.horario)}
              aria-describedby={errores.horario ? `${id}-horario-error` : undefined}
            />
          </div>
          {error('horario') && <div className="armado-form-ancho">{error('horario')}</div>}

          <div className="armado-form-campo armado-form-ancho">
            <label htmlFor={`${id}-moderador`}>Moderador</label>
            <input type="text" list={`${id}-moderadores`} maxLength={80} {...campo('moderador')} />
            <datalist id={`${id}-moderadores`}>
              {moderadores.map((m) => <option key={m} value={m} />)}
            </datalist>
            {error('moderador')}
          </div>

          {errores.general && (
            <div className="armado-form-ancho" role="alert">
              <span className="armado-form-error">{errores.general}</span>
            </div>
          )}

          <div className="armado-form-acciones armado-form-ancho">
            <button type="button" className="boton-secundario" onClick={onCerrar}>Cancelar</button>
            <button type="submit" className="boton-primario" disabled={guardando}>
              {guardando ? 'Guardando…' : sesion ? 'Guardar cambios' : 'Crear sesión'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
