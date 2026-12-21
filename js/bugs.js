// Bug form helpers. The form works without this file; it only adds the
// file name, drag and drop, and checks before sending.
(function () {
  var form = document.getElementById('bug-form');
  if (!form) return;
  var input = document.getElementById('zip');
  var drop = document.getElementById('drop');
  var text = document.getElementById('drop-text');
  var msg = document.getElementById('form-msg');
  var MAX = 20 * 1024 * 1024; // total size of everything attached
  var MAX_FILES = 8;
  var OK = /\.(zip|png|jpe?g)$/i;
  var original = text.innerHTML;
  var files = [];
  var list = document.getElementById('picked-list');
  if (!list) { // an older cached copy of the page has no list yet
    list = document.createElement('ul');
    list.id = 'picked-list';
    list.className = 'picked-list';
    drop.parentNode.insertBefore(list, drop.nextSibling);
  }

  function say(s) { msg.textContent = s; msg.hidden = !s; }
  function total() { return files.reduce(function (n, f) { return n + f.size; }, 0); }

  function show() {
    list.innerHTML = '';
    list.hidden = !files.length;
    files.forEach(function (f, i) {
      var li = document.createElement('li');
      var s = document.createElement('span');
      s.className = 'picked';
      s.textContent = f.name + ' (' + (f.size / 1048576).toFixed(1) + ' MB)';
      var x = document.createElement('button');
      x.type = 'button';
      x.className = 'rm';
      x.textContent = 'Remove';
      x.setAttribute('aria-label', 'Remove ' + f.name);
      x.addEventListener('click', function () { files.splice(i, 1); show(); });
      li.appendChild(s);
      li.appendChild(x);
      list.appendChild(li);
    });
    if (!files.length) { text.innerHTML = original; say(''); return; }
    text.innerHTML = '';
    var b = document.createElement('span');
    b.className = 'picked';
    b.textContent = files.length + (files.length === 1 ? ' file' : ' files') + ' · ' + (total() / 1048576).toFixed(1) + ' MB';
    text.appendChild(b);
    text.appendChild(document.createTextNode(' · add more'));
    say(total() > MAX ? 'That is ' + (total() / 1048576).toFixed(1) + ' MB; the limit is 20 MB in all. Remove a screenshot or leave the big ones out.' : '');
  }

  function add(list2) {
    var skipped = 0;
    Array.prototype.forEach.call(list2, function (f) {
      var dup = files.some(function (g) { return g.name === f.name && g.size === f.size; });
      if (dup) return;
      if (!OK.test(f.name) || files.length >= MAX_FILES) { skipped++; return; }
      files.push(f);
    });
    show();
    if (skipped) say('Only a zip, png or jpg can be attached, and up to ' + MAX_FILES + ' files. ' + skipped + ' not added.');
  }

  input.addEventListener('change', function () { add(input.files); input.value = ''; });

  ['dragenter', 'dragover'].forEach(function (ev) {
    drop.addEventListener(ev, function (e) { e.preventDefault(); drop.classList.add('over'); });
  });
  ['dragleave', 'drop'].forEach(function (ev) {
    drop.addEventListener(ev, function () { drop.classList.remove('over'); });
  });
  drop.addEventListener('drop', function (e) {
    e.preventDefault();
    if (e.dataTransfer && e.dataTransfer.files.length) {
      add(e.dataTransfer.files);
    }
  });

  form.addEventListener('submit', function (e) {
    if (total() > MAX) { e.preventDefault(); show(); input.focus(); return; }
    if (form.action.indexOf('REPLACE-WITH') !== -1) {
      e.preventDefault();
      say('Bug reports are not switched on yet. Please try again soon.');
      return;
    }
    say('');

    // Send in the background. If the form names a relay (data-relay, our own Google Apps
    // Script), the report goes there as JSON with the file inline; otherwise through the
    // form service's AJAX address. Without fetch the normal post is used.
    if (!window.fetch || !window.FormData) return;
    e.preventDefault();
    var btn = form.querySelector('button[type=submit]');
    var label = btn.textContent;
    btn.disabled = true;
    btn.textContent = 'Sending…';
    var ctl = window.AbortController ? new AbortController() : null;
    var timer = setTimeout(function () { if (ctl) ctl.abort(); }, 60000);
    var relay = form.getAttribute('data-relay');

    function done(j) {
      clearTimeout(timer);
      if (j && (j.success === true || j.success === 'true' || j.ok === true)) {
        window.location.href = form.elements._next.value;
      } else {
        throw new Error('failed');
      }
    }
    function readOne(file) {
      return new Promise(function (ok, no) {
        var r = new FileReader();
        r.onload = function () {
          var s = String(r.result);
          ok({ name: file.name, data: s.slice(s.indexOf(',') + 1) });
        };
        r.onerror = no;
        r.readAsDataURL(file);
      });
    }

    var sending;
    if (relay) {
      sending = Promise.all(files.map(readOne)).then(function (list) {
        var fields = {};
        new FormData(form).forEach(function (v, k) {
          if (typeof v === 'string' && k.charAt(0) !== '_') fields[k] = v;
          if (k === '_honey') fields[k] = v;
        });
        return fetch(relay, {
          method: 'POST',
          body: JSON.stringify({ fields: fields, files: list }),
          headers: { 'Content-Type': 'text/plain;charset=utf-8' },
          signal: ctl ? ctl.signal : undefined
        });
      });
    } else {
      sending = fetch(form.action.replace('formsubmit.co/', 'formsubmit.co/ajax/'), {
        method: 'POST',
        body: (function () {
          var fd = new FormData(form);
          fd.delete('attachment');
          files.forEach(function (f) { fd.append('attachment', f); });
          return fd;
        })(),
        headers: { Accept: 'application/json' },
        signal: ctl ? ctl.signal : undefined
      });
    }
    sending.then(function (r) { return r.json(); }).then(done).catch(function () {
      clearTimeout(timer);
      btn.disabled = false;
      btn.textContent = label;
      say('The report did not go through. Press Send again in a minute, or email it to ');
      var a = document.createElement('a');
      a.href = 'mailto:lavflightsimulator@gmail.com?subject=' + encodeURIComponent('LFS 1.0.0 bug report');
      a.textContent = 'lavflightsimulator@gmail.com';
      msg.appendChild(a);
      msg.appendChild(document.createTextNode(' with the zip attached.'));
    });
  });
})();
