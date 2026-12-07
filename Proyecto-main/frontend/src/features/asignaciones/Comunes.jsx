import { useEffect, useId, useRef } from 'react';
import { nDias } from './utilidades';

export const FOCUSABLES = 'a[href],button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled])';

/** Modal accesible: Esc y clic fuera cierran; el foco se queda dentro y vuelve al cerrar. */
export function Modal({ titulo, subtitulo, onCerrar, ancho, pie, children }) {
  const idTitulo = useId();
  const ref = useRef(null);
  const cerrar = useRef(onCerrar);
  useEffect(() => {
    cerrar.current = onCerrar;
  });
  useEffect(() => {
    const previo = document.activeElement;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const dlg = ref.current;
    dlg?.focus();
    function tecla(e) {
      if (e.key === 'Escape') {
        e.stopPropagation();
        cerrar.current();
      } else if (e.key === 'Tab' && dlg) {
        const items = [...dlg.querySelectorAll(FOCUSABLES)];
        if (!items.length) return;
        const [primero, ultimo] = [items[0], items[items.length - 1]];
        if (e.shiftKey && (document.activeElement === primero || document.activeElement === dlg)) {
          e.preventDefault();
          ultimo.focus();
        } else if (!e.shiftKey && document.activeElement === ultimo) {
          e.preventDefault();
          primero.focus();
        }
      }
    }
    document.addEventListener('keydown', tecla);
    return () => {
      document.removeEventListener('keydown', tecla);
      document.body.style.overflow = overflow;
      if (previo instanceof HTMLElement && document.contains(previo)) previo.focus();
    };
  }, []);
  return (
    <div className="h4-fondo" onMouseDown={(e) => e.target === e.currentTarget && onCerrar()}>
      <div ref={ref} className={`h4-modal${ancho ? ' ancho' : ''}`} role="dialog" aria-modal="true" aria-labelledby={idTitulo} tabIndex={-1}>
        <div className="h4-modal-cab">
          <div>
            <h2 id={idTitulo}>{titulo}</h2>
            {subtitulo && <p>{subtitulo}</p>}
          </div>
          <button type="button" className="h4-x" onClick={onCerrar} aria-label="Cerrar">×</button>
        </div>
        <div className="h4-modal-cuerpo">{children}</div>
        {pie && <div className="h4-modal-pie">{pie}</div>}
      </div>
    </div>
  );
}

export function Aviso({ aviso, onQuitar }) {
  useEffect(() => {
    const t = setTimeout(() => onQuitar(aviso.id), 6000);
    return () => clearTimeout(t);
  }, [aviso.id, onQuitar]);
  return (
    <div className={`h4-aviso ${aviso.tipo}`} role={aviso.tipo === 'error' ? 'alert' : 'status'}>
      <span>{aviso.texto}</span>
      <button type="button" onClick={() => onQuitar(aviso.id)} aria-label="Cerrar aviso">×</button>
    </div>
  );
}

export const Alerta = ({ nivel, children, accion }) => (
  <div className={`h4-alerta ${nivel}`} role={nivel === 'error' ? 'alert' : 'status'}>
    <span>{children}</span>
    {accion}
  </div>
);

export const Vacio = ({ titulo, texto, children }) => (
  <div className="h4-vacio">
    <h2>{titulo}</h2>
    <p>{texto}</p>
    {children}
  </div>
);

export function BadgeRevision({ e }) {
  if (e.tipo === 'entregada') return <span className="h4-badge entregada">Entregada</span>;
  if (e.tipo === 'vencida') return <span className="h4-badge vencida">Vencida · {nDias(e.dias)}</span>;
  return <span className="h4-badge pendiente">{e.dias === 0 ? 'Pendiente · vence hoy' : `Pendiente · ${nDias(e.dias)}`}</span>;
}

export function Paginacion({ pagina, total, inicio, mostrados, cantidad, nombre, extra, onCambiar }) {
  return (
    <div className="h4-pag">
      <span>
        Mostrando {mostrados === 0 ? 0 : inicio + 1}–{inicio + mostrados} de {cantidad} {nombre}
        {extra ? ` · ${extra}` : ''}
      </span>
      {total > 1 && (
        <nav aria-label="Paginación">
          <button type="button" disabled={pagina === 1} onClick={() => onCambiar(pagina - 1)}>Anterior</button>
          {Array.from({ length: total }, (_, i) => i + 1).map((n) => (
            <button key={n} type="button" className={n === pagina ? 'on' : ''} aria-current={n === pagina ? 'page' : undefined} onClick={() => onCambiar(n)}>
              {n}
            </button>
          ))}
          <button type="button" disabled={pagina === total} onClick={() => onCambiar(pagina + 1)}>Siguiente</button>
        </nav>
      )}
    </div>
  );
}
