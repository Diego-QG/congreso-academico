import foto from '../assets/fotos/acceso-lateral.webp';
import isotipo from '../assets/marca/isotipo.svg';
import './DisenoAcceso.css';
import { usePrograma } from '../features/programa/programaContexto';
import { textoDiasCongreso } from '../features/programa/programaServicio';

// Marco común de las pantallas de cuenta: foto a la izquierda y el formulario a la derecha.
// Uso: <DisenoAcceso><div className="mi-formulario">…</div></DisenoAcceso>
// En celular la foto se oculta y queda solo el formulario.
export default function DisenoAcceso({ children }) {
  return (
    <div className="acceso">
      <FotoAcceso />
      <div className="acceso-contenido">{children}</div>
    </div>
  );
}

// La foto con el logo, sola. Registro la usa en su columna lateral.
export function FotoAcceso({ className = '' }) {
  // Los días del congreso salen del programa guardado en el API (HU-6).
  const { programa } = usePrograma();
  const dias = textoDiasCongreso(programa?.dias);
  return (
    <div className={'acceso-foto ' + className} aria-hidden="true">
      <img src={foto} alt="" />
      <div className="acceso-foto-texto">
        <img src={isotipo} alt="" className="acceso-isotipo" />
        <p>VIII Congreso Académico Estudiantil</p>
        <span>Universidad de Lima{dias ? ` · ${dias}` : ''}</span>
      </div>
    </div>
  );
}
