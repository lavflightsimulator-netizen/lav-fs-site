// LAV Flight Simulator site: the fun layer. Every page works without this file;
// it adds motion, the picture viewer, the aircraft filters and small helpers.
(function () {
  'use strict';
  var doc = document, root = doc.documentElement;
  var still = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var $ = function (s, el) { return (el || doc).querySelector(s); };
  var $$ = function (s, el) { return Array.prototype.slice.call((el || doc).querySelectorAll(s)); };
  var svg = function (d) {
    return '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + d + '</svg>';
  };

  // ---- Reveal on scroll -------------------------------------------------
  var revealTargets = $$('.section-head, #features > .eyebrow, #features > .h2, .features > li, .hangar > li, #specs > *, .faq > div, .group > h2, .bug-form, .bug-side > section, .credits > h2, .credits > .table-wrap, .page-head > *, .posts > .post');
  revealTargets.forEach(function (el) {
    el.classList.add('reveal');
    var sibs = el.parentElement ? Array.prototype.indexOf.call(el.parentElement.children, el) : 0;
    el.style.setProperty('--d', Math.min(sibs % 8, 7) * 0.06 + 's');
  });
  var stats = $('.stats');

  function countUp(dd) {
    var final = dd.textContent;
    var parts = final.split(/(\d+)/);
    dd.innerHTML = '';
    var live = doc.createElement('span');
    live.setAttribute('aria-hidden', 'true');
    var sr = doc.createElement('span');
    sr.className = 'sr-only';
    sr.textContent = final;
    dd.appendChild(live);
    dd.appendChild(sr);
    var t0 = null, dur = 1300;
    function frame(t) {
      if (t0 === null) t0 = t;
      var k = Math.min(1, (t - t0) / dur);
      var e = 1 - Math.pow(1 - k, 3);
      live.textContent = parts.map(function (p) { return /^\d+$/.test(p) ? Math.round(+p * e) : p; }).join('');
      if (k < 1) requestAnimationFrame(frame);
    }
    if (still) { live.textContent = final; } else { requestAnimationFrame(frame); }
  }

  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        en.target.classList.add('in');
        if (en.target === stats) $$('dd', stats).forEach(countUp);
        io.unobserve(en.target);
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    revealTargets.forEach(function (el) { io.observe(el); });
    if (stats) io.observe(stats);
  } else {
    revealTargets.concat(stats ? [stats] : []).forEach(function (el) { el.classList.add('in'); });
  }

  // ---- Sticky dock on the home page, back-to-top everywhere -------------
  var heroNav = $('.hero .nav');
  var dock = null;
  if (heroNav) {
    dock = doc.createElement('div');
    dock.className = 'dock';
    var nav = heroNav.cloneNode(true);
    nav.setAttribute('aria-label', 'Main, pinned');
    $('img', nav).setAttribute('src', 'img/wordmark-128.webp');
    dock.appendChild(nav);
    dock.inert = true;
    dock.setAttribute('aria-hidden', 'true');
    doc.body.appendChild(dock);
  }
  var top = doc.createElement('button');
  top.type = 'button';
  top.className = 'to-top';
  top.setAttribute('aria-label', 'Back to the top');
  top.innerHTML = svg('<path d="M12 19V5"/><path d="m6 11 6-6 6 6"/>');
  top.tabIndex = -1;
  top.addEventListener('click', function () {
    window.scrollTo({ top: 0, behavior: still ? 'auto' : 'smooth' });
    var skip = $('.skip');
    if (skip) skip.focus({ preventScroll: true });
  });
  doc.body.appendChild(top);

  var ticking = false;
  function onScroll() {
    ticking = false;
    var y = window.scrollY || root.scrollTop;
    if (dock) {
      var show = y > heroNav.offsetTop + heroNav.offsetHeight + 200;
      if (show !== dock.classList.contains('show')) {
        dock.classList.toggle('show', show);
        dock.inert = !show;
        if (show) dock.removeAttribute('aria-hidden'); else dock.setAttribute('aria-hidden', 'true');
      }
    }
    var showTop = y > 900;
    if (showTop !== top.classList.contains('show')) {
      top.classList.toggle('show', showTop);
      top.tabIndex = showTop ? 0 : -1;
    }
  }
  window.addEventListener('scroll', function () {
    if (!ticking) { ticking = true; requestAnimationFrame(onScroll); }
  }, { passive: true });
  onScroll();

  // ---- Copy the SHA-256 -------------------------------------------------
  $$('.hash').forEach(function (h) {
    var code = $('code', h);
    if (!code || !navigator.clipboard) return;
    var label = h.firstChild;
    var row = doc.createElement('span');
    row.className = 'hash-row';
    var txt = doc.createElement('span');
    txt.textContent = (label.textContent || '').trim();
    var b = doc.createElement('button');
    b.type = 'button';
    b.className = 'copy';
    b.textContent = 'Copy';
    b.setAttribute('aria-label', 'Copy the SHA-256');
    b.addEventListener('click', function () {
      navigator.clipboard.writeText(code.textContent.trim()).then(function () {
        b.textContent = 'Copied';
        b.classList.add('done');
        setTimeout(function () { b.textContent = 'Copy'; b.classList.remove('done'); }, 1800);
      });
    });
    row.appendChild(txt);
    row.appendChild(b);
    h.replaceChild(row, label);
  });

  // ---- Picture viewer for the feature cards -----------------------------
  var cards = $$('.features .card');
  if (cards.length && typeof HTMLDialogElement === 'function') {
    var dlg = doc.createElement('dialog');
    dlg.className = 'viewer';
    dlg.setAttribute('aria-label', 'Picture viewer');
    dlg.innerHTML = '<figure><img alt=""><figcaption><span class="t1"><b></b><span></span></span>' +
      '<button type="button" class="vbtn" data-go="-1" aria-label="Previous picture">' + svg('<path d="m15 6-6 6 6 6"/>') + '</button>' +
      '<button type="button" class="vbtn" data-go="1" aria-label="Next picture">' + svg('<path d="m9 6 6 6-6 6"/>') + '</button>' +
      '<button type="button" class="vbtn" data-close aria-label="Close">' + svg('<path d="M6 6l12 12M18 6 6 18"/>') + '</button>' +
      '</figcaption></figure>';
    doc.body.appendChild(dlg);
    var vImg = $('img', dlg), vTitle = $('b', dlg), vText = $('.t1 span', dlg);
    var at = 0, opener = null;
    var items = cards.map(function (card, i) {
      var img = $('img', card);
      var big = (img.getAttribute('srcset') || '').split(',').map(function (s) { return s.trim().split(' ')[0]; }).pop() || img.src;
      var btn = doc.createElement('button');
      btn.type = 'button';
      btn.className = 'shot';
      btn.setAttribute('aria-label', 'View larger: ' + $('h3', card).textContent);
      img.parentNode.insertBefore(btn, img);
      btn.appendChild(img);
      btn.addEventListener('click', function () { opener = btn; show(i); dlg.showModal(); });
      return { src: big, alt: img.alt, title: $('h3', card).textContent, text: $('p', card).textContent };
    });
    function show(i) {
      at = (i + items.length) % items.length;
      var it = items[at];
      vImg.src = it.src;
      vImg.alt = it.alt;
      vTitle.textContent = it.title;
      vText.textContent = it.text;
      items.forEach(function (x, j) { if (Math.abs(j - at) === 1) { var p = new Image(); p.src = x.src; } });
    }
    dlg.addEventListener('click', function (e) {
      var go = e.target.closest('[data-go]');
      if (go) { show(at + (+go.getAttribute('data-go'))); return; }
      if (e.target.closest('[data-close]') || e.target === dlg) dlg.close();
    });
    dlg.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowRight') { e.preventDefault(); show(at + 1); }
      if (e.key === 'ArrowLeft') { e.preventDefault(); show(at - 1); }
    });
    dlg.addEventListener('close', function () { if (opener) opener.focus(); });
  }

  // ---- Liveries: each card's list opens as a viewer ----------------------
  var paints = $$('.paints');
  if (paints.length && typeof HTMLDialogElement === 'function') {
    var pv = doc.createElement('dialog');
    pv.className = 'viewer paint-view';
    pv.setAttribute('aria-labelledby', 'paint-title');
    pv.innerHTML = '<div class="paint-top"><h2 id="paint-title"></h2>' +
      '<button type="button" class="vbtn" data-close aria-label="Close">' + svg('<path d="M6 6l12 12M18 6 6 18"/>') + '</button></div>' +
      '<img class="paint-big" alt="">' +
      '<div class="paint-cap"><div aria-live="polite"><b></b><span></span></div>' +
      '<button type="button" class="vbtn" data-go="-1" aria-label="Previous livery">' + svg('<path d="m15 6-6 6 6 6"/>') + '</button>' +
      '<button type="button" class="vbtn" data-go="1" aria-label="Next livery">' + svg('<path d="m9 6 6 6-6 6"/>') + '</button></div>' +
      '<div class="paint-row" role="group" aria-label="Liveries"></div>';
    doc.body.appendChild(pv);
    var pBig = $('.paint-big', pv), pRow = $('.paint-row', pv), pAt = 0, pList = [], pFrom = null;
    var wear = function (i) {
      pAt = (i + pList.length) % pList.length;
      var li = pList[pAt], im = $('img', li);
      pBig.src = im.getAttribute('src');
      pBig.alt = im.alt;
      $('.paint-cap b', pv).textContent = $('b', li).textContent;
      $('.paint-cap span', pv).textContent = $('span', li).textContent;
      $$('.paint-pick', pRow).forEach(function (b, k) { b.setAttribute('aria-pressed', k === pAt ? 'true' : 'false'); });
    };
    paints.forEach(function (d) {
      var card = d.closest('.plane'), sum = $('summary', d);
      sum.setAttribute('role', 'button');
      sum.setAttribute('aria-haspopup', 'dialog');
      sum.addEventListener('click', function (e) {
        e.preventDefault();
        pFrom = sum;
        pList = $$('li', d);
        $('#paint-title').textContent = $('.name', card).textContent;
        pRow.textContent = '';
        pList.forEach(function (li, i) {
          var b = doc.createElement('button');
          b.type = 'button';
          b.className = 'paint-pick';
          var t = doc.createElement('img');
          t.src = $('img', li).getAttribute('src');
          t.alt = '';
          b.appendChild(t);
          b.appendChild(doc.createTextNode($('b', li).textContent));
          b.addEventListener('click', function () { wear(i); });
          pRow.appendChild(b);
        });
        wear(0);
        pv.showModal();
        pv.scrollTop = 0;
      });
    });
    pv.addEventListener('click', function (e) {
      var go = e.target.closest('[data-go]');
      if (go) { wear(pAt + (+go.getAttribute('data-go'))); return; }
      if (e.target.closest('[data-close]') || e.target === pv) pv.close();
    });
    pv.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowRight') { e.preventDefault(); wear(pAt + 1); }
      if (e.key === 'ArrowLeft') { e.preventDefault(); wear(pAt - 1); }
    });
    pv.addEventListener('close', function () { if (pFrom) pFrom.focus(); });
  }

  // ---- Aircraft page filters ---------------------------------------------
  var filters = $('.filters');
  if (filters) {
    var planes = $$('.group .plane');
    var groups = $$('.group');
    var status = $('#filter-status');
    filters.hidden = false;
    var match = function (plane, f) {
      if (f === 'all') return true;
      if (f === 'cockpit') return plane.hasAttribute('data-cockpit');
      return plane.closest('.group').getAttribute('data-group') === f;
    };
    $$('.chip', filters).forEach(function (chip) {
      var f = chip.getAttribute('data-filter');
      var n = planes.filter(function (p) { return match(p, f); }).length;
      var span = doc.createElement('span');
      span.className = 'n';
      span.textContent = n;
      chip.appendChild(span);
      chip.addEventListener('click', function () {
        $$('.chip', filters).forEach(function (c) { c.setAttribute('aria-pressed', c === chip ? 'true' : 'false'); });
        var shown = 0;
        planes.forEach(function (p) {
          var ok = match(p, f);
          p.classList.toggle('out', !ok);
          p.classList.remove('pop');
          if (ok) {
            p.style.setProperty('--d', Math.min(shown, 12) * 0.03 + 's');
            void p.offsetWidth;
            p.classList.add('pop');
            shown++;
          }
        });
        groups.forEach(function (g) {
          var n = $$('.plane', g).filter(function (p) { return !p.classList.contains('out'); }).length;
          g.classList.toggle('out', n === 0);
          var c = $('.count', g);
          if (c) c.textContent = n;
        });
        if (status) status.textContent = 'Showing ' + shown + ' of ' + planes.length + ' aircraft.';
      });
    });
  }

  // ---- 404: a random aeroplane flies past -------------------------------
  var fly = $('.flyby img');
  if (fly) {
    var ids = 'a10 a320 a350 b1 concorde f16 f18 f22 f35 f35b j10 j20 j35 pa28 sr71 su25 su35 su57 tu160 tu22'.split(' ');
    fly.src = 'img/aircraft/' + ids[Math.floor(Math.random() * ids.length)] + '.webp';
  }

  // ---- Home: the news strip shows the newest post on news.html ----------
  // Posting means editing news.html only; this keeps the strip in step.
  // If the fetch fails (opened from disk, offline) the strip keeps its text.
  var bar = $('#newsbar');
  if (bar && window.fetch && window.DOMParser) {
    fetch('news.html', { cache: 'no-cache' }).then(function (r) {
      return r.ok ? r.text() : Promise.reject(r.status);
    }).then(function (html) {
      var post = $('article.post', new DOMParser().parseFromString(html, 'text/html'));
      var time = post && $('time', post), title = post && $('h2', post);
      if (!time || !title) return;
      var d = new Date(time.getAttribute('datetime') + 'T12:00:00');
      $('.nb-date', bar).textContent = isNaN(d) ? time.textContent
        : d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
      $('.nb-title', bar).textContent = title.textContent;
      if (post.id) bar.href = 'news.html#' + post.id;
    }).catch(function () {});
  }
})();
