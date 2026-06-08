/* =====================================================
   EL CALABOZO DE PAPEL — scripts/registro.js
   Validación del formulario de registro y guardado
   del nuevo usuario en localStorage.
   ===================================================== */

'use strict';

/* ── Referencias al DOM ────────────────────────────── */
const form          = document.getElementById('form-registro');
const btnLimpiar    = document.getElementById('btn-limpiar');
const successBanner = document.getElementById('success-banner');

const campoNombre    = document.getElementById('nombre');
const campoUsuario   = document.getElementById('usuario');
const campoEmail     = document.getElementById('email');
const campoClave     = document.getElementById('clave');
const campoRepetir   = document.getElementById('repetir-clave');
const campoNacim     = document.getElementById('nacimiento');
const campoDireccion = document.getElementById('direccion');

const barraClave     = document.getElementById('barra-clave');
const textoFortaleza = document.getElementById('texto-fortaleza');

/* ── Redirigir si ya tiene sesión ─────────────────── */
document.addEventListener('DOMContentLoaded', cdpRedirectIfLogged);

/* =====================================================
   UTILIDADES — estados de campo
   ===================================================== */

function mostrarError(campo, mensaje) {
  const contenedor = campo.closest('.campo-grupo');
  const msgEl      = contenedor.querySelector('.campo-error');
  campo.classList.remove('campo-valido');
  campo.classList.add('campo-invalido');
  msgEl.textContent   = mensaje;
  msgEl.style.display = 'block';
  msgEl.style.opacity = '0';
  requestAnimationFrame(() => { msgEl.style.opacity = '1'; });
}

function mostrarValido(campo) {
  const contenedor = campo.closest('.campo-grupo');
  const msgEl      = contenedor.querySelector('.campo-error');
  campo.classList.remove('campo-invalido');
  campo.classList.add('campo-valido');
  msgEl.textContent   = '';
  msgEl.style.display = 'none';
}

function limpiarEstado(campo) {
  campo.classList.remove('campo-invalido', 'campo-valido');
  const contenedor = campo.closest('.campo-grupo');
  const msgEl      = contenedor.querySelector('.campo-error');
  msgEl.textContent   = '';
  msgEl.style.display = 'none';
}

/* =====================================================
   VALIDADORES INDIVIDUALES
   ===================================================== */

function validarNombre() {
  const val = campoNombre.value.trim();
  if (!val)          { mostrarError(campoNombre, 'El nombre es obligatorio.'); return false; }
  if (val.length < 3){ mostrarError(campoNombre, 'Mínimo 3 caracteres.'); return false; }
  mostrarValido(campoNombre); return true;
}

function validarUsuario() {
  const val = campoUsuario.value.trim();
  if (!val)          { mostrarError(campoUsuario, 'El usuario es obligatorio.'); return false; }
  if (val.length < 4){ mostrarError(campoUsuario, 'Mínimo 4 caracteres.'); return false; }
  if (/\s/.test(val)){ mostrarError(campoUsuario, 'Sin espacios.'); return false; }
  if (cdpUsernameTaken(val)) { mostrarError(campoUsuario, 'Ese nombre de usuario ya está en uso.'); return false; }
  mostrarValido(campoUsuario); return true;
}

function validarEmail() {
  const val = campoEmail.value.trim();
  const re  = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!val)        { mostrarError(campoEmail, 'El correo es obligatorio.'); return false; }
  if (!re.test(val)){ mostrarError(campoEmail, 'Formato inválido (ej: tu@correo.cl).'); return false; }
  if (cdpEmailTaken(val)) { mostrarError(campoEmail, 'Ese correo ya está registrado.'); return false; }
  mostrarValido(campoEmail); return true;
}

function validarClave() {
  const val    = campoClave.value;
  const errors = cdpValidarClave(val);
  if (!val)           { mostrarError(campoClave, 'La contraseña es obligatoria.'); actualizarBarra(''); return false; }
  if (errors.length)  { mostrarError(campoClave, errors[0]); return false; }
  mostrarValido(campoClave); return true;
}

function validarRepetir() {
  const val = campoRepetir.value;
  if (!val)                  { mostrarError(campoRepetir, 'Debes repetir la contraseña.'); return false; }
  if (val !== campoClave.value){ mostrarError(campoRepetir, 'Las contraseñas no coinciden.'); return false; }
  mostrarValido(campoRepetir); return true;
}

function validarNacimiento() {
  const val = campoNacim.value;
  if (!val) { mostrarError(campoNacim, 'La fecha de nacimiento es obligatoria.'); return false; }
  const hoy   = new Date();
  const nacim = new Date(val);
  if (nacim > hoy) { mostrarError(campoNacim, 'La fecha no puede ser futura.'); return false; }
  let edad = hoy.getFullYear() - nacim.getFullYear();
  if (hoy.getMonth() < nacim.getMonth() || (hoy.getMonth() === nacim.getMonth() && hoy.getDate() < nacim.getDate())) edad--;
  if (edad < 13) { mostrarError(campoNacim, 'Debes tener al menos 13 años.'); return false; }
  mostrarValido(campoNacim); return true;
}

function validarDireccion() {
  if (campoDireccion.value.trim()) mostrarValido(campoDireccion);
  else limpiarEstado(campoDireccion);
  return true;
}

