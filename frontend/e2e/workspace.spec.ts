import { expect, test } from '@playwright/test';

test.describe('rebuilt workspace journey', () => {
  test('renders workspace shell, navigation, Discover, Library, Planning, and Saved Items without horizontal overflow', async ({
    page,
  }) => {
    await page.route('**/api/v1/**', async (route) => {
      const url = route.request().url();
      const method = route.request().method();
      if (url.endsWith('/projects') && method === 'GET') {
        return route.fulfill({ status: 200, contentType: 'application/json', body: '[]' });
      }
      if (url.endsWith('/papers') && method === 'GET') {
        return route.fulfill({ status: 200, contentType: 'application/json', body: '[]' });
      }
      if (url.endsWith('/notes') && method === 'GET') {
        return route.fulfill({ status: 200, contentType: 'application/json', body: '[]' });
      }
      if (url.endsWith('/reports') && method === 'GET') {
        return route.fulfill({ status: 200, contentType: 'application/json', body: '[]' });
      }
      if (url.endsWith('/gap-explorer/analyses') && method === 'GET') {
        return route.fulfill({ status: 200, contentType: 'application/json', body: '[]' });
      }
      if (url.endsWith('/gap-explorer') && method === 'GET') {
        return route.fulfill({ status: 200, contentType: 'application/json', body: '[]' });
      }
      if (url.endsWith('/activity') && method === 'GET') {
        return route.fulfill({ status: 200, contentType: 'application/json', body: '[]' });
      }
      if (url.endsWith('/ai/status') && method === 'GET') {
        return route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({ available: false, model: 'qwen2.5:1.5b', details: 'Offline' }),
        });
      }
      if (url.endsWith('/research/providers') && method === 'GET') {
        return route.fulfill({ status: 200, contentType: 'application/json', body: '[]' });
      }
      return route.fulfill({ status: 200, contentType: 'application/json', body: '{}' });
    });

    await page.goto('/discover');
    await expect(
      page.getByRole('heading', { level: 1, name: 'Discover Research' })
    ).toBeVisible();

    const nav = page.getByRole('navigation', { name: 'Workspace navigation' });
    for (const label of [
      'Home',
      'Discover Research',
      'My Projects',
      'Research Library',
      'Research Planning',
      'Saved Items',
      'Recent Activity',
      'Settings',
    ]) {
      await expect(nav.getByRole('link', { name: label })).toBeVisible();
    }

    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth + 1
    );
    expect(overflow).toBe(false);

    await nav.getByRole('link', { name: 'Discover Research' }).click();
    await expect(page.getByRole('heading', { level: 1, name: 'Discover Research' })).toBeVisible();

    await nav.getByRole('link', { name: 'Saved Items' }).click();
    await expect(page.getByRole('heading', { level: 1, name: 'Saved Items' })).toBeVisible();
  });

  test('workspace routes render their pages and stay within the viewport', async ({
      page,
    }) => {
      await page.route('**/api/v1/**', async (route) => {
        const url = route.request().url();
        if (url.endsWith('/ai/status')) {
          return route.fulfill({
            status: 200,
            contentType: 'application/json',
            body: JSON.stringify({ available: false, model: 'qwen2.5:1.5b', details: 'Offline' }),
          });
        }
        if (route.request().method() === 'GET') {
          return route.fulfill({
            status: 200,
            contentType: 'application/json',
            body: '[]',
          });
        }
        return route.fulfill({ status: 200, contentType: 'application/json', body: '{}' });
      });

      const cases: Array<[string, string]> = [
        ['/dashboard', 'What are you researching today?'],
        ['/discover', 'Discover Research'],
        ['/saved', 'Saved Items'],
      ];

      for (const [path, heading] of cases) {
        await page.goto(path);
        await expect(page.getByRole('heading', { level: 1, name: heading })).toBeVisible();
        const overflow = await page.evaluate(
          () => document.documentElement.scrollWidth > window.innerWidth + 1
        );
        expect(overflow, `${path} should not overflow horizontally`).toBe(false);
      }
    });
  });

