// Email links are put together here, in the browser, so bots that harvest addresses from page source find none.
// Search engines and AI crawlers still read the whole page.
document.querySelectorAll('[data-mail]').forEach(function (el) {
  var p = el.getAttribute('data-mail').split('|'), addr = p[0] + '@' + p[1];
  el.href = 'mailto:' + addr + (p[2] ? '?subject=' + encodeURIComponent(p[2]) : '');
  if (el.hasAttribute('data-mail-label')) el.textContent = el.getAttribute('data-mail-label').replace('{email}', addr);
});

// App card animations. They run only while a card is on screen, and never for people who asked their device for less motion.
(function () {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window)) return;
  document.documentElement.classList.add('anim');

  var runners = {
    'j-mount': mountRunner(document.querySelector('#j-mount .panel')),
    'j-social': stepRunner(document.querySelector('#j-social .shot'), [2000, 3500, 3500, 3500, 2500]),
    'j-slime': videoRunner(document.querySelector('#j-slime video'), document.querySelector('#j-slime .vbtn'))
  };
  // A card runs while it is on screen and the tab is visible.
  var cards = document.querySelectorAll('.app'), seen = {};
  function apply(card) {
    var on = !!seen[card.id] && !document.hidden;
    card.classList.toggle('in', on);
    if (runners[card.id]) runners[card.id](on);
  }
  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) { seen[e.target.id] = e.isIntersecting; apply(e.target); });
  }, { threshold: 0.3 });
  cards.forEach(function (a) { io.observe(a); });
  document.addEventListener('visibilitychange', function () { cards.forEach(apply); });

  // Plays while on screen unless the visitor paused it with the button.
  function videoRunner(v, btn) {
    var onscreen = false;
    function sync() {
      if (onscreen && btn.getAttribute('aria-pressed') !== 'true') v.play().catch(function () {}); else v.pause();
    }
    btn.hidden = false;
    btn.addEventListener('click', function () {
      var paused = btn.getAttribute('aria-pressed') !== 'true';
      btn.setAttribute('aria-pressed', paused);
      btn.setAttribute('aria-label', paused ? 'Play J-SLIME video' : 'Pause J-SLIME video');
      sync();
    });
    return function (on) { onscreen = on; sync(); };
  }

  // Shows step 0, 1, 2 ... in data-step; CSS decides what each step looks like.
  function stepRunner(el, times) {
    var step = 0, timer;
    function next() { step = (step + 1) % times.length; el.dataset.step = step; timer = setTimeout(next, times[step]); }
    return function (on) { clearTimeout(timer); if (on) timer = setTimeout(next, times[step]); };
  }

  // J-MOUNT panel: photos move, a drive is switched on, its files come down, then it is switched off again.
  function mountRunner(p) {
    var rows = p.querySelectorAll('li'), drive = rows[2], bar = p.querySelector('.pg span'),
        status = p.querySelector('.mv span'), lines = p.querySelectorAll('.fl'),
        job = null, wait = 0, phase = 0, cached = 0, timer;
    var photos = ['DSC04212.ARW', 'DSC04211.ARW', 'DSC04213.ARW', 'DSC04214.ARW', 'DSC04215.ARW', 'DSC04216.ARW', 'DSC04217.ARW'];
    var wedding = ['Ceremony_014.jpg', 'Ceremony_015.jpg', 'First_dance_02.jpg', 'First_dance_03.jpg'];
    var phases = [
      function () { start(photos, true, [35, 62]); },
      function () { setDrive(true); wait = 15; },
      function () { start(wedding, false, [0, 0], function () { cached += 0.2; label(cached.toFixed(1) + ' GB cached'); }); },
      function () { wait = 20; setDrive(false); }
    ];

    function label(text) {
      var small = drive.querySelector('small');
      if (!small) drive.firstChild.appendChild(small = document.createElement('small'));
      small.textContent = text;
    }
    function setDrive(on) {
      drive.classList.toggle('on', on);
      cached = 0;
      if (on) label('Connecting\u2026'); else drive.querySelector('small').remove();
    }
    function start(names, mixed, first, onFile) {
      job = { queue: names.slice(), total: names.length, done: 0, mixed: mixed, onFile: onFile, slots: [] };
      first.forEach(function (pct, i) { job.slots.push(take(i, pct, '')); });
    }
    function take(i, pct, last) {
      var name = job.queue.shift();
      return name ? { name: name, up: job.mixed && i === 1, pct: pct, speed: 1.6 + Math.random() }
                  : { name: last, done: true };
    }
    function tick() {
      if (wait) { wait--; return; }
      if (!job) { phases[phase](); phase = (phase + 1) % phases.length; return; }
      var moved = job.done * 100, left = job.queue.length * 100;
      job.slots.forEach(function (s, i) {
        if (s.done) return;
        s.pct = Math.min(100, s.pct + s.speed);
        if (s.pct === 100) { job.done++; if (job.onFile) job.onFile(); s = job.slots[i] = take(i, 0, s.name); }
        if (!s.done) { moved += s.pct; left += 100 - s.pct; }
      });
      job.slots.forEach(function (s, i) {
        lines[i].querySelector('b').textContent = s.done ? '\u2713' : s.up ? '\u2191' : '\u2193';
        lines[i].querySelector('span').lastChild.nodeValue = s.name;
        lines[i].querySelector('em').textContent = s.done ? 'Done' : Math.floor(s.pct) + '%';
      });
      var n = job.total - job.done;
      bar.style.transform = 'scaleX(' + moved / job.total / 100 + ')';
      status.textContent = n ? 'Moving ' + n + (n > 1 ? ' files' : ' file') + ' \u00b7 ' + Math.ceil(left / 36) + ' s left' : 'All files up to date';
      if (!n) { job = null; wait = 25; }
    }
    return function (on) { clearInterval(timer); if (on) timer = setInterval(tick, 100); };
  }
})();
