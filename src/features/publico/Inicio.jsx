import { Link } from "react-router-dom";
import heroGrande from "../../assets/fotos/hero-congreso.webp";
import heroNormal from "../../assets/fotos/hero-congreso-1x.webp";
import heroMovil from "../../assets/fotos/hero-congreso-movil.webp";
import heroJpg from "../../assets/fotos/hero-congreso.jpg";
import sedeFoto from "../../assets/fotos/sede-campus.webp";
import {
  BrainCircuit, Building2, CalendarDays, ChartLine, ClipboardCheck, CodeXml,
  FileUp, HeartPulse, Layers, MapPin, Rocket, UserPlus,
} from "lucide-react";
import { diasHasta, formatoFecha, textoDias } from "../../shared/fechas";
import { obtenerEdicion } from "../edicion/edicionServicio";
import useCarga from "../edicion/useCarga";
import { usePrograma } from "../programa/programaContexto";
import { nombreDelDia, textoDiasCongreso } from "../programa/programaServicio";
import "./Inicio.css";

// Ícono de cada eje conocido (solo presentación); un eje nuevo usa el genérico.
const ICONOS_EJE = {
  "Inteligencia artificial y datos": BrainCircuit,
  "Ingeniería de software": CodeXml,
  "Sostenibilidad y ciudad": Building2,
  "Innovación y emprendimiento": Rocket,
  "Salud y sociedad": HeartPulse,
  "Economía y mercados": ChartLine,
};

// Los tres pasos para participar (es una secuencia real, por eso van numerados).
const PASOS = [
  { titulo: "Crea tu cuenta", texto: "Regístrate con tu correo institucional como autor, revisor o ambos.", Icono: UserPlus },
  { titulo: "Envía tu trabajo", texto: "Sube tu artículo, resumen extendido, póster o caso de estudio antes del cierre de recepción.", Icono: FileUp },
  { titulo: "Recibe el dictamen", texto: "El comité evalúa cada trabajo con los criterios publicados y te notifica el resultado.", Icono: ClipboardCheck },
];

// Etapas del congreso. "fin" es el último día de cada etapa (AAAA-MM-DD).
// Fechas clave: el cronograma de la edición (HU-2) y los días del congreso (HU-6).
function etapasDe(cronograma, diasCongreso) {
  const etapas = [
    { nombre: "Recepción de trabajos", detalle: `Cierre a las ${cronograma.recepcion.hora}`, fin: cronograma.recepcion.fecha },
    { nombre: "Revisión por pares", detalle: "Cierre de la etapa", fin: cronograma.revision.fecha },
    { nombre: "Publicación de resultados", detalle: "Dictamen para cada autor", fin: cronograma.resultados.fecha },
  ];
  if (diasCongreso.length > 0) {
    const texto = textoDiasCongreso(diasCongreso);
    etapas.push({
      nombre: "Días del congreso",
      detalle: texto.slice(0, texto.lastIndexOf(" de ")),
      fin: diasCongreso.at(-1),
      inicio: diasCongreso.length > 1 ? diasCongreso[0] : undefined,
    });
  }
  return etapas;
}

// "Jueves 12 y viernes 13 de noviembre de 2026"
function textoDiasConNombre(diasCongreso) {
  const texto = textoDiasCongreso(diasCongreso);
  const nombres = diasCongreso.map((f) => `${nombreDelDia(f).toLowerCase()} ${Number(f.slice(8))}`);
  const lista = nombres.length > 1 ? `${nombres.slice(0, -1).join(", ")} y ${nombres.at(-1)}` : nombres[0];
  const resto = texto.slice(texto.indexOf(" de "));
  return lista.charAt(0).toUpperCase() + lista.slice(1) + resto;
}

// "Facultad de Ingeniería · Salas A-101, B-201 y C-305"
function textoSalas(salas) {
  if (salas.length === 0) return "Facultad de Ingeniería";
  const lista = salas.length > 1 ? `${salas.slice(0, -1).join(", ")} y ${salas.at(-1)}` : salas[0];
  return `Facultad de Ingeniería · ${salas.length > 1 ? "Salas" : "Sala"} ${lista}`;
}

