/* =====================================================
   EL CALABOZO DE PAPEL — scripts/login.js
   ===================================================== */
'use strict';

document.addEventListener('DOMContentLoaded', function () {
  cdpRedirectIfLogged(); /* si ya tiene sesión, redirigir */

  const form         = document.getElementById('form-login');
  const campoUsuario = document.getElementById('login-usuario');
  const campoClave   = document.getElementById('login-clave');
  const errorGeneral = document.getElementById('login-error-general');

  /* ── Utilidades ──────────────────────────────────── */
  function setError(campo, errorId, msg) {
    campo.classList.add('campo-invalido');
    campo.classList.remove('campo-valido');
    const el = document.getElementById(errorId);
    if (el) { el.textContent = msg; el.style.display = 'block'; }
  }

  function clearError(campo, errorId) {
    campo.classList.remove('campo-invalido');
    const el = document.getElementById(errorId);
    if (el) { el.textContent = ''; el.style.display = 'none'; }
  }

  function setValid(campo) {
    campo.classList.add('campo-valido');
    campo.classList.remove('campo-invalido');
  }

  function showGeneralError(msg) {
    errorGeneral.textContent   = msg;
    errorGeneral.style.display = 'block';
  }

  function hideGeneralError() {
    errorGeneral.style.display = 'none';
  }

  /* ── Validación en tiempo real ───────────────────── */
  campoUsuario.addEventListener('blur', function () {
    if (!this.value.trim()) setError(this, 'error-login-usuario', 'Ingresa tu usuario o correo.');
    else setValid(this), clearError(this, 'error-login-usuario');
  });

  campoClave.addEventListener('blur', function () {
    if (!this.value) setError(this, 'error-login-clave', 'Ingresa tu contraseña.');
    else setValid(this), clearError(this, 'error-login-clave');
  });

  /* ── Toggle contraseña ───────────────────────────── */
  document.querySelectorAll('.btn-toggle-pass').forEach(btn => {
    btn.addEventListener('click', function () {
      const input = document.getElementById(this.dataset.target);
      if (!input) return;
      const isText = input.type === 'text';
      input.type   = isText ? 'password' : 'text';
      const ico    = this.querySelector('.icono-ojo');
      if (ico) ico.textContent = isText ? '👁️' : '🙈';
      this.setAttribute('aria-label', isText ? 'Mostrar contraseña' : 'Ocultar contraseña');
    });
  });

  /* ── Submit ──────────────────────────────────────── */
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    hideGeneralError();

    const usuario = campoUsuario.value.trim();
    const clave   = campoClave.value;
    let valid     = true;

    if (!usuario) { setError(campoUsuario, 'error-login-usuario', 'Ingresa tu usuario o correo.'); valid = false; }
    if (!clave)   { setError(campoClave,   'error-login-clave',   'Ingresa tu contraseña.'); valid = false; }
    if (!valid) return;

    /* Buscar usuario */
    const user = cdpFindUser(usuario, clave);

    if (!user) {
      showGeneralError('Usuario, correo o contraseña incorrectos.');
      campoClave.value = '';
      campoClave.classList.remove('campo-valido');
      campoClave.focus();
      return;
    }

    /* Sesión OK */
    cdpSetSession(user);
    cdpToast('¡Bienvenido, ' + user.nombre + '!', 'success');

    setTimeout(() => {
      window.location.href = user.rol === 'admin' ? 'admin.html' : 'index.html';
    }, 800);
  });
});
