import { getContext } from 'svelte';
import { TAB_ACTIVITY, type TabActivity } from './tab-activity';
import type { TabCloseGuard, TabGuardAction, TabsState } from './tabs.svelte';

export type TabCloseAction = 'close' | 'closeOthers' | 'closeLeft' | 'closeRight' | 'closeAll';

/** Ids of the tabs a tab bar action would close, in tab order, matching the
 * `Tabs` method of the same name. Empty when the action closes nothing. */
export function tabsClosedBy(
	tabs: Pick<TabsState, 'items' | 'active' | 'homePathname'>,
	action: TabCloseAction,
	id: string
): string[] {
	const { items } = tabs;
	const index = items.findIndex((tab) => tab.id === id);
	switch (action) {
		case 'close': {
			if (index === -1) return [];
			const soleHome =
				tabs.active === id && items.length === 1 && items[0]?.href === tabs.homePathname;
			return soleHome ? [] : [id];
		}
		case 'closeOthers':
			return index === -1 || items.length === 1
				? []
				: items.filter((tab) => tab.id !== id).map((tab) => tab.id);
		case 'closeLeft':
			return index <= 0 ? [] : items.slice(0, index).map((tab) => tab.id);
		case 'closeRight':
			return index === -1 ? [] : items.slice(index + 1).map((tab) => tab.id);
		case 'closeAll': {
			const home =
				items.find((tab) => tab.id === tabs.active && tab.href === tabs.homePathname) ??
				items.find((tab) => tab.href === tabs.homePathname);
			return items.filter((tab) => tab !== home).map((tab) => tab.id);
		}
	}
}

/** The tab bar's close and refresh actions behind the close guards. While a
 * guard is asking, further requests are ignored. */
export function createGuardedTabActions(getTabs: () => TabsState) {
	let asking = false;

	async function allowed(ids: readonly string[], action: TabGuardAction): Promise<boolean> {
		const tabs = getTabs();
		if (ids.length === 0 || !tabs.confirmClose) return true;
		asking = true;
		try {
			return await tabs.confirmClose(ids, action);
		} finally {
			asking = false;
		}
	}

	return {
		/** Runs the action once every tab it would close agrees. Returns null when
		 * nothing closed, otherwise the `Tabs` method's result. */
		async close(action: TabCloseAction, id: string): Promise<{ next: string | null } | null> {
			if (asking) return null;
			const tabs = getTabs();
			const ids = tabsClosedBy(tabs, action, id);
			if (!(await allowed(ids, 'close'))) return null;
			// Give up if the action now reaches a tab that was not asked.
			if (tabsClosedBy(tabs, action, id).some((other) => !ids.includes(other))) return null;
			return { next: action === 'closeAll' ? tabs.closeAll() : tabs[action](id) };
		},
		/** Whether the tab may be refreshed: its guards agree and it is still open. */
		async refresh(id: string): Promise<boolean> {
			if (asking) return false;
			if (!(await allowed([id], 'refresh'))) return false;
			return getTabs().items.some((tab) => tab.id === id);
		}
	};
}

/** Guard the keep-alive tab that renders the calling component until the
 * component is destroyed. Call it during component initialisation; outside a
 * keep-alive tab it does nothing (register by pathname with
 * `tabs.registerCloseGuard` there). */
export function useTabCloseGuard(
	tabs: Pick<TabsState, 'registerCloseGuard'>,
	guard: TabCloseGuard
): void {
	const activity = getContext<TabActivity | undefined>(TAB_ACTIVITY);
	$effect(() => {
		const id = activity?.id;
		if (!id || !tabs.registerCloseGuard) return;
		return tabs.registerCloseGuard(id, (tab, action) => guard(tab, action));
	});
}
