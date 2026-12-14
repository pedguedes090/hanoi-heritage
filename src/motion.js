import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';

gsap.registerPlugin(ScrollTrigger);

const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');

/* ------------------------------------------------------------------
   Smooth scroll
   ------------------------------------------------------------------ */
function smoothScroll() {
  if (reduced.matches) return null;

  const lenis = new Lenis({ lerp: 0.09, wheelMultiplier: 1, touchMultiplier: 1.6 });
  lenis.on('scroll', ScrollTrigger.update);

  gsap.ticker.add((time) => lenis.raf(time * 1000));
  gsap.ticker.lagSmoothing(0);

  for (const link of document.querySelectorAll('a[href^="#"]')) {
    link.addEventListener('click', (event) => {
      const id = link.getAttribute('href');
      if (!id || id === '#') return;
      const target = document.querySelector(id);
      if (!target) return;
      event.preventDefault();
      lenis.scrollTo(target, { offset: 0, duration: 1.6 });
    });
  }

  return lenis;
}

/* ------------------------------------------------------------------
   01 · Hero — masked reveal, camera push, bar inking
   ------------------------------------------------------------------ */
function hero() {
  const bar = document.getElementById('topbar');

  if (reduced.matches) {
    gsap.set('.hero__title .line__in', { yPercent: 0, opacity: 1 });
    return;
  }

  const tl = gsap.timeline({ delay: 0.35 });
  tl.from('.hero__title .line__in', { yPercent: 115, duration: 1.5, stagger: 0.14, ease: 'expo.out' })
    .from('.hero__eyebrow, .hero__lede, .hero__cta, .hero__meta > div', {
      y: 24,
      opacity: 0,
      duration: 1.1,
      stagger: 0.09,
      ease: 'power2.out',
    }, '-=1.1');

  // The film is not part of first paint: the still is painted, and the clip is
  // fetched once the page is interactive, then cross-faded when it can play.
  const video = document.querySelector('.hero__video');
  const filmWorthIt = window.matchMedia('(min-width: 761px)').matches && !navigator.connection?.saveData;
  if (video && !filmWorthIt) video.remove();
  else if (video) {
    video.addEventListener('playing', () => video.classList.add('is-live'), { once: true });
    const start = () => {
      // autoplay lives here, not in the markup: with autoplay set the browser
      // fetches the clip before the script can decide the viewport does not need it.
      video.autoplay = true;
      video.preload = 'auto';
      video.load();
      const attempt = video.play();
      if (attempt) attempt.catch(() => {});
    };
    const later = window.requestIdleCallback || ((fn) => setTimeout(fn, 250));
    if (document.readyState === 'complete') later(start);
    else window.addEventListener('load', () => later(start), { once: true });
  }

  const media = document.querySelectorAll('.hero__video, .hero__still');
  gsap.to(media, {
    scale: 1.16,
    yPercent: 5,
    ease: 'none',
    scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true },
  });

  gsap.to('.hero__type', {
    yPercent: -14,
    opacity: 0,
    ease: 'none',
    scrollTrigger: { trigger: '.hero', start: '25% top', end: 'bottom top', scrub: true },
  });

  if (bar) {
    const theme = { hero: 'dark', disan: 'paper', amthuc: 'paper', langnghe: 'dark', hanhtrinh: 'paper', trainghiem: 'paper', loimoi: 'dark' };
    const setBar = (kind) => {
      bar.classList.toggle('is-paper', kind === 'paper');
      bar.classList.toggle('is-dark', kind === 'dark');
    };
    setBar('dark');

    for (const [id, kind] of Object.entries(theme)) {
      const el = document.getElementById(id);
      if (!el) continue;
      ScrollTrigger.create({
        trigger: el,
        start: 'top 72px',
        end: 'bottom 72px',
        onEnter: () => setBar(kind),
        onEnterBack: () => setBar(kind),
      });
    }
  }
}

/* ------------------------------------------------------------------
   02 · Heritage — sticky figure, parallax, editorial reveal
   ------------------------------------------------------------------ */
function heritage() {
  if (reduced.matches) return;

  gsap.from('.heritage__text > *', {
    y: 44,
    opacity: 0,
    duration: 1.15,
    stagger: 0.12,
    ease: 'power2.out',
    scrollTrigger: { trigger: '.heritage__text', start: 'top 78%' },
  });

  gsap.fromTo(
    '.heritage__frame img',
    { yPercent: -7 },
    {
      yPercent: 7,
      ease: 'none',
      scrollTrigger: { trigger: '.heritage__figure', start: 'top bottom', end: 'bottom top', scrub: true },
    }
  );

  gsap.from('.pull p', {
    y: 40,
    opacity: 0,
    duration: 1.2,
    ease: 'power2.out',
    scrollTrigger: { trigger: '.pull', start: 'top 82%' },
  });
}

