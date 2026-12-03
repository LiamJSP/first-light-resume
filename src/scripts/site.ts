const root = document.documentElement;
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
let savedMotion: string | null = null;
try { savedMotion = localStorage.getItem('first-light-motion'); } catch { /* Use the system setting. */ }
const shouldPauseMotion = () => savedMotion === 'off' || (savedMotion !== 'on' && reduced.matches);
let motionPaused = shouldPauseMotion();
const still = document.querySelector<HTMLElement>('[data-still]');
const cycleSky = Boolean(still || document.querySelector('[data-sky-cycle]'));
const windows = [...document.querySelectorAll<HTMLElement>('[data-window]')];
const sections = [...document.querySelectorAll<HTMLElement>('body[data-home="true"] [data-task]')];
const homeWork = document.querySelector<HTMLElement>('body[data-home="true"] #work');
const progressBar = document.querySelector<HTMLElement>('[data-scroll-progress]');
const taskbar = document.querySelector<HTMLElement>('[data-taskbar]');
const sunriseLayer = document.querySelector<HTMLElement>('.ground__sunrise');
const morningLayer = document.querySelector<HTMLElement>('.ground__morning');
const stars = document.querySelector<HTMLElement>('.ground__stars');
const taskbarGrass = document.querySelector<HTMLImageElement>('[data-taskbar-grass]');
const motionAssets = [...document.querySelectorAll<HTMLImageElement>('[data-motion-src][data-static-src]')];

if (matchMedia('(update: slow)').matches || (navigator.hardwareConcurrency > 0 && navigator.hardwareConcurrency <= 2)) {
  root.dataset.lowPower = 'true';
}

const skipLink = document.querySelector<HTMLAnchorElement>('.skip-link');
const main = document.querySelector<HTMLElement>('main#main');
skipLink?.addEventListener('click', () => {
  requestAnimationFrame(() => main?.focus({ preventScroll: true }));
});

const clamp = (value: number, min = 0, max = 1) => Math.min(max, Math.max(min, value));

function syncAsset(asset: HTMLImageElement) {
  const useStatic = motionPaused
    || root.dataset.lowPower === 'true'
    || document.hidden
    || asset.dataset.visible === 'false'
    || (asset === taskbarGrass && document.body.dataset.inStill === 'true');

  const source = useStatic ? asset.dataset.staticSrc : asset.dataset.motionSrc;
  if (source && asset.getAttribute('src') !== source) asset.setAttribute('src', source);
}

function syncMotionAssets() {
  motionAssets.forEach(syncAsset);
}

if ('IntersectionObserver' in window) {
  const motionObserver = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      const asset = entry.target as HTMLImageElement;
      asset.dataset.visible = String(entry.isIntersecting);
      syncAsset(asset);
    }
  }, { rootMargin: '96px 0px' });

  for (const asset of motionAssets) {
    motionObserver.observe(asset);
  }
}

type Bounds = { node: HTMLElement; top: number; bottom: number };

let viewport = 1;
let maxScroll = 1;
let windowBounds: Bounds[] = [];
let sectionBounds: Bounds[] = [];
let sceneBounds: Bounds | undefined;
let workBottom = 0;
let layoutDirty = true;
let framePending = false;
let lastY = NaN;
let lastProgress = -1;
let activeWindow = windows.find((item) => item.dataset.active === 'true');
let currentTask = '';
let sampleUntil = 0;
let previousFrame = 0;
let slowFrames = 0;

function boundsOf(node: HTMLElement, y: number): Bounds {
  const rect = node.getBoundingClientRect();
  return { node, top: rect.top + y, bottom: rect.bottom + y };
}

// Measure in document coordinates when layout changes. Scrolling only changes the viewport origin.
function measureLayout(y: number) {
  viewport = window.innerHeight;
  maxScroll = Math.max(1, root.scrollHeight - viewport);
  windowBounds = windows.map((node) => boundsOf(node, y));
  sectionBounds = sections.map((node) => boundsOf(node, y));
  sceneBounds = still ? boundsOf(still, y) : undefined;
  workBottom = homeWork ? boundsOf(homeWork, y).bottom : 0;
  layoutDirty = false;
}

function setOpacity(layer: HTMLElement | null, value: number, steps: number) {
  if (!layer) return;
  const step = Math.round(value * steps);
  const opacity = String(step / steps);
  if (layer.style.opacity === opacity) return;
  layer.toggleAttribute('data-fading', step > 0 && step < steps);
  layer.style.opacity = opacity;
}

