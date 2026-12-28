import { settings, set } from '../state.js';
import { t, changeLanguage } from '../i18n.js';

const LEVELS = ['A1', 'A2', 'B1', 'B2', 'C1'];
const GOALS = [10, 20, 30];
const TOTAL = 3;
let step = 0;
let box;

export function startOnboarding(overlay, onDone) {
  box = overlay;
  step = 0;
  box.hidden = false;
  draw(onDone);
}

export function redrawOnboarding(onDone) { if (box && !box.hidden) draw(onDone); }

function choice(attrs, inner, selected) {
  return `<button type="button" class="choice" aria-pressed="${selected}" ${attrs}>${inner}</button>`;
}

function draw(onDone) {
  let title, sub, body;
  if (step === 0) {
    title = t('ob.langTitle'); sub = t('ob.langSub');
    body = choice('data-lang="en"', '<span class="name">English</span>', settings.lang === 'en') +
           choice('data-lang="ar"', '<span class="name">العربية</span>', settings.lang === 'ar');
  } else if (step === 1) {
    title = t('ob.levelTitle'); sub = t('ob.levelSub');
    body = LEVELS.map(l => choice(`data-level="${l}"`,
      `<span class="code">${l}</span><span><span class="name">${t('level.' + l + '.name')}</span><br><span class="desc">${t('level.' + l + '.desc')}</span></span>`,
      settings.level === l)).join('');
  } else {
    title = t('ob.goalTitle'); sub = t('ob.goalSub');
    body = GOALS.map(g => choice(`data-goal="${g}"`, `<span class="name">${t('goal.min', { n: g })}</span>`, settings.goal === g)).join('');
  }

  box.innerHTML = `
    <div class="sheet" role="dialog" aria-modal="true" aria-label="${title}">
      <span class="step">${t('ob.step', { n: step + 1, total: TOTAL })}</span>
      <div><h1>${title}</h1><p class="sub">${sub}</p></div>
      <div class="grow">${body}</div>
      <div class="actions">
        ${step > 0 ? `<button class="btn ghost" data-act="back">${t('ob.back')}</button>` : '<span></span>'}
        <button class="btn" data-act="next">${step === TOTAL - 1 ? t('ob.start') : t('ob.next')}</button>
      </div>
    </div>`;

  box.querySelectorAll('[data-lang]').forEach(b => b.onclick = () => changeLanguage(b.dataset.lang));
  box.querySelectorAll('[data-level]').forEach(b => b.onclick = () => { set({ level: b.dataset.level }); draw(onDone); });
  box.querySelectorAll('[data-goal]').forEach(b => b.onclick = () => { set({ goal: Number(b.dataset.goal) }); draw(onDone); });
  box.querySelector('[data-act="back"]')?.addEventListener('click', () => { step--; draw(onDone); });
  box.querySelector('[data-act="next"]').onclick = () => {
    if (step < TOTAL - 1) { step++; draw(onDone); return; }
    set({ onboarded: true });
    box.hidden = true; box.innerHTML = '';
    onDone();
  };
}
