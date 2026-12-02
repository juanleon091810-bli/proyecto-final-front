import { haySesion, cerrarSesion } from '../sesion.js';
import { obtenerPerfil } from '../services/auth.service.js';
import * as tareasApi from '../services/tareas.service.js';
import { ApiError } from '../services/api.js';
import { limpiarErrores, mostrarErrores, mostrarAlerta, estadoCarga } from './utils.js';
import { TAREAS_DEMO } from './demo.js';

// Sin token se entra en modo vista previa: datos de ejemplo y acciones bloqueadas
const modo = haySesion() ? 'real' : 'preview';

const CARPETAS = [
  { clave: 'todas', nombre: 'Todas', ruta: 'todas' },
  { clave: 'pendiente', nombre: 'Pendientes', ruta: 'pendientes' },
  { clave: 'en_progreso', nombre: 'En progreso', ruta: 'en-progreso' },
  { clave: 'completada', nombre: 'Completadas', ruta: 'completadas' }
];

const NOMBRE_ESTADO = { pendiente: 'Pendiente', en_progreso: 'En progreso', completada: 'Completada' };

const estado = { usuario: null, tareas: [], carpeta: 'todas', seleccionada: null, detalle: null };
let editando = null;   // tarea que se edita (null = se está creando)
let porEliminar = null;

const $ = (id) => document.getElementById(id);

/* ---------- Utilidades ---------- */

// Crea elementos con textContent (nunca innerHTML): los títulos los escribe el usuario
function el(etiqueta, propiedades = {}, ...hijos) {
  const nodo = document.createElement(etiqueta);
  for (const [clave, valor] of Object.entries(propiedades)) {
    if (clave === 'class') nodo.className = valor;
    else if (clave.startsWith('on')) nodo.addEventListener(clave.slice(2), valor);
    else nodo.setAttribute(clave, valor);
  }
  nodo.append(...hijos);
  return nodo;
}

function fecha(iso) {
  const f = new Date(iso);
  return Number.isNaN(f.getTime())
    ? '—'
    : f.toLocaleDateString('es-CO', { day: 'numeric', month: 'short', year: 'numeric' });
}

let temporizador;
function avisar(mensaje) {
  const toast = $('toast');
  toast.textContent = mensaje;
  toast.hidden = false;
  clearTimeout(temporizador);
  temporizador = setTimeout(() => { toast.hidden = true; }, 4000);
}

function manejarError(error) {
  avisar(error instanceof ApiError ? error.message : 'Ocurrió un error inesperado.');
}

// En la vista previa cualquier acción de escritura muestra el aviso de registro
function bloqueado() {
  if (modo !== 'preview') return false;
  $('dlg-cuenta').showModal();
  return true;
}

const carpetaActual = () => CARPETAS.find((c) => c.clave === estado.carpeta);
const visibles = () =>
  estado.carpeta === 'todas' ? estado.tareas : estado.tareas.filter((t) => t.estado === estado.carpeta);

/* ---------- Render ---------- */

function renderCuenta() {
  $('banner').hidden = modo !== 'preview';
  if (modo !== 'real' || !estado.usuario) return;

  const nombre = el('span', {}, estado.usuario.nombre);
  const partes = [nombre];
  if (estado.usuario.rol === 'admin') {
  partes.push(el('span', { class: 'chip chip--en_progreso' }, 'Admin'));
  partes.push(el('a', { class: 'boton boton--secundario boton--sm', href: 'admin.html' }, 'Usuarios'));
}
  partes.push(el('button', { class: 'boton boton--secundario boton--sm', type: 'button', onclick: cerrarSesion }, 'Cerrar sesión'));
  $('cuenta').replaceChildren(...partes);
}

