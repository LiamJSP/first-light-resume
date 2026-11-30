const root = document.documentElement;
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const still = document.querySelector<HTMLElement>('[data-still]');
const windows = [...document.querySelectorAll<HTMLElement>('[data-window]')];
const sections = [...document.querySelectorAll<HTMLElement>('[data-task]')];
const homeWork = document.querySelector<HTMLElement>('body[data-home="true"] #work');
const motionAssets = [...document.querySelectorAll<HTMLImageElement>('[data-motion-src][data-static-src]')];
let ticking = false;

const skipLink = document.querySelector<HTMLAnchorElement>('.skip-link');
const main = document.querySelector<HTMLElement>('main#main');
skipLink?.addEventListener('click', () => {
  requestAnimationFrame(() => main?.focus({ preventScroll: true }));
});

const clamp = (value: number, min = 0, max = 1) => Math.min(max, Math.max(min, value));

function syncMotionAssets() {
  const pauseAll = reduced.matches
    || root.dataset.motion === 'off'
    || root.dataset.lowPower === 'true'
    || document.hidden;

  for (const asset of motionAssets) {
    const useStatic = pauseAll || asset.dataset.visible === 'false';
    const source = useStatic ? asset.dataset.staticSrc : asset.dataset.motionSrc;
    if (source && asset.getAttribute('src') !== source) asset.setAttribute('src', source);
  }
}

if ('IntersectionObserver' in window) {
  const motionObserver = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      (entry.target as HTMLImageElement).dataset.visible = String(entry.isIntersecting);
    }
    syncMotionAssets();
  }, { rootMargin: '160px 0px' });

  for (const asset of motionAssets) {
    asset.dataset.visible = 'true';
    motionObserver.observe(asset);
  }
}

function assessFrameRate() {
  let samples = 0;
  let slowFrames = 0;
  let previous = performance.now();

  const sample = (now: number) => {
    const duration = now - previous;
    previous = now;
    if (duration < 250) {
      samples += 1;
      if (duration > 40) slowFrames += 1;
    }
    if (samples < 36) {
      requestAnimationFrame(sample);
    } else if (slowFrames >= 8) {
      root.dataset.lowPower = 'true';
      syncMotionAssets();
    }
  };

  requestAnimationFrame(sample);
}

function paint() {
  ticking = false;
  const viewport = window.innerHeight;
  const maxScroll = Math.max(1, root.scrollHeight - viewport);
  const progress = clamp(window.scrollY / maxScroll);
  root.style.setProperty('--page-progress', progress.toFixed(4));

  if (homeWork) {
    const workBottom = homeWork.getBoundingClientRect().bottom;
    root.style.setProperty('--night-stars', clamp((workBottom - viewport * 0.15) / (viewport * 0.7)).toFixed(3));
  }

  if (still) {
    const rect = still.getBoundingClientRect();
    const stillProgress = reduced.matches || root.dataset.motion === 'off'
      ? 1
      : clamp((viewport * 0.45 - rect.top) / Math.max(1, rect.height - viewport * 0.55));
    root.style.setProperty('--still-progress', stillProgress.toFixed(4));

    const middle = (still.offsetTop + still.offsetHeight / 2 - viewport / 2) / maxScroll;
    const sunrise = clamp(1 - Math.abs(progress - middle) / 0.34);
    const morning = clamp((progress - middle) / 0.22);
    root.style.setProperty('--ground-sunrise', (sunrise * (1 - morning)).toFixed(3));
    root.style.setProperty('--ground-morning', morning.toFixed(3));
    root.style.setProperty('--ground-light', morning.toFixed(3));
    document.body.dataset.inStill = String(rect.top < viewport * 0.6 && rect.bottom > viewport * 0.75);
  } else {
    const pageGround = document.body.dataset.ground;
    root.style.setProperty('--ground-sunrise', pageGround === 'sunrise' ? '1' : '0');
    root.style.setProperty('--ground-morning', pageGround === 'morning' ? '1' : '0');
    root.style.setProperty('--ground-light', pageGround === 'morning' ? '1' : '0.35');
  }

  let nearest: HTMLElement | undefined;
  let distance = Infinity;
  for (const item of windows) {
    const bounds = item.getBoundingClientRect();
    if (bounds.bottom < 0 || bounds.top > viewport) continue;
    const nextDistance = Math.abs((bounds.top + bounds.bottom) / 2 - viewport * 0.45);
    if (nextDistance < distance) {
      distance = nextDistance;
      nearest = item;
    }
  }
  for (const item of windows) {
    if (item === nearest) item.dataset.active = 'true';
    else delete item.dataset.active;
  }

  let active = document.body.dataset.section || 'home';
  for (const section of sections) {
    if (section.getBoundingClientRect().top <= viewport * 0.5) active = section.dataset.task || active;
  }
  window.dispatchEvent(new CustomEvent('firstlight:section', { detail: active }));

}

