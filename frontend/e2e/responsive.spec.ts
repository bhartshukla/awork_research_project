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
});
