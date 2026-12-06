import sequelize from '../config/database.js';
import Edicion from '../models/edicion.js';
import EjeTematico from '../models/ejeTematico.js';
import TipoTrabajo from '../models/tipoTrabajo.js';
import CriterioEvaluacion from '../models/criterioEvaluacion.js';

async function migrar() {
  try {
    await sequelize.authenticate();

    await Edicion.sync();
    await EjeTematico.sync();
    await TipoTrabajo.sync();
    await CriterioEvaluacion.sync();

    // Datos iniciales (solo si la tabla de ediciones está vacía)
    if ((await Edicion.count()) === 0) {
      const edicion = await Edicion.create({
        nombre: 'VIII Congreso Académico Estudiantil',
        anio: '2026',
        sede: 'Auditorio Central, Universidad de Lima — Santiago de Surco',
        descripcion:
          'Encuentro anual de investigación estudiantil. Se reciben artículos completos, resúmenes extendidos, pósteres y casos de estudio en seis ejes temáticos.',
        estado: 'En preparación',
        fechaRecepcion: '2026-09-30', horaRecepcion: '23:59',
        fechaRevision: '2026-10-20', horaRevision: '18:00',
        fechaResultados: '2026-10-28', horaResultados: '12:00'
      });

      const edicionId = edicion.id;

      await EjeTematico.bulkCreate([
        { edicionId, nombre: 'Inteligencia artificial y datos', descripcion: 'Aprendizaje automático y ciencia de datos aplicada.', responsable: 'Dra. Ana Salazar' },
        { edicionId, nombre: 'Ingeniería de software', descripcion: 'Arquitectura, calidad y procesos de desarrollo.', responsable: 'Mg. Luis Ramírez' },
        { edicionId, nombre: 'Sostenibilidad y ciudad', descripcion: 'Movilidad, gestión del agua y ciudades resilientes.', responsable: 'Mg. Carmen Effio' },
        { edicionId, nombre: 'Innovación y emprendimiento', descripcion: 'Modelos de negocio y transferencia tecnológica.', responsable: 'Ing. Jorge Palomino' },
        { edicionId, nombre: 'Salud y sociedad', descripcion: 'Salud pública y bienestar estudiantil.', responsable: 'Dra. Milagros Yupanqui' },
        { edicionId, nombre: 'Economía y mercados', descripcion: 'Mercados financieros, comercio y desarrollo.', responsable: 'Mg. Renzo Bustamante' }
      ]);

      await TipoTrabajo.bulkCreate([
        { edicionId, nombre: 'Artículo completo', extension: '8 000 palabras', formato: 'PDF · plantilla IEEE', admite: true, maximo: 4 },
        { edicionId, nombre: 'Resumen extendido', extension: '2 500 palabras', formato: 'PDF', admite: true, maximo: 3 },
        { edicionId, nombre: 'Póster', extension: '1 lámina A1', formato: 'PDF · orientación vertical', admite: true, maximo: 5 },
        { edicionId, nombre: 'Caso de estudio', extension: '5 000 palabras', formato: 'PDF', admite: false, maximo: 0 }
      ]);

      await CriterioEvaluacion.bulkCreate([
        { edicionId, nombre: 'Originalidad', descripcion: 'Aporte novedoso frente a la literatura consultada.', peso: 25 },
        { edicionId, nombre: 'Rigor metodológico', descripcion: 'Coherencia del diseño, los datos y el análisis.', peso: 30 },
        { edicionId, nombre: 'Claridad de la exposición', descripcion: 'Redacción, estructura y calidad de las figuras.', peso: 20 },
        { edicionId, nombre: 'Relevancia y aporte', descripcion: 'Pertinencia para el eje temático y utilidad práctica.', peso: 20 }
      ]);
    }

    console.log('Migración de edición completada.');
  } catch (error) {
    console.error('Error en la migración de edición:', error);
    process.exitCode = 1;
  } finally {
    await sequelize.close();
  }
}

migrar();