function requestPaint() {
  if (!ticking) {
    ticking = true;
    requestAnimationFrame(paint);
  }
}

addEventListener('scroll', requestPaint, { passive: true });
addEventListener('resize', requestPaint, { passive: true });
document.addEventListener('visibilitychange', () => {
  document.documentElement.dataset.hidden = String(document.hidden);
  syncMotionAssets();
});
window.addEventListener('firstlight:motion', syncMotionAssets);
reduced.addEventListener('change', syncMotionAssets);

for (const button of document.querySelectorAll<HTMLButtonElement>('[data-rollup]')) {
  const win = button.closest<HTMLElement>('[data-window]');
  const bar = win?.querySelector<HTMLElement>('[data-window-bar]');
  if (!win || !bar) continue;
  const roll = () => {
    const rolled = win.dataset.rolled !== 'true';
    win.dataset.rolled = String(rolled);
    button.setAttribute('aria-expanded', String(!rolled));
    button.setAttribute('aria-label', `${rolled ? 'Roll down' : 'Roll up'} ${bar.textContent?.trim() || 'window'}`);
    setTimeout(requestPaint, 230);
  };
  button.addEventListener('click', roll);
  bar.addEventListener('dblclick', (event) => {
    if (!(event.target as HTMLElement).closest('button')) roll();
  });
}

const notice = document.querySelector<HTMLElement>('[data-notice]');
let noticeTimer = 0;
window.addEventListener('firstlight:notice', (event) => {
  if (!notice) return;
  notice.textContent = (event as CustomEvent<string>).detail;
  notice.dataset.show = 'true';
  clearTimeout(noticeTimer);
  noticeTimer = window.setTimeout(() => delete notice.dataset.show, 3600);
});

for (const button of document.querySelectorAll<HTMLButtonElement>('[data-copy-email]')) {
  button.addEventListener('click', async () => {
    const address = button.dataset.copyEmail || '';
    try {
      await navigator.clipboard.writeText(address);
      window.dispatchEvent(new CustomEvent('firstlight:notice', { detail: `Copied ${address}` }));
    } catch {
      const target = document.querySelector<HTMLElement>('[data-email]');
      if (target) {
        const range = document.createRange();
        range.selectNodeContents(target);
        getSelection()?.removeAllRanges();
        getSelection()?.addRange(range);
      }
      window.dispatchEvent(new CustomEvent('firstlight:notice', { detail: 'Selected the address. Press Ctrl or ⌘ + C to copy.' }));
    }
  });
}

for (const button of document.querySelectorAll<HTMLButtonElement>('[data-print]')) {
  button.addEventListener('click', () => {
    if (location.pathname.startsWith('/resume')) window.print();
    else location.assign('/resume/?print=1');
  });
}

document.querySelector<HTMLButtonElement>('[data-open-command]')?.addEventListener('click', () => {
  window.dispatchEvent(new Event('firstlight:open-command'));
});

