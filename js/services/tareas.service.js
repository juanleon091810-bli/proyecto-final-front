import { peticion } from './api.js';

export const listar = () => peticion('/tareas', { protegida: true });

export const obtener = (id) => peticion(`/tareas/${id}`, { protegida: true });

export const crear = (datos) =>
  peticion('/tareas', { metodo: 'POST', cuerpo: datos, protegida: true });

// PUT: reemplaza todos los campos
export const reemplazar = (id, datos) =>
  peticion(`/tareas/${id}`, { metodo: 'PUT', cuerpo: datos, protegida: true });

// PATCH: solo los campos enviados (por ejemplo, { estado: 'completada' })
export const actualizar = (id, datos) =>
  peticion(`/tareas/${id}`, { metodo: 'PATCH', cuerpo: datos, protegida: true });

export const eliminar = (id) =>
  peticion(`/tareas/${id}`, { metodo: 'DELETE', protegida: true });