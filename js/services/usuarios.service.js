import { peticion } from './api.js';

export const listar = () => peticion('/usuarios', { protegida: true });

export const cambiarRol = (id, rol) =>
  peticion(`/usuarios/${id}/rol`, { metodo: 'PATCH', cuerpo: { rol }, protegida: true });