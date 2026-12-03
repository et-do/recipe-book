/**
 * Cooking aids on a recipe page (see RecipeMethod.astro and the recipe page):
 * - steps you tap to check off (remembered per recipe; the next one is marked)
 * - timers on steps with a time: tap to start, tap to cancel; when one ends
 *   it chimes until tapped. Kept across reloads (iOS reloads background tabs)
 *   and listed in a tray so they stay visible while you scroll.
 * - clock times for the "Then" steps from a chosen start time
 * - "Keep screen on" (Screen Wake Lock), so the screen doesn't sleep mid-recipe
 */

const root = document.querySelector<HTMLElement>('[data-cook]');
if (root) setup(root);

function store<T>(key: string, fallback: T): { get(): T; set(v: T): void } {
  return {
    get() {
      try {
        return (JSON.parse(localStorage.getItem(key) ?? 'null') as T) ?? fallback;
      } catch {
        return fallback;
      }
    },
    set(v) {
      try {
        localStorage.setItem(key, JSON.stringify(v));
      } catch {
        /* not remembered */
      }
    },
  };
}

function setup(root: HTMLElement) {
  const slug = root.dataset.cook!;
  const steps = [...root.querySelectorAll<HTMLElement>('li[data-step]')];

  // ---------- check off steps ----------
  const done = store<number[]>(`steps:${slug}`, []);
  const paintSteps = () => {
    const set = new Set(done.get());
    let next: HTMLElement | undefined;
    for (const li of steps) {
      const on = set.has(Number(li.dataset.step));
      li.classList.toggle('done', on);
      li.querySelector('[data-check]')?.setAttribute('aria-pressed', String(on));
      if (!on && !next) next = li;
    }
    for (const li of steps) li.classList.toggle('next', li === next && set.size > 0);
    const reset = document.querySelector<HTMLElement>('[data-reset-steps]');
    if (reset) reset.hidden = set.size === 0;
  };
  root.addEventListener('click', (e) => {
    const btn = (e.target as HTMLElement).closest<HTMLElement>('[data-check]');
    if (!btn) return;
    const n = Number(btn.closest<HTMLElement>('li')!.dataset.step);
    const set = new Set(done.get());
    if (set.has(n)) set.delete(n);
    else set.add(n);
    done.set([...set]);
    paintSteps();
  });
  document.querySelector('[data-reset-steps]')?.addEventListener('click', () => {
    done.set([]);
    paintSteps();
  });
  paintSteps();

  // ---------- timers ----------
  const saved = store<Record<string, number>>(`timers:${slug}`, {});
  const tray = document.createElement('div');
  tray.className = 'timer-tray';
  tray.setAttribute('aria-live', 'polite');
  document.body.append(tray);
  let audio: AudioContext | undefined;
  let chimeLoop: number | undefined;

  const fmt = (ms: number) => {
    const s = Math.max(0, Math.ceil(ms / 1000));
    const h = Math.floor(s / 3600);
    const m = Math.floor((s % 3600) / 60);
    const ss = String(s % 60).padStart(2, '0');
    return h ? `${h}:${String(m).padStart(2, '0')}:${ss}` : `${m}:${ss}`;
  };
  const chime = () => {
    if (!audio) return;
    const t = audio.currentTime;
    for (const [k, f] of [880, 1175, 1568].entries()) {
      const o = audio.createOscillator();
      const g = audio.createGain();
      o.frequency.value = f;
      g.gain.setValueAtTime(0.0001, t + k * 0.18);
      g.gain.exponentialRampToValueAtTime(0.35, t + k * 0.18 + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, t + k * 0.18 + 0.5);
      o.connect(g).connect(audio.destination);
      o.start(t + k * 0.18);
      o.stop(t + k * 0.18 + 0.55);
    }
    navigator.vibrate?.([200, 100, 200]);
  };
  const buttons = () => [...root.querySelectorAll<HTMLButtonElement>('[data-timer]')];
  const stepOf = (b: HTMLElement) => b.closest<HTMLElement>('li')!.dataset.step!;

  const tick = () => {
    const timers = saved.get();
    const now = Date.now();
    let ringing = false;
    tray.innerHTML = '';
    for (const b of buttons()) {
      const end = timers[stepOf(b)];
      const text = b.querySelector('[data-timer-text]')!;
      b.classList.toggle('running', end !== undefined && end > now);
      b.classList.toggle('ringing', end !== undefined && end <= now);
      if (end === undefined) {
        text.textContent = b.dataset.original ??= text.textContent ?? '';
        continue;
      }
      text.textContent = end > now ? fmt(end - now) : 'Done';
      if (end <= now) ringing = true;
      const pill = document.createElement('button');
      pill.type = 'button';
      pill.className = end > now ? 'pill' : 'pill ringing';
      pill.innerHTML = `<span>${b.dataset.label}</span><b>${end > now ? fmt(end - now) : 'Done'}</b>`;
      pill.addEventListener('click', () => b.closest('li')!.scrollIntoView({ behavior: 'smooth', block: 'center' }));
      tray.append(pill);
    }
    tray.hidden = tray.childElementCount === 0;
    if (ringing && chimeLoop === undefined) {
      chime();
      chimeLoop = window.setInterval(chime, 2500);
    }
    if (!ringing && chimeLoop !== undefined) {
      clearInterval(chimeLoop);
      chimeLoop = undefined;
    }
  };
  root.addEventListener('click', (e) => {
    const b = (e.target as HTMLElement).closest<HTMLButtonElement>('[data-timer]');
    if (!b) return;
    // Sound has to be unlocked by a tap on iOS.
    audio ??= new AudioContext();
    void audio.resume();
    const timers = saved.get();
    const key = stepOf(b);
    if (timers[key] !== undefined) delete timers[key]; // cancel, or stop a ringing one
    else timers[key] = Date.now() + Number(b.dataset.timer) * 60_000;
    saved.set(timers);
    tick();
  });
  setInterval(tick, 1000);
  tick();

  // ---------- clock times for "Then" ----------
  for (const phase of root.querySelectorAll<HTMLElement>('[data-phase="then"]')) {
    const clock = phase.querySelector<HTMLElement>('[data-clock]');
    if (!clock) continue;
    const input = clock.querySelector('input')!;
    const total = Number(phase.dataset.total);
    const hhmm = (min: number) => {
      const m = ((Math.round(min) % 1440) + 1440) % 1440;
      return `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}`;
    };
    const update = () => {
      const [h, m] = input.value.split(':').map(Number);
      if (h === undefined || m === undefined || Number.isNaN(h) || Number.isNaN(m)) return;
      const start = h * 60 + m;
      for (const li of phase.querySelectorAll<HTMLElement>('li[data-starts]')) {
        const at = li.querySelector('[data-at]');
        if (at) at.textContent = hhmm(start + Number(li.dataset.starts));
      }
      clock.querySelector('[data-ready]')!.textContent = hhmm(start + total);
    };
    input.addEventListener('input', update);
    update();
    clock.hidden = false;
  }

  // ---------- keep the screen on ----------
  const wake = document.querySelector<HTMLButtonElement>('[data-wake]');
  if (wake && 'wakeLock' in navigator) {
    let lock: WakeLockSentinel | null = null;
    let wanted = false;
    const paint = () => {
      wake.setAttribute('aria-pressed', String(wanted));
      wake.querySelector('[data-wake-text]')!.textContent = wanted ? 'Screen stays on' : 'Keep screen on';
    };
    const acquire = async () => {
      try {
        lock = await navigator.wakeLock.request('screen');
        lock.addEventListener('release', () => (lock = null));
      } catch {
        wanted = false;
        paint();
      }
    };
    wake.addEventListener('click', async () => {
      wanted = !wanted;
      paint();
      if (wanted) await acquire();
      else await lock?.release();
    });
    // The lock is dropped when the page is hidden; take it back on return.
    document.addEventListener('visibilitychange', () => {
      if (wanted && document.visibilityState === 'visible' && !lock) void acquire();
    });
    wake.hidden = false;
    paint();
  }
}
