import type { Page } from '@playwright/test';
import { test, expect } from './fixtures';

// Adjacent breadcrumb entries must not paint over each other when the header
// leaves little room (an expanded sidebar on a narrow desktop window), and the
// trail must never show an empty entry or a separator without a neighbour.
async function trailLayout(page: Page) {
	return page.locator('nav[data-slot="breadcrumb"]').evaluate((nav) => {
		const bounds = nav.getBoundingClientRect();
		const header = nav.closest('header');
		const entries = Array.from(nav.querySelectorAll('ol > li'))
			.filter((entry) => getComputedStyle(entry).display !== 'none')
			.map((entry) => {
				// Text that overflows its entry is drawn outside the entry's box.
				const boxes = [entry, ...Array.from(entry.children)].map((element) =>
					element.getBoundingClientRect()
				);
				return {
					separator: entry.getAttribute('data-slot') === 'breadcrumb-separator',
					left: Math.min(...boxes.map((box) => box.left)),
					right: Math.max(...boxes.map((box) => box.right)),
					width: Math.min(...boxes.map((box) => box.width))
				};
			});
		return {
			entries,
			navRight: bounds.right,
			height: bounds.height,
			header: header?.getBoundingClientRect().height ?? 0,
			controls: header?.lastElementChild?.getBoundingClientRect().left ?? 0
		};
	});
}

type Layout = Awaited<ReturnType<typeof trailLayout>>;

function expectReadableTrail(layout: Layout) {
	const { entries } = layout;
	for (let index = 1; index < entries.length; index += 1) {
		expect(entries[index]!.left).toBeGreaterThanOrEqual(entries[index - 1]!.right - 0.5);
	}
	entries.forEach((entry, index) => {
		if (entry.separator) {
			expect(index, 'separator between two entries').toBeGreaterThan(0);
			expect(index, 'separator between two entries').toBeLessThan(entries.length - 1);
		} else {
			// No empty entries and no one- or two-character stubs.
			expect(entry.width).toBeGreaterThan(24);
		}
	});
	expect(entries.at(-1)!.right).toBeLessThanOrEqual(layout.navRight + 0.5);
	expect(layout.height).toBeLessThanOrEqual(layout.header);
}

for (const locale of ['en', 'zh-CN']) {
	for (const width of [768, 844, 1024, 1440]) {
		test(`breadcrumb entries stay apart in a ${width}px window (${locale})`, async ({ page }) => {
			await page.addInitScript((value) => {
				localStorage.setItem('admin-starter:locale', value);
			}, locale);
			await page.setViewportSize({ width, height: 720 });
			await page.goto('/users/usr_01');
			const trail = page.locator('nav[data-slot="breadcrumb"]');
			await expect(trail).toHaveAccessibleName(locale === 'zh-CN' ? '面包屑导航' : 'breadcrumb');
			await expect(trail.locator('[data-slot="breadcrumb-page"]').last()).toHaveText(
				'Olivia Martin'
			);
			expectReadableTrail(await trailLayout(page));
		});
	}
}

// A long page name next to the deepest trail the demo offers.
const longName = 'Olivia Martin-Henderson, Regional Revenue Reconciliation Lead';

for (const width of [768, 844, 1024, 1280, 1440]) {
	test(`a trail with a long page name stays readable in a ${width}px window`, async ({ page }) => {
		await page.setViewportSize({ width, height: 720 });
		await page.goto('/users/usr_01');
		const trail = page.locator('nav[data-slot="breadcrumb"]');
		const current = trail.locator('[data-slot="breadcrumb-page"]').last();
		await expect(current).toHaveText('Olivia Martin');
		const { controls } = await trailLayout(page);

		await page.getByRole('button', { name: 'Edit', exact: true }).click();
		await page.getByLabel('Name').fill(longName);
		await page.getByRole('button', { name: 'Save changes' }).click();
		await expect(current).toHaveText(longName);

		const layout = await trailLayout(page);
		expectReadableTrail(layout);
		// A long trail truncates inside its own space and never moves the header controls.
		expect(layout.controls).toBe(controls);
	});
}