// Texto corto según el estado de la edición.
const ETIQUETA_ESTADO = {
  "En preparación": "Próxima convocatoria",
  "Recepción abierta": "Convocatoria abierta",
  "En revisión": "Convocatoria cerrada",
  "Resultados publicados": "Resultados publicados",
};

// "VIII Congreso Académico Estudiantil" → ["VIII", "Congreso Académico Estudiantil"]
function partesDelNombre(nombre) {
  const [primera, ...resto] = nombre.split(" ");
  return /^[IVXLC]+$/.test(primera) ? [primera, resto.join(" ")] : ["", nombre];
}

// Cada etapa queda como terminada, la próxima o pendiente, según la fecha de hoy.
function estadosDeEtapas(etapas) {
  let proximaMarcada = false;
  return etapas.map((e) => {
    if (diasHasta(e.fin) < 0) return { ...e, estado: "terminada" };
    if (!proximaMarcada) {
      proximaMarcada = true;
      return { ...e, estado: "proxima", dias: diasHasta(e.inicio || e.fin) };
    }
    return { ...e, estado: "pendiente" };
  });
}

const TEXTO_ESTADO = { terminada: "Terminada", proxima: "Próxima etapa", pendiente: "Pendiente" };

export default function Inicio() {
  // Datos públicos de la edición (HU-2) y días/salas del programa (HU-6), del API.
  const { datos: edicion, cargando, error } = useCarga(obtenerEdicion);
  const { programa } = usePrograma();
  const diasCongreso = programa.dias ?? [];
  const etapas = edicion ? estadosDeEtapas(etapasDe(edicion.cronograma, diasCongreso)) : [];
  const [numeroEdicion, restoNombre] = edicion ? partesDelNombre(edicion.nombre) : ["", ""];
  const avisoCarga = cargando
    ? "Cargando la información de la edición…"
    : error
      ? "No se pudo cargar la información de la edición. Intente recargar la página."
      : null;

  return (
    <>
      <section className="hero-section" id="inicio">
        <picture className="hero-foto">
          <source media="(max-width: 767px)" srcSet={heroMovil} type="image/webp" />
          <source srcSet={`${heroNormal} 1280w, ${heroGrande} 2560w`} sizes="100vw" type="image/webp" />
          <img src={heroJpg} alt="" fetchPriority="high" />
        </picture>

        <div className="contenedor hero-card">
          <span className="hero-tag">
            {edicion ? ETIQUETA_ESTADO[edicion.estado] ?? edicion.estado : "Congreso"}
            {diasCongreso.length > 0 ? ` · Lima, ${textoDiasCongreso(diasCongreso)}` : ""}
          </span>
          <h1 className="hero-title">
            {edicion ? (
              <>
                {numeroEdicion ? <span className="hero-edicion">{numeroEdicion}</span> : null} {restoNombre}
              </>
            ) : (
              "Congreso Académico Estudiantil"
            )}
          </h1>
          <p className="hero-description">{edicion?.descripcion ?? "Presenta tu investigación ante el comité y la comunidad universitaria."}</p>
          <div className="hero-acciones">
            <Link to="/login" className="btn-hero-primary">
              Enviar mi trabajo
            </Link>
            <a href="#bases" className="btn-hero-secondary">
              Descargar las bases
            </a>
          </div>
        </div>
      </section>

      <section className="section-pasos" aria-labelledby="pasos-titulo">
        <div className="section-header">
          <h2 className="section-title" id="pasos-titulo">Cómo participar</h2>
        </div>
        <ol className="pasos">
          {PASOS.map(({ titulo, texto, Icono }, i) => (
            <li className="paso" key={titulo}>
              <span className="paso-icono" aria-hidden="true">
                <Icono size={22} strokeWidth={1.75} />
              </span>
              <span className="paso-numero">Paso {i + 1}</span>
              <h3>{titulo}</h3>
              <p>{texto}</p>
            </li>
          ))}
        </ol>
        <Link to="/registro" className="pasos-boton">Crear mi cuenta</Link>
      </section>

      <section className="section-ejes" id="ejes">
        <div className="section-header">
          <h2 className="section-title">Ejes temáticos</h2>
          <a href="#bases" className="link-action">
            Ver bases completas
          </a>
        </div>
        <div className="grid-cards">
          {avisoCarga ? <p>{avisoCarga}</p> : null}
          {(edicion?.ejes ?? []).map(({ id, nombre: titulo, descripcion: texto }) => {
            const Icono = ICONOS_EJE[titulo] ?? Layers;
            return (
            <div className="card" key={id}>
              <span className="card-icono" aria-hidden="true">
                <Icono size={22} strokeWidth={1.75} />
              </span>
              <h3>{titulo}</h3>
              <p>{texto}</p>
            </div>
            );
          })}
        </div>
      </section>

      <section className="section-bases" id="bases" aria-labelledby="fechas-titulo">
        <div className="section-header">
          <h2 className="section-title" id="fechas-titulo">Fechas clave</h2>
        </div>
        {avisoCarga ? <p className="texto-auxiliar" role={error ? "alert" : "status"}>{avisoCarga}</p> : null}
        <ol className="etapas">
          {etapas.map((e) => (
            <li className={"etapa etapa-" + e.estado} key={e.nombre}>
              <span className="etapa-punto" aria-hidden="true"></span>
              <span className="etapa-estado">
                {TEXTO_ESTADO[e.estado]}
                {e.estado === "proxima" && e.dias > 0 && ` · ${textoDias(e.dias)}`}
              </span>
              <strong className="etapa-fecha">
                {e.inicio ? `${formatoFecha(e.inicio)} – ${formatoFecha(e.fin)}` : formatoFecha(e.fin)}
              </strong>
              <span className="etapa-nombre">{e.nombre}</span>
              <span className="etapa-detalle">{e.detalle}</span>
            </li>
          ))}
        </ol>

        <div className="section-header criterios-cabecera">
          <h2 className="section-title">Criterios de evaluación</h2>
        </div>
        <ul className="criterios">
          {(edicion?.criterios ?? []).map((c) => (
            <li className="criterio" key={c.id}>
              <div className="criterio-fila">
                <span>{c.nombre}</span>
                <strong>{c.peso} %</strong>
              </div>
              <span className="criterio-barra" aria-hidden="true">
                <span style={{ width: `${c.peso * 2.5}%` }}></span>
              </span>
            </li>
          ))}
        </ul>
      </section>

      <section className="section-sede" aria-labelledby="sede-titulo">
        <img className="sede-foto" src={sedeFoto} alt="Vista del campus de la Universidad de Lima" loading="lazy" />
        <div className="sede-info">
          <span className="sede-etiqueta">Sede</span>
          <h2 className="section-title" id="sede-titulo">Universidad de Lima</h2>
          <ul className="sede-datos">
            <li>
              <MapPin size={20} strokeWidth={1.75} aria-hidden="true" />
              <span>{edicion?.sede ?? "Universidad de Lima"}</span>
            </li>
            <li>
              <CalendarDays size={20} strokeWidth={1.75} aria-hidden="true" />
              <span>{diasCongreso.length > 0 ? textoDiasConNombre(diasCongreso) : "Fechas por confirmar"}</span>
            </li>
            <li>
              <Building2 size={20} strokeWidth={1.75} aria-hidden="true" />
              <span>{textoSalas(programa.salas ?? [])}</span>
            </li>
          </ul>
          <div className="sede-acciones">
            <a
              className="btn-sede-primario"
              href="https://www.google.com/maps/search/?api=1&query=Universidad+de+Lima"
              target="_blank"
              rel="noreferrer"
            >
              Ver en Google Maps
            </a>
            <Link className="btn-sede-secundario" to="/programa">Ver el programa</Link>
          </div>
        </div>
      </section>
    </>
  );
}
