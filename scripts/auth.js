/* =====================================================
   EL CALABOZO DE PAPEL — scripts/auth.js
   Módulo de autenticación y sesión compartido.
   Se carga en TODAS las páginas del sitio.
   ===================================================== */

'use strict';

/* ── Claves de almacenamiento ─────────────────────── */
const CDP_USERS_KEY   = 'cdp_users';
const CDP_SESSION_KEY = 'cdp_session';

/* ── Páginas que redirigen si ya hay sesión ───────── */
const AUTH_ONLY_PAGES = ['login.html', 'recuperar.html'];

/* =====================================================
   USUARIOS — localStorage
   ===================================================== */

function cdpGetUsers() {
  try {
    return JSON.parse(localStorage.getItem(CDP_USERS_KEY)) || [];
  } catch { return []; }
}

function cdpSaveUsers(users) {
  localStorage.setItem(CDP_USERS_KEY, JSON.stringify(users));
}

function cdpFindUser(usuario, clave) {
  /* Busca por nombre de usuario o email, case-insensitive en usuario */
  return cdpGetUsers().find(u =>
    (u.usuario.toLowerCase() === usuario.toLowerCase() ||
     u.email.toLowerCase()   === usuario.toLowerCase()) &&
    u.clave === clave
  ) || null;
}

function cdpUsernameTaken(usuario, excludeId = null) {
  return cdpGetUsers().some(u =>
    u.usuario.toLowerCase() === usuario.toLowerCase() && u.id !== excludeId
  );
}

function cdpEmailTaken(email, excludeId = null) {
  return cdpGetUsers().some(u =>
    u.email.toLowerCase() === email.toLowerCase() && u.id !== excludeId
  );
}

function cdpFindByEmail(email) {
  return cdpGetUsers().find(u =>
    u.email.toLowerCase() === email.toLowerCase()
  ) || null;
}

function cdpGenerateId() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
}

/* =====================================================
   SESIÓN — sessionStorage
   ===================================================== */

function cdpGetSession() {
  try {
    return JSON.parse(sessionStorage.getItem(CDP_SESSION_KEY));
  } catch { return null; }
}

function cdpSetSession(user) {
  sessionStorage.setItem(CDP_SESSION_KEY, JSON.stringify({
    id:      user.id,
    usuario: user.usuario,
    nombre:  user.nombre,
    rol:     user.rol
  }));
}

function cdpLogout() {
  sessionStorage.removeItem(CDP_SESSION_KEY);
  window.location.href = 'login.html';
}

/* =====================================================
   GUARDAR USUARIO — registro / perfil
   ===================================================== */

function cdpSaveNewUser(userData) {
  const users = cdpGetUsers();
  const newUser = {
    id:            cdpGenerateId(),
    nombre:        userData.nombre,
    usuario:       userData.usuario,
    email:         userData.email,
    clave:         userData.clave,
    nacimiento:    userData.nacimiento  || '',
    direccion:     userData.direccion   || '',
    rol:           'cliente',
    fechaCreacion: new Date().toLocaleDateString('es-CL')
  };
  users.push(newUser);
  cdpSaveUsers(users);
  return newUser;
}

function cdpUpdateUser(id, changes) {
  const users = cdpGetUsers();
  const idx   = users.findIndex(u => u.id === id);
  if (idx === -1) return false;
  users[idx] = { ...users[idx], ...changes };
  cdpSaveUsers(users);
  return users[idx];
}

function cdpDeleteUser(id) {
  const users = cdpGetUsers().filter(u => u.id !== id);
  cdpSaveUsers(users);
}

/* =====================================================
   VALIDACIÓN DE CONTRASEÑA (4 reglas de seguridad)
   ===================================================== */

function cdpValidarClave(val) {
  /* Retorna array de errores; vacío = válida */
  const errores = [];
  if (!val || val.length < 6)      errores.push('Mínimo 6 caracteres.');
  if (val && val.length > 18)      errores.push('Máximo 18 caracteres.');
  if (!/[A-Z]/.test(val))          errores.push('Al menos una letra mayúscula.');
  if (!/[0-9]/.test(val))          errores.push('Al menos un número.');
  if (!/[^A-Za-z0-9]/.test(val))   errores.push('Al menos un carácter especial (!@#$…).');
  return errores;
}

