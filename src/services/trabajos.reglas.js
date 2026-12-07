const CAMPOS_EDITABLES = new Set([
  'titulo',
  'resumen',
  'eje',
  'tipo',
  'palabrasClave',
  'documentoUrl',
  'coautores',
  'autorCorrespondencia'
]);

const ESTADOS = new Map([
  ['borrador', 'Borrador'],
  ['enviado', 'Enviado'],
  ['en revisión', 'En revisión'],
  ['en revision', 'En revisión'],
  ['en_revision', 'En revisión'],
  ['en-revision', 'En revisión'],
  ['aceptado', 'Aceptado'],
  ['rechazado', 'Rechazado']
]);

function crearError(statusCode, code, message) {
  const error = new Error(message);
  error.statusCode = statusCode;
  error.code = code;
  return error;
}

function exigirObjeto(datos) {
  if (!datos || typeof datos !== 'object' || Array.isArray(datos)) {
    throw crearError(400, 'INVALID_DATA', 'Los datos enviados no son válidos.');
  }
  const desconocidos = Object.keys(datos).filter((campo) => !CAMPOS_EDITABLES.has(campo));
  if (desconocidos.length) {
    throw crearError(400, 'INVALID_FIELD', 'Incluya solo campos editables del trabajo.');
  }
}

function limpiarTexto(valor, campo) {
  if (valor === null || valor === undefined) return null;
  if (typeof valor !== 'string') {
    throw crearError(400, 'INVALID_FIELD', `El campo "${campo}" debe ser texto.`);
  }
  return valor.trim() || null;
}

function limpiarUrl(valor) {
  const urlTexto = limpiarTexto(valor, 'documentoUrl');
  if (urlTexto === null) return null;

  let url;
  try {
    url = new URL(urlTexto);
  } catch {
    throw crearError(400, 'INVALID_DOCUMENT_URL', 'El enlace al documento no es válido.');
  }

  if (!['http:', 'https:'].includes(url.protocol) || !url.hostname) {
    throw crearError(400, 'INVALID_DOCUMENT_URL', 'El enlace debe usar HTTP o HTTPS.');
  }

  return url.toString();
}

function limpiarPalabrasClave(valor) {
  if (!Array.isArray(valor)
    || valor.some((palabra) => typeof palabra !== 'string' || !palabra.trim())) {
    throw crearError(400, 'INVALID_KEYWORDS', 'Las palabras clave deben ser una lista de textos.');
  }
  return [...new Set(valor.map((palabra) => palabra.trim()))];
}

function correoValido(correo) {
  if (typeof correo !== 'string' || correo.includes(' ')) return false;

  const partes = correo.split('@');
  if (partes.length !== 2) return false;

  const [usuario, dominio] = partes;
  return usuario.length > 0
    && dominio.includes('.')
    && !dominio.startsWith('.')
    && !dominio.endsWith('.');
}

function limpiarCoautores(valor) {
  if (!Array.isArray(valor)) {
    throw crearError(400, 'INVALID_COAUTHORS', 'Los coautores deben enviarse como una lista.');
  }

  return valor.map((coautor) => {
    if (!coautor || typeof coautor !== 'object' || Array.isArray(coautor)) {
      throw crearError(400, 'INVALID_COAUTHORS', 'Los datos de un coautor no son válidos.');
    }

    const nombre = limpiarTexto(coautor.nombre, 'coautores.nombre');
    const email = limpiarTexto(coautor.email, 'coautores.email')?.toLowerCase();
    // Lo guardado usa "inst"; lo que envía el front usa "institucion".
    const institucion = limpiarTexto(coautor.institucion ?? coautor.inst, 'coautores.institucion');

    if (!nombre || !institucion || !correoValido(email)) {
      throw crearError(
        400,
        'INVALID_COAUTHORS',
        'Cada coautor debe incluir nombre, correo e institución válidos.'
      );
    }

    return { nombre, email, inst: institucion };
  });
}

