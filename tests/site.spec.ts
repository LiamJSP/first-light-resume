import { expect, test } from '@playwright/test';

test('home exposes recruiter essentials and keyboard navigation', async ({ page }) => {
  await page.clock.install({ time: new Date('2026-01-15T12:00:05Z') });
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1, name: 'Liam Sherman Parris' })).toBeVisible();
  await expect(page.getByRole('link', { name: /Résumé/ }).first()).toBeVisible();
  const profiles = page.getByRole('navigation', { name: 'Public profiles' });
  await expect(profiles.getByRole('link', { name: /Wikipedia Editor/ })).toHaveAttribute('href', 'https://en.wikipedia.org/wiki/User:LiamJSP');
  await page.keyboard.press('Control+K');
  await expect(page.getByRole('heading', { name: 'Go to' })).toBeVisible();
  await page.getByRole('dialog').getByRole('combobox').fill('writing');
  await expect(page.getByRole('option', { name: /Writing Page/ })).toBeVisible();
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: 'Pause motion and clock' }).click();
  await expect(page.locator('html')).toHaveAttribute('data-motion', 'off');
  const clock = page.locator('[data-local-time]');
  const pausedTime = (await clock.textContent()) ?? '';
  expect(pausedTime).not.toBe('');
  await page.clock.fastForward(70_000);
  await expect(clock).toHaveText(pausedTime);
  await page.getByRole('button', { name: 'Resume motion and clock' }).click();
  await expect(clock).not.toHaveText(pausedTime);
});

test('collapsed windows leave the tab order in both directions', async ({ page }) => {
  await page.goto('/');
  const welcome = page.locator('#welcome');
  const toggle = welcome.locator('[data-rollup]');
  await toggle.press('Enter');
  await expect(toggle).toHaveAttribute('aria-expanded', 'false');
  await expect(welcome.getByRole('link')).toHaveCount(0);
  await page.keyboard.press('Tab');
  await expect(page.locator('#profile-artwork [data-rollup]')).toBeFocused();
  await page.keyboard.press('Shift+Tab');
  await expect(toggle).toBeFocused();
  await toggle.press('Space');
  await expect(welcome.getByRole('link', { name: 'Read résumé online' })).toBeVisible();
});

test('keyboard focus clears the fixed taskbar on narrow and short screens', async ({ page }) => {
  for (const viewport of [{ width: 390, height: 844 }, { width: 320, height: 256 }]) {
    await page.setViewportSize(viewport);
    await page.goto('/');
    const actions = page.locator('#welcome .button-row');
    const work = actions.getByRole('link', { name: 'Work', exact: true });
    for (const [from, key] of [['Download résumé (PDF)', 'Tab'], ['Contact', 'Shift+Tab']]) {
      await actions.getByRole('link', { name: from, exact: true }).press(key);
      await expect(work).toBeFocused();
      await expect.poll(() => work.evaluate((link) => {
        const rect = link.getBoundingClientRect();
        const bar = document.querySelector('[data-taskbar]')!.getBoundingClientRect();
        return rect.top >= 5 && rect.bottom + 5 <= bar.top;
      })).toBe(true);
    }
  }
});

test('Go to keeps its active result visible and reports an empty search', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 256 });
  await page.goto('/');
  const opener = page.getByRole('button', { name: 'Open Go to menu' });
  await opener.click();
  const dialog = page.getByRole('dialog');
  const input = dialog.getByRole('combobox');
  const selected = dialog.getByRole('option', { selected: true });
  for (const [key, label] of [['ArrowUp', 'RSS feed'], ['ArrowDown', 'Home']]) {
    await input.press(key);
    await expect(input).toBeFocused();
    await expect(selected).toContainText(label);
    await expect.poll(() => selected.evaluate((row) => {
      const list = row.closest('[role="listbox"]')!;
      const top = list.getBoundingClientRect().top + list.clientTop;
      const rect = row.getBoundingClientRect();
      return rect.top >= top - 1 && rect.bottom <= top + list.clientHeight + 1;
    })).toBe(true);
  }
  await input.fill('about');
  await expect(selected).toContainText('About');
  await input.fill('zzzx');
  await expect(dialog.getByRole('status')).toContainText('Nothing here by that name');
  await expect(input).not.toHaveAttribute('aria-activedescendant', /.+/);
  for (const spelling of ['resume', 'résumé']) {
    await input.fill(spelling);
    await expect(dialog.getByRole('option')).toHaveCount(2);
  }
  await input.press('Escape');
  await expect(opener).toBeFocused();
  await page.keyboard.press('/');
  await expect(dialog).toHaveCount(0);
});

test('wcag navigation names, focus transfer, headings, and image sizing are preserved', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');

  const tasks = page.getByRole('navigation', { name: 'Primary' }).getByRole('link');
  await expect(tasks).toHaveCount(5);
  for (const label of ['Home', 'Work', 'Résumé', 'Writing', 'Contact']) {
    await expect(page.getByRole('navigation', { name: 'Primary' }).getByRole('link', { name: label, exact: true })).toBeVisible();
  }

  await page.getByRole('link', { name: 'Skip to content' }).focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('main#main')).toBeFocused();

  const firstHeading = await page.locator('h1, h2, h3, h4, h5, h6').first().evaluate((element) => element.tagName);
  expect(firstHeading).toBe('H1');

  const unsizedImages = await page.locator('img').evaluateAll((images) => images.filter((image) => !image.hasAttribute('width') || !image.hasAttribute('height')).length);
  expect(unsizedImages).toBe(0);
});

