(function () {
  'use strict';

  var story = window.STORY || [];
  var $ = function (id) { return document.getElementById(id); };
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduce) document.documentElement.classList.add('reduce');

  function store(k, v) {
    try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) { return null; }
  }

  /* ---------- toast ---------- */
  var toastTimer;
  function toast(msg) {
    var t = $('toast');
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.classList.remove('show'); }, 2600);
  }

  /* ---------- sky: stars + rising lamps ---------- */
  (function sky() {
    var c = $('sky'), ctx = c.getContext('2d');
    var w, h, dpr, stars = [], lamps = [];
    function resize() {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = c.width = innerWidth * dpr; h = c.height = innerHeight * dpr;
      stars = []; lamps = [];
      var n = Math.round(innerWidth * innerHeight / 9000);
      for (var i = 0; i < n; i++) stars.push({ x: Math.random() * w, y: Math.random() * h, r: (Math.random() * 1.2 + .3) * dpr, p: Math.random() * 6.28, s: Math.random() * .02 + .005 });
      var m = innerWidth < 700 ? 7 : 13;
      for (var j = 0; j < m; j++) lamps.push(newLamp(true));
    }
    function newLamp(init) {
      return { x: Math.random() * w, y: init ? Math.random() * h : h + 40 * dpr, s: (Math.random() * .25 + .12) * dpr, z: (Math.random() * 7 + 5) * dpr, p: Math.random() * 6.28 };
    }
    function draw(t) {
      ctx.clearRect(0, 0, w, h);
      var i, s, l;
      for (i = 0; i < stars.length; i++) {
        s = stars[i];
        ctx.globalAlpha = .35 + .65 * Math.abs(Math.sin(s.p + t * s.s * .06));
        ctx.fillStyle = '#fff4d6';
        ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, 6.283); ctx.fill();
      }
      ctx.globalAlpha = 1;
      for (i = 0; i < lamps.length; i++) {
        l = lamps[i];
        l.y -= l.s; l.x += Math.sin(t * .0005 + l.p) * .25 * dpr;
        if (l.y < -60 * dpr) lamps[i] = newLamp(false);
        var g = ctx.createRadialGradient(l.x, l.y, 0, l.x, l.y, l.z * 4);
        g.addColorStop(0, 'rgba(255,214,120,.85)');
        g.addColorStop(.25, 'rgba(255,140,40,.35)');
        g.addColorStop(1, 'rgba(255,100,20,0)');
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.arc(l.x, l.y, l.z * 4, 0, 6.283); ctx.fill();
        ctx.fillStyle = 'rgba(255,236,170,.95)';
        ctx.beginPath(); ctx.ellipse(l.x, l.y, l.z * .45, l.z * .65, 0, 0, 6.283); ctx.fill();
      }
    }
    resize();
    addEventListener('resize', resize);
    if (reduce) { draw(0); return; }
    (function loop(t) { draw(t); requestAnimationFrame(loop); })(0);
  })();

  /* ---------- music ---------- */
  var audio = new Audio();
  audio.src = 'assets/audio/bg-music.mp3';
  audio.loop = true;
  audio.volume = .55;
  audio.preload = 'none';
  var musicBtn = $('music');
  function setMusicUI(on) { musicBtn.setAttribute('aria-pressed', on ? 'true' : 'false'); }
  function playMusic() {
    var p = audio.play();
    if (p && p.then) p.then(function () { setMusicUI(true); store('music', 'on'); }, function () { setMusicUI(false); });
    else setMusicUI(true);
  }
  musicBtn.addEventListener('click', function () {
    if (audio.paused) playMusic(); else { audio.pause(); setMusicUI(false); store('music', 'off'); }
  });

  /* ---------- gate ---------- */
  var gate = $('gate');
  function enterSite(withMusic) {
    gate.classList.add('open');
    document.body.classList.remove('locked');
    if (withMusic && store('music') !== 'off') playMusic();
    setTimeout(function () { gate.style.display = 'none'; }, reduce ? 50 : 2200);
  }
  $('openGate').addEventListener('click', function () { enterSite(true); });

  /* ---------- lantern string ---------- */
  var string = $('string');
  story.forEach(function (ch, i) {
    var li = document.createElement('li');
    li.innerHTML =
      '<button class="lantern" type="button" style="--i:' + i + '" data-open-chapter="' + ch.n + '">' +
      '<span class="lantern-disc"><span class="lantern-no" aria-hidden="true">' + ch.n + '</span>' +
      '<img src="' + ch.img + '" alt="" width="500" height="499" loading="lazy" draggable="false"></span>' +
      '<span class="lantern-title">' + ch.title + '</span></button>';
    string.appendChild(li);
  });

  /* ---------- reader ---------- */
  var reader = $('reader'), cur = 1, autoOn = false, autoTimer = null, progTimer = null;
  var dots = $('rDots');
  story.forEach(function (ch) {
    var b = document.createElement('button');
    b.type = 'button';
    b.setAttribute('aria-label', 'පරිච්ඡේදය ' + ch.n + ': ' + ch.title);
    b.addEventListener('click', function () { show(ch.n); });
    dots.appendChild(b);
  });

  function readTime(ch) {
    var chars = ch.lines.join('').length;
    return 7000 + chars * 45 + ch.lines.length * 500;
  }

  function show(n, noHash) {
    if (n < 1 || n > story.length) return;
    cur = n;
    var ch = story[n - 1];
    $('rImg').src = ch.img;
    $('rImg').alt = ch.title;
    $('rTitle').textContent = ch.title;
    var box = $('rText');
    box.innerHTML = '';
    ch.lines.forEach(function (line, k) {
      var p = document.createElement('p');
      p.style.setProperty('--k', k);
      p.textContent = line;
      box.appendChild(p);
    });
    $('rPrev').disabled = n === 1;
    $('rNext').disabled = n === story.length;
    Array.prototype.forEach.call(dots.children, function (d, i) {
      d.setAttribute('aria-current', i === n - 1 ? 'true' : 'false');
    });
    reader.querySelector('.r-body').scrollTop = 0;
    if (!noHash) history.replaceState(null, '', '#c' + n);
    scheduleAuto();
  }

  function scheduleAuto() {
    clearTimeout(autoTimer); clearInterval(progTimer);
    var bar = $('rProgress');
    bar.style.width = '0';
    if (!autoOn) return;
    var ch = story[cur - 1], dur = readTime(ch), t0 = Date.now();
    progTimer = setInterval(function () {
      bar.style.width = Math.min(100, (Date.now() - t0) / dur * 100) + '%';
    }, 120);
    autoTimer = setTimeout(function () {
      if (cur < story.length) show(cur + 1);
      else { autoOn = false; $('autoBtn').setAttribute('aria-pressed', 'false'); scheduleAuto(); toast('කතාව අවසානයි'); }
    }, dur);
  }

  function openChapter(n) {
    show(n);
    if (!reader.open) reader.showModal();
  }
  document.addEventListener('click', function (e) {
    var t = e.target.closest('[data-open-chapter]');
    if (t) openChapter(parseInt(t.getAttribute('data-open-chapter'), 10));
  });
  $('rPrev').addEventListener('click', function () { show(cur - 1); });
  $('rNext').addEventListener('click', function () { show(cur + 1); });
  $('rClose').addEventListener('click', function () { reader.close(); });
  reader.addEventListener('close', function () {
    autoOn = false; $('autoBtn').setAttribute('aria-pressed', 'false'); scheduleAuto();
    history.replaceState(null, '', location.pathname + location.search);
  });
  reader.addEventListener('click', function (e) { if (e.target === reader) reader.close(); });
  $('autoBtn').addEventListener('click', function () {
    autoOn = !autoOn;
    this.setAttribute('aria-pressed', autoOn ? 'true' : 'false');
    scheduleAuto();
  });
  reader.addEventListener('keydown', function (e) {
    if (e.key === 'ArrowRight') show(cur + 1);
    if (e.key === 'ArrowLeft') show(cur - 1);
  });
  // swipe
  (function () {
    var x0 = null;
    reader.addEventListener('touchstart', function (e) { x0 = e.touches[0].clientX; }, { passive: true });
    reader.addEventListener('touchend', function (e) {
      if (x0 === null) return;
      var dx = e.changedTouches[0].clientX - x0; x0 = null;
      if (Math.abs(dx) > 70) show(cur + (dx < 0 ? 1 : -1));
    }, { passive: true });
  })();

  // font size
  var size = parseFloat(store('size')) || 1.22;
  function applySize() { document.documentElement.style.setProperty('--read-size', size + 'rem'); store('size', String(size)); }
  applySize();
  $('fontUp').addEventListener('click', function () { size = Math.min(2, size + .12); applySize(); });
  $('fontDown').addEventListener('click', function () { size = Math.max(.95, size - .12); applySize(); });

  /* ---------- full story ---------- */
  var full = $('full');
  (function () {
    var s = $('fullScroll'), html = '<h2 id="fullTitle">ස්වර්ණ මයුර ජාතකය</h2>';
    story.forEach(function (ch) {
      html += '<section><img src="' + ch.img + '" alt="" width="150" height="150" loading="lazy"><h3>' + ch.title + '</h3>';
      ch.lines.forEach(function (l) { html += '<p></p>'; });
      html += '</section>';
    });
    s.innerHTML = html;
    var secs = s.querySelectorAll('section');
    story.forEach(function (ch, i) {
      var ps = secs[i].querySelectorAll('p');
      ch.lines.forEach(function (l, k) { ps[k].textContent = l; });
    });
  })();
  $('openFull').addEventListener('click', function () { full.showModal(); });
  $('fClose').addEventListener('click', function () { full.close(); });
  full.addEventListener('click', function (e) { if (e.target === full) full.close(); });

  /* ---------- share ---------- */
  var base = location.origin + location.pathname.replace(/[^\/]*$/, '');
  var shareText = 'ස්වර්ණ මයුර ජාතක කතා වස්තුව රැගත් Digital තොරණ';
  $('shareWa').href = 'https://api.whatsapp.com/send?text=' + encodeURIComponent(shareText + '\n\n' + base);
  $('shareCopy').addEventListener('click', function () {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(base).then(function () { toast('Link එක copy කළා'); }, function () { toast(base); });
    } else toast(base);
  });

  /* ---------- precept reminder on right click (images) ---------- */
  document.addEventListener('contextmenu', function (e) {
    if (e.target.tagName === 'IMG') {
      e.preventDefault();
      toast('අදින්නාදාන වේරමණී සික්ඛාපදන් සමාදියාමි!');
    }
  });

  /* ---------- deep links (also used by the old thorana pages) ---------- */
  function route() {
    var m = /^#c(\d+)$/.exec(location.hash);
    if (m) { enterSite(false); openChapter(parseInt(m[1], 10)); }
    else if (location.hash === '#all') { enterSite(false); full.showModal(); }
    else if (location.hash === '#thorana') { enterSite(false); setTimeout(function () { $('thorana').scrollIntoView(); }, 50); }
  }
  route();
})();
