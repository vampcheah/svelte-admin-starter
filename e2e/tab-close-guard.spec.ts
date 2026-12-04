import type { Page } from '@playwright/test';
import { test, expect } from './fixtures';

// The form template asks before a tab with unsaved changes closes from the tab bar.
const formTab = 'Page: Form';

function tabStrip(page: Page) {
	return page.getByRole('navigation', { name: 'Tabs navigation' });
}

function tab(page: Page, title: string) {
	return tabStrip(page).locator('[data-shell-tab]').filter({ hasText: title });
}

async function titles(page: Page) {
	return tabStrip(page).locator('[data-shell-tab]').allInnerTexts();
}

async function activeTitle(page: Page) {
	return tabStrip(page).locator('button[aria-current="page"]').innerText();
}

async function openFromSidebar(page: Page, name: string, title: string) {
	await page.getByRole('link', { name, exact: true }).click();
	await expect(tab(page, title).locator('button[aria-current="page"]')).toBeVisible();
}

async function editForm(page: Page, value = 'Draft record') {
	await page.getByRole('textbox', { name: 'Name' }).fill(value);
}

/** Dashboard, an edited form, then Users as the active tab. */
async function openTabs(page: Page, { edit = true } = {}) {
	await page.goto('/dashboard');
	await expect(tab(page, 'Dashboard')).toBeVisible();
	await openFromSidebar(page, 'Form', formTab);
	if (edit) await editForm(page);
	await openFromSidebar(page, 'Users', 'Users');
}

async function menu(page: Page, title: string, item: string) {
	await tab(page, title).click({ button: 'right' });
	await page.getByRole('menuitem', { name: item, exact: true }).click();
}

async function answer(
	page: Page,
	choice: 'keep' | 'discard' | 'refresh',
	{ about = formTab, next = false } = {}
) {
	const dialog = page.getByRole('alertdialog');
	await expect(dialog).toContainText(about);
	await dialog
		.getByRole('button', {
			name:
				choice === 'keep'
					? 'Keep editing'
					: choice === 'refresh'
						? 'Discard and refresh'
						: 'Discard and close'
		})
		.click();
	// Another guard may open the next dialog at once.
	if (!next) await expect(dialog).toBeHidden();
}

const all = ['Dashboard', formTab, 'Users'];

const actions: {
	name: string;
	run: (page: Page) => Promise<void>;
	remaining: string[];
	active: string;
}[] = [
	{
		name: 'the close button of an inactive tab',
		run: (page) =>
			tab(page, formTab)
				.getByRole('button', { name: `Close ${formTab}` })
				.click(),
		remaining: ['Dashboard', 'Users'],
		active: 'Users'
	},
	{
		name: 'Close',
		run: (page) => menu(page, formTab, 'Close'),
		remaining: ['Dashboard', 'Users'],
		active: 'Users'
	},
	{
		name: 'Close others',
		run: (page) => menu(page, 'Users', 'Close others'),
		remaining: ['Users'],
		active: 'Users'
	},
	{
		name: 'Close left',
		run: (page) => menu(page, 'Users', 'Close left'),
		remaining: ['Users'],
		active: 'Users'
	},
	{
		name: 'Close right',
		run: (page) => menu(page, 'Dashboard', 'Close right'),
		remaining: ['Dashboard'],
		active: 'Dashboard'
	},
	{
		name: 'Close all',
		run: (page) => menu(page, 'Users', 'Close all'),
		remaining: ['Dashboard'],
		active: 'Dashboard'
	}
];

for (const action of actions) {
	test(`${action.name} keeps every tab when the user keeps editing`, async ({ page }) => {
		await openTabs(page);
		await action.run(page);
		await answer(page, 'keep');
		expect(await titles(page)).toEqual(all);
		expect(await activeTitle(page)).toBe('Users');
		// The kept-alive form still holds its edit.
		await tab(page, formTab).locator('button').first().click();
		await expect(page.getByRole('textbox', { name: 'Name' })).toHaveValue('Draft record');
	});

	test(`${action.name} closes after the user discards the changes`, async ({ page }) => {
		await openTabs(page);
		await action.run(page);
		await answer(page, 'discard');
		await expect.poll(() => titles(page)).toEqual(action.remaining);
		expect(await activeTitle(page)).toBe(action.active);
	});
}

