/* =====================================================
   EL CALABOZO DE PAPEL — scripts/admin.js
   ===================================================== */
'use strict';

document.addEventListener('DOMContentLoaded', function () {

  /* ── Solo Admin ──────────────────────────────────── */
  const session = cdpRequireAuth('admin');
  if (!session) return;

  /* ── Referencias ─────────────────────────────────── */
  const tbody          = document.getElementById('admin-tbody');
  const estadoVacio    = document.getElementById('admin-vacio');
  const estadoSinRes   = document.getElementById('admin-sin-resultados');
  const buscador       = document.getElementById('admin-buscador');
  const contador       = document.getElementById('admin-contador');
  const modalEliminar  = new bootstrap.Modal(document.getElementById('modal-eliminar'));
  const modalNombreEl  = document.getElementById('modal-nombre-usuario');
  const btnConfirmar   = document.getElementById('btn-confirmar-eliminar');

  let pendingDeleteId  = null;
  let filtroActual     = '';

  /* ── Cargar y renderizar usuarios ────────────────── */
  function getClientes() {
    return cdpGetUsers().filter(u => u.rol !== 'admin');
  }

  function renderTabla(usuarios) {
    tbody.innerHTML = '';

    const tabla  = document.getElementById('admin-tabla');
    const vacio  = usuarios.length === 0 && filtroActual === '';
    const sinRes = usuarios.length === 0 && filtroActual !== '';

    tabla.style.display    = usuarios.length ? '' : 'none';
    estadoVacio.style.display   = vacio  ? '' : 'none';
    estadoSinRes.style.display  = sinRes ? '' : 'none';

    const todos = getClientes();
    contador.textContent = todos.length + ' usuario' + (todos.length !== 1 ? 's' : '');

    usuarios.forEach(u => {
      const tr = document.createElement('tr');
      tr.dataset.id = u.id;
      tr.innerHTML = `
        <td>
          <span class="admin-usuario-tag">${escHtml(u.usuario)}</span>
          <span class="admin-rol-tag">cliente</span>
        </td>
        <td>${escHtml(u.nombre)}</td>
        <td><a href="mailto:${escHtml(u.email)}" class="admin-email-link">${escHtml(u.email)}</a></td>
        <td>${u.nacimiento  ? formatFecha(u.nacimiento) : '<span class="dato-vacio">—</span>'}</td>
        <td>${u.direccion   ? escHtml(u.direccion)      : '<span class="dato-vacio">—</span>'}</td>
        <td><span class="admin-fecha-tag">${escHtml(u.fechaCreacion || '—')}</span></td>
        <td>
          <div class="admin-pass-wrap">
            <input
              type="password"
              class="campo-input admin-pass-input"
              placeholder="Cambio de contraseña"
              maxlength="18"
              data-userid="${u.id}"
              aria-label="Nueva contraseña para ${escHtml(u.usuario)}"
            />
            <button
              type="button"
              class="btn-toggle-pass admin-toggle-pass"
              data-target-pass="${u.id}"
              aria-label="Mostrar contraseña"
              title="Mostrar / ocultar"
            >
              <span class="icono-ojo" aria-hidden="true">🙈</span>
            </button>
          </div>
          <span class="campo-error admin-pass-error" data-errorid="${u.id}" style="display:none;"></span>
        </td>
        <td class="text-center">
          <div class="admin-acciones">
            <button
              type="button"
              class="btn-admin-guardar"
              data-userid="${u.id}"
              title="Guardar nueva contraseña"
            >Guardar</button>
            <button
              type="button"
              class="btn-admin-eliminar"
              data-userid="${u.id}"
              data-nombre="${escHtml(u.usuario)}"
              title="Eliminar usuario"
            >Eliminar</button>
          </div>
        </td>
      `;
      tbody.appendChild(tr);
    });

    /* Event listeners sobre filas recién creadas */
    attachRowListeners();
  }

  /* ── Filtrar por búsqueda ────────────────────────── */
  function filtrar(texto) {
    filtroActual = texto.toLowerCase().trim();
    const clientes = getClientes();
    if (!filtroActual) { renderTabla(clientes); return; }
    const filtrados = clientes.filter(u =>
      u.nombre.toLowerCase().includes(filtroActual)  ||
      u.usuario.toLowerCase().includes(filtroActual) ||
      u.email.toLowerCase().includes(filtroActual)
    );
    renderTabla(filtrados);
  }

  /* ── Validar contraseña admin ────────────────────── */
  function mostrarErrorPass(userId, msg) {
    const el = tbody.querySelector(`.campo-error[data-errorid="${userId}"]`);
    if (el) { el.textContent = msg; el.style.display = 'block'; }
    const input = tbody.querySelector(`input[data-userid="${userId}"]`);
    if (input) { input.classList.add('campo-invalido'); input.classList.remove('campo-valido'); }
  }

  function limpiarErrorPass(userId) {
    const el = tbody.querySelector(`.campo-error[data-errorid="${userId}"]`);
    if (el) { el.textContent = ''; el.style.display = 'none'; }
    const input = tbody.querySelector(`input[data-userid="${userId}"]`);
    if (input) { input.classList.remove('campo-invalido','campo-valido'); }
  }

  /* ── Listeners por fila ──────────────────────────── */
  function attachRowListeners() {

    /* Guardar contraseña */
    tbody.querySelectorAll('.btn-admin-guardar').forEach(btn => {
      btn.addEventListener('click', function () {
        const id    = this.dataset.userid;
        const input = tbody.querySelector(`input[data-userid="${id}"]`);
        if (!input) return;

        const val  = input.value;
        const errs = cdpValidarClave(val);

        limpiarErrorPass(id);

        if (!val) { mostrarErrorPass(id, 'Ingresa la nueva contraseña.'); return; }
        if (errs.length) { mostrarErrorPass(id, errs[0]); return; }

        cdpUpdateUser(id, { clave: val });
        input.value = '';
        input.classList.add('campo-valido');
        setTimeout(() => input.classList.remove('campo-valido'), 2000);
        cdpToast('Contraseña actualizada.', 'success');
      });
    });

    /* Eliminar usuario */
    tbody.querySelectorAll('.btn-admin-eliminar').forEach(btn => {
      btn.addEventListener('click', function () {
        pendingDeleteId = this.dataset.userid;
        modalNombreEl.textContent = this.dataset.nombre;
        modalEliminar.show();
      });
    });

    /* Toggle mostrar/ocultar contraseña en tabla */
    tbody.querySelectorAll('.admin-toggle-pass').forEach(btn => {
      btn.addEventListener('click', function () {
        const id    = this.dataset.targetPass;
        const input = tbody.querySelector(`input[data-userid="${id}"]`);
        if (!input) return;
        const isText = input.type === 'text';
        input.type   = isText ? 'password' : 'text';
        const ico    = this.querySelector('.icono-ojo');
        if (ico) ico.textContent = isText ? '👁️' : '🙈';
        this.setAttribute('aria-label', isText ? 'Mostrar contraseña' : 'Ocultar contraseña');
      });
    });

    /* Limpiar error al escribir */
    tbody.querySelectorAll('.admin-pass-input').forEach(input => {
      input.addEventListener('input', function () {
        limpiarErrorPass(this.dataset.userid);
      });
    });
  }

  /* ── Confirmar eliminación ───────────────────────── */
  btnConfirmar.addEventListener('click', function () {
    if (!pendingDeleteId) return;
    cdpDeleteUser(pendingDeleteId);
    pendingDeleteId = null;
    modalEliminar.hide();
    cdpToast('Usuario eliminado.', 'success');
    filtrar(buscador.value); /* re-renderizar */
  });

  /* ── Buscador ────────────────────────────────────── */
  buscador.addEventListener('input', function () { filtrar(this.value); });

  /* ── Utilidades ──────────────────────────────────── */
  function escHtml(str) {
    if (!str) return '';
    return String(str)
      .replace(/&/g,'&amp;').replace(/</g,'&lt;')
      .replace(/>/g,'&gt;').replace(/"/g,'&quot;');
  }

  function formatFecha(isoDate) {
    if (!isoDate) return '—';
    const [y, m, d] = isoDate.split('-');
    return `${d}/${m}/${y}`;
  }

  /* ── Carga inicial ───────────────────────────────── */
  renderTabla(getClientes());
});
