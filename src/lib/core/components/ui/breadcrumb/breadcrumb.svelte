<script lang="ts">
	import { coreI18n } from '../../../i18n.svelte.js';
	import type { WithElementRef } from '../../../utils.js';
	import type { HTMLAttributes } from 'svelte/elements';
	import { cn } from '../../../utils.js';

	let {
		ref = $bindable(null),
		class: className,
		children,
		...restProps
	}: WithElementRef<HTMLAttributes<HTMLElement>> = $props();
</script>

<nav
	bind:this={ref}
	data-slot="breadcrumb"
	aria-label={coreI18n.t('breadcrumb.label')}
	class={cn('cn-breadcrumb', className)}
	{...restProps}
>
	{@render children?.()}
</nav>
