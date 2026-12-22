// Opens every page and the main features the way a visitor would, and fails
// on any console error, failed request or broken local picture.
const { test, expect } = require('@playwright/test');

const pages = [
  ['/', 'Hi, I\'m Miguel'],
  ['/games/', 'Games'],
  ['/code/', 'Code'],
  ['/art/', 'Art'],
  ['/music/', 'Audio'],
  ['/contact/', 'Let\'s talk'],
  ['/share/', 'Share']
];

// Collect problems while the test runs; third-party hosts are not ours to test.
function watch(page) {
  const problems = [];
  const local = (url) => url.startsWith('http://localhost');
  page.on('console', (msg) => { if (msg.type() === 'error') problems.push(`console: ${msg.text()}`); });
  page.on('pageerror', (error) => problems.push(`page error: ${error.message}`));
  page.on('response', (response) => {
    if (local(response.url()) && response.status() >= 400) problems.push(`${response.status()} ${response.url()}`);
  });
  return problems;
}

async function brokenImages(page) {
  return page.evaluate(() => [...document.querySelectorAll('main:not([hidden]) img, dialog[open] img')]
    .filter((img) => img.getAttribute('src') && img.complete && img.naturalWidth === 0 && img.src.startsWith(location.origin))
    .map((img) => img.getAttribute('src')));
}

for (const [path, heading] of pages) {
  test(`page ${path} renders`, async ({ page }) => {
    const problems = watch(page);
    await page.goto(path);
    const main = page.locator('main:not([hidden])');
    await expect(main.locator('h1')).toContainText(heading);
    await page.waitForLoadState('networkidle');
    expect(await brokenImages(page)).toEqual([]);
    expect(problems).toEqual([]);
  });
}

test('navigation keeps one document and clean URLs', async ({ page, isMobile }) => {
  const problems = watch(page);
  await page.goto('/');
  await page.evaluate(() => { window.__sameDocument = true; });
  if (isMobile) await page.getByRole('button', { name: 'Open menu' }).click();
  await page.locator('.site-nav').getByRole('link', { name: 'Games' }).click();
  await expect(page).toHaveURL(/\/games\/$/);
  await expect(page.locator('main:not([hidden]) h1')).toHaveText('Games');
  expect(await page.evaluate(() => window.__sameDocument)).toBe(true);
  await page.goBack();
  await expect(page.locator('main:not([hidden]) h1')).toContainText('Hi, I\'m Miguel');
  expect(problems).toEqual([]);
});

test('a project sheet opens from ?open= and shows its media', async ({ page }) => {
  const problems = watch(page);
  await page.goto('/games/?open=z-battle-yard');
  const dialog = page.locator('.project-dialog');
  await expect(dialog).toHaveJSProperty('open', true);
  await expect(dialog.locator('h2').first()).toHaveText('Z Battle Yard');
  await page.waitForLoadState('networkidle');
  expect(await brokenImages(page)).toEqual([]);
  await expect(dialog.locator('.cover-fallback')).toHaveCount(0);
  await page.keyboard.press('Escape');
  await expect(dialog).toHaveJSProperty('open', false);
  expect(problems).toEqual([]);
});

test('site search finds a project and opens it', async ({ page }) => {
  const problems = watch(page);
  await page.goto('/');
  await page.locator('.header-search').click();
  const input = page.locator('.site-search-input');
  await expect(input).toBeFocused();
  await input.fill('ai cookbook');
  await expect(page.locator('.site-search-hit').first()).toContainText('AI Cookbook');
  await input.press('Enter');
  await expect(page).toHaveURL(/\/code\/\?open=ai-cookbook/);
  await expect(page.locator('.project-dialog h2').first()).toHaveText('AI Cookbook');
  expect(problems).toEqual([]);
});

test('dark mode switches, persists and colours the browser bar', async ({ page }) => {
  await page.goto('/');
  const html = page.locator('html');
  const before = await html.getAttribute('data-theme');
  await page.locator('.theme-toggle').click();
  const after = before === 'dark' ? 'light' : 'dark';
  await expect(html).toHaveAttribute('data-theme', after);
  await page.reload();
  await expect(html).toHaveAttribute('data-theme', after);
  if (after === 'dark') {
    await expect(page.locator('meta[name="theme-color"]')).toHaveAttribute('content', '#0a1119');
  }
});

test('the 404 page offers search and recent projects', async ({ page }) => {
  await page.goto('/this-page-does-not-exist/');
  await expect(page.locator('h1')).toContainText('doesn\'t exist');
  await expect(page.locator('.latest-item').first()).toBeVisible();
  await page.locator('[data-open-search]').click();
  await expect(page.locator('.site-search-input')).toBeFocused();
});

test('project pages carry their own preview and lead to the sheet', async ({ page, request }) => {
  const share = await request.get('/p/ivers-tales/');
  const html = await share.text();
  expect(html).toContain('property="og:image" content="https://miguelrg14.github.io/p/ivers-tales/og.jpg"');
  expect((await request.get('/p/ivers-tales/og.jpg')).ok()).toBe(true);
  const problems = watch(page);
  await page.goto('/p/ivers-tales/');
  await expect(page.locator('.case-study h1')).toHaveText('Iver\'s Tales');
  expect(await brokenImages(page)).toEqual([]);
  expect(problems).toEqual([]);
  await page.getByRole('link', { name: 'Open in the portfolio' }).click();
  await expect(page).toHaveURL(/\/games\/(index\.html)?\?open=ivers-tales/);
  await expect(page.locator('.project-dialog h2').first()).toHaveText('Iver\'s Tales');
});

test('the timeline shows one year at a time and folds a busy one', async ({ page }) => {
  await page.goto('/');
  const year = page.locator('.timeline-year:not([hidden])');
  await expect(year).toHaveAttribute('id', 'year-2026');
  const more = year.locator('.timeline-more');
  await more.scrollIntoViewIfNeeded();
  await expect(year.locator('.timeline-chip:visible')).toHaveCount(3);
  await more.click();
  expect(await year.locator('.timeline-chip:visible').count()).toBeGreaterThan(3);
  await page.getByRole('tab', { name: '2023' }).click();
  await expect(year).toHaveCount(1);
  await expect(year).toContainText('Z Battle Yard playtested');
  await page.keyboard.press('ArrowRight');
  await expect(year).toHaveAttribute('id', 'year-2024');
});
