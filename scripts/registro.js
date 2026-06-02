/* =====================================================
   EL CALABOZO DE PAPEL — scripts/formulario.js
   Validación y manipulación dinámica del formulario
   de registro de usuarios.
   ===================================================== */

'use strict';

/* ── Referencias al DOM ────────────────────────────── */
const form          = document.getElementById('form-registro');
const btnEnviar     = document.getElementById('btn-enviar');
const btnLimpiar    = document.getElementById('btn-limpiar');
const successBanner = document.getElementById('success-banner');

/* ── Campos individuales ───────────────────────────── */
const campoNombre    = document.getElementById('nombre');
const campoUsuario   = document.getElementById('usuario');
const campoEmail     = document.getElementById('email');
const campoClave     = document.getElementById('clave');
const campoRepetir   = document.getElementById('repetir-clave');
const campoNacim     = document.getElementById('nacimiento');
const campoDireccion = document.getElementById('direccion');

/* ── Barrita de fortaleza de contraseña ────────────── */
const barraClave     = document.getElementById('barra-clave');
const textoFortaleza = document.getElementById('texto-fortaleza');

/* =====================================================
   UTILIDADES — mostrar / ocultar errores
   ===================================================== */

/**
 * Marca un campo como inválido y muestra el mensaje.
 * Manipula clases CSS dinámicamente (requisito técnico).
 */
function mostrarError(campo, mensaje) {
  const contenedor = campo.closest('.campo-grupo');
  const msgEl      = contenedor.querySelector('.campo-error');

  campo.classList.remove('campo-valido');
  campo.classList.add('campo-invalido');

  msgEl.textContent = mensaje;
  msgEl.style.display = 'block';
  /* animación de entrada — manipulación dinámica de estilo */
  msgEl.style.opacity = '0';
  requestAnimationFrame(() => { msgEl.style.opacity = '1'; });
}

/**
 * Marca un campo como válido y oculta el error.
 */
function mostrarValido(campo) {
  const contenedor = campo.closest('.campo-grupo');
  const msgEl      = contenedor.querySelector('.campo-error');

  campo.classList.remove('campo-invalido');
  campo.classList.add('campo-valido');

  msgEl.textContent = '';
  msgEl.style.display = 'none';
}

/**
 * Limpia el estado visual de un campo (neutral).
 */
function limpiarEstado(campo) {
  campo.classList.remove('campo-invalido', 'campo-valido');
  const contenedor = campo.closest('.campo-grupo');
  const msgEl      = contenedor.querySelector('.campo-error');
  msgEl.textContent = '';
  msgEl.style.display = 'none';
}

/* =====================================================
   VALIDADORES INDIVIDUALES
   ===================================================== */

/** Nombre completo — obligatorio, mínimo 3 caracteres */
function validarNombre() {
  const val = campoNombre.value.trim();
  if (val === '') {
    mostrarError(campoNombre, 'El nombre completo es obligatorio.');
    return false;
  }
  if (val.length < 3) {
    mostrarError(campoNombre, 'El nombre debe tener al menos 3 caracteres.');
    return false;
  }
  mostrarValido(campoNombre);
  return true;
}

/** Nombre de usuario — obligatorio, sin espacios, mínimo 4 caracteres */
function validarUsuario() {
  const val = campoUsuario.value.trim();
  if (val === '') {
    mostrarError(campoUsuario, 'El nombre de usuario es obligatorio.');
    return false;
  }
  if (val.length < 4) {
    mostrarError(campoUsuario, 'El usuario debe tener al menos 4 caracteres.');
    return false;
  }
  if (/\s/.test(val)) {
    mostrarError(campoUsuario, 'El usuario no puede contener espacios.');
    return false;
  }
  mostrarValido(campoUsuario);
  return true;
}

/** Correo electrónico — obligatorio, formato válido */
function validarEmail() {
  const val = campoEmail.value.trim();
  const re  = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (val === '') {
    mostrarError(campoEmail, 'El correo electrónico es obligatorio.');
    return false;
  }
  if (!re.test(val)) {
    mostrarError(campoEmail, 'El correo debe tener un formato válido (ej: usuario@dominio.cl).');
    return false;
  }
  mostrarValido(campoEmail);
  return true;
}

/**
 * Contraseña — obligatoria, 6–18 caracteres,
 * al menos 1 mayúscula y al menos 1 número.
 */
