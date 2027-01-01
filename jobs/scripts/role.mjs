// The details of one role: the facts, why it scored as it did, and the advert to read. Apply sits here, once there is something to go on.
import { el, icon, busy, desk } from './ui.mjs';

const SIGNS = { amp: '&', pound: '£', nbsp: ' ', quot: '"', apos: "'", lt: '<', gt: '>', ndash: '–', mdash: '–', rsquo: '’', lsquo: '‘', bull: '•' };
const plain = (s) => String(s || '').replace(/&(?:#(\d+)|([a-z]+));/gi, (m, n, w) => (n ? String.fromCodePoint(Math.min(Number(n), 0x10ffff)) : SIGNS[w.toLowerCase()] ?? m));

// Adverts arrive as plain text. Bullets become lists, and one long block is broken into short paragraphs.
export function blocks(text) {
  const lines = plain(text).split(/\n+/).map((s) => s.trim()).filter(Boolean);
  const parts = [];
  for (const line of lines) {
    const bullet = /^[-*•·▪]\s+(.*)/.exec(line);
    const last = parts[parts.length - 1];
    if (bullet) { if (last?.list) last.list.push(bullet[1]); else parts.push({ list: [bullet[1]] }); continue; }
    if (line.length < 420) { parts.push({ text: line }); continue; }
    let run = '';
    for (const s of line.split(/(?<=[.!?])\s+(?=[A-Z£•])/)) {
      if (run && run.length + s.length > 320) { parts.push({ text: run }); run = ''; }
      run += (run ? ' ' : '') + s;
    }
    if (run) parts.push({ text: run });
  }
  return parts;
}

// The first words of an advert that say something, without the headings that adverts tend to start with.
export function opening(text, title = '') {
  let t = plain(text).replace(/\s+/g, ' ').trim();
  for (let n = 0; n < 3; n += 1) {
    if (title && t.toLowerCase().startsWith(title.toLowerCase())) t = t.slice(title.length).replace(/^[\s:\-–.,|]+/, '');
    t = t.replace(/^(job description|job summary|job title|job purpose|role overview|overview|description|summary|about the role|about the job|the role|the opportunity|more about the role|who we are|about us)\b\s*[:\-–.]*\s*(?=[A-Z£])/i, '');
  }
  return t.length > 24 ? t.slice(0, 220) : '';
}

const full = new Map();   // adverts read this session, so opening a role again is instant
export const advertOf = (j) => full.get(j.id) || j.summary || '';
async function readAdvert(j) {
  if (full.has(j.id)) return true;
  try {
    const res = await fetch(`/.netlify/functions/advert?url=${encodeURIComponent(j.url)}`, { cache: 'no-store' });
    const data = await res.json();
    if (!data.ok || !data.text || data.text.length <= (j.summary || '').length) return false;
    full.set(j.id, data.text);
    return true;
  } catch { return false; }
}

// `view(job)` gives the parts the app already draws on its cards: { pay, hourly, chips, reasons, notes, tracked }.
export function rolePage(dialog, { view, onApply, onStatus, close }) {
  const body = dialog.querySelector('.role-body'), foot = dialog.querySelector('.role-foot');
  let job = null;
  const advert = el('div', { class: 'role-advert' }), note = el('p', { class: 'hint', role: 'status' });

  const write = () => advert.replaceChildren(...blocks(advertOf(job)).map((b) => (b.list ? el('ul', {}, ...b.list.map((t) => el('li', { text: t }))) : el('p', { text: b.text }))));
  function facts() {
    const v = view(job);
    const mark = el('button', { type: 'button', class: `btn ic pick${v.tracked ? ' on' : ''}`, 'aria-haspopup': 'menu', 'aria-expanded': 'false', 'aria-label': `Status: ${v.tracked || 'not tracked'}`, title: v.tracked || 'Save or hide', onclick: () => onStatus(mark, job) }, icon('mark'));
    body.querySelector('.role-facts').replaceChildren(...[
      el('p', { class: 'pay' }, el('strong', { text: v.pay }), v.hourly ? el('span', { class: 'alt', text: ` ${v.hourly}` }) : null),
      v.chips,
      v.reasons.length ? el('ul', { class: 'reasons' }, ...v.reasons.map((r) => el('li', { text: r }))) : null,
      ...(v.notes || []).map((t) => el('p', { class: 'hint', text: t })),
    ].filter(Boolean));
    foot.replaceChildren(
      el('button', { type: 'button', class: 'btn primary', text: 'Apply for role', onclick: () => onApply(job) }), mark,
      el('a', { class: 'btn ic', href: /^https:\/\//i.test(job.url) ? job.url : '#', target: '_blank', rel: 'noopener noreferrer', 'aria-label': `Open the advert on ${job.source}`, title: 'Open the advert' }, icon('out')));
  }

  dialog.querySelector('.ap-back').addEventListener('click', close);
  dialog.addEventListener('cancel', (e) => { e.preventDefault(); close(); });
  dialog.addEventListener('close', () => document.documentElement.classList.remove('docked'));
  // A pane is not modal, so Escape has to be read by hand. An open menu or page above it goes first.
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && dialog.open && dialog.classList.contains('pane') && !e.defaultPrevented && !document.querySelector('.menu, dialog[open]:not(.pane)')) close(); });
  return {
    get job() { return dialog.open ? job : null; },
    refresh() { if (dialog.open && job) facts(); },
    open(j, posted) {
      job = j;
      const head = el('h2', { id: 'role-title', class: 'ap-h', tabindex: '-1', text: j.title });
      body.replaceChildren(
        el('div', {}, head, el('p', { class: 'co', text: j.company }), el('p', { class: 'where', text: j.town || j.location || 'UK' })),
        el('div', { class: 'role-facts' }),
        el('section', {}, el('h3', { text: 'The advert' }), advert, note, el('p', { class: 'hint', text: `${j.source}, posted ${posted}` })));
      facts();
      write();
      const have = full.has(j.id);
      note.textContent = have ? '' : 'Reading the rest of the advert…';
      busy(note, !have);
      if (!dialog.open) {
        dialog.classList.toggle('pane', desk.matches);
        document.documentElement.classList.toggle('docked', desk.matches);
        if (desk.matches) dialog.show(); else dialog.showModal();     // beside the list, or over it
      }
      dialog.scrollTop = 0;
      head.focus({ preventScroll: true });
      if (have) return;
      readAdvert(j).then((ok) => {
        if (job !== j) return;
        busy(note, false);
        if (ok) write();
        note.textContent = ok ? '' : `${advertOf(j) ? 'This is the start of the advert. ' : ''}${j.source} did not share the full text here. Open it with the arrow below.`;
      });
    },
  };
}
