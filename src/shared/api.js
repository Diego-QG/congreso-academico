// En Vercel se define VITE_API_BASE_URL con la URL del backend (sin / al final).
const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:3005';

export async function apiRequest(path, { method = 'GET', body, token } = {}) {
  const headers = new Headers({
    Accept: 'application/json'
  });

  if (body !== undefined) {
    headers.set('Content-Type', 'application/json');
  }

  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  let response;
  try {
    response = await fetch(`${API_BASE_URL.replace(/\/+$/, '')}${path}`, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body)
    });
  } catch {
    throw new Error('No se pudo conectar con el servidor. Inténtelo nuevamente.');
  }

  // Si el servidor falla puede responder HTML o texto en vez de JSON.
  const data = await response.json().catch(() => null);

  if (!response.ok || data === null) {
    const error = new Error(data?.error || 'No se pudo completar la solicitud.');
    error.code = data?.code;
    error.status = response.status;
    throw error;
  }

  return data;
}
