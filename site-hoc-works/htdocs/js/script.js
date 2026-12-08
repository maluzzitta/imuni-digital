'use strict';
const body = document.body;
const readPref = (key) => { try { return localStorage.getItem(key); } catch { return null; } };
const savePref = (key, value) => { try { localStorage.setItem(key, value); } catch {} };
const theme = document.getElementById('theme-toggle');
function setTheme(dark) {
  body.dataset.theme = dark ? 'dark' : 'light';
  theme?.setAttribute('aria-pressed', String(dark));
  savePref('theme', body.dataset.theme);
}
setTheme(readPref('theme') === 'dark');
theme?.addEventListener('click', () => setTheme(body.dataset.theme !== 'dark'));

const siteHeader = document.querySelector('body > header');
if (siteHeader && 'ResizeObserver' in window) {
  function updateHeaderHeight() {
    const height = siteHeader.getBoundingClientRect().height;
    document.documentElement.style.setProperty('--header-height', `${height}px`);
  }

  updateHeaderHeight();
  new ResizeObserver(updateHeaderHeight).observe(siteHeader, { box: 'border-box' });
}

const sectionLinks = document.querySelectorAll('header nav a[href^="#"]');
if (sectionLinks.length) {
  function updateCurrentSection() {
    const fragment = window.location.hash || '#inicio';
    for (const link of sectionLinks) {
      if (link.hash === fragment) {
        link.setAttribute('aria-current', 'location');
      } else {
        link.removeAttribute('aria-current');
      }
    }
  }

  updateCurrentSection();
  window.addEventListener('hashchange', updateCurrentSection);
}

// Animações de entrada: executadas uma vez, conteúdo sempre visível.
if ('IntersectionObserver' in window && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
 const observer = new IntersectionObserver(entries => { for (const entry of entries) if (entry.isIntersecting) { if (!body.classList.contains('a11y-motion')) entry.target.classList.add('hoc-enter'); observer.unobserve(entry.target); } }, {threshold: .12});
 document.querySelectorAll('main .reveal').forEach(el => observer.observe(el));
}


// LINK DO IMUNIDIGITAL

const project = document.getElementById('imuni-link');

if (project) {
    try {
        const url = new URL(window.HOC_CONFIG.imuniDigitalUrl);

        if (['https:', 'http:'].includes(url.protocol)) {
            project.href = url.href;

            project.setAttribute(
                'aria-label',
                'Acessar o ImuniDigital'
            );
        }
    } catch {
        project.removeAttribute('href');
    }
}

if (project) { try { const url = new URL(window.HOC_CONFIG.imuniDigitalUrl); if (['https:', 'http:'].includes(url.protocol)) { project.href = url.href; project.hidden = false; document.getElementById('imuni-status').hidden = true; } } catch {} }
