<!--
  SearchInput — a text input with a leading search icon and a trailing clear
  (x) button that appears only when there is a value. `value` is bindable.
-->
<script lang="ts">
	import { coreI18n } from '../../i18n.svelte.js';
	import Search from '@lucide/svelte/icons/search';
	import X from '@lucide/svelte/icons/x';
	import { Input } from '../ui/input';
	import { cn } from '../../utils';

	interface Props {
		value?: string;
		placeholder?: string;
		clearLabel?: string;
		class?: string;
	}

	let {
		value = $bindable(''),
		placeholder: placeholderProp,
		clearLabel: clearLabelProp,
		class: className
	}: Props = $props();

	const placeholder = $derived(placeholderProp ?? coreI18n.t('common.searchPlaceholder'));
	const clearLabel = $derived(clearLabelProp ?? coreI18n.t('common.clearSearch'));

	let input = $state<HTMLInputElement | null>(null);

	function clear() {
		value = '';
		input?.focus();
	}
</script>

<div class={cn('relative w-full', className)}>
	<Search
		class="pointer-events-none absolute start-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
		aria-hidden="true"
	/>
	<Input
		bind:ref={input}
		type="text"
		bind:value
		{placeholder}
		aria-label={placeholder}
		class="ps-8 pe-8"
	/>
	{#if value}
		<button
			type="button"
			onclick={clear}
			aria-label={clearLabel}
			class="absolute end-1.5 top-1/2 flex size-5 -translate-y-1/2 items-center justify-center rounded-sm text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
		>
			<X class="size-3.5" aria-hidden="true" />
		</button>
	{/if}
</div>
