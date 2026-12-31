// Job sites send some characters as codes, such as &#163; for a pound sign. This turns them back, for both apps.
const NAMED = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', pound: '£', euro: '€', rsquo: '’', lsquo: '‘', ldquo: '“', rdquo: '”', ndash: '–', mdash: '—', hellip: '…', bull: '•', eacute: 'é', trade: '™', reg: '®', copy: '©' };
const point = (n) => (n > 0 && n <= 0x10ffff && !(n >= 0xd800 && n <= 0xdfff) ? (n === 160 ? ' ' : String.fromCodePoint(n)) : '');
export const decodeCodes = (text) => String(text ?? '').replace(/&amp;(?=#|[a-z]+;)/gi, '&')
  .replace(/&(?:#x([0-9a-f]{1,6})|#(\d{1,7})|([a-z]+));/gi, (all, hex, dec, name) => (hex ? point(parseInt(hex, 16)) : dec ? point(+dec) : NAMED[name.toLowerCase()] ?? all));

// The words people read on a role, put right when a feed made before this fix is loaded.
export const readable = (job) => (/&(#|[a-z]+;)/i.test(`${job.title} ${job.company} ${job.location} ${job.summary}`)
  ? { ...job, ...Object.fromEntries(['title', 'company', 'location', 'summary'].filter((k) => typeof job[k] === 'string').map((k) => [k, decodeCodes(job[k])])) } : job);