function renderCarpetas() {
  $('carpetas').replaceChildren(...CARPETAS.map((c) => {
    const total = c.clave === 'todas' ? estado.tareas.length : estado.tareas.filter((t) => t.estado === c.clave).length;
    const boton = el('button', {
      class: 'carpeta', type: 'button', 'aria-current': String(estado.carpeta === c.clave),
      onclick: () => abrirCarpeta(c.clave)
    }, el('span', { class: 'icono-carpeta' }), c.nombre, el('b', {}, String(total)));

    // Soltar una tarea sobre una carpeta de estado cambia su estado (PATCH)
    if (c.clave !== 'todas') {
      boton.addEventListener('dragover', (e) => { e.preventDefault(); boton.classList.add('sobre'); });
      boton.addEventListener('dragleave', () => boton.classList.remove('sobre'));
      boton.addEventListener('drop', (e) => {
        e.preventDefault();
        boton.classList.remove('sobre');
        cambiarEstado(Number(e.dataTransfer.getData('text/plain')), c.clave);
      });
    }
    return boton;
  }));
}

function renderLista() {
  const carpeta = carpetaActual();
  $('titulo-carpeta').textContent = carpeta.nombre;
  $('ruta').textContent = `archivador / ${carpeta.ruta}` + (estado.detalle ? ` / ${estado.detalle.titulo}` : '');

  const items = visibles();
  if (items.length === 0) {
    $('lista').replaceChildren(el('li', { class: 'vacio' }, 'Esta carpeta está vacía. Crea una tarea para empezar.'));
    return;
  }

  $('lista').replaceChildren(...items.map((t) => {
    const fila = el('li', { class: 'fila', draggable: 'true' },
      el('button', {
        class: 'fila__boton', type: 'button', 'aria-current': String(t.id === estado.seleccionada),
        onclick: () => seleccionar(t.id)
      },
        el('span', { class: 'nombre' }, el('span', { class: 'icono-archivo' }), el('span', {}, t.titulo)),
        el('span', { class: `chip chip--${t.estado}` }, NOMBRE_ESTADO[t.estado]),
        el('span', { class: 'fecha' }, fecha(t.creado_en))));

    fila.addEventListener('dragstart', (e) => {
      e.dataTransfer.setData('text/plain', String(t.id));
      e.dataTransfer.effectAllowed = 'move';
    });
    return fila;
  }));
}

function renderDetalle() {
  const t = estado.detalle;
  const panel = $('detalle');

  if (!t) {
    panel.replaceChildren(el('p', { class: 'vacio' }, 'Selecciona una tarea para ver su detalle.'));
    return;
  }

  const selector = el('select', { id: 'detalle-estado', class: 'selector', onchange: (e) => cambiarEstado(t.id, e.target.value) },
    ...Object.entries(NOMBRE_ESTADO).map(([valor, nombre]) => {
      const opcion = el('option', { value: valor }, nombre);
      opcion.selected = valor === t.estado;
      return opcion;
    }));

  const datos = el('dl', { class: 'datos' },
    el('dt', {}, el('label', { for: 'detalle-estado' }, 'Estado')), el('dd', {}, selector),
    el('dt', {}, 'Creada'), el('dd', {}, fecha(t.creado_en)));

  if (estado.usuario?.rol === 'admin' && t.autor) datos.append(el('dt', {}, 'Autor'), el('dd', {}, t.autor));

  panel.replaceChildren(
    el('h2', {}, t.titulo),
    datos,
    el('p', { class: t.descripcion ? 'descripcion' : 'descripcion vacio' }, t.descripcion || 'Sin descripción.'),
    el('div', { class: 'acciones' },
      el('button', { class: 'boton boton--secundario boton--sm', type: 'button', onclick: () => abrirFormulario(t) }, 'Editar'),
      el('button', { class: 'boton boton--peligro boton--sm', type: 'button', onclick: () => pedirEliminar(t) }, 'Eliminar'))
  );
}

function renderTodo() {
  renderCuenta();
  renderCarpetas();
  renderLista();
  renderDetalle();
}

/* ---------- Datos ---------- */

async function cargar() {
  estado.tareas = modo === 'real' ? await tareasApi.listar() : TAREAS_DEMO; // GET /tareas
}

// Vuelve a pedir la lista y conserva (si sigue existiendo) la tarea seleccionada
async function recargar(id = estado.seleccionada) {
  await cargar();
  const tarea = estado.tareas.find((t) => t.id === id);
  estado.seleccionada = tarea ? id : null;
  estado.detalle = tarea ?? null;
  renderTodo();
}

