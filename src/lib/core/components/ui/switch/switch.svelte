<script lang="ts">
	import { coreI18n } from '../../../i18n.svelte.js';
	import { cn } from '../../../utils';

	interface Props {
		id?: string;
		checked?: boolean;
		disabled?: boolean;
		onCheckedChange?: (checked: boolean) => void;
		'aria-label'?: string;
		'aria-labelledby'?: string;
		'aria-describedby'?: string;
		class?: string;
	}

	let {
		id,
		checked = false,
		disabled = false,
		onCheckedChange,
		'aria-label': ariaLabel,
		'aria-labelledby': ariaLabelledby,
		'aria-describedby': ariaDescribedby,
		class: className
	}: Props = $props();

	function handleClick() {
		if (disabled) return;
		const newValue = !checked;
		checked = newValue;
		onCheckedChange?.(newValue);
	}

	function handleKeyDown(e: KeyboardEvent) {
		if (e.key === 'Enter' || e.key === ' ') {
			e.preventDefault();
			handleClick();
		}
	}
</script>

<button
	type="button"
	role="switch"
	{id}
	aria-checked={checked}
	aria-label={ariaLabel ?? coreI18n.t('switch.label')}
	aria-labelledby={ariaLabelledby}
	aria-describedby={ariaDescribedby}
	{disabled}
	class={cn(
		'peer inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full border-2 border-transparent transition-colors',
		'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background',
		'disabled:cursor-not-allowed disabled:opacity-50',
		checked ? 'bg-primary' : 'bg-input',
		className
	)}
	onclick={handleClick}
	onkeydown={handleKeyDown}
>
	<span
		class={cn(
			'pointer-events-none block h-5 w-5 rounded-full bg-background shadow-lg ring-0 transition-transform',
			checked ? 'translate-x-5' : 'translate-x-0'
		)}
	></span>
</button>