function validarClave() {
  const val = campoClave.value;
  if (val === '') {
    mostrarError(campoClave, 'La contraseña es obligatoria.');
    actualizarBarraClave('');
    return false;
  }
  if (val.length < 6) {
    mostrarError(campoClave, 'La contraseña debe tener al menos 6 caracteres.');
    return false;
  }
  if (val.length > 18) {
    mostrarError(campoClave, 'La contraseña no puede superar los 18 caracteres.');
    return false;
  }
  if (!/[A-Z]/.test(val)) {
    mostrarError(campoClave, 'La contraseña debe contener al menos una letra mayúscula.');
    return false;
  }
  if (!/[0-9]/.test(val)) {
    mostrarError(campoClave, 'La contraseña debe contener al menos un número.');
    return false;
  }
  mostrarValido(campoClave);
  return true;
}

/** Repetir contraseña — obligatoria, debe coincidir con la clave */
function validarRepetir() {
  const val = campoRepetir.value;
  if (val === '') {
    mostrarError(campoRepetir, 'Debes repetir la contraseña.');
    return false;
  }
  if (val !== campoClave.value) {
    mostrarError(campoRepetir, 'Las contraseñas no coinciden.');
    return false;
  }
  mostrarValido(campoRepetir);
  return true;
}

/**
 * Fecha de nacimiento — obligatoria,
 * el usuario debe tener al menos 13 años.
 */
function validarNacimiento() {
  const val = campoNacim.value;
  if (!val) {
    mostrarError(campoNacim, 'La fecha de nacimiento es obligatoria.');
    return false;
  }

  const hoy   = new Date();
  const nacim = new Date(val);

  /* Calcular edad exacta */
  let edad = hoy.getFullYear() - nacim.getFullYear();
  const mesActual = hoy.getMonth();
  const mesNacim  = nacim.getMonth();
  if (
    mesActual < mesNacim ||
    (mesActual === mesNacim && hoy.getDate() < nacim.getDate())
  ) {
    edad--;
  }

  if (edad < 13) {
    mostrarError(campoNacim, 'Debes tener al menos 13 años para registrarte.');
    return false;
  }

  /* Fecha no puede ser futura */
  if (nacim > hoy) {
    mostrarError(campoNacim, 'La fecha de nacimiento no puede ser futura.');
    return false;
  }

  mostrarValido(campoNacim);
  return true;
}

/** Dirección de despacho — OPCIONAL (sin validación de obligatoriedad) */
function validarDireccion() {
  /* No es requerida; si tiene contenido, mostramos check verde */
  if (campoDireccion.value.trim().length > 0) {
    mostrarValido(campoDireccion);
  } else {
    limpiarEstado(campoDireccion);
  }
  return true; /* siempre válida */
}

/* =====================================================
   BARRA DE FORTALEZA DE CONTRASEÑA
   (manipulación dinámica de atributos y estilos)
   ===================================================== */
function actualizarBarraClave(valor) {
  if (!barraClave) return;

  let puntos = 0;
  if (valor.length >= 6)           puntos++;
  if (valor.length >= 12)          puntos++;
  if (/[A-Z]/.test(valor))         puntos++;
  if (/[0-9]/.test(valor))         puntos++;
  if (/[^A-Za-z0-9]/.test(valor)) puntos++;

  const niveles = [
    { label: '',         clase: '',                pct: 0   },
    { label: 'Muy débil',  clase: 'barra-muy-debil',  pct: 20  },
    { label: 'Débil',      clase: 'barra-debil',       pct: 40  },
    { label: 'Regular',    clase: 'barra-regular',     pct: 60  },
    { label: 'Fuerte',     clase: 'barra-fuerte',      pct: 80  },
    { label: 'Muy fuerte', clase: 'barra-muy-fuerte',  pct: 100 },
  ];

  const nivel = valor.length === 0 ? niveles[0] : (niveles[puntos] || niveles[4]);

  /* Manipulación dinámica del DOM */
  barraClave.style.width = nivel.pct + '%';
  barraClave.className   = 'barra-progreso-fill ' + nivel.clase;
  if (textoFortaleza) textoFortaleza.textContent = nivel.label;
}

/* =====================================================
   VALIDACIÓN COMPLETA DEL FORMULARIO
   ===================================================== */
function validarFormulario() {
  const resultados = [
    validarNombre(),
    validarUsuario(),
    validarEmail(),
    validarClave(),
    validarRepetir(),
    validarNacimiento(),
    validarDireccion(),   /* siempre true */
  ];

  return resultados.every(Boolean);
}

/* =====================================================
   LIMPIAR FORMULARIO
   ===================================================== */
