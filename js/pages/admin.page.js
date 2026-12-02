import { haySesion, cerrarSesion } from '../sesion.js';
import { obtenerPerfil } from '../services/auth.service.js';
import * as usuariosApi from '../services/usuarios.service.js';
import { ApiError } from '../services/api.js';
import { el, fecha, avisar } from './utils.js';

if (!haySesion()) window.location.replace('index.html');

const lista = document.getElementById('lista-usuarios');
let yo = null;

function renderCuenta() {
  document.getElementById('cuenta').replaceChildren(
    el('a', { class: 'boton boton--secundario boton--sm', href: 'app.html' }, 'Volver a las tareas'),
    el('button', { class: 'boton boton--secundario boton--sm', type: 'button', onclick: cerrarSesion }, 'Cerrar sesión')
  );
}

function fila(usuario) {
  const esYo = usuario.id === yo.id;

  const selector = el('select', {
    class: 'selector',
    'aria-label': `Rol de ${usuario.nombre}`,
    onchange: (e) => cambiarRol(usuario, e.target.value)
  }, ...['usuario', 'admin'].map((rol) => {
    const opcion = el('option', { value: rol }, rol === 'admin' ? 'Administrador' : 'Usuario');
    opcion.selected = rol === usuario.rol;
    return opcion;
  }));

  // La API tampoco deja que cambies tu propio rol
  selector.disabled = esYo;

  return el('li', { class: 'usuario-fila' },
    el('div', { class: 'usuario-dato' },
      el('strong', {}, esYo ? `${usuario.nombre} (tú)` : usuario.nombre),
      el('span', { class: 'fecha' }, usuario.email)),
    selector,
    el('span', { class: 'fecha' }, fecha(usuario.creado_en)));
}

async function cargar() {
  const usuarios = await usuariosApi.listar(); // GET /usuarios
  lista.replaceChildren(...usuarios.map(fila));
}

async function cambiarRol(usuario, rol) {
  try {
    await usuariosApi.cambiarRol(usuario.id, rol); // PATCH /usuarios/:id/rol
    avisar(`${usuario.nombre} ahora es ${rol === 'admin' ? 'administrador' : 'usuario'}.`);
  } catch (error) {
    const detalle = error instanceof ApiError ? Object.values(error.errores)[0] || error.message : null;
    avisar(detalle || 'Ocurrió un error inesperado.');
  }
  await cargar(); // vuelve a leer la base de datos: también deshace el cambio si falló
}

async function iniciar() {
  try {
    yo = await obtenerPerfil();

    // Solo mejora la experiencia: la protección real está en la API (soloAdmin)
    if (yo.rol !== 'admin') {
      window.location.replace('app.html');
      return;
    }

    renderCuenta();
    await cargar();
  } catch (error) {
    lista.replaceChildren(el('li', { class: 'vacio' }, error.message));
  }
}

iniciar();