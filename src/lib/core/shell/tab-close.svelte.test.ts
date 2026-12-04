import { describe, expect, it, vi } from 'vitest';
import { createGuardedTabActions, tabsClosedBy, type TabCloseAction } from './tab-close.svelte';
import { Tabs, type Tab } from './tabs.svelte';

function createTabs() {
	return new Tabs({
		homePathname: '/home',
		confirmOverflow: async () => true,
		describe: (pathname) => ({ title: pathname })
	});
}

async function openAll(tabs: Tabs, ...urls: string[]) {
	for (const url of urls) await tabs.open(url);
}

describe('tab close guards', () => {
	it('asks the guard of a tab by id or by pathname and passes the tab', async () => {
		const tabs = createTabs();
		await openAll(tabs, '/home', '/form', '/users');
		const [home, form, users] = tabs.items as [Tab, Tab, Tab];
		const asked: string[] = [];
		tabs.registerCloseGuard(form.id, (tab) => {
			asked.push(`id:${tab.id}`);
			return true;
		});
		tabs.registerCloseGuard('/users', (tab) => {
			asked.push(`href:${tab.href}`);
			return true;
		});
		expect(await tabs.confirmClose([home.id, form.id, users.id])).toBe(true);
		expect(asked).toEqual([`id:${form.id}`, 'href:/users']);
	});

	it('refuses at the first guard that says no, without asking later tabs', async () => {
		const tabs = createTabs();
		await openAll(tabs, '/form', '/users', '/reports');
		const asked: string[] = [];
		for (const tab of tabs.items) {
			tabs.registerCloseGuard(tab.id, async (current) => {
				asked.push(current.href);
				return current.href !== '/users';
			});
		}
		expect(await tabs.confirmClose(tabs.items.map((tab) => tab.id))).toBe(false);
		expect(asked).toEqual(['/form', '/users']);
		expect(tabs.items).toHaveLength(3);
	});

	it('keeps a tab whose guard throws', async () => {
		const tabs = createTabs();
		await tabs.open('/form');
		const error = new Error('dialog failed');
		tabs.registerCloseGuard('/form', () => {
			throw error;
		});
		const report = vi.spyOn(console, 'error').mockImplementation(() => {});
		try {
			expect(await tabs.confirmClose([tabs.active])).toBe(false);
			expect(report).toHaveBeenCalledWith(expect.any(String), error);
		} finally {
			report.mockRestore();
		}
	});

	it('asks a pathname guard once for several duplicates of its route', async () => {
		const tabs = createTabs();
		await tabs.open('/form');
		await tabs.clone(tabs.active);
		let asked = 0;
		tabs.registerCloseGuard('/form', () => {
			asked += 1;
			return true;
		});
		expect(await tabs.confirmClose(tabs.items.map((tab) => tab.id))).toBe(true);
		expect(asked).toBe(1);
	});

	it('scopes an id guard to its own tab, not to a duplicate of the same route', async () => {
		const tabs = createTabs();
		await tabs.open('/form');
		const source = tabs.active;
		const copy = await tabs.clone(source);
		tabs.registerCloseGuard(source, () => false);
		expect(await tabs.confirmClose([copy!.id])).toBe(true);
		expect(await tabs.confirmClose([source])).toBe(false);
	});

	it('stops asking once a guard is removed', async () => {
		const tabs = createTabs();
		await tabs.open('/form');
		let asked = 0;
		const remove = tabs.registerCloseGuard(tabs.active, () => {
			asked += 1;
			return false;
		});
		expect(await tabs.confirmClose([tabs.active])).toBe(false);
		remove();
		remove();
		expect(await tabs.confirmClose([tabs.active])).toBe(true);
		expect(asked).toBe(1);
	});

	it('tells the guard whether the tab bar closes or refreshes the tab', async () => {
		const tabs = createTabs();
		await openAll(tabs, '/form');
		const [form] = tabs.items as [Tab];
		const asked: string[] = [];
		tabs.registerCloseGuard(form.id, (_tab, action) => {
			asked.push(action);
			return action === 'close';
		});
		expect(await tabs.confirmClose([form.id])).toBe(true);
		expect(await tabs.confirmClose([form.id], 'refresh')).toBe(false);
		expect(asked).toEqual(['close', 'refresh']);
	});

	it('ignores ids of tabs that are no longer open', async () => {
		const tabs = createTabs();
		await tabs.open('/form');
		tabs.registerCloseGuard('/form', () => false);
		expect(await tabs.confirmClose(['missing'])).toBe(true);
	});
});