/* =====================================================
   INICIALIZAR APP — crea admin si no existe
   ===================================================== */

function cdpInitApp() {
  const users = cdpGetUsers();
  if (!users.some(u => u.rol === 'admin')) {
    users.unshift({
      id:            'admin-root',
      nombre:        'Administrador',
      usuario:       'Admin',
      email:         'admin@calabozo.cl',
      clave:         'Admin',
      nacimiento:    '',
      direccion:     '',
      rol:           'admin',
      fechaCreacion: new Date().toLocaleDateString('es-CL')
    });
    cdpSaveUsers(users);
  }
}

/* =====================================================
   NAVBAR DINÁMICA
   ===================================================== */

function cdpUpdateNavbar() {
  const session    = cdpGetSession();
  const adminItem  = document.getElementById('nav-admin-item');
  const userItem   = document.getElementById('nav-user-item');
  const userNameEl = document.getElementById('nav-user-name');
  const logoutItem = document.getElementById('nav-logout-item');
  const loginItem  = document.getElementById('nav-login-item');

  if (!loginItem) return; /* navbar no encontrada */

  if (!session) {
    /* Sin sesión: mostrar "Iniciar Sesión" */
    if (adminItem)  adminItem.style.display  = 'none';
    if (userItem)   userItem.style.display   = 'none';
    if (logoutItem) logoutItem.style.display = 'none';
    loginItem.style.display = '';
    return;
  }

  /* Con sesión: ocultar login */
  loginItem.style.display = 'none';

  /* Mostrar nombre */
  if (userItem)   userItem.style.display   = '';
  if (userNameEl) userNameEl.textContent   = '👤 ' + session.nombre;

  /* Mostrar cerrar sesión */
  if (logoutItem) logoutItem.style.display = '';

  /* Panel Admin solo si es admin */
  if (adminItem) {
    adminItem.style.display = session.rol === 'admin' ? '' : 'none';
  }
}

/* =====================================================
   PROTECCIÓN DE RUTAS
   ===================================================== */

function cdpRequireAuth(requiredRol = null) {
  const session = cdpGetSession();
  if (!session) {
    window.location.href = 'login.html';
    return null;
  }
  if (requiredRol && session.rol !== requiredRol) {
    window.location.href = 'index.html';
    return null;
  }
  return session;
}

function cdpRedirectIfLogged() {
  /* Redirige al inicio si ya tiene sesión (para login y recuperar) */
  const session = cdpGetSession();
  if (session) {
    window.location.href = session.rol === 'admin' ? 'admin.html' : 'index.html';
  }
}

/* =====================================================
   BOOTSTRAP TOAST HELPER
   ===================================================== */

function cdpToast(mensaje, tipo = 'success') {
  /* Crea un toast Bootstrap dinámico */
  const wrap = document.getElementById('toast-container');
  if (!wrap) return;

  const id    = 'toast-' + Date.now();
  const color = tipo === 'success' ? 'bg-success' : 'bg-danger';
  wrap.insertAdjacentHTML('beforeend', `
    <div id="${id}" class="toast align-items-center text-white ${color} border-0" role="alert" aria-live="assertive" aria-atomic="true">
      <div class="d-flex">
        <div class="toast-body">${mensaje}</div>
        <button type="button" class="btn-close btn-close-white me-2 m-auto" data-bs-dismiss="toast" aria-label="Cerrar"></button>
      </div>
    </div>`);
  const el    = document.getElementById(id);
  const toast = new bootstrap.Toast(el, { delay: 3500 });
  toast.show();
  el.addEventListener('hidden.bs.toast', () => el.remove());
}

/* =====================================================
   EJECUTAR EN CADA PÁGINA
   ===================================================== */

document.addEventListener('DOMContentLoaded', function () {
  cdpInitApp();
  cdpUpdateNavbar();
});