function updateScenery(y: number, progress: number) {
  const steps = root.dataset.lowPower === 'true' ? 40 : 100;
  if (stars) {
    const opacity = clamp((workBottom - y - viewport * 0.15) / (viewport * 0.7));
    const hidden = Math.round(opacity * steps) === 0;
    if (stars.hidden !== hidden) stars.hidden = hidden;
    setOpacity(stars, opacity, steps);
  }

  if (!cycleSky) return;
  // Case studies cross dawn halfway down the article. The longer scenes align dawn with the artwork.
  let middle = 0.5;
  if (still && sceneBounds) {
    const height = sceneBounds.bottom - sceneBounds.top;
    middle = (sceneBounds.top + height / 2 - viewport / 2) / maxScroll;
    const position = motionPaused ? 1 : clamp((y + viewport * 0.45 - sceneBounds.top) / Math.max(1, height - viewport * 0.55));
    const sceneSteps = steps * 2;
    const positionText = String(Math.round(position * sceneSteps) / sceneSteps);
    if (still.style.getPropertyValue('--still-progress') !== positionText) {
      still.style.setProperty('--still-progress', positionText);
    }

    const inStill = sceneBounds.top < y + viewport * 0.6 && sceneBounds.bottom > y + viewport * 0.75;
    if (inStill !== (document.body.dataset.inStill === 'true')) {
      document.body.dataset.inStill = String(inStill);
      if (taskbarGrass) syncAsset(taskbarGrass);
    }
  }

  const sunrise = motionPaused ? Number(document.body.dataset.ground === 'sunrise') : clamp(1 - Math.abs(progress - middle) / 0.34);
  const morning = motionPaused ? Number(document.body.dataset.ground === 'morning') : clamp((progress - middle) / 0.22);
  setOpacity(sunriseLayer, sunrise * (1 - morning), steps);
  setOpacity(morningLayer, morning, steps);
  document.body.toggleAttribute('data-daylight', morning >= 0.5);
}

function updateActiveWindow(y: number) {
  let nearest: HTMLElement | undefined;
  let distance = Infinity;
  const center = y + viewport * 0.45;
  for (const { node, top, bottom } of windowBounds) {
    if (bottom < y || top > y + viewport) continue;
    const nextDistance = Math.abs((top + bottom) / 2 - center);
    if (nextDistance < distance) {
      distance = nextDistance;
      nearest = node;
    }
  }
  if (nearest === activeWindow) return;
  if (activeWindow) delete activeWindow.dataset.active;
  if (nearest) nearest.dataset.active = 'true';
  activeWindow = nearest;
}

function updateSection(y: number) {
  if (!sectionBounds.length) return;
  let active = document.body.dataset.section || 'home';
  for (const { node, top } of sectionBounds) {
    if (top <= y + viewport * 0.5) active = node.dataset.task || active;
  }
  if (active !== currentTask) window.dispatchEvent(new CustomEvent('firstlight:section', { detail: active }));
}

// Sample animation frames during a scroll gesture, including the frames between wheel events.
function sampleScrolling(now: number) {
  if (now > sampleUntil || root.dataset.lowPower === 'true' || motionPaused) {
    previousFrame = 0;
    slowFrames = 0;
    return;
  }
  if (previousFrame) slowFrames = now - previousFrame > 42 ? slowFrames + 1 : Math.max(0, slowFrames - 1);
  previousFrame = now;
  if (slowFrames >= 5) {
    root.dataset.lowPower = 'true';
    syncMotionAssets();
    lastY = NaN;
    return;
  }
  requestPaint();
}

function paint(now: number) {
  framePending = false;
  if (document.hidden) return;
  const y = window.scrollY;
  const remeasured = layoutDirty;
  if (remeasured) measureLayout(y);
  sampleScrolling(now);
  if (!remeasured && y === lastY) return;
  lastY = y;

  const progress = clamp(y / maxScroll);
  const progressStep = Math.round(progress * 2000);
  if (progressBar && progressStep !== lastProgress) {
    progressBar.style.transform = `scaleX(${progressStep / 2000})`;
    lastProgress = progressStep;
  }
  updateScenery(y, progress);
  updateActiveWindow(y);
  updateSection(y);
}

function requestPaint() {
  if (framePending || document.hidden) return;
  framePending = true;
  requestAnimationFrame(paint);
}

function invalidateLayout() {
  layoutDirty = true;
  requestPaint();
}

