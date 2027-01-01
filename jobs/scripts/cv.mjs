// The person's CV, shared by both apps: where it is kept, reading it from a file, and what it adds to a role's score.
// Everything happens on the device. The file is never sent anywhere.

// ---------- the skills it looks for ----------
// The same words are looked for in the CV and in the advert. Tools come first, because they say the most.
const SKILLS = [
  ['Power BI', /\bpower\s?bi\b/i], ['SQL', /\bsql\b/i], ['Python', /\bpython\b/i], ['Tableau', /\btableau\b/i],
  ['Excel', /\b(Excel|EXCEL)\b(?! (in|at|within)\b)/], ['R', /(^|[\s,(/])R(?=[\s,)/.;]|$)(?! ?& ?D)/m], ['SAP', /\bSAP\b/], ['DAX', /\bDAX\b/], ['Power Query', /\bpower query\b/i],
  ['Looker', /\blooker\b/i], ['Azure', /\bazure\b/i], ['AWS', /\bAWS\b/], ['Salesforce', /\bsalesforce\b/i], ['VBA', /\bVBA\b/], ['Jira', /\bjira\b/i], ['Agile', /\bagile\b/i], ['Sage', /\bSage\b/], ['Xero', /\bxero\b/i],
  ['Data modelling', /\bdata model(l)?ing\b/i], ['Dashboards', /\bdashboards?\b/i], ['KPI reporting', /\bKPIs?\b/i], ['Forecasting', /\bforecast(s|ing)?\b/i], ['Data quality', /\bdata (quality|integrity|cleansing|accuracy)\b/i],
  ['Requirements gathering', /\brequirements?[- ](gathering|elicitation|analysis)\b|\bgather(s|ed|ing)? requirements\b/i], ['Process improvement', /\bprocess (improvements?|mapping|re-?design)\b|\bimprov(e|es|ing) (business )?processes\b/i],
  ['Stakeholder engagement', /\bstakeholders?\b/i], ['UAT', /\bUAT\b|\buser acceptance test/i], ['User stories', /\buser stories\b/i], ['Pricing analysis', /\bpricing\b/i], ['Margin analysis', /\bmargins?\b|\bprofitability\b/i], ['Supply chain', /\bsupply chain\b/i], ['Logistics', /\blogistics\b/i],
  ['Stock control', /\bstock (control|management|discrepanc\w+|reconciliation|taking)\b|\binventory\b/i], ['Forklift', /\bfork[- ]?lift\b/i], ['Order picking', /\b(order )?pick(ing|ers?)\b.{0,20}\b(pack|dispatch)/i], ['Food safety', /\bfood[- ](safety|hygiene)\b|\bHACCP\b/i], ['Cleaning', /\bclean(ing|er)\b/i],
  ['Personal care', /\bpersonal care\b/i], ['Medication', /\bmedication\b/i], ['Care plans', /\bcare plans?\b/i], ['Safeguarding', /\bsafeguarding\b/i], ['Manual handling', /\b(manual|moving and) handling\b/i],
  ['Customer service', /\bcustomer (service|queries|care)\b/i], ['Cash handling', /\bcash handling\b|\btills?\b/i], ['Food preparation', /\bfood prep(aration)?\b/i],
];
export const skillsIn = (text) => { const t = String(text || ''); return SKILLS.filter(([, re]) => re.test(t)).map(([name]) => name); };

// Reading an advert once is enough, however many times the CV changes.
const seen = new Map();
function askedFor(job) {
  const text = `${job.title} ${job.summary || ''}`, had = seen.get(job.id);
  if (had && had.text === text) return had.skills;
  const skills = skillsIn(text);
  seen.set(job.id, { text, skills });
  return skills;
}

// A role never loses points here, because many adverts are too short to name the skills. Each shared skill adds 0.2, up to 0.8.
export function withCv(job, mine) {
  if (!mine.length) return job;
  const asked = askedFor(job), fits = mine.filter((s) => asked.includes(s));
  if (!fits.length) return job;
  const score = Math.round(Math.max(0, Math.min(5, (job.score ?? 0) + Math.min(.8, fits.length * .2))) * 10) / 10;
  return { ...job, score, fits, reasons: [...(job.reasons || []), `Matches your CV: ${fits.join(', ')}`] };
}