describe('tabs closed by a tab bar action', () => {
	const actions: TabCloseAction[] = ['close', 'closeOthers', 'closeLeft', 'closeRight', 'closeAll'];

	function run(tabs: Tabs, action: TabCloseAction, id: string) {
		if (action === 'closeAll') tabs.closeAll();
		else tabs[action](id);
	}

	const layouts: { name: string; urls: string[]; active: number }[] = [
		{ name: 'three tabs', urls: ['/home', '/form', '/users'], active: 1 },
		{ name: 'no home tab', urls: ['/form', '/users', '/reports'], active: 2 },
		{ name: 'home last and inactive', urls: ['/form', '/users', '/home'], active: 0 },
		{ name: 'two home tabs', urls: ['/home', '/form', '/home?view=2'], active: 2 },
		{ name: 'only the home tab', urls: ['/home'], active: 0 },
		{ name: 'only the home tab, inactive', urls: ['/home'], active: -1 },
		{ name: 'one other tab', urls: ['/form'], active: 0 }
	];

	for (const layout of layouts) {
		for (const action of actions) {
			it(`predicts ${action} with ${layout.name}`, async () => {
				for (let target = 0; target < layout.urls.length; target += 1) {
					const tabs = createTabs();
					for (const url of layout.urls) await tabs.openNew(url.split('?')[0]!, undefined, url);
					tabs.active = tabs.items[layout.active]?.id ?? '';
					const id = tabs.items[target]!.id;
					const before = tabs.items.map((tab) => tab.id);
					const predicted = tabsClosedBy(tabs, action, id);
					run(tabs, action, id);
					const remaining = new Set(tabs.items.map((tab) => tab.id));
					expect(predicted).toEqual(before.filter((tabId) => !remaining.has(tabId)));
				}
			});
		}
	}
});

describe('guarded tab bar actions', () => {
	it('ignores close and refresh requests while a guard is asking', async () => {
		const tabs = createTabs();
		await openAll(tabs, '/home', '/form');
		const [, form] = tabs.items as [Tab, Tab];
		let answer!: (value: boolean) => void;
		const guard = vi.fn(() => new Promise<boolean>((resolve) => (answer = resolve)));
		tabs.registerCloseGuard(form.id, guard);
		const actions = createGuardedTabActions(() => tabs);
		const first = actions.close('close', form.id);
		expect(await actions.close('closeAll', form.id)).toBeNull();
		expect(await actions.refresh(form.id)).toBe(false);
		expect(guard).toHaveBeenCalledTimes(1);
		answer(true);
		expect(await first).toEqual({ next: '/home' });
		expect(tabs.items.map((tab) => tab.href)).toEqual(['/home']);
	});

	it('closes nothing when a tab opened while the guard was asking would close too', async () => {
		const tabs = createTabs();
		await openAll(tabs, '/home', '/form');
		const [home, form] = tabs.items as [Tab, Tab];
		tabs.active = home.id;
		tabs.registerCloseGuard(form.id, async () => {
			await tabs.openNew('/reports');
			tabs.active = home.id;
			return true;
		});
		const actions = createGuardedTabActions(() => tabs);
		expect(await actions.close('closeOthers', home.id)).toBeNull();
		expect(tabs.items.map((tab) => tab.href)).toEqual(['/home', '/form', '/reports']);
	});

	it('refreshes only when the guards agree and the tab is still open', async () => {
		const tabs = createTabs();
		await openAll(tabs, '/home', '/form');
		const [, form] = tabs.items as [Tab, Tab];
		let allow = false;
		const asked: string[] = [];
		tabs.registerCloseGuard(form.id, (_tab, action) => {
			asked.push(action);
			return allow;
		});
		const actions = createGuardedTabActions(() => tabs);
		expect(await actions.refresh(form.id)).toBe(false);
		allow = true;
		expect(await actions.refresh(form.id)).toBe(true);
		expect(await actions.refresh('missing')).toBe(false);
		expect(asked).toEqual(['refresh', 'refresh']);
	});
});
