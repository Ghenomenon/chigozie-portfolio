// Sponsor Radar's logo as a clock.
import { moving } from '../../jobs/scripts/ui.mjs';
import { clock, markNow } from '../../jobs/scripts/today.mjs';

// The logo is a certificate. An amber line travels along its edge through the hour and arrives at the seal, as a sponsored job leads towards a settled place.
// The three lines written on it are the day's picks: a line's dot goes hollow once the role is dealt with.
export function certificate(root, when, onHour) {
  const run = root.querySelector('.run'), lead = root.querySelector('.lead'), blips = root.querySelector('.blips'), check = root.querySelector('.check');
  const length = run.getTotalLength();
  const at = (minute) => { const p = run.getPointAtLength(length * minute / 60); return `translate(${p.x.toFixed(1)}px, ${p.y.toFixed(1)}px)`; };
  let minute = 0, list = [], from = 0;
  // The certificate has three lines, so its dots show the pick in the middle and its neighbours.
  const draw = (i = 0) => { from = Math.max(0, Math.min(Math.floor(i / 3) * 3, list.length - 3)); blips.innerHTML = list.slice(from, from + 3).map((p, k) => `<circle cx="22" cy="${31 + k * 14}" r="4.5"${p.done ? ' class="done"' : ''}/>`).join(''); markNow(blips, i - from); };
  const tick = clock(when, (now) => { minute = now.getMinutes(); run.style.strokeDasharray = `${minute} 60`; lead.style.transform = at(minute); }, onHour);
  return {
    // The whole journey at once: along the edge to the seal, and then the tick.
    sweep() {
      tick();
      if (!moving()) return;
      const steps = Array.from({ length: 31 }, (_, i) => i * 2);
      run.animate([{ strokeDasharray: '0 60' }, { strokeDasharray: '60 0', offset: .8 }, { strokeDasharray: `${minute} 60` }], { duration: 1100, easing: 'ease-in-out' });
      lead.animate(steps.map((m) => ({ transform: at(m) })), { duration: 880, easing: 'ease-in-out' });
      check.animate([{ strokeDashoffset: 1 }, { strokeDashoffset: 0 }], { duration: 300, delay: 760, easing: 'ease-out', fill: 'backwards' });
    },
    point: draw,
    show(all) { list = all; draw(from); },
  };
}
