// Theme orb: the "P" next to the name toggles the Pearl theme (<html data-theme="pearl">, see styles.css).
// The choice is saved, and each page's <head> applies it before first paint.
const themeOrb = document.querySelector('.theme-orb');
if (themeOrb) {
  const root = document.documentElement;
  const isPearl = () => root.dataset.theme === 'pearl';
  themeOrb.setAttribute('aria-pressed', String(isPearl()));
  themeOrb.addEventListener('click', () => {
    if (isPearl()) delete root.dataset.theme;
    else root.dataset.theme = 'pearl';
    try { localStorage.setItem('theme', isPearl() ? 'pearl' : 'original'); } catch {}
    themeOrb.setAttribute('aria-pressed', String(isPearl()));
  });
}

// Hero photo: CSS makes it exactly as tall as the two text boxes beside it; this sizes its column
// to the width that height needs (it depends on how the text wraps, so CSS alone can't know it).
// A ResizeObserver also catches font loading, window resizes and theme switches.
const hero = document.querySelector('.hero');
const heroTitle = document.querySelector('.hero-title-box');
const heroText = document.querySelector('.hero-text-box');
if (hero && heroTitle && heroText) {
  const sideBySide = window.matchMedia('(min-width: 621px)');
  const fitHeroPhoto = () => {
    if (!sideBySide.matches) return hero.style.removeProperty('--hero-photo-w');
    const height = heroText.getBoundingClientRect().bottom - heroTitle.getBoundingClientRect().top;
    const width = Math.ceil(height * 687 / 1020); // portrait.webp aspect ratio
    // ponytail: skip sub-pixel changes so a line re-wrapping can't make the observer ping-pong
    if (Math.abs(width - parseFloat(hero.style.getPropertyValue('--hero-photo-w') || 0)) > 1) {
      hero.style.setProperty('--hero-photo-w', `${width}px`);
    }
  };
  new ResizeObserver(fitHeroPhoto).observe(document.querySelector('.hero-copy'));
  sideBySide.addEventListener('change', fitHeroPhoto);
}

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
  const clickableSelector = 'a, button, [role="button"], [tabindex]:not([tabindex="-1"])';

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
