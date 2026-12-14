// Bilingual VI/EN. Copy lives in the markup as data-vi / data-en so the page is
// correct before JS runs and never drifts out of sync with a dictionary.

const STORAGE_KEY = 'hanoi.lang';

const TITLES = {
  vi: 'Hà Nội — Ngàn năm, một hành trình',
  en: 'Hanoi — A thousand years, one journey',
};

const BODY_CLASS = { vi: 'lang-vi', en: 'lang-en' };

function apply(lang) {
  const target = lang === 'en' ? 'en' : 'vi';
  document.documentElement.lang = target;
  document.title = TITLES[target];

  for (const el of document.querySelectorAll('[data-vi][data-en]')) {
    const value = el.dataset[target];
    if (value != null) el.textContent = value;
  }

  for (const btn of document.querySelectorAll('.lang__btn')) {
    const active = btn.dataset.lang === target;
    btn.classList.toggle('is-active', active);
    btn.setAttribute('aria-pressed', String(active));
  }

  document.body.classList.remove(BODY_CLASS.vi, BODY_CLASS.en);
  document.body.classList.add(BODY_CLASS[target]);
}

export function initLanguage() {
  let saved = null;
  try {
    saved = localStorage.getItem(STORAGE_KEY);
  } catch {
    saved = null;
  }

  // Vietnamese is the authored voice, so it is the default rather than the browser language.
  apply(saved === 'en' ? 'en' : 'vi');


  for (const btn of document.querySelectorAll('.lang__btn')) {
    btn.addEventListener('click', () => {
      const lang = btn.dataset.lang;
      apply(lang);
      try {
        localStorage.setItem(STORAGE_KEY, lang);
      } catch {
        /* storage blocked, session-only */
      }
    });
  }

}
