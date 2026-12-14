/* EL Landscape Build — small progressive enhancements. Everything works without JS. */
(function () {
  document.documentElement.classList.remove('no-js');

  /* Mobile menu */
  var btn = document.querySelector('.menu-btn');
  if (btn) {
    btn.addEventListener('click', function () {
      var open = document.body.classList.toggle('menu-open');
      btn.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
    document.querySelectorAll('.nav a').forEach(function (a) {
      a.addEventListener('click', function () { document.body.classList.remove('menu-open'); btn.setAttribute('aria-expanded', 'false'); });
    });
  }

  /* Reveal on scroll */
  var rv = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
    }, { rootMargin: '0px 0px -8% 0px' });
    rv.forEach(function (el) { io.observe(el); });
  } else { rv.forEach(function (el) { el.classList.add('in'); }); }

  /* Services: highlight index entry for the section in view */
  var idx = document.querySelectorAll('.svc-index a');
  if (idx.length && 'IntersectionObserver' in window) {
    var map = {};
    idx.forEach(function (a) { map[a.getAttribute('href').slice(1)] = a; });
    var so = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (e.isIntersecting) { idx.forEach(function (a) { a.classList.remove('active'); }); var a = map[e.target.id]; if (a) a.classList.add('active'); }
      });
    }, { rootMargin: '-40% 0px -55% 0px' });
    document.querySelectorAll('.svc').forEach(function (s) { so.observe(s); });
  }

  /* Filter chips (Our Work gallery + Reviews) */
  document.querySelectorAll('[data-filter-group]').forEach(function (group) {
    var target = document.querySelector(group.getAttribute('data-filter-group'));
    if (!target) return;
    var items = target.querySelectorAll('[data-cat]');
    group.querySelectorAll('button').forEach(function (b) {
      var f = b.getAttribute('data-f');
      var n = f === 'all' ? items.length : target.querySelectorAll('[data-cat~="' + f + '"]').length;
      var c = b.querySelector('.c'); if (c) c.textContent = n;
      b.addEventListener('click', function () {
        group.querySelectorAll('button').forEach(function (x) { x.setAttribute('aria-pressed', 'false'); });
        b.setAttribute('aria-pressed', 'true');
        items.forEach(function (it) {
          var show = f === 'all' || (' ' + it.getAttribute('data-cat') + ' ').indexOf(' ' + f + ' ') > -1;
          it.hidden = !show;
        });
      });
    });
  });

  /* Lightbox */
  var lb = document.querySelector('.lightbox');
  if (lb) {
    var img = lb.querySelector('img'), cap = lb.querySelector('.lb-cap'), list = [], cur = 0, last = null;
    function visible() { return Array.prototype.filter.call(document.querySelectorAll('[data-lb]'), function (el) { return !el.closest('[hidden]'); }); }
    function show(i) {
      cur = (i + list.length) % list.length;
      var el = list[cur];
      img.src = el.getAttribute('data-lb');
      img.alt = el.querySelector('img') ? el.querySelector('img').alt : '';
      cap.textContent = el.getAttribute('data-cap') || '';
    }
    function open(el) { last = el; list = visible(); show(list.indexOf(el)); lb.classList.add('open'); document.body.style.overflow = 'hidden'; lb.querySelector('.lb-close').focus(); }
    function close() { lb.classList.remove('open'); document.body.style.overflow = ''; img.removeAttribute('src'); if (last) last.focus(); }
    document.addEventListener('click', function (e) {
      var t = e.target.closest('[data-lb]');
      if (t) { e.preventDefault(); open(t); }
    });
    lb.querySelector('.lb-close').addEventListener('click', close);
    lb.querySelector('.lb-prev').addEventListener('click', function () { show(cur - 1); });
    lb.querySelector('.lb-next').addEventListener('click', function () { show(cur + 1); });
    lb.addEventListener('click', function (e) { if (e.target === lb) close(); });
    document.addEventListener('keydown', function (e) {
      if (!lb.classList.contains('open')) return;
      if (e.key === 'Escape') close();
      if (e.key === 'ArrowLeft') show(cur - 1);
      if (e.key === 'ArrowRight') show(cur + 1);
    });
  }

  /* Quote form: photo picker label + submission */
  var MAX_PHOTOS = 3, picked = [];
  var drop = document.querySelector('.drop');
  var txt = drop ? drop.querySelector('.drop-txt') : null;
  function showPicked() {
    var n = picked.length;
    drop.classList.toggle('has', n > 0);
    txt.textContent = n ? n + (n === 1 ? ' photo selected' : ' photos selected') : txt.getAttribute('data-default');
  }
  if (drop) {
    var fi = drop.querySelector('#photo-picker');
    fi.addEventListener('change', function () {
      var files = Array.prototype.slice.call(fi.files);
      picked = files.slice(0, MAX_PHOTOS);
      showPicked();
      if (files.length > MAX_PHOTOS) txt.textContent += ' (only the first ' + MAX_PHOTOS + ' will be sent)';
    });
  }

  /* Resize a photo in the browser so the enquiry stays well under Netlify's upload limit */
  function shrink(file) {
    return new Promise(function (resolve) {
      var url = URL.createObjectURL(file), img = new Image();
      var keepOriginal = function () { URL.revokeObjectURL(url); resolve(file.size < 4e6 ? { blob: file, name: file.name } : null); };
      img.onload = function () {
        var max = 1600, s = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight));
        var c = document.createElement('canvas');
        c.width = Math.round(img.naturalWidth * s); c.height = Math.round(img.naturalHeight * s);
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
        if (!c.toBlob) return keepOriginal();
        c.toBlob(function (b) {
          URL.revokeObjectURL(url);
          resolve(b ? { blob: b, name: (file.name || 'photo').replace(/\.[^.]+$/, '') + '.jpg' } : null);
        }, 'image/jpeg', 0.82);
      };
      img.onerror = keepOriginal;
      img.src = url;
    });
  }

  var form = document.querySelector('#quote-form');
  if (form && window.fetch && window.FormData && window.Promise) {
    var msg = form.querySelector('.form-msg');
    var btn = form.querySelector('button[type="submit"]');
    var btnHTML = btn.innerHTML;
    function say(html, ok) {
      msg.innerHTML = html;
      msg.style.color = ok ? 'var(--accent)' : '#a3361f';
      msg.classList.add('show');
    }
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var checked = form.querySelectorAll('input[name="work_option"]:checked');
      if (!checked.length) {
        say('Please choose at least one type of work.');
        form.querySelector('input[name="work_option"]').focus();
        return;
      }
      form.querySelector('input[name="type_of_work"]').value =
        Array.prototype.map.call(checked, function (c) { return c.value; }).join(', ');

      btn.disabled = true;
      btn.textContent = picked.length ? 'Preparing photos…' : 'Sending…';
      msg.classList.remove('show');

      var fd = new FormData(form);
      ['photo1', 'photo2', 'photo3'].forEach(function (n) { fd.delete(n); });

      Promise.all(picked.map(shrink)).then(function (photos) {
        photos.filter(Boolean).forEach(function (p, i) { fd.append('photo' + (i + 1), p.blob, p.name); });
        btn.textContent = 'Sending…';
        return fetch('/', { method: 'POST', body: fd });
      }).then(function (r) {
        if (!r.ok) throw new Error('HTTP ' + r.status);
        form.reset();
        picked = [];
        if (drop) showPicked();
        say('<strong>Thank you, your enquiry has been sent.</strong> We’ll be in touch about your free estimate.', true);
      }).catch(function () {
        say('Sorry, your enquiry couldn’t be sent. Please try again, or contact us through our <a href="https://www.checkatrade.com/trades/ellandscapebuild" target="_blank" rel="noopener">Checkatrade profile</a>.');
      }).then(function () {
        btn.disabled = false;
        btn.innerHTML = btnHTML;
      });
    });
  }

  /* Year */
  document.querySelectorAll('[data-year]').forEach(function (el) { el.textContent = new Date().getFullYear(); });
})();
