/* =====================================================
   EL CALABOZO DE PAPEL — scripts/recuperar.js
   ===================================================== */
'use strict';

document.addEventListener('DOMContentLoaded', function () {

  /* ── Referencias ─────────────────────────────────── */
  const paso1         = document.getElementById('paso-1');
  const paso2         = document.getElementById('paso-2');
  const formEmail     = document.getElementById('form-email');
  const formNuevaClave= document.getElementById('form-nueva-clave');
  const recEmail      = document.getElementById('rec-email');
  const nuevaClave    = document.getElementById('nueva-clave');
  const repetirNueva  = document.getElementById('repetir-nueva-clave');
  const emailConfirm  = document.getElementById('rec-email-confirm');
  const errorGeneral  = document.getElementById('rec-error-general');
  const barraClave    = document.getElementById('barra-rec');
  const textoFort     = document.getElementById('texto-fortaleza-rec');
  const btnVolver     = document.getElementById('btn-volver-paso1');

  let usuarioEncontrado = null; /* usuario cuyo email se verificó */

  /* ── Utilidades ──────────────────────────────────── */
  function setError(campo, errorId, msg) {
    campo.classList.add('campo-invalido');
    campo.classList.remove('campo-valido');
    const el = document.getElementById(errorId);
    if (el) { el.textContent = msg; el.style.display = 'block'; }
  }
  function setValid(campo, errorId) {
    campo.classList.add('campo-valido');
    campo.classList.remove('campo-invalido');
    const el = document.getElementById(errorId);
    if (el) { el.textContent = ''; el.style.display = 'none'; }
  }
  function limpiarEstado(campo, errorId) {
    campo.classList.remove('campo-invalido','campo-valido');
    const el = document.getElementById(errorId);
    if (el) { el.textContent = ''; el.style.display = 'none'; }
  }

  /* ── Barra fortaleza ─────────────────────────────── */
  function actualizarBarra(valor) {
    if (!barraClave) return;
    let pts = 0;
    if (valor.length >= 6)           pts++;
    if (valor.length >= 12)          pts++;
    if (/[A-Z]/.test(valor))         pts++;
    if (/[0-9]/.test(valor))         pts++;
    if (/[^A-Za-z0-9]/.test(valor)) pts++;
    const niveles = [
      {label:'',          clase:'',               pct:0  },
      {label:'Muy débil', clase:'barra-muy-debil', pct:20 },
      {label:'Débil',     clase:'barra-debil',     pct:40 },
      {label:'Regular',   clase:'barra-regular',   pct:60 },
      {label:'Fuerte',    clase:'barra-fuerte',    pct:80 },
      {label:'Muy fuerte',clase:'barra-muy-fuerte',pct:100},
    ];
    const n = valor.length === 0 ? niveles[0] : (niveles[pts] || niveles[4]);
    barraClave.style.width = n.pct + '%';
    barraClave.className   = 'barra-progreso-fill ' + n.clase;
    if (textoFort) textoFort.textContent = n.label;
  }

  /* ── PASO 1: Verificar email ─────────────────────── */
  formEmail.addEventListener('submit', function (e) {
    e.preventDefault();
    errorGeneral.style.display = 'none';
    const email = recEmail.value.trim();
    const re    = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!email) { setError(recEmail, 'error-rec-email', 'El correo es obligatorio.'); return; }
    if (!re.test(email)) { setError(recEmail, 'error-rec-email', 'Formato de correo inválido.'); return; }

    const user = cdpFindByEmail(email);
    if (!user) {
      errorGeneral.textContent   = 'No existe ninguna cuenta asociada a ese correo.';
      errorGeneral.style.display = 'block';
      setError(recEmail, 'error-rec-email', '');
      return;
    }
    if (user.rol === 'admin') {
      errorGeneral.textContent   = 'La contraseña de administrador no puede recuperarse desde aquí.';
      errorGeneral.style.display = 'block';
      return;
    }

    /* Email encontrado — pasar a paso 2 */
    usuarioEncontrado = user;
    setValid(recEmail, 'error-rec-email');
    emailConfirm.textContent = 'Cuenta encontrada para: ' + email;
    paso1.style.display = 'none';
    paso2.style.display = '';
    nuevaClave.focus();
  });

  /* ── Validación tiempo real paso 2 ──────────────── */
  nuevaClave.addEventListener('input', function () {
    actualizarBarra(this.value);
    if (this.classList.contains('campo-invalido') || this.classList.contains('campo-valido')) {
      const errs = cdpValidarClave(this.value);
      if (errs.length) setError(this, 'error-nueva-clave', errs[0]);
      else             setValid(this, 'error-nueva-clave');
    }
    if (repetirNueva.value) {
      if (repetirNueva.value !== this.value) setError(repetirNueva, 'error-repetir-nueva', 'Las contraseñas no coinciden.');
      else setValid(repetirNueva, 'error-repetir-nueva');
    }
  });
  nuevaClave.addEventListener('blur', function () {
    const errs = cdpValidarClave(this.value);
    if (!this.value)  { setError(this, 'error-nueva-clave', 'La contraseña es obligatoria.'); return; }
    if (errs.length)    setError(this, 'error-nueva-clave', errs[0]);
    else                setValid(this, 'error-nueva-clave');
  });

  repetirNueva.addEventListener('blur', function () {
    if (!this.value)             { setError(this, 'error-repetir-nueva', 'Debes repetir la contraseña.'); return; }
    if (this.value !== nuevaClave.value) setError(this, 'error-repetir-nueva', 'Las contraseñas no coinciden.');
    else                               setValid(this, 'error-repetir-nueva');
  });

  /* ── PASO 2: Guardar nueva contraseña ────────────── */
  formNuevaClave.addEventListener('submit', function (e) {
    e.preventDefault();
    const val   = nuevaClave.value;
    const errs  = cdpValidarClave(val);
    let valid   = true;

    if (!val || errs.length) {
      setError(nuevaClave, 'error-nueva-clave', val ? errs[0] : 'La contraseña es obligatoria.');
      valid = false;
    }
    if (!repetirNueva.value) {
      setError(repetirNueva, 'error-repetir-nueva', 'Debes repetir la contraseña.');
      valid = false;
    } else if (repetirNueva.value !== val) {
      setError(repetirNueva, 'error-repetir-nueva', 'Las contraseñas no coinciden.');
      valid = false;
    }
    if (!valid) return;

    /* Actualizar contraseña */
    cdpUpdateUser(usuarioEncontrado.id, { clave: val });
    cdpToast('Contraseña actualizada con éxito.', 'success');
    setTimeout(() => { window.location.href = 'login.html'; }, 1500);
  });

  /* ── Volver al paso 1 ────────────────────────────── */
  btnVolver.addEventListener('click', function () {
    usuarioEncontrado = null;
    [nuevaClave, repetirNueva].forEach(c => limpiarEstado(c, null));
    actualizarBarra('');
    formNuevaClave.reset();
    paso2.style.display = 'none';
    paso1.style.display = '';
    recEmail.focus();
  });

  /* ── Toggle contraseñas ──────────────────────────── */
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
});
