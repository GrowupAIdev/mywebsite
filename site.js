const sections = [...document.querySelectorAll('main section')];
const menu = document.querySelectorAll('nav a[href^="#"]');
const tracks = document.querySelectorAll('.tracks a');
const motion = document.querySelector('#motion');
const art = createParticles(document.querySelector('canvas'));
let current = 0;

function show(index) {
  current = (index + sections.length) % sections.length;
  sections.forEach((section, i) => {
    section.hidden = i !== current;
    if (i === current) {
      menu[i].setAttribute('aria-current', 'page');
      tracks[i].setAttribute('aria-current', 'step');
    } else {
      menu[i].removeAttribute('aria-current');
      tracks[i].removeAttribute('aria-current');
    }
  });
  document.querySelector('#number').textContent = '0' + (current + 1);
  document.querySelector('.portrait').hidden = sections[current].id !== 'about';
  art.form(current);
  if (document.body.scrollHeight > innerHeight) window.scrollTo(0, 0);
}

document.querySelectorAll('a[href^="#"]').forEach(link => {
  link.addEventListener('click', event => {
    event.preventDefault();
    show(sections.findIndex(section => '#' + section.id === link.hash));
  });
});
document.querySelector('#prev').onclick = () => show(current - 1);
document.querySelector('#next').onclick = () => show(current + 1);
window.addEventListener('keydown', event => {
  if (event.altKey || event.ctrlKey || event.metaKey || event.repeat) return;
  if (event.key === 'ArrowLeft') show(current - 1);
  if (event.key === 'ArrowRight') show(current + 1);
});

let lastWheel = -Infinity;
window.addEventListener('wheel', event => {
  if (event.ctrlKey || document.body.scrollHeight > innerHeight + 1 || Math.abs(event.deltaY) < 4) return;
  const idle = event.timeStamp - lastWheel;
  lastWheel = event.timeStamp;
  if (idle > 350) show(current + Math.sign(event.deltaY));
}, {passive: true});

let start;
window.addEventListener('touchstart', event => {
  start = event.touches.length === 1 ? event.touches[0] : null;
}, {passive: true});
window.addEventListener('touchend', event => {
  if (!start) return;
  const dx = start.clientX - event.changedTouches[0].clientX;
  const dy = start.clientY - event.changedTouches[0].clientY;
  start = null;
  const vertical = Math.abs(dy) > Math.abs(dx);
  if (vertical && document.body.scrollHeight > innerHeight + 1) return;
  const distance = vertical ? dy : dx;
  if (Math.abs(distance) > 50) show(current + Math.sign(distance));
});

function pause(value) {
  motion.classList.toggle('paused', value);
  motion.setAttribute('aria-label', value ? 'Play animation' : 'Pause animation');
  art.pause(value);
}
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
pause(reduced.matches);
reduced.addEventListener('change', event => pause(event.matches));
motion.onclick = () => pause(!motion.classList.contains('paused'));