// Job Radar's own way: the CV decides the top of the list. Title, pay and place give up 0.7, and shared skills win back up to 1.5.
// A tool the advert names counts for more than a general skill.
const TOOLS = new Set(['Power BI', 'SQL', 'Python', 'Tableau', 'Excel', 'R', 'SAP', 'DAX', 'Power Query', 'Looker', 'Azure', 'AWS', 'Salesforce', 'VBA']);
export function scoreWithCv(job, mine) {
  if (!mine.length) return job;
  const asked = askedFor(job), fits = mine.filter((s) => asked.includes(s));
  const won = Math.min(1.5, fits.reduce((n, s) => n + (TOOLS.has(s) ? .3 : .15), 0));
  const score = Math.round(Math.max(0, Math.min(5, (job.score ?? 0) - .7 + won)) * 10) / 10;
  return fits.length ? { ...job, score, fits, reasons: [...(job.reasons || []), `Matches your CV: ${fits.join(', ')}`] } : { ...job, score };
}

// ---------- where it is kept ----------
const KEY = 'radar.cv', OLD = ['jr.cv', 'sr.cv'];
const read = (k) => { try { return JSON.parse(localStorage.getItem(k)) || null; } catch { return null; } };
const write = (k, v) => { try { if (v) localStorage.setItem(k, JSON.stringify(v)); else localStorage.removeItem(k); return true; } catch { return false; } };
export const stampOf = (text) => { let h = 0x811c9dc5; for (const c of String(text || '').replace(/\s+/g, ' ').trim()) { h ^= c.codePointAt(0); h = Math.imul(h, 0x01000193) >>> 0; } return h.toString(36); };

// `own` is the key this app used before the two shared one CV. It still counts until a new CV is saved.
export function savedCv(own) {
  const cv = read(KEY);
  if (cv?.text) return cv;
  if (cv?.cleared) return null;
  const old = read(own);
  return typeof old === 'string' && old.trim() ? { text: old } : null;
}
export function saveCv(text, file = '') {
  const cv = { text, file, at: new Date().toISOString().slice(0, 10), stamp: stampOf(text) };
  if (!write(KEY, cv)) return null;
  OLD.forEach((k) => write(k, null));
  return cv;
}
export function removeCv() {
  const kept = [KEY, ...OLD].map((k) => [k, read(k)]);
  kept.forEach(([k]) => write(k, null));
  return () => kept.forEach(([k, v]) => write(k, v));
}
// Cleared on purpose, so the built-in CV does not step back in. Returns a function that puts everything back.
export function clearCv() { const back = removeCv(); write(KEY, { cleared: true }); return () => { removeCv(); back(); }; }
export const isCleared = () => Boolean(read(KEY)?.cleared);
// Were these documents written from another CV? Ones from before the stamp was kept go by their date.
export const olderCv = (docs, text) => (!text ? false : docs.from ? docs.from !== stampOf(text) : Boolean(read(KEY)?.at && docs.updated && docs.updated < read(KEY).at));

// ---------- reading a file ----------
const problem = (message) => Object.assign(new Error(message), { userMessage: message });
const plain = (xml) => xml.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16))).replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(+d)).replace(/&amp;/g, '&');
export const tidy = (t) => String(t).replace(/\r\n?/g, '\n').replace(/[\u00a0\u2007\u202f]/g, ' ').replace(/[\u200b-\u200d\ufeff\u00ad]/g, '').replace(/[ \t]+/g, ' ').replace(/ *\n */g, '\n').replace(/^[•●▪◦\uf0b7]\s*/gm, '- ').replace(/\n{3,}/g, '\n\n').trim();

