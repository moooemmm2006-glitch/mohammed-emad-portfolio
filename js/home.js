/* Landing page: renders projects, services, process, reviews and contact from the data files. */
(function () {
  'use strict';
  const { t, tx, esc, icon, shot, SITE } = window.App;
  const PROJECTS = window.PROJECTS || [];
  const REVIEWS = window.REVIEWS || [];
  const $ = (id) => document.getElementById(id);

  const caseUrl = (slug) => 'project.html?p=' + encodeURIComponent(slug);

  function renderPillars() {
    $('pillars').innerHTML = t('hero.pillars').map((p) => `
      <li class="pillar"><h3>${esc(p.t)}</h3><p>${esc(p.d)}</p></li>`).join('');
  }

  function renderWork() {
    $('work-grid').innerHTML = PROJECTS.map((p, i) => {
      const name = tx(p.name);
      return `
      <article class="work-card reveal" style="--d:${(i % 2) * 0.08}s">
        <a class="work-card__link" href="${caseUrl(p.slug)}" aria-label="${esc(name)} — ${esc(t('work.view'))}"></a>
        ${shot({ src: p.cover, url: p.url, color: p.color, label: name, alt: name, cls: 'work-card__shot' })}
        <div class="work-card__meta">
          <div class="work-card__text">
            <h3 class="work-card__name">${esc(name)}</h3>
            <p class="work-card__type">${esc(tx(p.type))}</p>
          </div>
          <div class="work-card__actions">
            ${p.url ? `<a class="btn btn--primary btn--sm live-btn" href="${esc(p.url)}" target="_blank" rel="noopener">${esc(t('work.live'))}${icon('arrowUpRight')}</a>` : ''}
            <span class="circle-btn" aria-hidden="true">${icon('arrow')}</span>
          </div>
        </div>
        <p class="work-card__summary">${esc(tx(p.summary))}</p>
      </article>`;
    }).join('');
  }

  function renderServices() {
    const done = t('services.done');
    const items = t('services.items').map((s, i) => {
      // projects in data/projects.js whose `service` matches this card's id
      const work = PROJECTS.filter((p) => p.service && p.service === s.id);
      const count = work.length ? `<span class="service__count">${esc(work.length === 1 ? done.one : done.many).replace('{n}', `<bdi dir="ltr">+${work.length}</bdi>`)}</span>` : '';
      const links = work.length ? `<div class="service__work">${work.map((p) => `
          <a class="service__project" href="${caseUrl(p.slug)}">${esc(tx(p.name))}${icon('arrow')}</a>`).join('')}</div>` : '';
      return `
      <article class="service spot reveal" style="--d:${(i % 3) * 0.06}s">
        <div class="service__top"><span class="service__icon">${icon(s.icon)}</span>${count}</div>
        <h3>${esc(s.t)}</h3>
        <p>${esc(s.d)}</p>${links}
      </article>`;
    }).join('');
    const b = t('services.bundle');
    const bundle = `
      <article class="bundle spot reveal">
        <div class="bundle__main">
          <span class="bundle__badge">${icon('star')}${esc(b.badge)}</span>
          <span class="bundle__icons" aria-hidden="true">${icon('building')}<i>+</i>${icon('bolt')}</span>
          <h3>${esc(b.t)}</h3>
          <p>${esc(b.d)}</p>
        </div>
        <div class="bundle__side">
          <ul class="bundle__points">${b.points.map((p) => `<li>${icon('check')}<span>${esc(p)}</span></li>`).join('')}</ul>
          <a class="btn btn--primary btn--lg" data-wa data-wa-message="${esc(b.wa)}">${icon('whatsapp')}<span>${esc(b.cta)}</span></a>
        </div>
      </article>`;
    const ask = `
      <a class="service service--ask spot reveal" style="--d:.12s" data-wa>
        <span class="service__icon">${icon('whatsapp')}</span>
        <h3>${esc(t('services.askTitle'))}</h3>
        <p>${esc(t('services.askText'))}</p>
        <span class="service__cta">${esc(t('services.askCta'))}${icon('arrow')}</span>
      </a>`;
    $('services-grid').innerHTML = items + bundle + ask;
  }

  function renderAuto() {
    $('auto-flow').innerHTML = window.AutoUI.flow();
    $('auto-grid').innerHTML = window.AutoUI.cards();
  }

  function renderProcess() {
    $('process-steps').innerHTML = t('process.steps').map((s, i) => `
      <li class="step reveal" style="--d:${i * 0.06}s">
        <span class="step__num">${String(i + 1).padStart(2, '0')}</span>
        <h3>${esc(s.t)}</h3>
        <p>${esc(s.d)}</p>
      </li>`).join('');
  }

  function renderReviews() {
    const section = $('testimonials');
    if (!REVIEWS.length) { section.hidden = true; return; }
    const list = $('reviews-list');
    list.classList.toggle('is-single', REVIEWS.length === 1);
    list.innerHTML = REVIEWS.map((r, i) => window.ReviewsUI.card(r, { delay: (i % 2) * 0.08 })).join('');
  }

  // Sourced figures, each a share of 100 shown as a meter.
  function renderStats() {
    const el = $('why-stats');
    if (!el) return;
    el.innerHTML = t('why.stats').map((st) => `
      <figure class="stat">
        <span class="stat__value" dir="ltr">${esc(st.label)}</span>
        <span class="stat__meter" role="img" aria-label="${esc(st.label)}"><i style="--v:${st.v}%"></i></span>
        <figcaption class="stat__text">${esc(st.t)}<small>${esc(st.src)}</small></figcaption>
      </figure>`).join('') + `<p class="stats__note">${esc(t('why.statsNote'))}</p>`;
  }

  function renderWhy() {
    $('why-grid').innerHTML = t('why.items').map((w, i) => `
      <article class="why-card spot reveal" style="--d:${(i % 3) * 0.06}s">
        <span class="why-card__icon">${icon(w.icon)}</span>
        <h3>${esc(w.t)}</h3>
        <p>${esc(w.d)}</p>
      </article>`).join('');
  }

  function renderDeliver() {
    $('deliver-grid').innerHTML = t('deliver.items').map((w, i) => `
      <article class="why-card spot reveal" style="--d:${(i % 3) * 0.06}s">
        <span class="why-card__icon">${icon(w.icon)}</span>
        <h3>${esc(w.t)}</h3>
        <p>${esc(w.d)}</p>
      </article>`).join('');
  }

  function renderConsult() {
    $('consult-chips').innerHTML = t('consult.chips').map((c) => `<li>${icon('check')}<span>${esc(c)}</span></li>`).join('');
    $('consult-points').innerHTML = t('consult.points').map((p, i) => `
      <li class="consult-point">
        <span class="consult-point__icon">${icon(p.icon)}</span>
        <div><span class="consult-point__num">${String(i + 1).padStart(2, '0')}</span><h3>${esc(p.t)}</h3><p>${esc(p.d)}</p></div>
      </li>`).join('');
  }

  function renderAbout() {
    $('about-portrait').innerHTML = `
      <div class="about__mark">${window.App.MARK}</div>
      <img src="assets/about/me.jpg" alt="${esc(t('brand.owner'))}" width="720" height="900" decoding="async" onerror="this.remove()">
      <figcaption class="about__badge"><b>${esc(t('brand.owner'))}</b><span>${esc(t('about.role'))}</span></figcaption>`;
    const ytHref = window.App.socialHref('youtube');
    const yt = ytHref
      ? `<a class="about__yt" href="${esc(ytHref)}" target="_blank" rel="noopener noreferrer">${icon('youtube')}<span>${esc(t('about.creator'))}</span>${icon('arrowUpRight')}</a>`
      : `<span>${esc(t('about.creator'))}</span>`;
    $('about-roles').innerHTML = `
      <p class="about__role">${esc(t('about.role'))}</p>
      <p class="about__also"><span>${esc(t('about.lecturer'))}</span><i aria-hidden="true"></i>${yt}</p>`;
    $('principles').innerHTML = t('about.principles').map((p) => `
      <li><span class="principles__icon">${icon('check')}</span><div><h3>${esc(p.t)}</h3><p>${esc(p.d)}</p></div></li>`).join('');
  }

  function renderContact() {
    const cards = [];
    if (SITE.whatsapp) {
      cards.push(`
        <a class="contact-card contact-card--wa" data-wa>
          <span class="contact-card__icon">${icon('whatsapp')}</span>
          <span class="contact-card__text"><small>${esc(t('contact.whatsappLabel'))} · ${esc(t('contact.whatsappHint'))}</small><b dir="ltr">${esc(SITE.whatsappDisplay || '+' + SITE.whatsapp)}</b></span>
          <span class="contact-card__go">${icon('arrowUpRight')}</span>
        </a>`);
    }
    if (SITE.email) {
      cards.push(`
        <a class="contact-card" href="mailto:${esc(SITE.email)}">
          <span class="contact-card__icon">${icon('email')}</span>
          <span class="contact-card__text"><small>${esc(t('contact.email'))} · ${esc(t('contact.emailHint'))}</small><b dir="ltr">${esc(SITE.email).replace('@', '@<wbr>')}</b></span>
          <span class="contact-card__go">${icon('arrowUpRight')}</span>
        </a>`);
    }
    $('contact-cards').innerHTML = cards.join('');

    const social = window.App.followLinks();
    const box = $('contact-links');
    box.innerHTML = social.length
      ? `<div class="contact__social"><span>${esc(t('contact.follow'))}</span>${window.App.socialLinksHTML('icon-btn')}</div>`
      : '';
    box.hidden = !social.length;
  }



  function scrollSpy() {
    if (!('IntersectionObserver' in window)) return;
    const links = new Map();
    document.querySelectorAll('.nav__links a[href^="#"], .mobile-menu a[href^="#"]').forEach((a) => {
      const id = a.getAttribute('href').slice(1);
      if (!links.has(id)) links.set(id, []);
      links.get(id).push(a);
    });
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        (links.get(e.target.id) || []).forEach((a) => a.classList.toggle('is-active', e.isIntersecting));
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    links.forEach((_, id) => { const el = $(id); if (el) io.observe(el); });
  }

  // thin gold bar under the nav that fills as you read
  function progressBar() {
    const bar = document.createElement('div');
    bar.className = 'read-progress';
    bar.setAttribute('aria-hidden', 'true');
    document.body.appendChild(bar);
    const update = () => {
      const max = document.documentElement.scrollHeight - innerHeight;
      bar.style.transform = 'scaleX(' + (max > 0 ? Math.min(1, scrollY / max) : 0) + ')';
    };
    addEventListener('scroll', update, { passive: true });
    addEventListener('resize', update);
    update();
  }
  progressBar();

  window.App.onLang(() => {
    renderPillars();
    renderWork();
    renderStats();
    renderWhy();
    renderAuto();
    renderServices();
    renderDeliver();
    renderConsult();
    renderProcess();
    renderReviews();
    renderAbout();
    renderContact();
  });
  window.App.start();
  scrollSpy();
})();
