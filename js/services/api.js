import { API_URL } from '../config.js';
import { obtenerToken, cerrarSesion } from '../sesion.js';

// Error con la información que manda la API
export class ApiError extends Error {
  constructor(status, mensaje, errores = {}) {
    super(mensaje);
    this.status = status;
    this.errores = errores; // { campo: 'mensaje' } para pintar bajo cada input
  }
}

export async function peticion(ruta, { metodo = 'GET', cuerpo, protegida = false } = {}) {
  const headers = {};
  if (cuerpo !== undefined) headers['Content-Type'] = 'application/json';
  if (protegida) headers['Authorization'] = `Bearer ${obtenerToken()}`;

  let respuesta;
  try {
    respuesta = await fetch(`${API_URL}${ruta}`, {
      method: metodo,
      headers,
      body: cuerpo !== undefined ? JSON.stringify(cuerpo) : undefined
    });
  } catch (error) {
    throw new ApiError(0, 'No se pudo conectar con el servidor');
  }

  if (respuesta.status === 204) return null; // DELETE: sin contenido

  const datos = await respuesta.json().catch(() => ({}));

  if (!respuesta.ok) {
    // Token vencido o inválido en una ruta protegida: se cierra la sesión
    if (respuesta.status === 401 && protegida) cerrarSesion();
    throw new ApiError(respuesta.status, datos.mensaje || 'Ocurrió un error', datos.errores || {});
  }

  return datos;
}