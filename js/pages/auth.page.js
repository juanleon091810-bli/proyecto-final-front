import { haySesion } from '../sesion.js';
import { iniciarSesion, registrar } from '../services/auth.service.js';
import { ApiError } from '../services/api.js';
import { limpiarErrores, mostrarErrores, mostrarAlerta, estadoCarga } from './utils.js';

// Si ya hay sesión, no tiene sentido ver el login
if (haySesion()) window.location.replace('app.html');

const pestanas = document.querySelectorAll('[role="tab"]');
const formularios = {
  login: document.getElementById('form-login'),
  registro: document.getElementById('form-registro')
};

function activar(nombre) {
  pestanas.forEach((pestana) => {
    const activa = pestana.dataset.tab === nombre;
    pestana.setAttribute('aria-selected', String(activa));
    pestana.tabIndex = activa ? 0 : -1;
  });

  for (const [clave, form] of Object.entries(formularios)) {
    form.hidden = clave !== nombre;
    limpiarErrores(form);
  }

  document.title = nombre === 'login' ? 'Archivador · Iniciar sesión' : 'Archivador · Crear cuenta';
}

pestanas.forEach((pestana) => {
  pestana.addEventListener('click', () => activar(pestana.dataset.tab));
});

// Permite enlazar directo al registro con index.html#registro
if (window.location.hash === '#registro') activar('registro');

// Envío común a los dos formularios: `accion` recibe los datos y llama a la API
async function enviar(evento, accion) {
  evento.preventDefault();

  const form = evento.target;
  limpiarErrores(form);

  const datos = Object.fromEntries(new FormData(form));
  const restaurar = estadoCarga(form.querySelector('button[type="submit"]'), 'Un momento…');

  try {
    await accion(datos);
    window.location.href = 'app.html';
  } catch (error) {
    restaurar();

    if (!(error instanceof ApiError)) {
      mostrarAlerta(form, 'Ocurrió un error inesperado. Inténtalo de nuevo.');
    } else if (Object.keys(error.errores).length > 0) {
      mostrarErrores(form, error.errores); // 400: un mensaje por campo
    } else {
      mostrarAlerta(form, error.message);  // 401, sin conexión, etc.
    }
  }
}

formularios.login.addEventListener('submit', (e) => enviar(e, iniciarSesion));

// La API no devuelve token al registrar, así que se inicia sesión justo después
formularios.registro.addEventListener('submit', (e) =>
  enviar(e, async (datos) => {
    await registrar(datos);
    await iniciarSesion({ email: datos.email, password: datos.password });
  })
);