# Proyecto Final Front: Archivador

Página web que consume la API de tareas del repositorio `proyecto-final-api`. Presenta las tareas como un **explorador de archivos**: cada estado es una carpeta, cada tarea es un archivo y el detalle se muestra en un panel lateral.

Está hecha con HTML, CSS y JavaScript puros (módulos ES), sin frameworks ni npm.

## Tabla de contenido

1. [Características](#características)
2. [Requisitos](#requisitos)
3. [Puesta en marcha](#puesta-en-marcha)
4. [Estructura del proyecto](#estructura-del-proyecto)
5. [Pantallas](#pantallas)
6. [Cómo se comunica con la API](#cómo-se-comunica-con-la-api)
7. [Sesión y roles](#sesión-y-roles)
8. [Solución de problemas](#solución-de-problemas)

## Características

- Registro, inicio y cierre de sesión.
- CRUD completo de tareas con los 6 endpoints de la API.
- **Modo vista previa:** sin sesión se puede explorar la interfaz con datos de ejemplo, pero para crear, editar, mover o borrar se exige una cuenta.
- Errores de validación de la API mostrados **debajo de cada campo**.
- Arrastrar una tarea a otra carpeta para cambiar su estado (también se puede con el selector del panel de detalle).
- Panel de administración de usuarios, visible solo para el rol `admin`.
- Tema claro u oscuro según el sistema operativo.
- Diseño adaptable a pantallas pequeñas.
- El token JWT es lo único que se guarda en `localStorage`.

## Requisitos

- La API del repositorio `proyecto-final-api` instalada y funcionando (ver su README).
- [Visual Studio Code](https://code.visualstudio.com/) con la extensión **Live Server**, o cualquier servidor estático.
- Un navegador moderno.

El front **no necesita `npm install`**. Los módulos de JavaScript requieren servirse por HTTP: abrir los HTML con doble clic (`file://`) no funciona.

## Puesta en marcha

```bash
# 1. Clonar el repositorio
git clone https://github.com/TU_USUARIO/proyecto-final-front.git
cd proyecto-final-front
```

1. Enciende la API (en el otro repositorio): `npm run dev`, que queda en `http://localhost:3000`.
2. Abre la carpeta del front en VS Code.
3. Clic derecho sobre `index.html` y **Open with Live Server** (queda en `http://127.0.0.1:5500`).

Si la API corre en otra dirección o puerto, cambia la URL en `js/config.js`:

```js
export const API_URL = 'http://localhost:3000/api';
```

## Estructura del proyecto

```
proyecto-final-front/
├── index.html              login y registro
├── app.html                explorador de tareas (CRUD)
├── admin.html              gestión de usuarios (solo admin)
├── css/
│   ├── base.css            tokens de color, tipografía, botones y campos
│   ├── auth.css            estilos de index.html
│   ├── app.css             estilos del explorador
│   └── admin.css           estilos de la página de usuarios
└── js/
    ├── config.js           URL de la API
    ├── sesion.js           guarda y borra el token
    ├── pages/              DOM y eventos de cada pantalla
    │   ├── auth.page.js
    │   ├── app.page.js
    │   ├── admin.page.js
    │   ├── demo.js         datos de ejemplo de la vista previa
    │   └── utils.js        errores por campo y utilidades de DOM
    └── services/           todos los fetch
        ├── api.js          función base compartida
        ├── auth.service.js
        ├── tareas.service.js
        └── usuarios.service.js
```

## Pantallas

### `index.html`: acceso

Dos pestañas, **Iniciar sesión** y **Crear cuenta**. Al registrarse, la página inicia sesión automáticamente. También incluye el enlace **Abrir vista previa**. Si ya hay un token, redirige directamente a `app.html`.

### `app.html`: explorador de tareas

| Zona | Qué hace |
|---|---|
| Barra lateral | Carpetas: Todas, Pendientes, En progreso y Completadas, con contadores. Una tarea se puede soltar sobre una carpeta de estado |
| Lista | Las tareas de la carpeta elegida, con estado y fecha |
| Panel de detalle | Título, descripción, estado (editable), fecha y, para admin, el autor. Botones Editar y Eliminar |
| Barra superior | Ruta actual, nombre y rol del usuario y Cerrar sesión |

Sin sesión, la página funciona en **modo vista previa**: usa datos locales y cualquier acción de escritura abre el aviso "Crea una cuenta para usar esto".

### `admin.html`: usuarios

Solo para administradores (el enlace **Usuarios** aparece en la barra superior de `app.html`). Lista los usuarios y permite cambiar su rol. Un administrador no puede cambiar su propio rol.

## Cómo se comunica con la API

Todos los `fetch` están en `js/services/`. La función `peticion` de `api.js` añade el encabezado `Authorization: Bearer <token>` en las rutas protegidas, convierte el `204` en `null` y entrega los errores de validación como `{ campo: mensaje }`.

| Acción en pantalla | Petición |
|---|---|
| Registrarse | `POST /api/auth/register` |
| Iniciar sesión | `POST /api/auth/login` |
| Cargar nombre y rol al abrir la app | `GET /api/auth/perfil` |
| Listar tareas | `GET /api/tareas` |
| Ver el detalle de una tarea | `GET /api/tareas/:id` |
| Crear tarea | `POST /api/tareas` |
| Editar tarea (formulario) | `PUT /api/tareas/:id` |
| Cambiar de estado (arrastrar o selector) | `PATCH /api/tareas/:id` |
| Eliminar tarea | `DELETE /api/tareas/:id` |
| Listar usuarios (admin) | `GET /api/usuarios` |
| Cambiar rol (admin) | `PATCH /api/usuarios/:id/rol` |

## Sesión y roles

- Al iniciar sesión, el token JWT se guarda en `localStorage`. Es el único dato que se guarda.
- El nombre y el rol **no** se guardan: se piden a la API con `/auth/perfil` cada vez que se abre `app.html`, para que no se puedan alterar desde el navegador.
- Si la API responde 401 en una ruta protegida (token vencido o inválido), se borra el token y se vuelve a `index.html`.
- Los permisos reales los aplica la API. Que el front oculte o muestre botones según el rol es solo una ayuda visual.

| Rol | Puede |
|---|---|
| `usuario` | Ver y gestionar sus propias tareas |
| `admin` | Gestionar las tareas de todos, ver el autor de cada una y cambiar roles |

## Solución de problemas

| Síntoma | Causa y solución |
|---|---|
| "No se pudo conectar con el servidor" | La API está apagada o `API_URL` no coincide con su puerto |
| Error de CORS en la consola | La API debe tener `app.use(cors())` antes de las rutas |
| `Failed to load module script` | Abriste el HTML con doble clic; usa Live Server |
| Inicio de sesión correcto, pero vuelve a `index.html` | La API no tiene `GET /api/auth/perfil`, o el token es rechazado (revisa `JWT_SECRET`) |
| `admin.html` muestra "Ruta no encontrada" | Falta `app.use('/api/usuarios', ...)` en la API |
| Los estilos no cambian tras editar | Recarga con Ctrl + Shift + R |

## Repositorio relacionado

- API (back-end): `proyecto-final-api`

## Autor

Proyecto final de Programación Web.