/* ── Barra de fortaleza ───────────────────────────── */
function actualizarBarra(valor) {
  if (!barraClave) return;
  let pts = 0;
  if (valor.length >= 6)           pts++;
  if (valor.length >= 12)          pts++;
  if (/[A-Z]/.test(valor))         pts++;
  if (/[0-9]/.test(valor))         pts++;
  if (/[^A-Za-z0-9]/.test(valor)) pts++;
  const niveles = [
    { label: '',          clase: '',               pct: 0   },
    { label: 'Muy débil', clase: 'barra-muy-debil', pct: 20 },
    { label: 'Débil',     clase: 'barra-debil',     pct: 40 },
    { label: 'Regular',   clase: 'barra-regular',   pct: 60 },
    { label: 'Fuerte',    clase: 'barra-fuerte',    pct: 80 },
    { label: 'Muy fuerte',clase: 'barra-muy-fuerte',pct: 100},
  ];
  const n = valor.length === 0 ? niveles[0] : (niveles[pts] || niveles[4]);
  barraClave.style.width = n.pct + '%';
  barraClave.className   = 'barra-progreso-fill ' + n.clase;
  if (textoFortaleza) textoFortaleza.textContent = n.label;
}

/* =====================================================
   VALIDAR TODO
   ===================================================== */

function validarTodo() {
  return [validarNombre(), validarUsuario(), validarEmail(),
          validarClave(), validarRepetir(), validarNacimiento(),
          validarDireccion()].every(Boolean);
}

/* =====================================================
   LIMPIAR
   ===================================================== */

function limpiarFormulario() {
  form.reset();
  [campoNombre, campoUsuario, campoEmail, campoClave,
   campoRepetir, campoNacim, campoDireccion].forEach(limpiarEstado);
  actualizarBarra('');
  if (successBanner) { successBanner.classList.add('oculto'); successBanner.setAttribute('aria-hidden','true'); }
  form.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

/* =====================================================
   SUBMIT — guardar usuario y crear sesión
   ===================================================== */

form.addEventListener('submit', function (e) {
  e.preventDefault();
  if (!validarTodo()) {
    form.querySelector('.campo-invalido')?.focus();
    return;
  }

  /* Guardar en localStorage */
  const nuevoUsuario = cdpSaveNewUser({
    nombre:     campoNombre.value.trim(),
    usuario:    campoUsuario.value.trim(),
    email:      campoEmail.value.trim(),
    clave:      campoClave.value,
    nacimiento: campoNacim.value,
    direccion:  campoDireccion.value.trim()
  });

  /* Iniciar sesión automáticamente */
  cdpSetSession(nuevoUsuario);

  /* Mostrar banner y redirigir */
  const bannerUser = document.getElementById('banner-usuario');
  if (bannerUser) bannerUser.textContent = nuevoUsuario.usuario;
  if (successBanner) {
    successBanner.classList.remove('oculto');
    successBanner.setAttribute('aria-hidden', 'false');
    successBanner.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }
  setTimeout(() => { window.location.href = 'index.html'; }, 2000);
});

btnLimpiar.addEventListener('click', limpiarFormulario);

/* ── Validación en tiempo real ────────────────────── */
campoNombre.addEventListener('blur',  validarNombre);
campoNombre.addEventListener('input', () => { if (campoNombre.classList.contains('campo-invalido')) validarNombre(); });

campoUsuario.addEventListener('blur',  validarUsuario);
campoUsuario.addEventListener('input', () => { if (campoUsuario.classList.contains('campo-invalido')) validarUsuario(); });

campoEmail.addEventListener('blur',  validarEmail);
campoEmail.addEventListener('input', () => { if (campoEmail.classList.contains('campo-invalido')) validarEmail(); });

campoClave.addEventListener('input', function () {
  actualizarBarra(this.value);
  if (this.classList.contains('campo-invalido') || this.classList.contains('campo-valido')) validarClave();
  if (campoRepetir.value) validarRepetir();
});
campoClave.addEventListener('blur', validarClave);

campoRepetir.addEventListener('blur',  validarRepetir);
campoRepetir.addEventListener('input', () => { if (campoRepetir.classList.contains('campo-invalido') || campoClave.classList.contains('campo-valido')) validarRepetir(); });

campoNacim.addEventListener('blur',   validarNacimiento);
campoNacim.addEventListener('change', validarNacimiento);
campoDireccion.addEventListener('input', validarDireccion);

/* ── Fecha máxima y toggle contraseña ─────────────── */
(function () {
  const hoy  = new Date();
  const fmt  = d => String(d).padStart(2,'0');
  campoNacim.setAttribute('max', `${hoy.getFullYear()}-${fmt(hoy.getMonth()+1)}-${fmt(hoy.getDate())}`);
  const def  = new Date(hoy); def.setFullYear(def.getFullYear() - 18);
  campoNacim.setAttribute('value', `${def.getFullYear()}-${fmt(def.getMonth()+1)}-${fmt(def.getDate())}`);
})();

document.querySelectorAll('.btn-toggle-pass').forEach(btn => {
  btn.addEventListener('click', function () {
    const input = document.getElementById(this.dataset.target);
    if (!input) return;
    const isText   = input.type === 'text';
    input.type     = isText ? 'password' : 'text';
    const ico      = this.querySelector('.icono-ojo');
    if (ico) ico.textContent = isText ? '👁️' : '🙈';
    this.setAttribute('aria-label', isText ? 'Mostrar contraseña' : 'Ocultar contraseña');
  });
});
