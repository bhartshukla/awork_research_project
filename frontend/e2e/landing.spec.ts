import { expect, test } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

test.describe('public landing navigation and policy pages', () => {
  test('anchor navigation updates active state and the FAQ works', async ({ page }) => {
    await page.goto('/');
    const nav = page.getByRole('navigation', { name: 'Main navigation' });

    await nav.getByRole('link', { name: 'Research Sources' }).click();
    await expect(nav.getByRole('link', { name: 'Research Sources' })).toHaveAttribute(
      'aria-current',
      'location'
    );
    await expect(
      page.getByRole('heading', { level: 2, name: 'Built on real academic sources.' })
    ).toBeInViewport();

    await nav.getByRole('link', { name: 'Our Approach' }).click();
    await expect(nav.getByRole('link', { name: 'Our Approach' })).toHaveAttribute(
      'aria-current',
      'location'
    );
    await expect(
      page.getByRole('heading', {
        level: 2,
        name: 'Research intelligence you can inspect, not just accept.',
      })
    ).toBeInViewport();

    await nav.getByRole('link', { name: 'FAQ' }).click();
    await expect(nav.getByRole('link', { name: 'FAQ' })).toHaveAttribute('aria-current', 'location');

    const sessionQuestion = page.getByRole('button', {
      name: 'What happens to my research session?',
    });
    await expect(sessionQuestion).toHaveAttribute('aria-expanded', 'false');
    await sessionQuestion.click();
    await expect(sessionQuestion).toHaveAttribute('aria-expanded', 'true');
    await expect(page.getByText(/30 minutes by default/i).first()).toBeVisible();
  });

  test('policy pages load directly, are indexable and pass accessibility checks', async ({ page }) => {
    const pages = [
      ['/research-limitations', 'What AWORK.RE can — and cannot — tell you.', 'Research Limitations — AWORK.RE'],
      ['/privacy', 'How the public research workflow handles information.', 'Privacy Information — AWORK.RE'],
      ['/terms', 'Terms for using the public AWORK.RE service.', 'Terms of Use — AWORK.RE'],
    ];

    for (const [path, heading, title] of pages) {
      await page.goto(path);
      await expect(page.getByRole('heading', { level: 1, name: heading })).toBeVisible();
      await expect(page).toHaveTitle(title);
      await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', new RegExp(`${path}$`));
      const results = await new AxeBuilder({ page }).analyze();
      expect(results.violations).toEqual([]);
    }
  });
});
