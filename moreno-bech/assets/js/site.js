(() => {
  document.documentElement.classList.add('js');

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const isMobileSheet = window.matchMedia('(max-width: 639px)');
  const nextFrame = (fn) => requestAnimationFrame(() => requestAnimationFrame(fn));

  // Wait for one transition on `el` to end, with a timeout fallback.
  const afterTransition = (el, ms, fn) => {
    let done = false;
    const finish = () => {
      if (done) return;
      done = true;
      el.removeEventListener('transitionend', onEnd);
      fn();
    };
    const onEnd = (e) => { if (e.target === el) finish(); };
    el.addEventListener('transitionend', onEnd);
    setTimeout(finish, ms + 50);
  };

  // Lets iOS Safari show :active the instant a finger lands (feedback on press).
  document.addEventListener('touchstart', () => {}, { passive: true });

  /* ---------- Year ---------- */
  document.querySelectorAll('[data-year]').forEach((el) => { el.textContent = new Date().getFullYear(); });

  /* ---------- Nav background once the page scrolls ---------- */
  const nav = document.querySelector('[data-nav]');
  const onScroll = () => nav.toggleAttribute('data-scrolled', window.scrollY > 8);
  onScroll();
  window.addEventListener('scroll', onScroll, { passive: true });

  /* ---------- Where am I: mark the current section in the nav ---------- */
  const navLinks = [...document.querySelectorAll('[data-nav-link]')];
  if ('IntersectionObserver' in window) {
    const sectionIO = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          navLinks.forEach((a) => {
            if (a.getAttribute('href') === `#${entry.target.id}`) a.setAttribute('aria-current', 'true');
            else a.removeAttribute('aria-current');
          });
        });
      },
      { rootMargin: '-45% 0px -50% 0px' }
    );
    document.querySelectorAll('main section[id]').forEach((sec) => sectionIO.observe(sec));
  }

  /* ---------- Mobile menu ---------- */
  const toggle = document.querySelector('[data-menu-toggle]');
  const menu = document.querySelector('[data-menu]');

  const setMenu = (open) => {
    toggle.setAttribute('aria-expanded', String(open));
    toggle.querySelector('.sr-only').textContent = open ? 'Cerrar menú' : 'Abrir menú';
    if (open) {
      menu.hidden = false;
      nextFrame(() => menu.setAttribute('data-open', ''));
    } else {
      menu.removeAttribute('data-open');
      afterTransition(menu, 180, () => {
        if (!menu.hasAttribute('data-open')) menu.hidden = true;
      });
    }
  };

  toggle.addEventListener('click', () => setMenu(toggle.getAttribute('aria-expanded') !== 'true'));
  menu.addEventListener('click', (e) => { if (e.target.closest('a')) setMenu(false); });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && toggle.getAttribute('aria-expanded') === 'true') {
      // Keyboard dismissals are instant.
      toggle.setAttribute('aria-expanded', 'false');
      menu.removeAttribute('data-open');
      menu.hidden = true;
      toggle.focus();
    }
  });

  /* ---------- Scroll reveal ----------
     One entrance per group; siblings get short, non-uniform offsets. */
  const reveals = [...document.querySelectorAll('.reveal')];
  const offsets = [0, 60, 110, 150, 185, 215, 240];
  const groups = new Map();
  reveals.forEach((el) => {
    const parent = el.parentElement;
    const i = groups.get(parent) ?? 0;
    groups.set(parent, i + 1);
    el.style.setProperty('--delay', `${offsets[Math.min(i, offsets.length - 1)]}ms`);
  });

  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          entry.target.setAttribute('data-in', '');
          io.unobserve(entry.target);
        });
      },
      { rootMargin: '0px 0px -10% 0px', threshold: 0.1 }
    );
    reveals.forEach((el) => io.observe(el));
  } else {
    reveals.forEach((el) => el.setAttribute('data-in', ''));
  }

  /* ---------- Team bios ---------- */
  const people = {
    moreno: {
      name: 'Cr. Roberto Gustavo Moreno',
      role: 'Socio fundador',
      photo: 'assets/staff/morenogustavo.jpg',
      email: 'gmoreno@morenobech.com.ar',
      items: [
        'Contador Público, Facultad de Ciencias Económicas, Universidad Nacional de Mar del Plata (1976).',
        'Especialista en Sindicatura Concursal, Universidad Nacional de Mar del Plata (1989).',
        'Profesor Adjunto de la cátedra “Análisis Económico y Financiero de la Empresa”, UNMdP (1976–1991).',
        'Auditoría interna en el Banco Nacional de Desarrollo, sucursal Mar del Plata (1973/1974).',
        'Profesor disertante de los cursos “Estados Contables en Moneda Constante”, CPCE Gral. Pueyrredón (1984/85).',
        'Asesor independiente de empresas industriales, comerciales y de servicios de Mar del Plata.',
        'Asesor impositivo y auditor de estados contables.',
      ],
    },
    bech: {
      name: 'Cr. Enrique Jorge Bech',
      role: 'Socio fundador',
      photo: 'assets/staff/enriquebech.jpg',
      email: 'ejbech@morenobech.com.ar',
      items: [
        'Contador Público, Facultad de Ciencias Económicas, Universidad de Buenos Aires (1980).',
        'Gerente de Administración en diferentes industrias del medio.',
        'Asesor independiente de empresas industriales, comerciales y de servicios de Mar del Plata.',
        {
          text: 'Áreas de especialización:',
          sub: [
            'Planificación administrativa y financiera.',
            'Costos industriales.',
            'Gerenciamiento de proyectos de inversión.',
            'Recursos humanos en sus aspectos organizativos, legales e impositivos.',
            'Acompañamiento en la gestión de nuevos emprendimientos.',
            'Asesoría impositiva y auditoría de estados contables.',
          ],
        },
      ],
    },
    francesch: {
      name: 'Cr. Fernando Francesch',
      role: 'Staff profesional',
      photo: 'assets/staff/fernandofrancesch.jpg',
      email: 'ffrancesch@morenobech.com.ar',
      items: [
        'Contador Público y Licenciado en Administración, Facultad de Ciencias Económicas y Sociales, Universidad Nacional de Mar del Plata (2008).',
        'Asesor independiente de empresas industriales, comerciales y de servicios de Mar del Plata.',
        'Asesor impositivo y auditor de estados contables.',
      ],
    },
    rial: {
      name: 'Cdra. Verónica Rial',
      role: 'Staff profesional',
      photo: 'assets/staff/vernicarial.jpg',
      email: 'vrial@morenobech.com.ar',
      items: [
        'Contadora Pública, Facultad de Ciencias Económicas, Universidad Siglo XXI, Mar del Plata.',
        'Asesora independiente de empresas industriales, comerciales y de servicios de Mar del Plata.',
        'Asesora impositiva y auditora de estados contables.',
      ],
    },
    mmoreno: {
      name: 'Sr. Mario Moreno',
      role: 'Staff profesional',
      photo: 'assets/staff/mariomoreno.jpg',
      email: 'mjmoreno@morenobech.com.ar',
      items: ['Perito Mercantil, especialista en liquidación de haberes e impuestos.'],
    },
    mbech: {
      name: 'Lic. María de las Mercedes Bech',
      role: 'Staff profesional',
      photo: 'assets/staff/mercedesbech.jpg',
      email: 'mercedesbech@morenobech.com.ar',
      items: [
        'Licenciada en Psicología, Mar del Plata.',
        'Asesora en recursos humanos y haberes de personal.',
      ],
    },
  };

  /* ---------- Spring (Apple-style: damping ratio + response) ----------
     Interruptible by construction: every animation starts from the live
     value and the live velocity, so re-targeting never jumps or hits a
     "brick wall". */
  const createSpring = (onUpdate) => {
    let value = 0;
    let velocity = 0; // px/s
    let raf = 0;
    let onRest = null;

    const stop = () => { cancelAnimationFrame(raf); raf = 0; };

    const to = (target, { damping = 1, response = 0.4, velocity: v } = {}, done) => {
      stop();
      if (typeof v === 'number') velocity = v;
      onRest = done || null;
      const k = Math.pow((2 * Math.PI) / response, 2); // stiffness (mass = 1)
      const c = (4 * Math.PI * damping) / response;    // damping coefficient
      let last = performance.now();
      const step = (now) => {
        // Sub-step for stability on slow frames.
        let dt = Math.min((now - last) / 1000, 0.064);
        last = now;
        while (dt > 0) {
          const h = Math.min(dt, 1 / 240);
          const force = -k * (value - target) - c * velocity;
          velocity += force * h;
          value += velocity * h;
          dt -= h;
        }
        if (Math.abs(velocity) < 2 && Math.abs(value - target) < 0.5) {
          value = target;
          velocity = 0;
          onUpdate(value);
          raf = 0;
          const cb = onRest; onRest = null;
          cb?.();
          return;
        }
        onUpdate(value);
        raf = requestAnimationFrame(step);
      };
      raf = requestAnimationFrame(step);
    };

    return {
      to,
      stop,
      set(v) { stop(); value = v; velocity = 0; onUpdate(v); },
      get value() { return value; },
      get running() { return raf !== 0; },
    };
  };

  // Where a flick would come to rest (Apple's projection, scroll-like decay).
  const project = (v, rate = 0.998) => ((v / 1000) * rate) / (1 - rate);

  // Progressive resistance past a boundary instead of a hard stop.
  const rubberband = (overshoot, dimension, constant = 0.55) =>
    (overshoot * dimension * constant) / (dimension + constant * Math.abs(overshoot));

  /* ---------- Team bio sheet ---------- */
  const sheet = document.querySelector('[data-sheet]');
  const panel = sheet.querySelector('[data-sheet-panel]');
  let lastTrigger = null;
  let closing = false;

  const useSpringSheet = () => isMobileSheet.matches && !reduceMotion.matches;
  const panelSpring = createSpring((y) => { panel.style.transform = `translateY(${y}px)`; });
  const sheetHeight = () => panel.getBoundingClientRect().height || window.innerHeight;

  const fillSheet = (p) => {
    sheet.querySelector('[data-sheet-photo]').src = p.photo;
    sheet.querySelector('[data-sheet-role]').textContent = p.role;
    sheet.querySelector('[data-sheet-name]').textContent = p.name;
    const list = sheet.querySelector('[data-sheet-list]');
    list.replaceChildren(
      ...p.items.map((item) => {
        const li = document.createElement('li');
        if (typeof item === 'string') {
          li.textContent = item;
        } else {
          li.textContent = item.text;
          const ul = document.createElement('ul');
          item.sub.forEach((s) => {
            const subLi = document.createElement('li');
            subLi.textContent = s;
            ul.append(subLi);
          });
          li.append(ul);
        }
        return li;
      })
    );
    const mail = sheet.querySelector('[data-sheet-mail]');
    mail.href = `mailto:${p.email}`;
    mail.textContent = p.email;
  };

  const finishClose = () => {
    closing = false;
    panelSpring.stop();
    sheet.close();
    panel.style.transform = '';
    document.documentElement.style.overflow = '';
    lastTrigger?.focus({ preventScroll: true });
  };

  const openSheet = (id, trigger) => {
    const p = people[id];
    if (!p) return;
    lastTrigger = trigger;
    closing = false;
    fillSheet(p);
    panel.scrollTop = 0;
    sheet.showModal();
    document.documentElement.style.overflow = 'hidden';

    if (useSpringSheet()) {
      // Enter along the same path it will leave by: from the bottom edge.
      panelSpring.set(sheetHeight());
      sheet.setAttribute('data-open', '');
      panelSpring.to(0, { damping: 1, response: 0.4 });
      return;
    }

    // Desktop: materialize out of the card that was clicked.
    panel.style.transform = '';
    const t = trigger.getBoundingClientRect();
    const r = panel.getBoundingClientRect();
    const ox = t.left + t.width / 2 - r.left;
    const oy = t.top + t.height / 2 - r.top;
    panel.style.setProperty('--origin', `${ox}px ${oy}px`);
    nextFrame(() => sheet.setAttribute('data-open', ''));
  };

  // Pointer dismissals animate out; keyboard dismissals are instant.
  const closeSheet = ({ instant = false, velocity = 0 } = {}) => {
    if (!sheet.open) return;
    sheet.removeAttribute('data-open');
    if (instant || reduceMotion.matches) return finishClose();
    closing = true;
    if (useSpringSheet()) {
      panelSpring.to(sheetHeight(), { damping: 1, response: 0.3, velocity }, () => {
        if (closing) finishClose();
      });
      return;
    }
    afterTransition(panel, 220, () => {
      if (!sheet.hasAttribute('data-open')) finishClose();
    });
  };

  document.querySelectorAll('[data-person]').forEach((btn) => {
    btn.addEventListener('click', () => openSheet(btn.dataset.person, btn));
  });
  sheet.querySelector('[data-sheet-close]').addEventListener('click', () => closeSheet());
  sheet.addEventListener('click', (e) => { if (e.target === sheet) closeSheet(); });
  sheet.addEventListener('cancel', (e) => {
    e.preventDefault();
    closeSheet({ instant: true });
  });

  /* ---------- Drag (mobile bottom sheet) ----------
     1:1 tracking from the grab point, 10px hysteresis, velocity from a
     short history, momentum projection to choose open vs. closed, and a
     velocity handoff into the spring. Grabbing during the close animation
     catches the sheet where it is. */
  let drag = null;

  const onDown = (e) => {
    if (!useSpringSheet() || drag || !sheet.open) return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    panelSpring.stop(); // interrupt: continue from the presentation value
    drag = {
      id: e.pointerId,
      startY: e.clientY,
      startValue: panelSpring.value,
      active: closing, // already in flight → follow the finger immediately
      history: [{ y: e.clientY, t: performance.now() }],
    };
    if (closing) { closing = false; sheet.setAttribute('data-open', ''); }
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const onMove = (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    const dy = e.clientY - drag.startY;
    if (!drag.active) {
      if (Math.abs(dy) < 10) return; // hysteresis
      drag.active = true;
      drag.startY = e.clientY;        // no jump when tracking begins
    }
    const now = performance.now();
    drag.history.push({ y: e.clientY, t: now });
    while (drag.history.length > 2 && now - drag.history[0].t > 100) drag.history.shift();

    let y = drag.startValue + (e.clientY - drag.startY);
    if (y < 0) y = rubberband(y, sheetHeight());
    panelSpring.set(y);
  };

  const onUp = (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    const { history, active } = drag;
    drag = null;
    if (!active) {
      // A tap, not a drag: settle wherever we were headed.
      if (panelSpring.value !== 0) panelSpring.to(0, { damping: 1, response: 0.4 });
      return;
    }
    const a = history[0];
    const b = history[history.length - 1];
    const velocity = b.t > a.t ? ((b.y - a.y) / (b.t - a.t)) * 1000 : 0; // px/s
    const projected = panelSpring.value + project(velocity);
    const height = sheetHeight();

    if (projected > height * 0.5) {
      closeSheet({ velocity });
    } else {
      // Bounce only because a flick carried momentum into it.
      const flicked = Math.abs(velocity) > 400;
      panelSpring.to(0, { damping: flicked ? 0.8 : 1, response: 0.3, velocity });
    }
  };

  sheet.querySelectorAll('[data-sheet-grab], [data-sheet-drag]').forEach((zone) => {
    zone.addEventListener('pointerdown', onDown);
    zone.addEventListener('pointermove', onMove);
    zone.addEventListener('pointerup', onUp);
    zone.addEventListener('pointercancel', onUp);
  });

  /* ---------- Contact form ----------
     Validate inline as people leave each field, not only on submit. */
  const form = document.querySelector('[data-form]');
  const errorEl = form.querySelector('[data-form-error]');
  const label = form.querySelector('[data-label]');
  const fields = [...form.querySelectorAll('input, textarea')];

  const messageFor = (f) => {
    if (f.validity.valueMissing) return 'Este campo es obligatorio.';
    if (f.validity.typeMismatch && f.type === 'email') return 'Revise el formato, por ejemplo nombre@empresa.com.';
    return '';
  };

  const checkField = (f, { show = true } = {}) => {
    const ok = f.checkValidity();
    const hint = document.getElementById(`${f.id}-hint`);
    if (ok) {
      f.removeAttribute('aria-invalid');
      if (hint) hint.textContent = '';
      f.toggleAttribute('data-valid', f.value.trim() !== '');
    } else if (show) {
      f.setAttribute('aria-invalid', 'true');
      f.removeAttribute('data-valid');
      if (hint) hint.textContent = messageFor(f);
    }
    return ok;
  };

  fields.forEach((f) => {
    f.addEventListener('blur', () => { if (f.value) checkField(f); });
    // Once a field has been flagged, clear the error the moment it's fixed.
    f.addEventListener('input', () => {
      if (f.getAttribute('aria-invalid') === 'true') checkField(f);
    });
  });

  const swapLabel = (text) => {
    label.setAttribute('data-swapping', '');
    setTimeout(() => {
      label.textContent = text;
      label.removeAttribute('data-swapping');
    }, reduceMotion.matches ? 0 : 160);
  };

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const invalid = fields.filter((f) => !checkField(f));
    if (invalid.length) {
      errorEl.textContent = 'Revise los campos marcados para enviar su consulta.';
      invalid[0].focus();
      return;
    }
    errorEl.textContent = '';

    const data = Object.fromEntries(new FormData(form));
    const body = [
      data.mensaje,
      '',
      '—',
      `Nombre: ${data.nombre}`,
      `E-mail: ${data.email}`,
      data.telefono ? `Teléfono: ${data.telefono}` : null,
    ].filter((line) => line !== null).join('\n');

    swapLabel('Abriendo su correo…');
    window.location.href =
      `mailto:info@morenobech.com.ar?subject=${encodeURIComponent(data.asunto)}&body=${encodeURIComponent(body)}`;
    setTimeout(() => swapLabel('Enviar mensaje'), 2400);
  });
})();