const commandDialog = document.querySelector<HTMLDialogElement>('[data-command-dialog]');
const commandInput = document.querySelector<HTMLInputElement>('[data-command-input]');
if (commandDialog && commandInput) {
  const options = [...commandDialog.querySelectorAll<HTMLButtonElement>('[data-command-option]')];
  const empty = commandDialog.querySelector<HTMLElement>('[data-command-empty]');
  let shown = options;
  let active = 0;

  const select = (index: number) => {
    active = index;
    for (const option of options) option.setAttribute('aria-selected', String(option === shown[active]));
    if (shown[active]) commandInput.setAttribute('aria-activedescendant', shown[active].id);
    else commandInput.removeAttribute('aria-activedescendant');
  };
  const filter = () => {
    const query = commandInput.value.toLowerCase();
    shown = options.filter((option) => {
      const matches = option.dataset.search?.includes(query) ?? false;
      const row = option.closest('li');
      if (row) row.hidden = !matches;
      return matches;
    });
    if (empty) empty.hidden = shown.length > 0;
    select(0);
  };
  const choose = (option = shown[active]) => {
    const href = option?.dataset.href;
    if (!href) return;
    commandDialog.close();
    if (option.dataset.download) {
      const link = document.createElement('a');
      link.href = href;
      link.download = option.dataset.download;
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      document.body.append(link);
      link.click();
      link.remove();
    } else {
      location.href = href;
    }
  };
  const open = () => {
    commandInput.value = '';
    filter();
    if (!commandDialog.open) commandDialog.showModal();
    requestAnimationFrame(() => commandInput.focus());
  };

  window.addEventListener('firstlight:open-command', open);
  window.addEventListener('keydown', (event) => {
    const target = event.target as HTMLElement | null;
    const typing = target?.matches('input, textarea, select, [contenteditable="true"]');
    if ((!typing && event.key === '/' && !event.ctrlKey && !event.metaKey) || ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k')) {
      event.preventDefault();
      open();
    }
  });
  commandInput.addEventListener('input', filter);
  commandInput.addEventListener('keydown', (event) => {
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      if (shown.length) select((active + (event.key === 'ArrowDown' ? 1 : -1) + shown.length) % shown.length);
    } else if (event.key === 'Enter') {
      event.preventDefault();
      choose();
    }
  });
  for (const option of options) {
    option.addEventListener('mouseenter', () => select(shown.indexOf(option)));
    option.addEventListener('click', () => choose(option));
  }
  commandDialog.querySelector<HTMLButtonElement>('[data-command-close]')?.addEventListener('click', () => commandDialog.close());
  commandDialog.addEventListener('click', (event) => {
    if (event.target === commandDialog) commandDialog.close();
  });
}

const taskLinks = [...document.querySelectorAll<HTMLAnchorElement>('[data-task-link]')];
let currentTask = '';
window.addEventListener('firstlight:section', (event) => {
  const active = (event as CustomEvent<string>).detail;
  if (active === currentTask) return;
  currentTask = active;
  for (const link of taskLinks) {
    if (link.dataset.taskLink === active) link.setAttribute('aria-current', document.body.dataset.home === 'true' ? 'location' : 'page');
    else link.removeAttribute('aria-current');
  }
});

const clock = document.querySelector<HTMLElement>('[data-local-time]');
if (clock) {
  const updateClock = () => {
    clock.textContent = new Intl.DateTimeFormat(undefined, { hour: 'numeric', minute: '2-digit' }).format(new Date());
  };
  updateClock();
  window.setInterval(updateClock, 20_000);
}

const motionToggle = document.querySelector<HTMLButtonElement>('[data-motion-toggle]');
const motionIcon = motionToggle?.querySelector<HTMLImageElement>('img');
const motionLabel = motionToggle?.querySelector<HTMLElement>('[data-motion-label]');
let motionPaused = reduced.matches || localStorage.getItem('first-light-motion') === 'off';
const updateMotion = () => {
  root.dataset.motion = motionPaused ? 'off' : 'on';
  motionToggle?.setAttribute('aria-pressed', String(motionPaused));
  if (motionToggle) motionToggle.title = motionPaused ? 'Resume motion' : 'Pause motion';
  if (motionIcon) motionIcon.src = `/assets/ui/icons-24/${motionPaused ? 'play' : 'pause'}.svg`;
  if (motionLabel) motionLabel.textContent = motionPaused ? 'Resume motion' : 'Pause motion';
  window.dispatchEvent(new Event('firstlight:motion'));
};
motionToggle?.addEventListener('click', () => {
  motionPaused = !motionPaused;
  localStorage.setItem('first-light-motion', motionPaused ? 'off' : 'on');
  updateMotion();
  window.dispatchEvent(new CustomEvent('firstlight:notice', {
    detail: motionPaused ? 'Motion paused. The grass will hold still.' : 'Motion resumed.'
  }));
});
updateMotion();
syncMotionAssets();
assessFrameRate();
requestPaint();

if (location.pathname.startsWith('/resume') && new URLSearchParams(location.search).get('print') === '1') {
  addEventListener('load', () => setTimeout(() => window.print(), 250), { once: true });
}
