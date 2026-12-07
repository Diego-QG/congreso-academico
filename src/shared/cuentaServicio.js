import { apiRequest } from './api';

const PARTICIPANT_KEY = 'congreso.participante';
const TOKEN_KEY = 'congreso.token';

function normalizeEmail(email) {
  return email.trim().toLowerCase();
}

function readStoredValue(key) {
  return window.sessionStorage.getItem(key) || window.localStorage.getItem(key);
}

// La parte central del JWT trae "exp": la fecha de vencimiento en segundos.
function isExpired(token) {
  try {
    const payload = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
    return JSON.parse(window.atob(payload)).exp * 1000 <= Date.now();
  } catch {
    return true;
  }
}

export function getAccessToken() {
  const token = readStoredValue(TOKEN_KEY);
  if (token && isExpired(token)) {
    signOut();
    return null;
  }
  return token;
}

export function getCurrentParticipant() {
  const hasApiSession = Boolean(getAccessToken());
  const participant = readStoredValue(PARTICIPANT_KEY);
  if (!participant) return null;

  const parsedParticipant = JSON.parse(participant);
  const isDemoParticipant = parsedParticipant.email?.endsWith('@local');

  return hasApiSession || isDemoParticipant ? parsedParticipant : null;
}

export function hasRememberedSession() {
  return Boolean(window.localStorage.getItem(TOKEN_KEY));
}

export function getParticipantHome(participant) {
  if (participant?.rolParticipacion === 'comite') return '/comite/edicion';
  if (participant?.rolParticipacion === 'revisor') return '/revisor/bandeja';
  if (['autor', 'ambos'].includes(participant?.rolParticipacion)) return '/mis-trabajos';
  return '/';
}

export function setCurrentParticipant(participant, rememberMe = false, token = null) {
  const persistentStorage = rememberMe ? window.localStorage : window.sessionStorage;
  const temporaryStorage = rememberMe ? window.sessionStorage : window.localStorage;

  temporaryStorage.removeItem(PARTICIPANT_KEY);
  temporaryStorage.removeItem(TOKEN_KEY);
  persistentStorage.setItem(PARTICIPANT_KEY, JSON.stringify(participant));

  if (token) {
    persistentStorage.setItem(TOKEN_KEY, token);
  } else {
    persistentStorage.removeItem(TOKEN_KEY);
  }
}

export function signOut() {
  window.sessionStorage.removeItem(PARTICIPANT_KEY);
  window.sessionStorage.removeItem(TOKEN_KEY);
  window.localStorage.removeItem(PARTICIPANT_KEY);
  window.localStorage.removeItem(TOKEN_KEY);
}

// Cuentas de demostración: existen de verdad en la base de datos del API
// (con su rol), así que entran con un token real como cualquier usuario.
const CUENTA_DEMO_COMITE = { email: 'comite@congreso.demo', password: 'Comite2026!' };
const CUENTA_DEMO_REVISOR = { email: 'revisor@congreso.demo', password: 'Revisor2026!' };

async function iniciarSesionDemo(cuenta, rememberMe) {
  const participant = await signIn(cuenta.email, cuenta.password, rememberMe);
  if (!participant) {
    throw new Error('La cuenta de demostración no existe en el API.');
  }
  return participant;
}

export function startCommitteeDemoSession(rememberMe = false) {
  return iniciarSesionDemo(CUENTA_DEMO_COMITE, rememberMe);
}

export function startReviewerDemoSession(rememberMe = false) {
  return iniciarSesionDemo(CUENTA_DEMO_REVISOR, rememberMe);
}

export async function createAccount(participant, password) {
  const email = normalizeEmail(participant.email);

  await apiRequest('/usuarios/register', {
    method: 'POST',
    body: {
      ...participant,
      email,
      password,
      aceptaBases: participant.aceptaBases === true
    }
  });

  const session = await apiRequest('/usuarios/login', {
    method: 'POST',
    body: { email, password }
  });

  setCurrentParticipant(session.usuario, false, session.token);
  return session.usuario;
}

export async function signIn(email, password, rememberMe = false) {
  try {
    const session = await apiRequest('/usuarios/login', {
      method: 'POST',
      body: { email: normalizeEmail(email), password }
    });

    setCurrentParticipant(session.usuario, rememberMe, session.token);
    return session.usuario;
  } catch (error) {
    if (error.code === 'INVALID_CREDENTIALS') {
      return null;
    }
    throw error;
  }
}

export async function updateCurrentParticipant(participant) {
  const token = getAccessToken();
  if (!token) {
    throw new Error('La sesión venció. Inicie sesión nuevamente.');
  }

  const result = await apiRequest('/usuarios/me', {
    method: 'PUT',
    token,
    body: {
      nombres: participant.nombres,
      apellidos: participant.apellidos,
      institucion: participant.institucion,
      lineasInteres: participant.lineasInteres || []
    }
  });

  setCurrentParticipant(result.usuario, hasRememberedSession(), token);
  return result.usuario;
}

export async function changeAccountPassword(currentPassword, newPassword) {
  const token = getAccessToken();
  if (!token) {
    throw new Error('La sesión venció. Inicie sesión nuevamente.');
  }

  await apiRequest('/usuarios/me/password', {
    method: 'PUT',
    token,
    body: {
      passwordActual: currentPassword,
      passwordNueva: newPassword
    }
  });

  return true;
}

export function requestPasswordRecovery(email) {
  return apiRequest('/usuarios/password-recovery', {
    method: 'POST',
    body: { email: normalizeEmail(email) }
  });
}

export function resetAccountPassword(token, newPassword) {
  return apiRequest('/usuarios/password-recovery/reset', {
    method: 'POST',
    body: { token, passwordNueva: newPassword }
  });
}