test('the former work index leads to the keyboard-accessible home browser', async ({ page }) => {
  await page.goto('/work/');
  await expect(page).toHaveURL(/\/#work$/);
  const tabs = page.getByRole('tablist', { name: 'Projects', exact: true }).getByRole('tab');
  const firstTab = tabs.first();
  await expect(firstTab).toBeEnabled();
  await firstTab.press('ArrowDown');
  await expect(tabs.nth(1)).toBeFocused();
  await expect(tabs.nth(1)).toHaveAttribute('aria-selected', 'true');
});

test('the home work browser and writing index can filter without navigation', async ({ page }) => {
  await page.goto('/#work');
  const projectFilters = page.getByRole('group', { name: 'Filter projects', exact: true });
  const projects = page.getByRole('tablist', { name: 'Projects', exact: true });
  await expect(projects.getByRole('tab', { name: /^PMPlayer Ultraviolet/ })).toBeVisible();
  const cloversight = projects.getByRole('tab', { name: /^Cloversight/ });
  await expect(cloversight).toBeVisible();
  await projectFilters.getByRole('combobox', { name: 'Stack', exact: true }).selectOption('WordPress');
  await expect(cloversight).toHaveCount(0);
  await expect(projects.getByRole('tab', { name: /^WooCommerce catalog migration/ })).toBeVisible();
  await expect(page).toHaveURL(/\/#work$/);

  await page.goto('/writing/');
  const writingFilters = page.getByRole('group', { name: 'Writing filters', exact: true });
  const titles = page.locator('.post-row h3').getByRole('link');
  await expect(titles.first()).toBeVisible();
  const alphabeticalTitles = await titles.evaluateAll((links) =>
    links.map((link) => (link.textContent ?? '').trim()).sort((a, b) => a.localeCompare(b))
  );
  await writingFilters.getByRole('combobox', { name: 'Sort', exact: true }).selectOption('title');
  await expect(titles).toHaveText(alphabeticalTitles);
  await expect(page).toHaveURL(/\/writing\/$/);
});

test('desktop windows retain their intended spans and tiled labels', async ({ page }) => {
  await page.setViewportSize({ width: 1366, height: 900 });
  await page.goto('/');

  const artwork = page.locator('#home').getByRole('figure');
  const contact = page.locator('[data-window]').filter({ hasText: 'Get in touch' });
  await expect(artwork).toHaveCSS('margin-left', '0px');
  expect((await artwork.boundingBox())?.width).toBeGreaterThan(440);
  expect((await contact.boundingBox())?.width).toBeGreaterThan(540);

  const firstTag = page.getByLabel('Technology').first().locator('li').first();
  await expect(firstTag).toHaveCSS('background-size', '4px 4px');

  const workTask = page.getByRole('navigation', { name: 'Primary' }).getByRole('link', { name: 'Work' });
  await expect(workTask).toHaveAttribute('href', '#work');
  await workTask.click();
  await expect(page).toHaveURL(/#work$/);
});

test('the writing sidebar aligns with the article on desktop and stacks above it on mobile', async ({ page }) => {
  await page.setViewportSize({ width: 1105, height: 900 });
  await page.goto('/writing/cloversight/');
  const contents = page.getByRole('complementary', { name: 'Table of contents' });
  const article = page.getByRole('article', { name: 'Monitoring pages across regions' });
  const bounds = () => Promise.all([contents, article].map((element) =>
    element.evaluate((node) => node.getBoundingClientRect().toJSON())
  ));

  const [wideContents, wideArticle] = await bounds();
  expect(Math.abs(wideContents.top - wideArticle.top)).toBeLessThanOrEqual(1);
  expect(wideContents.right).toBeLessThan(wideArticle.left);

  await page.setViewportSize({ width: 390, height: 844 });
  const [narrowContents, narrowArticle] = await bounds();
  expect(narrowContents.bottom).toBeLessThan(narrowArticle.top);
  expect(Math.abs(narrowContents.left - narrowArticle.left)).toBeLessThanOrEqual(1);
});

test('phone and portrait tablet layouts stay wide, stacked, and overflow-free', async ({ page }) => {
  for (const viewport of [{ width: 390, height: 844 }, { width: 820, height: 1180 }]) {
    await page.setViewportSize(viewport);
    await page.goto('/');
    const layout = await page.evaluate(() => ({
      body: document.body.scrollWidth,
      viewport: document.documentElement.clientWidth,
      windows: Array.from(document.querySelectorAll<HTMLElement>('[data-window]')).map((element) => {
        const bounds = element.getBoundingClientRect();
        return { left: bounds.left, right: bounds.right, width: bounds.width };
      })
    }));
    expect(layout.body).toBeLessThanOrEqual(layout.viewport + 1);
    for (const win of layout.windows) {
      expect(win.left).toBeGreaterThanOrEqual(-1);
      expect(win.right).toBeLessThanOrEqual(layout.viewport + 1);
      expect(win.width).toBeGreaterThan(layout.viewport * 0.88);
    }

    if (viewport.width === 390) {
      const columnCount = await page.locator('[class*="explorer"]').first().evaluate((element) =>
        getComputedStyle(element).gridTemplateColumns.trim().split(/\s+/).length
      );
      expect(columnCount).toBe(1);
    }
  }
});

test('reduced motion shows the completed still without pinning', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await expect(page.locator('html')).toHaveAttribute('data-motion', 'off');
  await expect(page.getByRole('heading', { name: 'A few things I’m working on.' })).toBeVisible();
});