/* ------------------------------------------------------------------
   03 · Taste — pinned horizontal pan with per-card reveal
   ------------------------------------------------------------------ */
function taste() {
  const section = document.querySelector('.taste');
  const track = document.querySelector('.taste__track');
  if (!section || !track) return;

  // Pinning a horizontal rail is a desktop device. On touch it fights the scroll
  // container, so phones get a native swipe rail with snap points instead.
  if (reduced.matches || window.innerWidth < 900) {
    section.classList.add('is-swipe');
    return;
  }

  const distance = () => Math.max(0, track.scrollWidth - section.clientWidth + 64);

  const pan = gsap.to(track, {
    x: () => -distance(),
    ease: 'none',
    scrollTrigger: {
      trigger: section,
      start: 'top top',
      end: () => '+=' + (distance() + window.innerHeight * 0.4),
      pin: true,
      scrub: 0.8,
      invalidateOnRefresh: true,
      anticipatePin: 1,
      onUpdate: (self) => gsap.set('.taste__bar', { scaleX: self.progress }),
    },
  });

  // Each dish image settles as it enters the horizontal viewport.
  for (const img of document.querySelectorAll('.dish__media img')) {
    gsap.fromTo(
      img,
      { scale: 1.22 },
      {
        scale: 1,
        duration: 0.9,
        ease: 'power2.out',
        scrollTrigger: { trigger: img, containerAnimation: pan, start: 'left 92%', end: 'left 45%', scrub: 0.6 },
      }
    );
  }
}

/* ------------------------------------------------------------------
   04 · Craft — sticky stack, each sheet clips open like a page
   ------------------------------------------------------------------ */
function craft() {
  const cards = gsap.utils.toArray('.craft__card');
  if (!cards.length || reduced.matches) return;

  cards.forEach((card, index) => {
    const img = card.querySelector('.craft__img img');
    const copy = card.querySelectorAll('.craft__copy > *');

    if (index > 0) {
      gsap.fromTo(
        card,
        { clipPath: 'inset(0% 0% 100% 0%)' },
        {
          clipPath: 'inset(0% 0% 0% 0%)',
          ease: 'none',
          scrollTrigger: {
            trigger: card,
            start: 'top 92%',
            end: 'top 18%',
            scrub: true,
          },
        }
      );
    }

    if (img) {
      gsap.fromTo(
        img,
        { yPercent: -6, scale: 1.06 },
        { yPercent: 6, scale: 1, ease: 'none', scrollTrigger: { trigger: card, start: 'top bottom', end: 'bottom top', scrub: true } }
      );
    }

    gsap.from(copy, {
      y: 30,
      opacity: 0,
      duration: 0.9,
      stagger: 0.08,
      ease: 'power2.out',
      scrollTrigger: { trigger: card, start: 'top 62%' },
    });
  });
}

/* ------------------------------------------------------------------
   05 · Journey — route drawn by progress, stops light up
   ------------------------------------------------------------------ */
function journey() {
  const route = document.getElementById('route');
  if (route) {
    if (reduced.matches) {
      gsap.set(route, { strokeDashoffset: 0 });
    } else {
      gsap.to(route, {
        strokeDashoffset: 0,
        ease: 'none',
        scrollTrigger: { trigger: '.journey__layout', start: 'top 72%', end: 'bottom 85%', scrub: 0.6 },
      });
    }
  }

  for (const stop of document.querySelectorAll('.stop')) {
    const dot = document.querySelector(`.map__dot[data-stop="${stop.dataset.stop}"]`);

    ScrollTrigger.create({
      trigger: stop,
      start: 'top 68%',
      end: 'bottom 40%',
      onToggle: ({ isActive }) => dot?.classList.toggle('is-on', isActive),
    });

    if (reduced.matches) continue;

    gsap.from(stop.querySelectorAll('h3, p, figure'), {
      y: 34,
      opacity: 0,
      duration: 0.95,
      stagger: 0.08,
      ease: 'power2.out',
      scrollTrigger: { trigger: stop, start: 'top 76%' },
    });

    const img = stop.querySelector('figure img');
    if (img) {
      gsap.fromTo(
        img,
        { yPercent: -10 },
        { yPercent: 0, ease: 'none', scrollTrigger: { trigger: stop, start: 'top bottom', end: 'bottom top', scrub: true } }
      );
    }
  }
}

