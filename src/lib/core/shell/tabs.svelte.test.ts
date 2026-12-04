import { describe, expect, it } from 'vitest';
import { TabRouteCache, type TabRoute } from './tab-route';
import { openLandedRoute, Tabs } from './tabs.svelte';

function createTabs(confirmOverflow: () => Promise<boolean>, softLimit = 1) {
	return new Tabs({
		homePathname: '/home',
		softLimit,
		confirmOverflow,
		describe(pathname, _data, baseTitle) {
			const title = baseTitle ?? pathname;
			return { title, baseTitle: title };
		}
	});
}

function deferred<T>() {
	let resolve!: (value: T) => void;
	const promise = new Promise<T>((done) => {
		resolve = done;
	});
	return { promise, resolve };
}

describe('portable tabs', () => {
	it('owns overflow confirmation and restores the previous URL when cancelled', async () => {
		let allow = false;
		let confirmations = 0;
		const tabs = createTabs(async () => {
			confirmations += 1;
			return allow;
		});
		await tabs.open('/home', undefined, '/home?view=active');

		let restored = '';
		expect(
			await openLandedRoute(tabs, '/reports', {}, '/reports?month=1', (url) => {
				restored = url;
			})
		).toBe(false);
		expect(restored).toBe('/home?view=active');
		expect(tabs.items).toHaveLength(1);

		allow = true;
		expect(await tabs.open('/reports', {}, '/reports?month=1')).toBe(true);
		expect(tabs.items.at(-1)?.url).toBe('/reports?month=1');
		expect(confirmations).toBe(2);
	});

	it('applies the same guard to independent and cloned tabs', async () => {
		let confirmations = 0;
		const tabs = createTabs(async () => {
			confirmations += 1;
			return false;
		});
		await tabs.open('/home');
		expect(await tabs.openNew('/reports')).toBeNull();
		expect(await tabs.clone(tabs.active)).toBeNull();
		expect(confirmations).toBe(2);
		expect(tabs.items).toHaveLength(1);
	});

	it('focuses one tab for concurrent opens of the same URL', async () => {
		const tabs = createTabs(async () => false);
		expect(
			await Promise.all([tabs.open('/users', { version: 1 }), tabs.open('/users', { version: 2 })])
		).toEqual([true, true]);
		expect(tabs.items).toHaveLength(1);
		expect(tabs.activeTab?.data).toEqual({ version: 2 });
	});

	it('checks the committed count for simultaneous distinct opens', async () => {
		let confirmations = 0;
		const tabs = createTabs(async () => {
			confirmations += 1;
			return false;
		});
		expect(await Promise.all([tabs.open('/users'), tabs.open('/reports')])).toEqual([true, false]);
		expect(tabs.items.map((tab) => tab.href)).toEqual(['/users']);
		expect(confirmations).toBe(1);
	});

	it('preserves explicit duplicate semantics while serializing every creation guard', async () => {
		let confirmations = 0;
		const tabs = createTabs(async () => {
			confirmations += 1;
			return true;
		});
		await tabs.open('/users');
		const source = tabs.active;
		const [second, third, cloned] = await Promise.all([
			tabs.openNew('/users'),
			tabs.openNew('/users'),
			tabs.clone(source)
		]);
		expect(new Set([source, second, third, cloned?.id]).size).toBe(4);
		expect(tabs.items).toHaveLength(4);
		expect(confirmations).toBe(3);
	});

	it('rechecks an existing URL after confirmation', async () => {
		const decision = deferred<boolean>();
		const prompted = deferred<void>();
		const tabs = createTabs(() => {
			prompted.resolve();
			return decision.promise;
		});
		await tabs.open('/other');
		const opening = tabs.open('/home');
		await prompted.promise;
		tabs.closeAll();
		decision.resolve(true);
		expect(await opening).toBe(true);
		expect(tabs.items.map((tab) => tab.href)).toEqual(['/home']);
	});

	it('does not clone a source closed during confirmation', async () => {
		const decision = deferred<boolean>();
		const prompted = deferred<void>();
		const tabs = createTabs(() => {
			prompted.resolve();
			return decision.promise;
		});
		await tabs.open('/users');
		const source = tabs.active;
		const cloning = tabs.clone(source);
		await prompted.promise;
		tabs.close(source);
		decision.resolve(true);
		expect(await cloning).toBeNull();
		expect(tabs.items).toHaveLength(0);
	});

	it('cancels pending and queued creations on reset without blocking the next session', async () => {
		const decision = deferred<boolean>();
		const prompted = deferred<void>();
		const tabs = createTabs(() => {
			prompted.resolve();
			return decision.promise;
		});
		await tabs.open('/users');
		let restored = '';
		const opening = openLandedRoute(tabs, '/reports', {}, '/reports', (url) => {
			restored = url;
		});
		const queued = tabs.openNew('/reports');
		await prompted.promise;
		tabs.reset();
		expect(await tabs.open('/home')).toBe(true);
		expect(await opening).toBe(false);
		expect(await queued).toBeNull();
		decision.resolve(true);
		expect(restored).toBe('');
		expect(tabs.items.map((tab) => tab.href)).toEqual(['/home']);
	});
});

