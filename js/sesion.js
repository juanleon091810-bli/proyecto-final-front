const CLAVE_TOKEN = 'token';

export function guardarToken(token) {
  localStorage.setItem(CLAVE_TOKEN, token);
}

export function obtenerToken() {
  return localStorage.getItem(CLAVE_TOKEN);
}

export function haySesion() {
  return Boolean(obtenerToken());
}

export function cerrarSesion() {
  localStorage.removeItem(CLAVE_TOKEN);
  window.location.href = 'index.html';
}