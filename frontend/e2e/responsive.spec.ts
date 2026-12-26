import { expect, test } from '@playwright/test';
import { makeResult } from '../src/test/fixtures';

test.describe('public research responsive behaviour (mobile)', () => {
  test('homepage and report fit a mobile viewport without horizontal overflow', async ({ page }) => {
    await page.route('**/api/v1/research-intelligence/**', async (route) => {
      const request = route.request();
      const url = request.url();
      if (request.method() === 'POST' && url.endsWith('/analyses')) {
        return route.fulfill({
          status: 202,
          contentType: 'application/json',
          body: JSON.stringify({
            analysis_id: 'analysis-mobile-12345678',
            session_token: 'mobile-token',
            status: 'running',
            stages: [],
            poll_interval_ms: 1000,
          }),
        });
      }
      if (request.method() === 'GET' && url.includes('/analyses/')) {
        return route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            analysis_id: 'analysis-mobile-12345678',
            status: 'completed',
            stages: [{ key: 'completed', label: 'Finalizing your report' }],
            result: makeResult(),
            error: null,
            expires_in_seconds: 1700,
          }),
        });
      }
      return route.fulfill({ status: 404, contentType: 'application/json', body: '{}' });
    });

    await page.goto('/');
    await expect(
      page.getByRole('heading', {
        name: "Don't just find research. Discover what research is missing.",
      })
    ).toBeVisible();
    const landingOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth + 1
    );
    expect(landingOverflow).toBe(false);

    await page.goto('/research?topic=Evidence-backed%20research%20gap%20discovery&autostart=1');
    await expect(page.getByTestId('research-report')).toBeVisible({ timeout: 20_000 });
    const reportOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth + 1
    );
    expect(reportOverflow).toBe(false);

    await page.getByRole('heading', { level: 2, name: 'Potential Research Gaps', exact: true }).scrollIntoViewIfNeeded();
    await expect(
      page.getByRole('heading', { level: 2, name: 'Potential Research Gaps', exact: true })
    ).toBeVisible();
  });

  test('mobile navigation, FAQ and policy pages fit without horizontal overflow', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('button', { name: 'Open navigation' }).click();
    const dialog = page.getByRole('dialog', { name: 'Site navigation' });
    await expect(dialog).toBeVisible();
    await dialog.getByRole('navigation', { name: 'Mobile navigation' }).getByRole('link', { name: 'How It Works' }).click();
    await expect(dialog).toBeHidden();
    await expect(page).toHaveURL('/how-it-works');
    await expect(
      page.getByRole('heading', {
        level: 1,
        name: 'From a research question to an evidence-linked report.',
      })
    ).toBeVisible();

    await page.goto('/');
    const question = page.getByRole('button', { name: 'Does a missing topic mean no research exists?' });
    await question.click();
    await expect(page.getByText(/Absence from retrieved results is never treated as proof/i)).toBeVisible();

    for (const path of [
      '/about',
      '/how-it-works',
      '/contact',
      '/research-limitations',
      '/privacy',
      '/terms',
    ]) {
      await page.goto(path);
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth > window.innerWidth + 1
      );
      expect(overflow, `${path} should not overflow horizontally`).toBe(false);
    }
  });
});