/* ------------------------------------------------------------------
   06 · Experiences — giant gallery, panels open on intent
   ------------------------------------------------------------------ */
function experiences() {
  const tours = document.querySelectorAll('.tour');
  if (!tours.length) return;

  if (!reduced.matches) {
    gsap.from(tours, {
      y: 60,
      opacity: 0,
      duration: 1,
      stagger: 0.09,
      ease: 'power2.out',
      scrollTrigger: { trigger: '.tours', start: 'top 82%' },
    });
  }

  // Touch and keyboard both need an explicit open state; hover alone is not enough.
  for (const tour of tours) {
    tour.addEventListener('click', () => {
      const open = tour.classList.contains('is-open');
      for (const other of tours) other.classList.remove('is-open');
      tour.classList.toggle('is-open', !open);
    });
  }
}

/* ------------------------------------------------------------------
   07 · Invitation — closing image, honest demo form
   ------------------------------------------------------------------ */
function invitation() {
  if (!reduced.matches) {
    gsap.fromTo(
      '.invitation__media img',
      { yPercent: -6, scale: 1.08 },
      { yPercent: 4, scale: 1, ease: 'none', scrollTrigger: { trigger: '.invitation', start: 'top bottom', end: 'bottom top', scrub: true } }
    );

    gsap.from('.invitation__content > *', {
      y: 40,
      opacity: 0,
      duration: 1.1,
      stagger: 0.1,
      ease: 'power2.out',
      scrollTrigger: { trigger: '.invitation__content', start: 'top 80%' },
    });
  }

  const form = document.querySelector('.booking');
  const status = document.querySelector('.booking__status');
  if (!form || !status) return;

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const data = new FormData(form);
    const date = String(data.get('when') || '');
    const guests = String(data.get('guests') || '');
    const email = String(data.get('email') || '');

    const dateOk = /^\d{2}\/\d{2}\/\d{4}$/.test(date);
    if (!dateOk || !email.includes('@') || !guests) {
      status.textContent = document.documentElement.lang === 'en'
        ? 'Use dd/mm/yyyy for the date, and check the email address.'
        : 'Nhập ngày theo dạng dd/mm/yyyy và kiểm tra lại địa chỉ email.';
      return;
    }

    status.textContent = document.documentElement.lang === 'en'
      ? `Recorded locally: ${guests} guests on ${date}. This demo has no server, so nothing was sent.`
      : `Đã ghi nhận tại máy: ${guests} khách, ngày ${date}. Bản demo chưa nối máy chủ nên chưa gửi email.`;
    form.reset();
  });
}

/* ------------------------------------------------------------------
   Chapter index + top nav highlighting
   ------------------------------------------------------------------ */
function chapters() {
  const links = [...document.querySelectorAll('.chapters a')];
  const navLinks = [...document.querySelectorAll('.nav a')];
  if (!links.length) return;

  const setCurrent = (id) => {
    for (const a of links) a.classList.toggle('is-current', a.dataset.chapter === id);
    for (const a of navLinks) a.classList.toggle('is-current', a.getAttribute('href') === '#' + id);
    // Full-bleed scenes have no gutter to sit in, so the index steps aside.
    const photographic = ['hero', 'amthuc', 'langnghe', 'trainghiem', 'loimoi'];
    document.body.classList.toggle('is-fullbleed', photographic.includes(id));
  };

  // ScrollTrigger decides which chapter is current: IntersectionObserver ratios
  // are unreliable for sections taller or shorter than the viewport band.
  for (const scene of document.querySelectorAll('[data-scene]')) {
    ScrollTrigger.create({
      trigger: scene,
      start: 'top center',
      end: 'bottom center',
      onToggle: ({ isActive }) => {
        if (isActive) setCurrent(scene.dataset.scene);
      },
    });
  }
}

export function initMotion() {
  smoothScroll();
  hero(); // the entrance must exist before first paint settles
  chapters();

  // Everything below the fold is set up after the browser has painted, in two
  // chunks: one 250ms task that builds forty triggers at once is a dropped frame
  // storm, and it was measured as the page's largest long task.
  const idle = window.requestIdleCallback || ((fn) => setTimeout(fn, 1));
  idle(() => {
    heritage();
    taste();
    craft();
  });
  idle(() => {
    journey();
    experiences();
    invitation();
    ScrollTrigger.refresh();
  });

  reduced.addEventListener('change', () => location.reload());

  // A font swap moves every measured start, so refresh once when fonts settle.
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(() => ScrollTrigger.refresh());
  }
}