function limpiarFormulario() {
  form.reset();

  /* Limpiar estado visual de todos los campos */
  [campoNombre, campoUsuario, campoEmail, campoClave,
   campoRepetir, campoNacim, campoDireccion].forEach(limpiarEstado);

  /* Resetear barra de fortaleza */
  actualizarBarraClave('');

  /* Ocultar banner de éxito si estaba visible */
  if (successBanner) {
    successBanner.classList.add('oculto');
    successBanner.setAttribute('aria-hidden', 'true');
  }

  /* Scroll al inicio del formulario */
  form.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

/* =====================================================
   MOSTRAR BANNER DE ÉXITO
   (manipulación dinámica del DOM)
   ===================================================== */
function mostrarExito() {
  if (!successBanner) return;

  successBanner.classList.remove('oculto');
  successBanner.setAttribute('aria-hidden', 'false');

  /* Insertar nombre de usuario dinámicamente */
  const spanUser = successBanner.querySelector('#banner-usuario');
  if (spanUser) spanUser.textContent = campoUsuario.value.trim();

  /* Scroll suave al banner */
  successBanner.scrollIntoView({ behavior: 'smooth', block: 'center' });

  /* Ocultar automáticamente tras 6 segundos */
  setTimeout(() => {
    if (successBanner) {
      successBanner.classList.add('oculto');
      successBanner.setAttribute('aria-hidden', 'true');
    }
  }, 6000);
}

/* =====================================================
   LISTENERS — eventos del formulario
   ===================================================== */

/* Envío del formulario */
form.addEventListener('submit', function (e) {
  e.preventDefault(); /* evitar envío real */

  if (validarFormulario()) {
    mostrarExito();
    /* En un caso real aquí iría el fetch/AJAX */
  } else {
    /* Mover el foco al primer campo con error */
    const primerError = form.querySelector('.campo-invalido');
    if (primerError) primerError.focus();
  }
});

/* Botón limpiar */
btnLimpiar.addEventListener('click', limpiarFormulario);

/* ── Validación en tiempo real (blur + input) ─────── */
campoNombre.addEventListener('blur',  validarNombre);
campoNombre.addEventListener('input', function () {
  if (this.classList.contains('campo-invalido')) validarNombre();
});

campoUsuario.addEventListener('blur',  validarUsuario);
campoUsuario.addEventListener('input', function () {
  if (this.classList.contains('campo-invalido')) validarUsuario();
});

campoEmail.addEventListener('blur',  validarEmail);
campoEmail.addEventListener('input', function () {
  if (this.classList.contains('campo-invalido')) validarEmail();
});

campoClave.addEventListener('input', function () {
  actualizarBarraClave(this.value);
  if (this.classList.contains('campo-invalido') ||
      this.classList.contains('campo-valido')) {
    validarClave();
  }
  /* Si ya repetimos, re-validar coincidencia */
  if (campoRepetir.value !== '') validarRepetir();
});
campoClave.addEventListener('blur', validarClave);

campoRepetir.addEventListener('blur',  validarRepetir);
campoRepetir.addEventListener('input', function () {
  if (this.classList.contains('campo-invalido') ||
      campoClave.classList.contains('campo-valido')) {
    validarRepetir();
  }
});

campoNacim.addEventListener('blur',   validarNacimiento);
campoNacim.addEventListener('change', validarNacimiento);

campoDireccion.addEventListener('input', validarDireccion);

/* ── Fijar fecha máxima en el picker (hoy) ─────────── */
(function fijarFechaMaxima() {
  const hoy = new Date();
  const yyyy = hoy.getFullYear();
  const mm   = String(hoy.getMonth() + 1).padStart(2, '0');
  const dd   = String(hoy.getDate()).padStart(2, '0');
  campoNacim.setAttribute('max', `${yyyy}-${mm}-${dd}`);

  /* Fecha sugerida: 18 años atrás para UX más amigable */
  const defecto = new Date(hoy);
  defecto.setFullYear(defecto.getFullYear() - 18);
  const yy2 = defecto.getFullYear();
  const mm2  = String(defecto.getMonth() + 1).padStart(2, '0');
  const dd2  = String(defecto.getDate()).padStart(2, '0');
  campoNacim.setAttribute('value', `${yy2}-${mm2}-${dd2}`);
})();

/* ── Toggle: mostrar/ocultar contraseña ────────────── */
document.querySelectorAll('.btn-toggle-pass').forEach(function (btn) {
  btn.addEventListener('click', function () {
    const targetId = this.dataset.target;
    const input    = document.getElementById(targetId);
    if (!input) return;

    const esTexto  = input.type === 'text';
    input.type     = esTexto ? 'password' : 'text';

    /* Manipulación dinámica del ícono */
    const icono = this.querySelector('.icono-ojo');
    if (icono) icono.textContent = esTexto ? '👁️' : '🙈';
    this.setAttribute('aria-label',
      esTexto ? 'Mostrar contraseña' : 'Ocultar contraseña');
  });
});