if (taskbar) {
  const measureTaskbar = () => {
    // The border box already includes safe-area padding and any wrapped labels.
    root.style.setProperty('--taskbar-occupied', `${taskbar.getBoundingClientRect().height}px`);
  };
  measureTaskbar();
  if ('ResizeObserver' in window) new ResizeObserver(measureTaskbar).observe(taskbar);
  else addEventListener('resize', measureTaskbar, { passive: true });

  document.addEventListener('focusin', (event) => {
    const target = event.target;
    if (!(target instanceof HTMLElement) || target.closest('[data-taskbar], dialog, .skip-link')) return;
    requestAnimationFrame(() => {
      if (document.activeElement !== target) return;
      const gap = parseFloat(getComputedStyle(root).scrollPaddingTop) || 0;
      const viewportTop = window.visualViewport?.offsetTop ?? 0;
      const viewportBottom = viewportTop + (window.visualViewport?.height ?? window.innerHeight);
      const top = viewportTop + gap;
      const bottom = Math.min(taskbar.getBoundingClientRect().top, viewportBottom) - gap;
      const rect = target.getBoundingClientRect();
      // Align the start of large landmarks. Ordinary controls must clear both edges.
      const delta = rect.top < top || rect.height > bottom - top
        ? rect.top - top
        : Math.max(0, rect.bottom - bottom);
      if (Math.abs(delta) >= 1) window.scrollBy({ top: delta, behavior: 'instant' });
    });
  });
}

addEventListener('scroll', () => {
  sampleUntil = performance.now() + 160;
  requestPaint();
}, { passive: true });
addEventListener('resize', invalidateLayout, { passive: true });
addEventListener('pageshow', invalidateLayout);
document.fonts.ready.then(invalidateLayout);
if ('ResizeObserver' in window) {
  const observer = new ResizeObserver(invalidateLayout);
  const containers = document.querySelectorAll<HTMLElement>('main, .desk, .page-grid');
  const observed = new Set<HTMLElement>([document.body, ...containers, ...windows, ...sections]);
  if (still) observed.add(still);
  for (const node of observed) observer.observe(node);
}

function updateMotionEffects() {
  syncMotionAssets();
  invalidateLayout();
}

document.addEventListener('visibilitychange', () => {
  root.dataset.hidden = String(document.hidden);
  previousFrame = 0;
  sampleUntil = 0;
  updateMotionEffects();
});
window.addEventListener('firstlight:motion', updateMotionEffects);

