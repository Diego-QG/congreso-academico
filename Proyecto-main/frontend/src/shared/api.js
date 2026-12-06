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
    response = await fetch(`${API_BASE_URL}${path}`, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body)
    });
  } catch {
    throw new Error('No se pudo conectar con el servidor. Revise su conexión e intente de nuevo.');
  }

  // Si el servidor responde algo que no es JSON (por ejemplo, una página de error), no se rompe.
  const texto = await response.text();
  let data = null;
  try {
    data = texto ? JSON.parse(texto) : null;
  } catch {
    // respuesta sin JSON: se usa el mensaje genérico de abajo
  }

  if (!response.ok) {
    const error = new Error(data?.error || 'No se pudo completar la solicitud.');
    error.code = data?.code;
    error.status = response.status;
    throw error;
  }

  return data;
}
