// Bug form helpers. The form works without this file; it only adds the
// file name, drag and drop, and checks before sending.
(function () {
  var form = document.getElementById('bug-form');
  if (!form) return;
  var input = document.getElementById('zip');
  var drop = document.getElementById('drop');
  var text = document.getElementById('drop-text');
  var msg = document.getElementById('form-msg');
  var MAX = 10 * 1024 * 1024; // the form service's limit per submission
  var original = text.innerHTML;

  function say(s) { msg.textContent = s; msg.hidden = !s; }

  function show() {
    var f = input.files && input.files[0];
    if (!f) { text.innerHTML = original; return; }
    var mb = (f.size / 1048576).toFixed(1);
    text.innerHTML = '';
    var b = document.createElement('span');
    b.className = 'picked';
    b.textContent = f.name + ' (' + mb + ' MB)';
    text.appendChild(b);
    text.appendChild(document.createTextNode(' · choose another'));
    say(f.size > MAX ? 'That file is ' + mb + ' MB; the limit is 10 MB. Leave the screenshots out of the zip, or send one screenshot instead.' : '');
  }
  input.addEventListener('change', show);

  ['dragenter', 'dragover'].forEach(function (ev) {
    drop.addEventListener(ev, function (e) { e.preventDefault(); drop.classList.add('over'); });
  });
  ['dragleave', 'drop'].forEach(function (ev) {
    drop.addEventListener(ev, function () { drop.classList.remove('over'); });
  });
  drop.addEventListener('drop', function (e) {
    e.preventDefault();
    if (e.dataTransfer && e.dataTransfer.files.length) {
      try { input.files = e.dataTransfer.files; } catch (err) { /* older browsers: use the picker */ }
      show();
    }
  });

  form.addEventListener('submit', function (e) {
    var f = input.files && input.files[0];
    if (f && f.size > MAX) { e.preventDefault(); show(); input.focus(); return; }
    if (form.action.indexOf('REPLACE-WITH') !== -1) {
      e.preventDefault();
      say('Bug reports are not switched on yet. Please try again soon.');
      return;
    }
    say('');

    // Send in the background through the service's AJAX address: the plain form post
    // can hang on its own "not a robot" page. Without fetch, the normal post is used.
    if (!window.fetch || !window.FormData) return;
    e.preventDefault();
    var btn = form.querySelector('button[type=submit]');
    var label = btn.textContent;
    btn.disabled = true;
    btn.textContent = 'Sending…';
    var ctl = window.AbortController ? new AbortController() : null;
    var timer = setTimeout(function () { if (ctl) ctl.abort(); }, 45000);
    fetch(form.action.replace('formsubmit.co/', 'formsubmit.co/ajax/'), {
      method: 'POST',
      body: new FormData(form),
      headers: { Accept: 'application/json' },
      signal: ctl ? ctl.signal : undefined
    }).then(function (r) { return r.json(); }).then(function (j) {
      clearTimeout(timer);
      if (j && (j.success === true || j.success === 'true')) {
        window.location.href = form.elements._next.value;
      } else {
        throw new Error((j && j.message) || 'failed');
      }
    }).catch(function () {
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
