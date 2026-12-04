<script lang="ts">
	import { coreI18n } from '../../../i18n.svelte.js';
	import { Pagination as PaginationPrimitive } from 'bits-ui';
	import ChevronLeftIcon from '@lucide/svelte/icons/chevron-left';
	import { cn } from '../../../utils.js';
	import { buttonVariants } from '../button/index.js';

	let {
		ref = $bindable(null),
		class: className,
		children,
		...restProps
	}: PaginationPrimitive.PrevButtonProps = $props();
</script>

{#snippet Fallback()}
	<ChevronLeftIcon class={cn('size-4', className)} />
	<span>{coreI18n.t('pagination.previous')}</span>
{/snippet}

<PaginationPrimitive.PrevButton
	bind:ref
	aria-label={coreI18n.t('pagination.previousPage')}
	class={cn(buttonVariants({ variant: 'ghost' }), 'pl-1.5!', className)}
	{...restProps}
>
	{#if children}
		{@render children?.()}
	{:else}
		{@render Fallback()}
	{/if}
</PaginationPrimitive.PrevButton>
