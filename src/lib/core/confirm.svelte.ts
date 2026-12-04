// Global imperative confirm service: `if (!(await confirm({...}))) return;`.
// A single ConfirmHost renders the shared ConfirmDialog, so pages don't each
// need their own dialog open/pending state.
export interface ConfirmOpts {
	title: string;
	description?: string;
	/** Extra strings to highlight in the description (names/statuses/field values). Merged with the automatic highlights (amounts/doc numbers/dates). */
	highlights?: string[];
	/** Strings to highlight in warning color (e.g. orange). */
	warningHighlights?: string[];
	confirmText?: string;
	cancelText?: string;
	variant?: 'default' | 'destructive';
}

export class Confirmer {
	open = $state(false);
	opts = $state<ConfirmOpts>({ title: '' });
	#resolve: ((v: boolean) => void) | null = null;
	#confirmed = false;

	ask(opts: ConfirmOpts): Promise<boolean> {
		this.#settle(this.#confirmed); // settle any pending ask with its answer so far
		this.opts = opts;
		this.open = true;
		return new Promise<boolean>((res) => {
			this.#resolve = res;
		});
	}

	/** Called by the host when the user confirms. */
	accept(): void {
		this.#settle(true);
	}

	/** Called by the host when the user confirms; the ask settles as true once the
	 * dialog has closed (or a new ask replaces it). */
	confirmed(): void {
		if (this.#resolve) this.#confirmed = true;
	}

	/** Called by the host when the dialog closes: settles as true after
	 * `confirmed()`, otherwise (cancel/Esc/outside click) as false. */
	dismissed(): void {
		this.#settle(this.#confirmed);
	}

	#settle(v: boolean): void {
		this.#confirmed = false;
		this.open = false;
		if (this.#resolve) {
			this.#resolve(v);
			this.#resolve = null;
		}
	}
}

export const confirmer = new Confirmer();

/** Open the confirm dialog; resolves to the user's choice. */
export const confirm = (opts: ConfirmOpts): Promise<boolean> => confirmer.ask(opts);