test('closing the active edited tab asks too', async ({ page }) => {
	await page.goto('/dashboard');
	await openFromSidebar(page, 'Form', formTab);
	await editForm(page);
	await tab(page, formTab)
		.getByRole('button', { name: `Close ${formTab}` })
		.click();
	await answer(page, 'keep');
	expect(await activeTitle(page)).toBe(formTab);
	await tab(page, formTab)
		.getByRole('button', { name: `Close ${formTab}` })
		.click();
	await answer(page, 'discard');
	await expect.poll(() => titles(page)).toEqual(['Dashboard']);
});

test('Refresh keeps the edits when the user keeps editing', async ({ page }) => {
	await openTabs(page);
	await menu(page, formTab, 'Refresh');
	await answer(page, 'keep');
	expect(await titles(page)).toEqual(all);
	expect(await activeTitle(page)).toBe('Users');
	await tab(page, formTab).locator('button').first().click();
	await expect(page.getByRole('textbox', { name: 'Name' })).toHaveValue('Draft record');
});

test('Refresh reloads the form after the user discards the changes', async ({ page }) => {
	await openTabs(page);
	await menu(page, formTab, 'Refresh');
	await answer(page, 'refresh');
	expect(await activeTitle(page)).toBe(formTab);
	await expect(page.getByRole('textbox', { name: 'Name' })).toHaveValue('');
	// The reloaded form has no edits, so refreshing again does not ask.
	await menu(page, formTab, 'Refresh');
	await expect(page.getByRole('alertdialog')).toHaveCount(0);
	expect(await titles(page)).toEqual(all);
});

test('a page loaded directly asks too', async ({ page }) => {
	await page.goto('/templates/form');
	await expect(tab(page, formTab)).toBeVisible();
	await editForm(page);
	await menu(page, formTab, 'Close all');
	await answer(page, 'keep');
	expect(await activeTitle(page)).toBe(formTab);
	await expect(page.getByRole('textbox', { name: 'Name' })).toHaveValue('Draft record');
});

test('a form without changes, or with saved changes, closes without asking', async ({ page }) => {
	await openTabs(page, { edit: false });
	await menu(page, 'Users', 'Close all');
	await expect.poll(() => titles(page)).toEqual(['Dashboard']);
	await expect(page.getByRole('alertdialog')).toHaveCount(0);

	await openFromSidebar(page, 'Form', formTab);
	await editForm(page);
	await page.getByRole('button', { name: 'Save', exact: true }).click();
	await menu(page, formTab, 'Close');
	await expect.poll(() => titles(page)).toEqual(['Dashboard']);
	await expect(page.getByRole('alertdialog')).toHaveCount(0);
});

test('each duplicate of a route answers for its own changes', async ({ page }) => {
	await page.goto('/dashboard');
	await openFromSidebar(page, 'Form', formTab);
	await editForm(page);
	await menu(page, formTab, 'Clone');
	const tabs = tabStrip(page).locator('[data-shell-tab]');
	await expect(tabs).toHaveCount(3);
	// The new duplicate has no edits of its own and closes without asking.
	await tabs
		.nth(2)
		.getByRole('button', { name: `Close ${formTab}` })
		.click();
	await expect(tabs).toHaveCount(2);
	await expect(page.getByRole('alertdialog')).toHaveCount(0);
	await tabs
		.nth(1)
		.getByRole('button', { name: `Close ${formTab}` })
		.click();
	await answer(page, 'keep');
	expect(await titles(page)).toEqual(['Dashboard', formTab]);
});

for (const second of ['keep', 'discard'] as const) {
	test(`Close all asks every edited tab and ${second === 'keep' ? 'closes none' : 'closes all'} after the second answer`, async ({
		page
	}) => {
		await page.goto('/dashboard');
		await openFromSidebar(page, 'Form', formTab);
		await editForm(page, 'First draft');
		await menu(page, formTab, 'Clone');
		await expect(tabStrip(page).locator('[data-shell-tab]')).toHaveCount(3);
		await editForm(page, 'Second draft');
		await menu(page, 'Dashboard', 'Close all');
		await answer(page, 'discard', { about: 'First draft', next: true });
		await answer(page, second, { about: 'Second draft' });
		if (second === 'keep') {
			expect(await titles(page)).toEqual(['Dashboard', formTab, formTab]);
		} else {
			await expect.poll(() => titles(page)).toEqual(['Dashboard']);
		}
	});
}