// Word's own format, one paragraph to a line.
export function wordText(xml) {
  return xml.replace(/<mc:Fallback[\s\S]*?<\/mc:Fallback>/g, '').split(/<\/w:p>/).map((p) => {
    const words = plain([...p.matchAll(/<w:t(?: [^>]*)?>([^<]*)<\/w:t>|<w:(tab|br|cr)\b[^>]*\/>/g)].map((m) => (m[2] ? (m[2] === 'tab' ? ' ' : '\n') : m[1])).join('')).trim();
    if (!words) return '';
    const style = /<w:pStyle w:val="([^"]*)"/.exec(p)?.[1] || '';
    return /^(heading|title)/i.test(style) ? `\n## ${words}` : /<w:numPr>/.test(p) || /^list/i.test(style) ? `- ${words}` : words;
  }).join('\n');
}
// A .docx is a zip. This opens the few parts that hold the words.
async function unzip(buf, wanted) {
  const v = new DataView(buf), out = new Map(), names = new TextDecoder();
  let end = buf.byteLength - 22;
  while (end >= 0 && v.getUint32(end, true) !== 0x06054b50) end -= 1;
  if (end < 0) throw new Error('not a zip');
  let at = v.getUint32(end + 16, true);
  for (let n = v.getUint16(end + 10, true); n > 0; n -= 1) {
    const method = v.getUint16(at + 10, true), size = v.getUint32(at + 20, true), len = v.getUint16(at + 28, true), start = v.getUint32(at + 42, true);
    const name = names.decode(new Uint8Array(buf, at + 46, len));
    if (wanted.test(name)) {
      const from = start + 30 + v.getUint16(start + 26, true) + v.getUint16(start + 28, true);
      const part = new Blob([new Uint8Array(buf, from, size)]);
      out.set(name, await (method === 0 ? part.text() : new Response(part.stream().pipeThrough(new DecompressionStream('deflate-raw'))).text()));
    }
    at += 46 + len + v.getUint16(at + 30, true) + v.getUint16(at + 32, true);
  }
  return out;
}
async function fromWord(buf) {
  const parts = await unzip(buf, /^word\/(document|header\d*)\.xml$/);
  if (!parts.has('word/document.xml')) throw new Error('not a Word file');
  const body = wordText(parts.get('word/document.xml'));
  const heads = [...new Set([...parts].filter(([n]) => n.includes('header')).map(([, x]) => tidy(wordText(x))).filter((t) => t && !tidy(body).includes(t)))];
  return [...heads, body].join('\n');
}
async function fromPdf(buf) {
  // The reader is large, so it loads only when someone attaches a PDF. It runs on the page, with no worker.
  const [pdf, worker] = await Promise.all([import('../vendor/pdf.min.mjs'), import('../vendor/pdf.worker.min.mjs')]);
  globalThis.pdfjsWorker = worker;
  const task = pdf.getDocument({ data: new Uint8Array(buf), isEvalSupported: false, useSystemFonts: true, disableFontFace: true, verbosity: 0 });
  try {
    const doc = await task.promise, pages = [];
    for (let n = 1; n <= Math.min(doc.numPages, 12); n += 1) {
      const { items } = await (await doc.getPage(n)).getTextContent();
      const lines = items.map((i) => (i.str ?? '') + (i.hasEOL ? '\n' : '')).join('').split('\n');
      pages.push(lines.filter((l) => !/^\s*(.{0,40}\|\s*\d+|page \d+( of \d+)?|\d{1,2})\s*$/i.test(l)).join('\n'));   // without page numbers
    }
    return pages.join('\n');
  } finally { task.destroy(); }
}
export async function readCvFile(file) {
  const kind = /\.([a-z0-9]+)$/i.exec(file.name)?.[1]?.toLowerCase() || '';
  if (file.size > 10e6) throw problem('That file is over 10 MB. Save a smaller copy and attach that.');
  if (!['pdf', 'docx', 'txt', 'md'].includes(kind)) throw problem(`${kind ? `A .${kind} file` : 'That file'} will not open here. Save your CV as a PDF or a Word .docx file.`);
  let text;
  try {
    text = kind === 'pdf' ? await fromPdf(await file.arrayBuffer()) : kind === 'docx' ? await fromWord(await file.arrayBuffer()) : await file.text();
  } catch (e) {
    throw problem(e?.name === 'PasswordException' ? 'That PDF has a password. Save a copy without one and attach that.' : typeof navigator !== 'undefined' && navigator.onLine === false && kind === 'pdf' ? 'Connect to the internet once to read a PDF.' : 'That file did not open. Try saving it again, or paste the text instead.');
  }
  text = tidy(text);
  if (text.length < 120) throw problem('No words were found in that file. It may be a scan or a picture. Attach the Word version, or paste the text instead.');
  return text;
}