describe('tab route snapshots', () => {
	const url = '/users/1?view=detail';
	const snapshot = (data: unknown): TabRoute => ({
		pathname: '/users/1',
		url: new URL(`https://example.com${url}`),
		params: { id: '1' },
		data,
		form: null
	});

	// An adapter may wrap the page data in its route snapshot, so the tab data and
	// the route data are distinct objects.
	async function landed(pageData: unknown = { name: 'Original' }) {
		const tabs = createTabs(async () => true, 20);
		await tabs.open('/users/1', pageData, url, snapshot({ wrapped: pageData }));
		const tab = tabs.activeTab;
		if (!tab?.route) throw new Error('landed tab has no route');
		return { tabs, tab, data: tab.data, route: tab.route, routeData: tab.route.data };
	}

	it('keeps the route snapshot when titles refresh', async () => {
		const { tabs, tab, data, route, routeData } = await landed();
		tabs.refreshTitles();
		expect(tab.data).toBe(data);
		expect(tab.route).toBe(route);
		expect(tab.route?.data).toBe(routeData);
	});

	it('keeps the route snapshot when a tab is renamed', async () => {
		const { tabs, tab, data, route, routeData } = await landed();
		tabs.rename('/users/1', 'Renamed');
		expect(tab.data).toBe(data);
		expect(tab.title).toBe('Renamed');
		expect(tab.baseTitle).toBe('Renamed');
		expect(tab.route).toBe(route);
		expect(tab.route?.data).toBe(routeData);
	});

	it('keeps the route snapshot when an open without a route focuses the tab', async () => {
		const { tabs, tab, route, routeData } = await landed();
		expect(await tabs.open('/users/1', undefined, url)).toBe(true);
		expect(await tabs.open('/users/1', { other: true }, url)).toBe(true);
		expect(tabs.items).toHaveLength(1);
		expect(tab.data).toEqual({ other: true });
		expect(tab.route).toBe(route);
		expect(tab.route?.data).toBe(routeData);
	});

	it('describes a retitled tab with its own data', async () => {
		const described: unknown[] = [];
		const tabs = new Tabs({
			homePathname: '/home',
			confirmOverflow: async () => true,
			describe(pathname, data, baseTitle) {
				described.push(data);
				const title = baseTitle ?? pathname;
				return { title, baseTitle: title };
			}
		});
		await tabs.open('/users/1', { name: 'First' }, url, snapshot({ wrapped: { name: 'First' } }));
		await tabs.open('/users/2', { name: 'Second' });
		const own = tabs.items.map((tab) => tab.data);
		described.length = 0;
		tabs.refreshTitles();
		expect(described).toEqual(own);
		expect(described).not.toContain(undefined);
		described.length = 0;
		tabs.rename('/users/1', 'Renamed');
		expect(described).toEqual([own[0]]);
	});

	it('replaces the route snapshot when an open carries a new route', async () => {
		const { tabs, tab, route } = await landed();
		await tabs.open('/users/1', { name: 'Updated' }, url, snapshot({ name: 'Updated' }));
		expect(tab.route).not.toBe(route);
		expect(tab.route?.data).toEqual({ name: 'Updated' });
		expect(tab.data).toEqual({ name: 'Updated' });
	});

	it('keeps the last successful route and data when a load fails', async () => {
		const { tabs, tab, route, routeData } = await landed();
		await tabs.open('/users/1', { partial: true }, url, null);
		expect(tab.route).toBe(route);
		expect(tab.route?.data).toBe(routeData);
		expect(tab.data).toEqual({ name: 'Original' });
	});

	it('keeps data received after landing in the outlet cache when titles refresh', async () => {
		const { tabs, route } = await landed({ version: 1 });
		const cache = new TabRouteCache();
		cache.sync(tabs.items, tabs.active, url, route);
		// The outlet publishes a newer snapshot of the same URL after its data reloads.
		const reloaded = snapshot({ wrapped: { version: 2 } });
		cache.sync(tabs.items, tabs.active, url, reloaded);
		expect(cache.get(tabs.active)?.data).toEqual({ wrapped: { version: 2 } });
		tabs.refreshTitles();
		cache.sync(tabs.items, tabs.active, url, reloaded);
		expect(cache.get(tabs.active)?.data).toEqual({ wrapped: { version: 2 } });
	});
});

