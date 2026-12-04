<script lang="ts">
	import { coreI18n } from '../../../i18n.svelte.js';
	import type { HTMLAttributes } from 'svelte/elements';
	import { cn, type WithElementRef, type WithoutChildren } from '../../../utils.js';
	import MoreHorizontalIcon from '@lucide/svelte/icons/more-horizontal';

	let {
		ref = $bindable(null),
		class: className,
		...restProps
	}: WithoutChildren<WithElementRef<HTMLAttributes<HTMLSpanElement>>> = $props();
</script>

<span
	bind:this={ref}
	aria-hidden="true"
	data-slot="pagination-ellipsis"
	class={cn(
		"size-8 items-center justify-center [&_svg:not([class*='size-'])]:size-4 flex items-center justify-center",
		className
	)}
	{...restProps}
>
	<MoreHorizontalIcon />
	<span class="sr-only">{coreI18n.t('pagination.morePages')}</span>
</span>
