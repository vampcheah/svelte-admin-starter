/** Reactive activity state provided to every keep-alive tab subtree. */
export const TAB_ACTIVITY = Symbol('portable-tab-activity');

export interface TabActivity {
	readonly active: boolean;
	/** Id of the tab that renders this subtree. */
	readonly id?: string;
}
