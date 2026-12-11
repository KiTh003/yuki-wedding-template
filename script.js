/* ==========================================================
   Madushika & Dulan – Wedding Invitation
   ========================================================== */
(() => {
  'use strict';

  // ---------- Configuration ----------
  const WEDDING_DATE = new Date('2027-06-20T09:30:00+05:30'); // Edit to your date
  // Paste your Google Apps Script Web App URL here (see README steps in chat).
  const RSVP_ENDPOINT = 'https://script.google.com/macros/s/AKfycbyn7pZadxb7A6SGnkL8CCJ6Ut_FTElG4t1Y_iOEjiSWfwXGx59awTW37UV721Wd8vn_-Q/exec';
  const $ = (id) => document.getElementById(id);

  // ---------- Guest name from URL (?prefix=Mr.&name=John%20Doe) ----------
  const params = new URLSearchParams(window.location.search);
  const prefix = (params.get('prefix') || '').trim();
  const name = (params.get('name') || '').trim();
  $('guestName').textContent = name ? `${prefix} ${name}`.trim() : 'Our Lovely Guest'; // textContent prevents XSS

  // ---------- Loader + AOS ----------
  window.addEventListener('load', () => {
    setTimeout(() => $('loader').classList.add('done'), 700);
    if (window.AOS) AOS.init({ duration: 900, once: true, offset: 70 });
  });

  // ---------- Music ----------
  const bgm = $('bgm'), musicBtn = $('musicBtn');
  const setMusic = (on) => {
    musicBtn.classList.toggle('playing', on);
    musicBtn.innerHTML = `<i class="fa-solid ${on ? 'fa-music' : 'fa-volume-xmark'}"></i>`;
  };
  const playMusic = () => bgm.play().then(() => setMusic(true)).catch(() => setMusic(false));
  musicBtn.addEventListener('click', () => (bgm.paused ? playMusic() : (bgm.pause(), setMusic(false))));

  // ---------- Open invitation (envelope animation) ----------
  $('openBtn').addEventListener('click', () => {
    const w = $('welcome');
    if (w.classList.contains('opening')) return;
    w.classList.add('opening');   // flap opens, card slides out
    playMusic();                  // allowed: triggered by a user gesture
    setTimeout(() => {
      w.classList.add('open');    // fade into the site
      document.body.classList.remove('locked');
      window.scrollTo(0, 0);
      if (window.AOS) setTimeout(AOS.refresh, 1200);
    }, 3400);
  });

  // ---------- Scroll progress + back to top ----------
  const progress = $('progress'), toTop = $('toTop');
  const onScroll = () => {
    const max = document.documentElement.scrollHeight - window.innerHeight;
    progress.style.width = `${max > 0 ? (window.scrollY / max) * 100 : 0}%`;
    toTop.classList.toggle('show', window.scrollY > 600);
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  toTop.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));

  // ---------- Countdown ----------
  const pad = (n) => String(n).padStart(2, '0');
  const tick = () => {
    const diff = Math.max(0, WEDDING_DATE - Date.now());
    $('cd-days').textContent = pad(Math.floor(diff / 864e5));
    $('cd-hours').textContent = pad(Math.floor(diff / 36e5) % 24);
    $('cd-mins').textContent = pad(Math.floor(diff / 6e4) % 60);
    $('cd-secs').textContent = pad(Math.floor(diff / 1e3) % 60);
  };
  tick();
  setInterval(tick, 1000);

  // ---------- Floating particles & petals ----------
  const layer = $('particles');
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
    for (let i = 0; i < 22; i++) {
      const p = document.createElement('span');
      p.className = 'particle';
      const s = 4 + Math.random() * 8;
      Object.assign(p.style, {
        width: `${s}px`, height: `${s}px`, left: `${Math.random() * 100}%`,
        animationDuration: `${9 + Math.random() * 10}s`, animationDelay: `${-Math.random() * 15}s`
      });
      layer.appendChild(p);
    }
    for (let i = 0; i < 8; i++) {
      const f = document.createElement('span');
      f.className = 'petal';
      f.textContent = '❀';
      Object.assign(f.style, {
        left: `${Math.random() * 100}%`, fontSize: `${14 + Math.random() * 14}px`,
        animationDuration: `${14 + Math.random() * 12}s`, animationDelay: `${-Math.random() * 20}s`
      });
      layer.appendChild(f);
    }
  }

  // ---------- Lightbox ----------
  const shots = [...document.querySelectorAll('.shot img')];
  const lb = $('lightbox'), lbImg = $('lbImg');
  let index = 0;
  const show = (i) => {
    index = (i + shots.length) % shots.length;
    lbImg.src = shots[index].src;
    lbImg.alt = shots[index].alt;
  };
  const closeLb = () => { lb.hidden = true; document.body.classList.remove('locked'); };
  shots.forEach((img, i) => img.parentElement.addEventListener('click', () => {
    show(i); lb.hidden = false; document.body.classList.add('locked'); $('lbClose').focus();
  }));
  $('lbClose').addEventListener('click', closeLb);
  $('lbPrev').addEventListener('click', () => show(index - 1));
  $('lbNext').addEventListener('click', () => show(index + 1));
  lb.addEventListener('click', (e) => { if (e.target === lb) closeLb(); });
  document.addEventListener('keydown', (e) => {
    if (lb.hidden) return;
    if (e.key === 'Escape') closeLb();
    if (e.key === 'ArrowLeft') show(index - 1);
    if (e.key === 'ArrowRight') show(index + 1);
  });

  // ---------- RSVP validation ----------
  const form = $('rsvpForm');
  const rules = [
    ['rName', (v) => v.trim().length >= 2, 'Please enter your full name.'],
    ['rPhone', (v) => /^[0-9+\s-]{9,15}$/.test(v.trim()), 'Enter a valid phone number (9–15 digits).'],
    ['rAttend', (v) => v !== '', 'Please tell us if you can attend.']
  ];
  const check = ([id, test, msg]) => {
    const el = $(id), ok = test(el.value);
    el.classList.toggle('invalid', !ok);
    el.parentElement.querySelector('.err').textContent = ok ? '' : msg;
    return ok;
  };
  rules.forEach((r) => $(r[0]).addEventListener('input', () => check(r)));
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!rules.map(check).every(Boolean)) return;
    const btn = form.querySelector('button[type="submit"]');
    const ok = $('rsvpOk');
    const data = new URLSearchParams({
      name: $('rName').value.trim(),
      phone: $('rPhone').value.trim(),
      attendance: $('rAttend').value,
      message: $('rMsg').value.trim(),
      invitedAs: `${prefix} ${name}`.trim() // name from the invitation link
    });
    btn.disabled = true;
    try {
      if (!RSVP_ENDPOINT) throw new Error('RSVP_ENDPOINT is not set in script.js');
      await fetch(RSVP_ENDPOINT, { method: 'POST', mode: 'no-cors', body: data });
      form.reset();
      ok.textContent = 'Thank you! Your response has been recorded.';
      ok.style.color = '';
    } catch (err) {
      console.error(err);
      ok.textContent = 'Sorry, we could not send your RSVP. Please try again or call us.';
      ok.style.color = '#b3402f';
    }
    ok.hidden = false;
    btn.disabled = false;
  });

  // ---------- Gallery arrows ----------
  const gal = $('gallery-grid');
  const slide = (dir) => gal.scrollBy({ left: dir * Math.min(340, gal.clientWidth * 0.8), behavior: 'smooth' });
  $('gPrev').addEventListener('click', () => slide(-1));
  $('gNext').addEventListener('click', () => slide(1));

  // ---------- Reveal card ----------
  $('revealBtn').addEventListener('click', () => {
    const card = $('revealCard'), r = card.getBoundingClientRect();
    card.classList.add('revealed');
    for (let i = 0; i < 28; i++) {
      const h = document.createElement('span');
      h.className = 'burst';
      h.textContent = i % 2 ? '❤' : '✦';
      h.style.left = `${r.left + r.width / 2}px`;
      h.style.top = `${r.top + r.height / 2}px`;
      h.style.setProperty('--x', `${Math.random() * 440 - 220}px`);
      h.style.setProperty('--y', `${Math.random() * 440 - 260}px`);
      h.style.setProperty('--r', `${Math.random() * 360}deg`);
      document.body.appendChild(h);
      setTimeout(() => h.remove(), 1700);
    }
  });
})();