for (const button of document.querySelectorAll<HTMLButtonElement>('[data-rollup]')) {
  const win = button.closest<HTMLElement>('[data-window]');
  const bar = win?.querySelector<HTMLElement>('[data-window-bar]');
  const body = document.getElementById(button.getAttribute('aria-controls') || '');
  if (!bar || !body) continue;
  const title = bar.textContent?.trim() || 'window';
  const roll = () => {
    const closing = !body.hidden;
    if (closing && body.contains(document.activeElement)) button.focus({ preventScroll: true });
    body.hidden = closing;
    button.setAttribute('aria-expanded', String(!closing));
    button.setAttribute('aria-label', `${closing ? 'Roll down' : 'Roll up'} ${title}`);
    invalidateLayout();
  };
  button.addEventListener('click', roll);
  bar.addEventListener('dblclick', (event) => {
    if (!(event.target as HTMLElement).closest('button')) {
      button.focus({ preventScroll: true });
      roll();
    }
  });
  button.hidden = false;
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

const commandDialog = document.querySelector<HTMLDialogElement>('[data-command-dialog]');
const commandInput = document.querySelector<HTMLInputElement>('[data-command-input]');
const commandResults = document.getElementById('command-results');
const commandStatus = commandDialog?.querySelector<HTMLElement>('[data-command-status]');
if (commandDialog && commandInput && commandResults && commandStatus) {
  const options = [...commandDialog.querySelectorAll<HTMLButtonElement>('[data-command-option]')];
  const normalize = (value: string) => value.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().trim();
  let shown = options;
  let active = 0;

  const select = (index: number, reveal = false) => {
    active = index;
    const next = shown[index];
    for (const option of options) option.setAttribute('aria-selected', String(option === next));
    if (!next) {
      commandInput.removeAttribute('aria-activedescendant');
      return;
    }
    commandInput.setAttribute('aria-activedescendant', next.id);
    if (reveal) {
      const top = commandResults.getBoundingClientRect().top + commandResults.clientTop;
      const bottom = top + commandResults.clientHeight;
      const rect = next.getBoundingClientRect();
      if (rect.top < top || rect.height > commandResults.clientHeight) commandResults.scrollTop += rect.top - top;
      else if (rect.bottom > bottom) commandResults.scrollTop += rect.bottom - bottom;
    }
  };
  const filter = () => {
    const query = normalize(commandInput.value);
    shown = options.filter((option) => {
      const matches = normalize(option.dataset.search || '').includes(query);
      const row = option.closest('li');
      if (row) row.hidden = !matches;
      return matches;
    });
    commandResults.hidden = shown.length === 0;
    commandInput.setAttribute('aria-expanded', String(shown.length > 0));
    commandResults.scrollTop = 0;
    select(0);
    const message = shown.length ? '' : 'Nothing here by that name. Try “work” or “writing”.';
    if (commandStatus.textContent !== message) commandStatus.textContent = message;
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
  const open = (opener?: HTMLElement) => {
    if (commandDialog.open) return;
    // Native dialog dismissal restores whatever was focused at showModal().
    opener?.focus({ preventScroll: true });
    commandInput.value = '';
    commandDialog.showModal();
    filter();
    commandInput.focus({ preventScroll: true });
  };

  for (const opener of document.querySelectorAll<HTMLButtonElement>('[data-open-command]')) {
    opener.addEventListener('click', () => open(opener));
  }
  window.addEventListener('firstlight:open-command', () => open());
  window.addEventListener('keydown', (event) => {
    if ((event.ctrlKey || event.metaKey) && !event.altKey && !event.shiftKey && event.key.toLowerCase() === 'k') {
      event.preventDefault();
      open();
    }
  });
  commandInput.addEventListener('input', filter);
  commandInput.addEventListener('keydown', (event) => {
    if (event.isComposing) return;
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      if (shown.length) select((active + (event.key === 'ArrowDown' ? 1 : -1) + shown.length) % shown.length, true);
    } else if (event.key === 'Enter') {
      event.preventDefault();
      choose();
    }
  });
  for (const option of options) {
    option.addEventListener('pointermove', (event) => {
      const index = shown.indexOf(option);
      if (event.pointerType === 'mouse' && index >= 0 && index !== active) select(index);
    });
    option.addEventListener('click', () => choose(option));
  }
  commandDialog.querySelector<HTMLButtonElement>('[data-command-close]')?.addEventListener('click', () => commandDialog.close());
  commandDialog.addEventListener('click', (event) => {
    if (event.target === commandDialog) commandDialog.close();
  });
}

const taskLinks = [...document.querySelectorAll<HTMLAnchorElement>('[data-task-link]')];
window.addEventListener('firstlight:section', (event) => {
  const active = (event as CustomEvent<string>).detail;
  if (active === currentTask) return;
  currentTask = active;
  for (const link of taskLinks) {
    if (link.dataset.taskLink === active) link.setAttribute('aria-current', document.body.dataset.home === 'true' ? 'location' : 'page');
    else link.removeAttribute('aria-current');
  }
});

const clock = document.querySelector<HTMLTimeElement>('[data-local-time]');
const clockFormat = new Intl.DateTimeFormat(undefined, { hour: 'numeric', minute: '2-digit' });
let clockTimer: number | undefined;
const updateClock = () => {
  if (!clock) return;
  const now = new Date();
  clock.dateTime = now.toISOString();
  clock.textContent = clockFormat.format(now);
};
const motionToggle = document.querySelector<HTMLButtonElement>('[data-motion-toggle]');
const motionIcon = motionToggle?.querySelector<HTMLImageElement>('img');
const motionLabel = motionToggle?.querySelector<HTMLElement>('[data-motion-label]');
const updateMotion = () => {
  root.dataset.motion = motionPaused ? 'off' : 'on';
  const label = motionPaused ? 'Resume motion and clock' : 'Pause motion and clock';
  if (motionToggle) motionToggle.title = label;
  if (motionIcon) motionIcon.src = `/assets/ui/icons-24/${motionPaused ? 'play' : 'pause'}.svg`;
  if (motionLabel) motionLabel.textContent = label;
  window.clearInterval(clockTimer);
  if (clock) {
    if (!motionPaused || !clock.textContent) updateClock();
    clock.title = motionPaused ? 'Clock paused' : 'Local time';
    if (!motionPaused) clockTimer = window.setInterval(updateClock, 20_000);
  }
  window.dispatchEvent(new Event('firstlight:motion'));
};
motionToggle?.addEventListener('click', () => {
  motionPaused = !motionPaused;
  savedMotion = motionPaused ? 'off' : 'on';
  try { localStorage.setItem('first-light-motion', savedMotion); } catch { /* The setting still applies on this page. */ }
  updateMotion();
  window.dispatchEvent(new CustomEvent('firstlight:notice', {
    detail: motionPaused ? 'Motion and clock paused.' : 'Motion and clock resumed.'
  }));
});
reduced.addEventListener('change', () => {
  motionPaused = shouldPauseMotion();
  updateMotion();
});
updateMotion();

if (location.pathname.startsWith('/resume') && new URLSearchParams(location.search).get('print') === '1') {
  addEventListener('load', () => setTimeout(() => window.print(), 250), { once: true });
}
