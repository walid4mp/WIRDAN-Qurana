import { expect, seed, state, test, type Lang } from './helpers';
const ROUTES = ['/', '/quran', '/adhkar', '/prayer', '/more', '/reader/2?a=255', '/reader/page?p=604', '/adhkar/morning', '/adhkar/sleep', '/khatma', '/ramadan', '/gallery', '/card?a=262', '/quiz', '/quiz-play?mode=daily', '/leaderboard', '/challenges', '/progress', '/weather', '/alarms', '/settings', '/notifications', '/qibla', '/adhan', '/account', '/timetable', '/prayer-settings', '/hadith', '/downloads', '/articles', '/inbox', '/location', '/about', '/privacy', '/legal/privacy', '/legal/terms', '/legal/sources'];
const CASES: [Lang, 'light' | 'dark', number][] = [['ar', 'light', 390], ['ar', 'dark', 320], ['fr', 'light', 360], ['en', 'dark', 820]];
for (const [lang, theme, width] of CASES) for (let k = 0; k < 4; k++) test(`all screens open: ${lang} ${theme} ${width}px, part ${k + 1}`, async ({ page, problems }) => {
  await page.setViewportSize({ width, height: 844 }); await seed(page, state(lang, { theme }));
  for (const r of ROUTES.filter((_, i) => i % 4 === k)) {
    await page.goto(r); await expect(page.locator('html')).toHaveAttribute('dir', lang === 'ar' ? 'rtl' : 'ltr'); await expect.poll(async () => (await page.locator('body').innerText()).trim().length, { message: r }).toBeGreaterThan(25); await page.waitForTimeout(250);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), `${r} overflows`).toBeLessThanOrEqual(0); await expect(page.getByTestId('ad')).toHaveCount(0); expect(problems, r).toEqual([]);
    const text = await page.locator('body').innerText(); expect(text, r).not.toMatch(/undefined|NaN|Invalid Date|\[object/); if (lang === 'fr') expect(text, r).not.toMatch(/\b(Settings|Loading|Next prayer)\b/);
  }
});
test('unknown address offers a way home', async ({ page }) => { await seed(page); await page.goto('/no-such-page'); await expect(page.locator('body')).toContainText('This page does not exist'); await page.getByRole('button', { name: 'Go home' }).click(); await expect(page.getByText(/Next prayer/)).toBeVisible(); });