export function normalizarDatosTrabajo(datos, base = {}) {
  exigirObjeto(datos);

  const campo = (nombre) => Object.hasOwn(datos, nombre)
    ? datos[nombre]
    : base[nombre];

  const titulo = limpiarTexto(campo('titulo'), 'titulo');

  const eje = limpiarTexto(campo('eje'), 'eje');
  const tipo = limpiarTexto(campo('tipo'), 'tipo');

  if (titulo && titulo.length > 255) {
    throw crearError(400, 'INVALID_TITLE', 'El título no puede superar 255 caracteres.');
  }
  if (eje && eje.length > 150) {
    throw crearError(400, 'INVALID_AXIS', 'El eje temático no puede superar 150 caracteres.');
  }
  if (tipo && tipo.length > 100) {
    throw crearError(400, 'INVALID_TYPE', 'El tipo de trabajo no puede superar 100 caracteres.');
  }

  const datosLimpios = {
    titulo,
    resumen: limpiarTexto(campo('resumen'), 'resumen'),
    eje,
    tipo,
    palabrasClave: [],
    documentoUrl: null,
    coautores: [],
    autorCorrespondencia: null
  };

  const palabrasClave = campo('palabrasClave');
  if (palabrasClave !== undefined) {
    datosLimpios.palabrasClave = limpiarPalabrasClave(palabrasClave);
  }

  const documentoUrl = campo('documentoUrl');
  if (documentoUrl !== undefined) {
    datosLimpios.documentoUrl = limpiarUrl(documentoUrl);
  }

  const coautores = campo('coautores');
  if (coautores !== undefined) {
    datosLimpios.coautores = limpiarCoautores(coautores);
  }

  const correspondencia = campo('autorCorrespondencia');
  if (correspondencia !== undefined && correspondencia !== null) {
    const correo = limpiarTexto(correspondencia, 'autorCorrespondencia')?.toLowerCase() || null;
    if (correo && !correoValido(correo)) {
      throw crearError(400, 'INVALID_FIELD', 'El correo del autor de correspondencia no es válido.');
    }
    datosLimpios.autorCorrespondencia = correo;
  }

  return datosLimpios;
}

export function validarTrabajoCompleto(trabajo) {
  if (!trabajo.titulo || !trabajo.resumen || !trabajo.eje || !trabajo.tipo
    || !trabajo.documentoUrl || trabajo.palabrasClave.length === 0) {
    throw crearError(
      400,
      'REQUIRED_FIELDS',
      'Complete título, resumen, eje, tipo, palabras clave y enlace al documento antes de enviar.'
    );
  }
}

export function normalizarEstadoFiltro(estado) {
  if (estado === undefined) return null;
  const clave = typeof estado === 'string'
    ? estado.trim().toLowerCase()
    : '';
  if (!ESTADOS.has(clave)) {
    throw crearError(
      400,
      'INVALID_STATUS',
      'El filtro debe ser borrador, enviado, en_revision, aceptado o rechazado.'
    );
  }
  return ESTADOS.get(clave);
}

export function recepcionVigente(edicion, ahora = Date.now()) {
  if (edicion.estado !== 'Recepción abierta' || !edicion.fechaRecepcion || !edicion.horaRecepcion) {
    return false;
  }

  const cierre = new Date(
    `${edicion.fechaRecepcion}T${edicion.horaRecepcion}:00-05:00`
  ).getTime();

  return Number.isFinite(cierre) && ahora <= cierre;
}

export function estadoVisible(trabajo, edicion) {
  const dictamen = trabajo.dictamen;
  if (dictamen?.estado === 'publicado') {
    if (dictamen.decision === 'aceptado'
      || dictamen.decision === 'aceptado_con_observaciones') {
      return 'Aceptado';
    }
    if (dictamen.decision === 'rechazado') return 'Rechazado';
  }

  if (trabajo.estado === 'Enviado'
    && ['En revisión', 'Resultados publicados'].includes(edicion.estado)) {
    return 'En revisión';
  }

  return trabajo.estado;
}

function quitarCorreo(persona) {
  if (!persona || typeof persona !== 'object') return persona;
  const { email, ...datos } = persona;
  return datos;
}

export function datosTrabajoPublicos(trabajo) {
  const datos = typeof trabajo.toJSON === 'function'
    ? trabajo.toJSON()
    : { ...trabajo };

  if (datos.autor) datos.autor = quitarCorreo(datos.autor);
  if (Array.isArray(datos.coautores)) {
    datos.coautores = datos.coautores.map(quitarCorreo);
  }
  return datos;
}
