/* ========================================================
   АНО «Светлое Будущее» — Admin Panel Script
   Default password: svetloe2025
   ======================================================== */

(function () {
  'use strict';

  /* ── Password hash (SHA-256 of "svetloe2025") ── */
  /* To change password: compute SHA-256 of new password and replace this value */
  var ADMIN_HASH = '1bf7a17c164aeeed2f906c189cf99bf21f90916a0392e9bc3d89fb18ae7c124e';

  /* ── Working copy of CONTENT ── */
  var data = deepCopy(CONTENT);

  /* ════════════════════════════════════
     UTILITIES
  ════════════════════════════════════ */

  function deepCopy(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  /* Get nested value by dot-path, supporting array indices */
  function getPath(obj, path) {
    return path.split('.').reduce(function (acc, k) {
      if (acc == null) return undefined;
      return isNaN(k) ? acc[k] : acc[parseInt(k, 10)];
    }, obj);
  }

  /* Set nested value by dot-path, creating intermediate objects/arrays as needed */
  function setPath(obj, path, value) {
    var keys = path.split('.');
    var cur = obj;
    for (var i = 0; i < keys.length - 1; i++) {
      var k = keys[i];
      var nextKey = keys[i + 1];
      var nextIsArr = !isNaN(nextKey);
      if (cur[k] == null) {
        cur[k] = nextIsArr ? [] : {};
      }
      cur = cur[k];
    }
    var last = keys[keys.length - 1];
    cur[isNaN(last) ? last : parseInt(last, 10)] = value;
  }

  /* ════════════════════════════════════
     AUTHENTICATION
  ════════════════════════════════════ */

  async function hashPassword(password) {
    var encoded = new TextEncoder().encode(password);
    var buffer = await crypto.subtle.digest('SHA-256', encoded);
    var bytes = Array.from(new Uint8Array(buffer));
    return bytes.map(function (b) { return b.toString(16).padStart(2, '0'); }).join('');
  }

  async function handleLogin() {
    var input = document.getElementById('password-input');
    var errorMsg = document.getElementById('error-msg');
    var hash = await hashPassword(input.value);

    if (hash === ADMIN_HASH) {
      sessionStorage.setItem('admin_ok', '1');
      document.getElementById('login-screen').style.display = 'none';
      document.getElementById('admin-panel').style.display = 'block';
      populateAllFields();
    } else {
      errorMsg.style.display = 'block';
      input.value = '';
      input.focus();
    }
  }

  /* ════════════════════════════════════
     FIELD POPULATION
  ════════════════════════════════════ */

  function populateAllFields() {
    /* Populate all simple data-field inputs/textareas */
    document.querySelectorAll('[data-field]').forEach(function (el) {
      var val = getPath(data, el.dataset.field);
      if (val != null) el.value = val;
      el.addEventListener('input', function () {
        setPath(data, el.dataset.field, el.value);
      });
    });

    /* Render repeaters */
    renderPartnersRepeater();
    renderReportsRepeater();
  }

  /* ════════════════════════════════════
     PARTNERS REPEATER
  ════════════════════════════════════ */

  function renderPartnersRepeater() {
    var container = document.getElementById('partners-repeater');
    container.innerHTML = '';
    (data.partners.items || []).forEach(function (item, idx) {
      container.appendChild(createPartnerRow(item, idx));
    });
  }

  function createPartnerRow(item, idx) {
    var row = document.createElement('div');
    row.className = 'repeater-row';
    row.dataset.idx = idx;
    row.innerHTML =
      '<div class="row-fields">' +
        '<input type="text" placeholder="Название организации" value="' + esc(item.name || '') + '">' +
        '<input type="text" placeholder="Сайт (необязательно, например: https://...)" value="' + esc(item.url || '') + '">' +
      '</div>' +
      '<div class="row-actions">' +
        '<button class="btn btn-danger btn-sm" title="Удалить">✕</button>' +
      '</div>';

    var inputs = row.querySelectorAll('input');
    inputs[0].addEventListener('input', function () {
      data.partners.items[idx].name = this.value;
    });
    inputs[1].addEventListener('input', function () {
      data.partners.items[idx].url = this.value;
    });

    row.querySelector('.btn-danger').addEventListener('click', function () {
      data.partners.items.splice(idx, 1);
      renderPartnersRepeater();
    });

    return row;
  }

  /* ════════════════════════════════════
     REPORTS REPEATER
  ════════════════════════════════════ */

  function renderReportsRepeater() {
    var container = document.getElementById('reports-repeater');
    container.innerHTML = '';
    (data.reports.items || []).forEach(function (item, idx) {
      container.appendChild(createReportRow(item, idx));
    });
  }

  function createReportRow(item, idx) {
    var row = document.createElement('div');
    row.className = 'repeater-row';
    row.dataset.idx = idx;
    row.innerHTML =
      '<div class="row-fields">' +
        '<input type="text" placeholder="Год (например: 2025)" value="' + esc(item.year || '') + '" style="max-width:120px;">' +
        '<input type="text" placeholder="Название отчёта" value="' + esc(item.title || '') + '">' +
        '<input type="text" placeholder="Ссылка на файл (необязательно)" value="' + esc(item.url || '') + '">' +
      '</div>' +
      '<div class="row-actions">' +
        '<button class="btn btn-danger btn-sm" title="Удалить">✕</button>' +
      '</div>';

    var inputs = row.querySelectorAll('input');
    inputs[0].addEventListener('input', function () {
      data.reports.items[idx].year = this.value;
    });
    inputs[1].addEventListener('input', function () {
      data.reports.items[idx].title = this.value;
    });
    inputs[2].addEventListener('input', function () {
      data.reports.items[idx].url = this.value;
    });

    row.querySelector('.btn-danger').addEventListener('click', function () {
      data.reports.items.splice(idx, 1);
      renderReportsRepeater();
    });

    return row;
  }

  /* ════════════════════════════════════
     GENERATE AND DOWNLOAD content.js
  ════════════════════════════════════ */

  function generateContentJs() {
    var json = JSON.stringify(data, null, 2);
    return 'const CONTENT = ' + json + ';\n';
  }

  function downloadFile(content, filename) {
    var blob = new Blob([content], { type: 'text/javascript; charset=utf-8' });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  /* ════════════════════════════════════
     TABS
  ════════════════════════════════════ */

  function initTabs() {
    document.querySelectorAll('.sidebar-item').forEach(function (item) {
      item.addEventListener('click', function () {
        document.querySelectorAll('.sidebar-item').forEach(function (i) {
          i.classList.remove('active');
        });
        document.querySelectorAll('.tab-panel').forEach(function (p) {
          p.classList.remove('active');
        });
        item.classList.add('active');
        var target = document.getElementById(item.dataset.tab);
        if (target) target.classList.add('active');
      });
    });
  }

  /* ════════════════════════════════════
     ESCAPE HELPER
  ════════════════════════════════════ */

  function esc(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/"/g, '&quot;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
  }

  /* ════════════════════════════════════
     INIT
  ════════════════════════════════════ */

  document.addEventListener('DOMContentLoaded', function () {
    initTabs();

    /* Auto-login if session active */
    if (sessionStorage.getItem('admin_ok') === '1') {
      document.getElementById('login-screen').style.display = 'none';
      document.getElementById('admin-panel').style.display = 'block';
      populateAllFields();
    }

    /* Login button */
    document.getElementById('login-btn').addEventListener('click', handleLogin);
    document.getElementById('password-input').addEventListener('keydown', function (e) {
      if (e.key === 'Enter') handleLogin();
      document.getElementById('error-msg').style.display = 'none';
    });

    /* Add partner */
    document.getElementById('add-partner').addEventListener('click', function () {
      if (!data.partners.items) data.partners.items = [];
      data.partners.items.push({ name: '', url: '' });
      renderPartnersRepeater();
    });

    /* Add report */
    document.getElementById('add-report').addEventListener('click', function () {
      if (!data.reports.items) data.reports.items = [];
      data.reports.items.push({ year: '', title: '', url: '' });
      renderReportsRepeater();
    });

    /* Download */
    document.getElementById('download-btn').addEventListener('click', function () {
      downloadFile(generateContentJs(), 'content.js');
      var msg = document.getElementById('save-msg');
      msg.style.display = 'inline';
      setTimeout(function () { msg.style.display = 'none'; }, 4000);
    });
  });

})();
