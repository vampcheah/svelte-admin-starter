<!-- Global confirm dialog host — mounted once in the (app) layout, driven by the confirm() service. -->
<script lang="ts">
	import ConfirmDialog from './ConfirmDialog.svelte';
	import { confirmer } from '../../confirm.svelte';

	// The answer settles once the dialog has closed, so a caller that asks again
	// right after an answer opens a dialog the closing one cannot dismiss.
	$effect(() => {
		if (!confirmer.open) confirmer.dismissed();
	});
</script>

<ConfirmDialog
	bind:open={confirmer.open}
	title={confirmer.opts.title}
	description={confirmer.opts.description}
	highlights={confirmer.opts.highlights}
	warningHighlights={confirmer.opts.warningHighlights}
	confirmText={confirmer.opts.confirmText}
	cancelText={confirmer.opts.cancelText}
	variant={confirmer.opts.variant ?? 'default'}
	onConfirm={() => confirmer.confirmed()}
/>
