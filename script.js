// Theme switch: clicking the homepage portrait toggles the Pearl theme (<html data-theme="pearl">, see styles.css).
// The choice is saved, and each page's <head> applies it before first paint.
const root = document.documentElement;
const themeSwitch = document.querySelector('.theme-switch');
if (themeSwitch) {
  const sticker = document.querySelector('.hero-sticker');
  const isPearl = () => root.dataset.theme === 'pearl';
  const showState = () => themeSwitch.setAttribute('aria-pressed', String(isPearl()));
  showState();
  // Pearl's portrait is only fetched once someone points at the switch; until it is there the plain one stays visible
  const loadSticker = () => { sticker.loading = 'eager'; };
  themeSwitch.addEventListener('pointerenter', loadSticker);
  themeSwitch.addEventListener('focus', loadSticker);
  sticker.addEventListener('load', () => root.classList.remove('sticker-loading'));
  themeSwitch.addEventListener('click', () => {
    if (isPearl()) delete root.dataset.theme;
    else root.dataset.theme = 'pearl';
    root.classList.toggle('sticker-loading', isPearl() && !sticker.complete);
    try { localStorage.setItem('theme', isPearl() ? 'pearl' : 'original'); } catch {}
    showState();
  });
}
// The back button can restore a page as it was before the theme changed: bring it up to date
window.addEventListener('pageshow', event => {
  if (!event.persisted) return;
  try {
    if (localStorage.getItem('theme') === 'pearl') root.dataset.theme = 'pearl';
    else delete root.dataset.theme;
  } catch {}
});

// Visitors who ask for reduced motion get the videos paused on their poster; the controls still play them.
if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
  document.querySelectorAll('video[autoplay]').forEach(video => {
    video.removeAttribute('autoplay');
    video.pause();
  });
}

// Animated scenes: each SVG is inlined so it can be controlled. It plays once (under 5 seconds) when it scrolls
// into view and again on hover or keyboard focus. Reduced motion or no JavaScript: a still or self-playing image.
document.querySelectorAll('.scene').forEach(async scene => {
  const img = scene.querySelector('.scene-img');
  try {
    const response = await fetch(img.src);
    if (!response.ok) return;
    img.insertAdjacentHTML('afterend', await response.text());
  } catch { return; }
  const svg = img.nextElementSibling;
  svg.setAttribute('aria-hidden', 'true');
  img.remove();

  const animations = svg.getAnimations({ subtree: true });
  if (!animations.length) return;
  const rewind = () => animations.forEach(animation => { animation.pause(); animation.currentTime = 0; });
  const play = () => animations.forEach(animation => { animation.currentTime = 0; animation.play(); });
  const replay = () => { if (animations.every(animation => animation.playState === 'finished')) play(); };
  rewind();

  const canHover = window.matchMedia('(hover: hover)').matches;
  new IntersectionObserver(([entry], observer) => {
    if (!entry.isIntersecting) return;
    if (animations[0].playState === 'paused') play();
    else if (!canHover) replay(); // touch has no hover, so scrolling back plays it again
    if (canHover) observer.disconnect();
  }, { threshold: .6 }).observe(scene);

  const trigger = scene.closest('a') ?? scene;
  trigger.addEventListener('pointerenter', event => { if (event.pointerType === 'mouse') replay(); });
  trigger.addEventListener('focus', replay);
});

const cursorWrapper = document.querySelector('.cursor-wrapper');
const cursor = document.querySelector('.cursor');
const siteHeader = document.querySelector('.site-header');
const menuToggle = document.querySelector('.menu-toggle');
const primaryNav = document.getElementById('primaryNav');

if (cursorWrapper && cursor) {
  const clickableSelector = 'a, button:not(.theme-switch), [role="button"], [tabindex]:not([tabindex="-1"])';

  window.addEventListener('pointermove', event => {
    cursor.style.translate = `${event.clientX}px ${event.clientY}px`;
    cursor.classList.add('is-active');
    cursor.classList.toggle('is-clickable', Boolean(event.target.closest(clickableSelector)));
  });

  window.addEventListener('pointerleave', () => {
    cursor.classList.remove('is-clickable');
  });
}

if (siteHeader && menuToggle && primaryNav) {
  const isMenuOpen = () => siteHeader.classList.contains('menu-open');
  const setMenu = open => {
    siteHeader.classList.toggle('menu-open', open);
    menuToggle.setAttribute('aria-expanded', String(open));
  };

  menuToggle.addEventListener('click', () => setMenu(!isMenuOpen()));

  primaryNav.addEventListener('click', event => {
    if (event.target.closest('a')) setMenu(false);
  });

  document.addEventListener('click', event => {
    if (isMenuOpen() && !siteHeader.contains(event.target)) setMenu(false);
  });

  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && isMenuOpen()) {
      setMenu(false);
      menuToggle.focus();
    }
  });
}
