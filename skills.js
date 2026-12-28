import { t } from '../i18n.js';
import { icon } from '../ui/components.js';
import { count } from '../db/database.js';
import { stale } from '../ui/text.js';

const SKILLS = [
  ['reading', 'read', 'nav.reading', 'skills.reading', 'readings'],
  ['writing', 'pencil', 'nav.writing', 'skills.writing', 'exercises'],
  ['listening', 'listen', 'nav.listening', 'skills.listening', 'dialogues'],
  ['speaking', 'mic', 'nav.speaking', 'skills.speaking', 'speaking']
];

export async function render(el) {
  const rid = el.dataset.rid;
  const nums = await Promise.all(SKILLS.map(s => count(s[4]).catch(() => 0)));
  if (stale(el, rid)) return;
  el.innerHTML = `<div class="page-head"><h1>${t('skills.title')}</h1><p>${t('skills.sub')}</p></div>
    <div class="list">${SKILLS.map((s, i) => `
      <a class="skill-card" href="#/${s[0]}">${icon(s[1], 28)}
        <span class="grow"><span class="w">${t(s[2])}</span><br><span class="tr">${t(s[3])}</span></span>
        <span class="lvl">${nums[i]}</span></a>`).join('')}</div>`;
}
