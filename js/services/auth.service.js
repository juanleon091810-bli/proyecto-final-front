import { peticion } from './api.js';
import { guardarToken } from '../sesion.js';

export function registrar(datos) {
  return peticion('/auth/register', { metodo: 'POST', cuerpo: datos });
}

export async function iniciarSesion(datos) {
  const respuesta = await peticion('/auth/login', { metodo: 'POST', cuerpo: datos });
  guardarToken(respuesta.token);
  return respuesta.usuario;
}

export function obtenerPerfil() {
  return peticion('/auth/perfil', { protegida: true });
}