/* global process */
import { expect, test } from '@playwright/test';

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

// Live full-stack check. Requires the backend on :8000 and the Vite dev server
// on :5173 (CORS-allowed origin), e.g.:
//   backend> .\.venv\Scripts\python.exe -m uvicorn app.main:app --port 8000
//   frontend> npm run dev -- --host localhost --port 5173
//   frontend> $env:E2E_LIVE="1"; npx playwright test e2e/live.spec.ts --project=chromium-desktop
test.describe('live public research journey', () => {
  test.skip(process.env.E2E_LIVE !== '1', 'Set E2E_LIVE=1 with backend and Vite dev server running');

  test('homepage topic runs a real analysis and renders the report', async ({ page }) => {
    test.setTimeout(150_000);
    await page.goto('http://localhost:5173/');
    await page.getByRole('textbox', { name: 'Research topic' }).fill('evidence synthesis reproducibility');
    await page.getByRole('button', { name: /Discover Research Gaps/i }).click();
    await expect(page).toHaveURL(/\/research$/);

    await expect(page.getByTestId('research-report')).toBeVisible({ timeout: 120_000 });
    for (const heading of REPORT_SECTIONS) {
      await expect(page.getByRole('heading', { level: 2, name: heading, exact: true })).toBeVisible();
    }
    await expect(page.locator('body')).not.toContainText(/ollama|optional local ai synthesis|model:/i);
  });
});