function abrirCarpeta(clave) {
  estado.carpeta = clave;
  renderCarpetas();
  renderLista();
}

async function seleccionar(id) {
  estado.seleccionada = id;
  estado.detalle = estado.tareas.find((t) => t.id === id) ?? null;
  renderLista();
  renderDetalle();
  document.querySelector('.fila__boton[aria-current="true"]')?.focus();

  if (modo !== 'real') return;
  try {
    const completa = await tareasApi.obtener(id); // GET /tareas/:id
    if (estado.seleccionada === id) {
      estado.detalle = { ...estado.detalle, ...completa };
      renderDetalle();
    }
  } catch (error) {
    manejarError(error);
  }
}

/* ---------- Acciones de escritura ---------- */

async function cambiarEstado(id, nuevo) {
  if (bloqueado()) { renderDetalle(); return; } // deshace el cambio del selector

  const tarea = estado.tareas.find((t) => t.id === id);
  if (!tarea || tarea.estado === nuevo) return;

  try {
    await tareasApi.actualizar(id, { estado: nuevo }); // PATCH
    await recargar(id);
    avisar(`Tarea movida a ${NOMBRE_ESTADO[nuevo].toLowerCase()}.`);
  } catch (error) {
    manejarError(error);
    renderDetalle();
  }
}

function abrirFormulario(tarea = null) {
  if (bloqueado()) return;

  editando = tarea;
  const form = $('form-tarea');
  limpiarErrores(form);
  form.elements.titulo.value = tarea?.titulo ?? '';
  form.elements.descripcion.value = tarea?.descripcion ?? '';
  form.elements.estado.value = tarea?.estado ?? (estado.carpeta === 'todas' ? 'pendiente' : estado.carpeta);
  $('form-titulo').textContent = tarea ? 'Editar tarea' : 'Nueva tarea';
  form.querySelector('button[type="submit"]').textContent = tarea ? 'Guardar cambios' : 'Crear tarea';
  $('dlg-tarea').showModal();
}

$('form-tarea').addEventListener('submit', async (evento) => {
  evento.preventDefault();

  const form = evento.target;
  limpiarErrores(form);

  const datos = Object.fromEntries(new FormData(form));
  const restaurar = estadoCarga(form.querySelector('button[type="submit"]'), 'Guardando…');

  try {
    const guardada = editando
      ? await tareasApi.reemplazar(editando.id, datos) // PUT
      : await tareasApi.crear(datos);                  // POST
    $('dlg-tarea').close();
    await recargar(guardada.id);
    avisar(editando ? 'Cambios guardados.' : 'Tarea creada.');
  } catch (error) {
    if (error instanceof ApiError && Object.keys(error.errores).length > 0) {
      mostrarErrores(form, error.errores); // un mensaje bajo cada campo
    } else {
      mostrarAlerta(form, error instanceof ApiError ? error.message : 'Ocurrió un error inesperado.');
    }
  } finally {
    restaurar();
  }
});

function pedirEliminar(tarea) {
  if (bloqueado()) return;
  porEliminar = tarea;
  $('eliminar-nombre').textContent = tarea.titulo;
  $('dlg-eliminar').showModal();
}

$('btn-confirmar-eliminar').addEventListener('click', async () => {
  try {
    await tareasApi.eliminar(porEliminar.id); // DELETE
    $('dlg-eliminar').close();
    await recargar(null);
    avisar('Tarea eliminada.');
  } catch (error) {
    $('dlg-eliminar').close();
    manejarError(error);
  }
});

/* ---------- Eventos generales e inicio ---------- */

$('btn-nueva').addEventListener('click', () => abrirFormulario());

document.querySelectorAll('[data-cerrar]').forEach((boton) =>
  boton.addEventListener('click', () => boton.closest('dialog').close())
);

async function iniciar() {
  try {
    if (modo === 'real') estado.usuario = await obtenerPerfil(); // GET /auth/perfil
    await cargar();
  } catch (error) {
    // Un 401 ya cierra la sesión en api.js; el resto se muestra en pantalla
    $('lista').replaceChildren(el('li', { class: 'vacio' }, error.message));
    return;
  }
  renderTodo();
}

iniciar();