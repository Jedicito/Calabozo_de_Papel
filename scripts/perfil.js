/* =====================================================
   EL CALABOZO DE PAPEL — scripts/perfil.js
   ===================================================== */
'use strict';

document.addEventListener('DOMContentLoaded', function () {

  /* ── Requiere sesión activa ───────────────────────── */
  const session = cdpRequireAuth();
  if (!session) return;

  const users    = cdpGetUsers();
  let   usuario  = users.find(u => u.id === session.id);
  if (!usuario) { cdpLogout(); return; }

  /* ── Referencias ─────────────────────────────────── */
  const form         = document.getElementById('form-perfil');
  const campoNombre  = document.getElementById('p-nombre');
  const campoUsuario = document.getElementById('p-usuario');
  const campoEmail   = document.getElementById('p-email');
  const campoNacim   = document.getElementById('p-nacimiento');
  const campoDirec   = document.getElementById('p-direccion');
  const campoActual  = document.getElementById('p-clave-actual');
  const campoNueva   = document.getElementById('p-clave-nueva');
  const campoRep     = document.getElementById('p-clave-repetir');
  const barraPerfil  = document.getElementById('barra-perfil');
  const textoFort    = document.getElementById('texto-fort-perfil');
  const btnCancelar  = document.getElementById('btn-cancelar-perfil');

  /* ── Cargar datos actuales ───────────────────────── */
  function cargarDatos() {
    campoNombre.value  = usuario.nombre      || '';
    campoUsuario.value = usuario.usuario     || '';
    campoEmail.value   = usuario.email       || '';
    campoNacim.value   = usuario.nacimiento  || '';
    campoDirec.value   = usuario.direccion   || '';
    [campoNombre, campoUsuario, campoEmail, campoNacim, campoDirec,
     campoActual, campoNueva, campoRep].forEach(c => limpiarEstado(c));
    actualizarBarra('');
  }
  cargarDatos();

  /* ── Fecha máxima ────────────────────────────────── */
  const hoy = new Date();
  const fmt  = d => String(d).padStart(2,'0');
  campoNacim.setAttribute('max', `${hoy.getFullYear()}-${fmt(hoy.getMonth()+1)}-${fmt(hoy.getDate())}`);

  /* ── Utilidades ──────────────────────────────────── */
  function setError(campo, errorId, msg) {
    campo.classList.add('campo-invalido');
    campo.classList.remove('campo-valido');
    if (errorId) { const el = document.getElementById(errorId); if(el){ el.textContent=msg; el.style.display='block'; } }
  }
  function setValid(campo, errorId) {
    campo.classList.add('campo-valido');
    campo.classList.remove('campo-invalido');
    if (errorId) { const el = document.getElementById(errorId); if(el){ el.textContent=''; el.style.display='none'; } }
  }
  function limpiarEstado(campo) {
    campo.classList.remove('campo-invalido','campo-valido');
  }

  /* ── Barra fortaleza ─────────────────────────────── */
  function actualizarBarra(valor) {
    if (!barraPerfil) return;
    let pts = 0;
    if (valor.length >= 6)           pts++;
    if (valor.length >= 12)          pts++;
    if (/[A-Z]/.test(valor))         pts++;
    if (/[0-9]/.test(valor))         pts++;
    if (/[^A-Za-z0-9]/.test(valor)) pts++;
    const n = [
      {label:'',          clase:'',               pct:0  },
      {label:'Muy débil', clase:'barra-muy-debil', pct:20 },
      {label:'Débil',     clase:'barra-debil',     pct:40 },
      {label:'Regular',   clase:'barra-regular',   pct:60 },
      {label:'Fuerte',    clase:'barra-fuerte',    pct:80 },
      {label:'Muy fuerte',clase:'barra-muy-fuerte',pct:100},
    ][valor.length === 0 ? 0 : Math.min(pts, 5)];
    barraPerfil.style.width = n.pct + '%';
    barraPerfil.className   = 'barra-progreso-fill ' + n.clase;
    if (textoFort) textoFort.textContent = n.label;
  }

  /* ── Validadores ─────────────────────────────────── */
  function validarNombre() {
    const val = campoNombre.value.trim();
    if (!val || val.length < 3) { setError(campoNombre,'error-p-nombre', val?'Mínimo 3 caracteres.':'Obligatorio.'); return false; }
    setValid(campoNombre,'error-p-nombre'); return true;
  }
  function validarUsuario() {
    const val = campoUsuario.value.trim();
    if (!val || val.length < 4) { setError(campoUsuario,'error-p-usuario', val?'Mínimo 4 caracteres.':'Obligatorio.'); return false; }
    if (/\s/.test(val))          { setError(campoUsuario,'error-p-usuario','Sin espacios.'); return false; }
    if (cdpUsernameTaken(val, usuario.id)) { setError(campoUsuario,'error-p-usuario','Nombre de usuario ya en uso.'); return false; }
    setValid(campoUsuario,'error-p-usuario'); return true;
  }
  function validarEmail() {
    const val = campoEmail.value.trim();
    const re  = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!val)          { setError(campoEmail,'error-p-email','Obligatorio.'); return false; }
    if (!re.test(val)) { setError(campoEmail,'error-p-email','Formato inválido.'); return false; }
    if (cdpEmailTaken(val, usuario.id)) { setError(campoEmail,'error-p-email','Correo ya en uso.'); return false; }
    setValid(campoEmail,'error-p-email'); return true;
  }
  function validarNacimiento() {
    const val = campoNacim.value;
    if (!val) return true; /* opcional en perfil */
    const nacim = new Date(val);
    if (nacim > hoy) { setError(campoNacim,'error-p-nacimiento','Fecha no puede ser futura.'); return false; }
    let edad = hoy.getFullYear() - nacim.getFullYear();
    if (hoy.getMonth() < nacim.getMonth() || (hoy.getMonth()===nacim.getMonth() && hoy.getDate()<nacim.getDate())) edad--;
    if (edad < 13) { setError(campoNacim,'error-p-nacimiento','Debes tener al menos 13 años.'); return false; }
    setValid(campoNacim,'error-p-nacimiento'); return true;
  }

  /* ── Validar sección contraseña (solo si se llena) ─ */
  function validarCambioContrasena() {
    const actual  = campoActual.value;
    const nueva   = campoNueva.value;
    const repetir = campoRep.value;

    /* Si los tres están vacíos, no se cambia la clave */
    if (!actual && !nueva && !repetir) return true;

    let ok = true;
    if (!actual) { setError(campoActual,'error-p-clave-actual','Ingresa tu contraseña actual.'); ok = false; }
    else if (actual !== usuario.clave) { setError(campoActual,'error-p-clave-actual','Contraseña actual incorrecta.'); ok = false; }
    else setValid(campoActual,'error-p-clave-actual');

    const errs = cdpValidarClave(nueva);
    if (!nueva || errs.length) { setError(campoNueva,'error-p-clave-nueva', nueva ? errs[0] : 'Ingresa la nueva contraseña.'); ok = false; }
    else setValid(campoNueva,'error-p-clave-nueva');

    if (!repetir) { setError(campoRep,'error-p-clave-repetir','Repite la nueva contraseña.'); ok = false; }
    else if (repetir !== nueva) { setError(campoRep,'error-p-clave-repetir','Las contraseñas no coinciden.'); ok = false; }
    else setValid(campoRep,'error-p-clave-repetir');

    return ok;
  }

  /* ── Submit ──────────────────────────────────────── */
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    const ok = [validarNombre(), validarUsuario(), validarEmail(),
                validarNacimiento(), validarCambioContrasena()].every(Boolean);
    if (!ok) { form.querySelector('.campo-invalido')?.focus(); return; }

    /* Preparar cambios */
    const cambios = {
      nombre:     campoNombre.value.trim(),
      usuario:    campoUsuario.value.trim(),
      email:      campoEmail.value.trim(),
      nacimiento: campoNacim.value,
      direccion:  campoDirec.value.trim()
    };
    if (campoNueva.value) cambios.clave = campoNueva.value;

    /* Guardar */
    const updated = cdpUpdateUser(usuario.id, cambios);
    if (!updated) { cdpToast('Error al guardar. Intenta de nuevo.', 'error'); return; }

    /* Actualizar sesión si cambió usuario o nombre */
    usuario = updated;
    cdpSetSession(updated);
    cdpUpdateNavbar();

    /* Limpiar campos de contraseña */
    campoActual.value = campoNueva.value = campoRep.value = '';
    [campoActual, campoNueva, campoRep].forEach(c => limpiarEstado(c));
    actualizarBarra('');

    cdpToast('Perfil actualizado con éxito.', 'success');
  });

  /* ── Cancelar ────────────────────────────────────── */
  btnCancelar.addEventListener('click', function () {
    const freshUsers = cdpGetUsers();
    usuario = freshUsers.find(u => u.id === session.id) || usuario;
    cargarDatos();
    cdpToast('Cambios descartados.', 'success');
  });

  /* ── Tiempo real contraseña ──────────────────────── */
  campoNueva.addEventListener('input', function () {
    actualizarBarra(this.value);
    if (this.classList.contains('campo-invalido') || this.classList.contains('campo-valido')) {
      const errs = cdpValidarClave(this.value);
      if (errs.length) setError(this,'error-p-clave-nueva', errs[0]);
      else             setValid(this,'error-p-clave-nueva');
    }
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

  /* ── Tiempo real campos principales ─────────────── */
  campoNombre.addEventListener('blur',  validarNombre);
  campoUsuario.addEventListener('blur', validarUsuario);
  campoEmail.addEventListener('blur',   validarEmail);
  campoNacim.addEventListener('change', validarNacimiento);
});