describe('renamed tab titles', () => {
	const url = '/users/1?view=detail';
	const snapshot = (data: unknown): TabRoute => ({
		pathname: '/users/1',
		url: new URL(`https://example.com${url}`),
		params: { id: '1' },
		data,
		form: null
	});

	// The application title is rebuilt in the current language around the label.
	function localizedTabs() {
		let locale = 'en';
		const tabs = new Tabs({
			homePathname: '/home',
			confirmOverflow: async () => true,
			describe(pathname, data, label) {
				const base = label ?? (data as { name?: string } | undefined)?.name ?? pathname;
				return { title: `${locale}:${base}`, baseTitle: base };
			}
		});
		return { tabs, setLocale: (next: string) => (locale = next) };
	}

	async function renamed() {
		const context = localizedTabs();
		await context.tabs.open('/users/1', { name: 'Default' }, url, snapshot({ name: 'Default' }));
		context.tabs.rename('/users/1', 'Renamed');
		const tab = context.tabs.activeTab;
		if (!tab) throw new Error('no active tab');
		return { ...context, tab };
	}

	it('keeps a renamed title, in the current language, when titles refresh', async () => {
		const { tabs, tab, setLocale } = await renamed();
		expect(tab.title).toBe('en:Renamed');
		setLocale('zh');
		tabs.refreshTitles();
		expect(tab.title).toBe('zh:Renamed');
		expect(tab.baseTitle).toBe('Renamed');
	});

	it('keeps a renamed title when the same URL lands or is focused again', async () => {
		const { tabs, tab } = await renamed();
		await tabs.open('/users/1', { name: 'Reloaded' }, url, snapshot({ name: 'Reloaded' }));
		expect(tab.title).toBe('en:Renamed');
		await tabs.open('/users/1', { name: 'Focused' }, url);
		expect(tab.title).toBe('en:Renamed');
		await tabs.open('/users/1', { name: 'Failed' }, url, null);
		expect(tab.title).toBe('en:Renamed');
		expect(tabs.items).toHaveLength(1);
	});

	it('replaces a renamed title only with a later rename', async () => {
		const { tabs, tab, setLocale } = await renamed();
		tabs.rename('/users/1', 'Renamed again');
		setLocale('zh');
		tabs.refreshTitles();
		expect(tab.title).toBe('zh:Renamed again');
	});

	it('uses the default title again once the renamed tab is closed and reopened', async () => {
		const { tabs, tab } = await renamed();
		await tabs.open('/home');
		tabs.close(tab.id);
		await tabs.open('/users/1', { name: 'Default' }, url, snapshot({ name: 'Default' }));
		const reopened = tabs.active;
		tabs.refreshTitles();
		expect(tabs.activeTab?.title).toBe('en:Default');

		// A rename covers the tabs open at that time, not tabs opened afterwards.
		tabs.rename('/users/1', 'Renamed');
		const later = await tabs.openNew('/users/1', { name: 'Default' }, url);
		tabs.refreshTitles();
		expect(tabs.items.find((item) => item.id === reopened)?.title).toBe('en:Renamed');
		expect(tabs.items.find((item) => item.id === later)?.title).toBe('en:Default');
	});

	it('keeps a renamed title on a duplicate of the renamed tab', async () => {
		const { tabs, tab, setLocale } = await renamed();
		const copy = await tabs.clone(tab.id);
		setLocale('zh');
		tabs.refreshTitles();
		expect(copy?.title).toBe('zh:Renamed');
		expect(tabs.items.map((item) => item.title)).toEqual(['zh:Renamed', 'zh:Renamed']);
	});

	it('restores the default title when renamed without a title', async () => {
		const { tabs, tab } = await renamed();
		tabs.rename('/users/1', '');
		expect(tab.renamedTitle).toBeUndefined();
		tabs.refreshTitles();
		expect(tab.title).toBe('en:Default');
		tabs.rename('/users/1', 'Renamed');
		tabs.rename('/users/1');
		await tabs.open('/users/1', { name: 'Reloaded' }, url, snapshot({ name: 'Reloaded' }));
		expect(tab.title).toBe('en:Reloaded');
	});

	it('does not rename tabs of other routes', async () => {
		const { tabs } = await renamed();
		await tabs.open('/users/2', { name: 'Second' });
		tabs.refreshTitles();
		expect(tabs.activeTab?.title).toBe('en:Second');
	});
});
