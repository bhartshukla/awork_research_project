import { expect, test, type Page, type Route } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { makeResult } from '../src/test/fixtures';

const API = '**/api/v1/research-intelligence/**';
const REPORT_SECTIONS = [
  'Research Overview',
  'Literature Landscape',
  'Research Themes',
  'Author-Reported Limitations',
  'Future Research Directions',
  'Potential Research Gaps',
  'Evidence-Backed Research Questions',
  'Supporting Evidence',
  'References',
  'Export',
];

function json(route: Route, body: unknown, status = 200) {
  return route.fulfill({
    status,
    contentType: 'application/json',
    headers: { 'Cache-Control': 'no-store' },
    body: JSON.stringify(body),
  });
}

async function mockCompletedJourney(page: Page, options: { expirePoll?: boolean } = {}) {
  const result = makeResult();
  await page.route(API, async (route) => {
    const request = route.request();
    const url = request.url();
    const method = request.method();

    if (method === 'POST' && url.endsWith('/analyses')) {
      return json(
        route,
        {
          analysis_id: 'analysis-e2e-12345678',
          session_token: 'e2e-session-token',
          status: 'running',
          stages: [],
          poll_interval_ms: 1000,
        },
        202
      );
    }

    if (method === 'GET' && url.includes('/export')) {
      if (url.includes('format=json')) {
        return route.fulfill({
          status: 200,
          contentType: 'application/json; charset=utf-8',
          headers: {
            'Content-Disposition': 'attachment; filename="awork-research-report-analysis.json"',
            'Cache-Control': 'no-store',
          },
          body: JSON.stringify({ report_sections: REPORT_SECTIONS }),
        });
      }
      return route.fulfill({
        status: 200,
        contentType: 'text/markdown; charset=utf-8',
        headers: {
          'Content-Disposition': 'attachment; filename="awork-research-report-analysis.md"',
          'Cache-Control': 'no-store',
        },
        body: '# AWORK.RE Research Intelligence Report\n\n## 1. Research Overview\n',
      });
    }

    if (method === 'GET' && url.includes('/analyses/')) {
      expect(request.headers()['x-research-session']).toBe('e2e-session-token');
      if (options.expirePoll) {
        return json(
          route,
          { error: { code: 'NOT_FOUND', message: 'Analysis session was not found.' } },
          404
        );
      }
      return json(route, {
        analysis_id: 'analysis-e2e-12345678',
        status: 'completed',
        stages: [
          { key: 'retrieval_started', label: 'Searching academic sources and collecting literature' },
          { key: 'completed', label: 'Finalizing your report' },
        ],
        result,
        error: null,
        expires_in_seconds: 1700,
      });
    }

    return json(route, { error: { code: 'NOT_FOUND', message: 'Not found.' } }, 404);
  });
}

test.describe('public research journey (chromium, mocked API)', () => {
  test('homepage to complete 10-section report with evidence, export and no internal details', async ({
    page,
  }) => {
    await mockCompletedJourney(page);
    const pageErrors: string[] = [];
    page.on('pageerror', (error) => pageErrors.push(error.message));

    await page.goto('/');
    await expect(
      page.getByRole('heading', {
        name: "Don't just find research. Discover what research is missing.",
      })
    ).toBeVisible();
    await expect(page.locator('body')).not.toContainText(/ollama|in-memory job|api key/i);

    // Homepage validation then navigation to the research page.
    await page.getByRole('button', { name: /Discover Research Gaps/i }).click();
    await expect(page.getByRole('alert')).toContainText(
      'Enter a research topic of at least 3 characters.'
    );

    await page.getByRole('textbox', { name: 'Research topic' }).fill('Evidence-backed research gap discovery');
    await page.getByRole('button', { name: /Discover Research Gaps/i }).click();
    await expect(page).toHaveURL(/\/research$/);

    const report = page.getByTestId('research-report');
    await expect(report).toBeVisible({ timeout: 20_000 });

    for (const heading of REPORT_SECTIONS) {
      await expect(page.getByRole('heading', { level: 2, name: heading, exact: true })).toBeVisible();
    }

    // The report exposes partial coverage but never internal infrastructure details.
    await expect(page.getByText('Partial results').first()).toBeVisible();
    await expect(page.getByTestId('report-provider-statuses')).toContainText('Rate limited');
    await expect(page.locator('body')).not.toContainText(/ollama|optional local ai synthesis|model:/i);
    await expect(page.locator('body')).not.toContainText(
      /welcome back|guest workspace|dashboard/i
    );

    // Potential gap label, disclaimer and expandable verbatim evidence.
    const gap = page.getByTestId('gap-finding').first();
    await expect(gap).toContainText('Potential gap in the retrieved literature');
    await expect(gap).toContainText('not proof');
    const toggle = gap.locator('button[aria-expanded]');
    await expect(toggle).toHaveAttribute('aria-expanded', 'false');
    await toggle.click();
    await expect(toggle).toHaveAttribute('aria-expanded', 'true');
    await expect(gap.getByTestId('evidence-excerpt').first()).toContainText(
      'The study is limited to English-language open-access papers.'
    );

    // References come from retrieved metadata and link to the DOI.
    const reference = page.getByTestId('reference-item').first();
    await expect(reference).toContainText('Evidence Grounding in Literature Reviews');
    await expect(reference.getByRole('link', { name: /DOI/i })).toHaveAttribute(
      'href',
      'https://doi.org/10.1000/abc'
    );

    // Markdown export downloads through the session-protected endpoint.
    const downloadPromise = page.waitForEvent('download');
    await page.getByRole('button', { name: 'Download Markdown' }).click();
    const download = await downloadPromise;
    expect(download.suggestedFilename()).toMatch(/^awork-research-report-.*\.md$/);

    expect(pageErrors).toEqual([]);
  });

  test('form validation, real staged progress and expired session handling', async ({ page }) => {
    await mockCompletedJourney(page, { expirePoll: true });

    await page.goto('/research');
    await page.getByRole('button', { name: /Analyze Research Gaps/i }).click();
    await expect(page.getByRole('alert')).toContainText(
      'Enter a research topic of at least 3 characters.'
    );

    await page.getByRole('textbox', { name: 'Research topic' }).fill('Session expiry behaviour');
    await page.getByRole('button', { name: /Analyze Research Gaps/i }).click();

    // The 404 from the status poll clears the temporary session and explains why.
    await expect(page.getByRole('status')).toContainText(
      'Your temporary research session has expired or is no longer available.'
    );
    await expect(page.getByRole('button', { name: /Analyze Research Gaps/i })).toBeEnabled();
    await expect(page.getByTestId('research-report')).toHaveCount(0);
    expect(await page.evaluate(() => window.sessionStorage.length)).toBe(0);
  });

  test('homepage and report pass automated accessibility checks', async ({ page }) => {
    await mockCompletedJourney(page);
    await page.goto('/');
    const landing = await new AxeBuilder({ page }).analyze();
    expect(landing.violations).toEqual([]);

    await page.goto('/research?topic=Evidence-backed%20research%20gap%20discovery&autostart=1');
    await expect(page.getByTestId('research-report')).toBeVisible({ timeout: 20_000 });
    const report = await new AxeBuilder({ page }).analyze();
    expect(report.violations).toEqual([]);
  });
});
