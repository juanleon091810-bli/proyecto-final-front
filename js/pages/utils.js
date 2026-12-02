// Borra los errores de un formulario (los de cada campo y la alerta general)
export function limpiarErrores(form) {
  form.querySelectorAll('[data-error]').forEach((p) => { p.textContent = ''; });
  form.querySelectorAll('[aria-invalid]').forEach((i) => i.removeAttribute('aria-invalid'));

  const alerta = form.querySelector('[data-alerta]');
  if (alerta) {
    alerta.hidden = true;
    alerta.textContent = '';
  }
}

// Mensaje general del formulario (errores que no pertenecen a un campo)
export function mostrarAlerta(form, mensaje) {
  const alerta = form.querySelector('[data-alerta]');
  if (!alerta) return;
  alerta.textContent = mensaje;
  alerta.hidden = false;
}

// Pinta cada error bajo su campo. Las claves de `errores` son los `name` de los inputs
export function mostrarErrores(form, errores) {
  for (const [campo, mensaje] of Object.entries(errores)) {
    const destino = form.querySelector(`[data-error="${campo}"]`);

    if (destino) {
      destino.textContent = mensaje;
      form.elements[campo]?.setAttribute('aria-invalid', 'true');
    } else {
      mostrarAlerta(form, mensaje); // error sin campo asociado
    }
  }

  form.querySelector('[aria-invalid="true"]')?.focus();
}

// Desactiva el botón mientras se espera a la API. Devuelve una función que lo restaura
export function estadoCarga(boton, textoCarga) {
  const textoOriginal = boton.textContent;
  boton.disabled = true;
  boton.textContent = textoCarga;

  return () => {
    boton.disabled = false;
    boton.textContent = textoOriginal;
  };
}

// Crea elementos con textContent (nunca innerHTML): los textos los escribe el usuario
export function el(etiqueta, propiedades = {}, ...hijos) {
  const nodo = document.createElement(etiqueta);
  for (const [clave, valor] of Object.entries(propiedades)) {
    if (clave === 'class') nodo.className = valor;
    else if (clave.startsWith('on')) nodo.addEventListener(clave.slice(2), valor);
    else nodo.setAttribute(clave, valor);
  }
  nodo.append(...hijos);
  return nodo;
}

export function fecha(iso) {
  const f = new Date(iso);
  return Number.isNaN(f.getTime())
    ? '—'
    : f.toLocaleDateString('es-CO', { day: 'numeric', month: 'short', year: 'numeric' });
}

// Muestra un aviso breve en el elemento #toast de la página
let temporizador;
export function avisar(mensaje) {
  const toast = document.getElementById('toast');
  toast.textContent = mensaje;
  toast.hidden = false;
  clearTimeout(temporizador);
  temporizador = setTimeout(() => { toast.hidden = true; }, 4000);
}