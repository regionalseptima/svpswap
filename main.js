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

  /* ---------- Year ---------- */
  document.querySelectorAll('[data-year]').forEach((el) => { el.textContent = new Date().getFullYear(); });

  /* ---------- Nav background once the page scrolls ---------- */
  const nav = document.querySelector('[data-nav]');
  const onScroll = () => nav.toggleAttribute('data-scrolled', window.scrollY > 8);
  onScroll();
  window.addEventListener('scroll', onScroll, { passive: true });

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

  const sheet = document.querySelector('[data-sheet]');
  const panel = sheet.querySelector('.sheet__panel');
  let lastTrigger = null;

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

  const openSheet = (id, trigger) => {
    const p = people[id];
    if (!p) return;
    lastTrigger = trigger;
    fillSheet(p);
    panel.style.transform = '';
    panel.scrollTop = 0;
    sheet.showModal();
    document.documentElement.style.overflow = 'hidden';
    nextFrame(() => sheet.setAttribute('data-open', ''));
  };

  const finishClose = () => {
    sheet.close();
    panel.style.transform = '';
    panel.style.transition = '';
    document.documentElement.style.overflow = '';
    lastTrigger?.focus({ preventScroll: true });
  };

  // Pointer dismissals animate out; keyboard dismissals are instant.
  const closeSheet = ({ instant = false } = {}) => {
    if (!sheet.open) return;
    sheet.removeAttribute('data-open');
    if (instant || reduceMotion.matches) return finishClose();
    afterTransition(panel, 240, () => {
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

  /* ---------- Drag to dismiss (mobile bottom sheet) ----------
     Tracks the finger 1:1, dampens upward drag, and dismisses on
     distance or a quick flick. */
  let drag = null;

  panel.addEventListener('pointerdown', (e) => {
    if (!isMobileSheet.matches || e.pointerType === 'mouse' || drag) return;
    if (panel.scrollTop > 0 || e.target.closest('a, button')) return;
    drag = { id: e.pointerId, y: e.clientY, t: performance.now(), dy: 0 };
    panel.setPointerCapture(e.pointerId);
    panel.style.transition = 'none';
  });

  panel.addEventListener('pointermove', (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    const raw = e.clientY - drag.y;
    // Friction instead of a hard stop when pulling up.
    drag.dy = raw < 0 ? -Math.sqrt(-raw) * 2 : raw;
    panel.style.transform = `translateY(${drag.dy}px)`;
  });

  const endDrag = (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    const elapsed = performance.now() - drag.t;
    const velocity = Math.abs(drag.dy) / Math.max(elapsed, 1);
    const shouldClose = drag.dy > 120 || (drag.dy > 10 && velocity > 0.11);
    drag = null;
    panel.style.transition = '';
    if (shouldClose) {
      panel.style.transform = 'translateY(100%)';
      sheet.removeAttribute('data-open');
      afterTransition(panel, 240, finishClose);
    } else {
      panel.style.transform = '';
    }
  };
  panel.addEventListener('pointerup', endDrag);
  panel.addEventListener('pointercancel', endDrag);

  /* ---------- Contact form → mail client ---------- */
  const form = document.querySelector('[data-form]');
  const errorEl = form.querySelector('[data-form-error]');
  const label = form.querySelector('[data-label]');

  const swapLabel = (text) => {
    label.setAttribute('data-swapping', '');
    setTimeout(() => {
      label.textContent = text;
      label.removeAttribute('data-swapping');
    }, reduceMotion.matches ? 0 : 160);
  };

  form.addEventListener('input', (e) => {
    if (e.target.matches('[aria-invalid="true"]') && e.target.checkValidity()) {
      e.target.removeAttribute('aria-invalid');
    }
  });

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const fields = [...form.querySelectorAll('input, textarea')];
    const invalid = fields.filter((f) => !f.checkValidity());
    fields.forEach((f) => f.toggleAttribute('aria-invalid', invalid.includes(f)));
    if (invalid.length) {
      invalid.forEach((f) => f.setAttribute('aria-invalid', 'true'));
      errorEl.textContent = invalid.some((f) => f.type === 'email' && f.value)
        ? 'Revise el e-mail ingresado.'
        : 'Complete los campos marcados para enviar su consulta.';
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
      data.telefono ? `Teléfono: ${data.telefono}` : '',
    ].filter((line, i, arr) => line !== '' || i < arr.length - 1).join('\n');

    swapLabel('Abriendo su correo…');
    window.location.href =
      `mailto:info@morenobech.com.ar?subject=${encodeURIComponent(data.asunto)}&body=${encodeURIComponent(body)}`;
    setTimeout(() => swapLabel('Enviar mensaje'), 2400);
  });
})();
