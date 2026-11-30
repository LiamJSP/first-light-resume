import { expect, test } from '@playwright/test';

test('home exposes recruiter essentials and keyboard navigation', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1, name: 'Liam Sherman Parris' })).toBeVisible();
  await expect(page.getByRole('link', { name: /Résumé/ }).first()).toBeVisible();
  await page.keyboard.press('Control+K');
  await expect(page.getByRole('heading', { name: 'Go to' })).toBeVisible();
  await page.getByRole('combobox').fill('writing');
  await expect(page.getByRole('option', { name: /Writing Page/ })).toBeVisible();
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: 'Pause motion' }).click();
  await expect(page.locator('html')).toHaveAttribute('data-motion', 'off');
  await expect(page.getByRole('button', { name: 'Resume motion' })).toHaveAttribute('aria-pressed', 'true');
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

test('project explorer supports arrow keys', async ({ page }) => {
  await page.goto('/work/');
  const tabs = page.getByRole('tablist', { name: 'Selected projects' }).getByRole('tab');
  const firstTab = tabs.first();
  await expect(firstTab).toBeEnabled();
  await firstTab.press('ArrowDown');
  await expect(tabs.nth(1)).toBeFocused();
  await expect(tabs.nth(1)).toHaveAttribute('aria-selected', 'true');
});

test('indexes can filter and sort without navigation', async ({ page }) => {
  await page.goto('/work/');
  const projectFilters = page.getByRole('group', { name: 'Filter projects', exact: true });
  const projects = page.getByRole('tablist', { name: 'Selected projects' });
  const cloversight = projects.getByRole('tab', { name: /^Cloversight/ });
  await expect(cloversight).toBeVisible();
  await projectFilters.getByRole('combobox', { name: 'Stack', exact: true }).selectOption('WordPress');
  await expect(cloversight).toHaveCount(0);
  await expect(projects.getByRole('tab', { name: /^WooCommerce catalog migration/ })).toBeVisible();
  await expect(page).toHaveURL(/\/work\/$/);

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

  const lagoon = page.locator('[data-window]').filter({ hasText: 'lagoon.svg' });
  const contact = page.locator('[data-window]').filter({ hasText: 'Get in touch' });
  await expect(lagoon).toHaveCSS('margin-left', '0px');
  expect((await lagoon.boundingBox())?.width).toBeGreaterThan(440);
  expect((await contact.boundingBox())?.width).toBeGreaterThan(540);

  const firstTag = page.getByLabel('Technology').first().locator('li').first();
  await expect(firstTag).toHaveCSS('background-size', '4px 4px');

  const workTask = page.getByRole('navigation', { name: 'Primary' }).getByRole('link', { name: 'Work' });
  await expect(workTask).toHaveAttribute('href', '#work');
  await workTask.click();
  await expect(page).toHaveURL(/#work$/);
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