// ---------- the search after a save ----------
// Fetches the newest roles, reads every advert again against the CV, then hands over to Today. The count on screen is the real one.
const wait = (ms) => new Promise((r) => { setTimeout(r, ms); });
export async function searchWithCv({ text, load, roles, match, matched, home }) {
  const box = document.getElementById('cv-search'), line = document.getElementById('cv-search-line'), bar = document.getElementById('cv-search-bar');
  const step = (words, part) => { line.textContent = words; bar.style.setProperty('--part', part); };
  const stay = (e) => e.preventDefault();               // it takes about two seconds, so Escape does not leave it half done
  box.addEventListener('cancel', stay);
  step('Getting the newest roles', .08);
  box.showModal();
  let got = 'offline';
  try {
    [got] = await Promise.all([load().catch(() => 'offline'), wait(600)]);
    const list = roles(), mine = skillsIn(text), batch = Math.max(40, Math.ceil(list.length / 24));
    seen.clear();
    for (let i = 0; i < list.length; i += batch) {
      list.slice(i, i + batch).forEach(askedFor);
      const n = Math.min(list.length, i + batch);
      step(`${n.toLocaleString('en-GB')} of ${list.length.toLocaleString('en-GB')} adverts checked against ${mine.length} skill${mine.length === 1 ? '' : 's'}`, .15 + .7 * (n / list.length));
      await wait(24);
    }
    step('Choosing your roles for today', 1);
    match();
    await wait(450);
  } finally { box.close(); box.removeEventListener('cancel', stay); }
  home();
  const n = matched();
  const words = n ? `${n.toLocaleString('en-GB')} role${n === 1 ? ' matches' : 's match'} your CV` : 'CV saved. No role names your skills yet';
  return got === 'offline' ? `${words}. You are offline, so these are the last roles loaded` : words;
}

// ---------- the panel in Settings ----------
// It shows one thing at a time: the CV in use, or an empty place to attach or paste one.
// `fallback()` is the CV used when none is saved. `search(text)` runs after a save and returns the line to show.
// `changed()` runs after an undo or a clear, so the app can score its roles again.
export function cvPanel({ own, toast, busy, fallback = () => '', changed, search }) {
  const $ = (id) => document.getElementById(id), box = $('cv-text'), note = $('cv-note'), pick = $('cv-file'), label = pick.closest('label'), saveBtn = $('cv-save');
  let waiting = null;                                   // a file that has been read but not saved: { text, file }
  const say = (text, bad = false) => { note.textContent = text; note.classList.toggle('bad', bad); };
  const count = (text) => { const n = skillsIn(text).length; return n ? `${n} skill${n === 1 ? '' : 's'} found` : 'No skills from the list found'; };
  const day = (iso) => new Date(`${iso}T12:00:00`).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
  function draw() {
    const cv = savedCv(own), built = !cv && !isCleared() && fallback();
    const show = waiting || cv || (built ? { text: built, file: 'Built-in CV' } : null);
    $('cv-card').hidden = !show;
    $('cv-empty').hidden = Boolean(show);
    $('cv-clear').hidden = !show;
    saveBtn.hidden = show ? !waiting : !box.value.trim();
    if (show) {
      $('cv-name').textContent = show.file || 'Pasted CV';
      $('cv-about').textContent = `${count(show.text)}${waiting ? '. Not saved yet' : cv?.at ? `. Saved ${day(cv.at)}` : ''}`;
    }
    $('val-cv').textContent = waiting ? 'Not saved yet' : cv ? (cv.file ? 'Attached' : 'Pasted') : built ? 'Built in' : 'None yet';
  }
  box.addEventListener('input', () => { say(''); draw(); });
  // Save, search every role with the new CV, then go back to Today.
  saveBtn.addEventListener('click', async () => {
    const next = waiting || { text: box.value.trim(), file: '' };
    if (!next.text) return;
    const back = removeCv();
    if (!saveCv(next.text, next.file)) { back(); say('This browser would not save it. Turn off private browsing and try again.', true); return; }
    busy(saveBtn, true); saveBtn.disabled = true;
    const result = await search(next.text);
    busy(saveBtn, false); saveBtn.disabled = false;
    waiting = null; box.value = ''; say(''); draw();
    toast(result, { undone: 'Your last CV is back', undo: () => { removeCv(); back(); draw(); changed(); } });
  });
  pick.addEventListener('change', async () => {
    const chosen = pick.files[0];
    pick.value = '';
    if (!chosen) return;
    busy(label, true); say(`Reading ${chosen.name}`);
    try { waiting = { text: await readCvFile(chosen), file: chosen.name }; say(''); draw(); } catch (e) { say(e.userMessage || 'That file did not open. Paste the text instead.', true); }
    busy(label, false);
  });
  $('cv-clear').addEventListener('click', () => {
    if (waiting) { waiting = null; draw(); return; }    // a file that was never saved: only the choice is dropped
    const back = clearCv();
    box.value = ''; say(''); draw(); changed();
    toast('CV cleared', { undone: 'Your CV is back', undo: () => { back(); draw(); changed(); } });
  });
  window.addEventListener('storage', (e) => { if (e.key === KEY) { draw(); changed(); } });   // saved in the other app, open in another tab
  return { draw };
}
