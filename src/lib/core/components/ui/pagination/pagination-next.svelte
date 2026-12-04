<script lang="ts">
	import { coreI18n } from '../../../i18n.svelte.js';
	import { Pagination as PaginationPrimitive } from 'bits-ui';
	import { cn } from '../../../utils.js';
	import { buttonVariants } from '../button/index.js';
	import ChevronRightIcon from '@lucide/svelte/icons/chevron-right';

	let {
		ref = $bindable(null),
		class: className,
		...restProps
	}: PaginationPrimitive.NextButtonProps = $props();
</script>

<PaginationPrimitive.NextButton
	bind:ref
	aria-label={coreI18n.t('pagination.nextPage')}
	class={cn(buttonVariants({ variant: 'ghost', size: 'default' }), 'pr-1.5!', className)}
	{...restProps}
>
	<span class="cn-pagination-next-text hidden sm:block">{coreI18n.t('pagination.next')}</span>
	<ChevronRightIcon data-icon="inline-end" />
</PaginationPrimitive.NextButton>
