<!--
  Breadcrumb trail renderer. The trail is a size container, so what it shows
  follows the room the header leaves it (desktop widths with an expanded
  sidebar can leave very little):
  - the current page is kept first and truncates last;
  - an ancestor either shows its whole short label or at least the start of a
    long one, never a one- or two-character stub;
  - when that floor does not fit, the middle entries and then the first entry
    are hidden together with their separators.
  Below `md` the middle entries stay hidden as before.
-->
<script lang="ts">
	import * as Breadcrumb from '../components/ui/breadcrumb';
	import { cn } from '../utils';
	import type { BreadcrumbCrumb } from './nav';

	interface Props {
		crumbs: readonly BreadcrumbCrumb[];
		resolveHref?: (href: string) => string;
	}

	let { crumbs, resolveHref = (href) => href }: Props = $props();

	// Room the whole trail needs before its middle entries show: each ancestor
	// keeps about 3em plus its separator, and the current page about 6em.
	const MIDDLE_VISIBLE = [
		'hidden md:@min-[16rem]:inline-flex',
		'hidden md:@min-[21rem]:inline-flex',
		'hidden md:@min-[25rem]:inline-flex',
		'hidden md:@min-[30rem]:inline-flex',
		'hidden md:@min-[36rem]:inline-flex'
	];

	// Visibility of an entry and of the separator after it.
	function visibility(index: number): string {
		if (index === crumbs.length - 1) return '';
		if (index === 0) return 'md:@max-[11rem]:hidden';
		return MIDDLE_VISIBLE[Math.min(crumbs.length, 7) - 3] ?? '';
	}

	// A label up to about 3em wide never truncates; a longer one keeps 3em.
	function floor(label: string): string {
		let width = 0;
		for (const char of label) width += /[\u2E80-\uFFEF]/.test(char) ? 1 : 0.5;
		return width <= 3 ? 'md:shrink-0' : 'md:min-w-[3em] md:shrink-[4]';
	}
</script>

<Breadcrumb.Root class="@container min-w-0 flex-1 overflow-hidden">
	<Breadcrumb.List>
		{#each crumbs as crumb, i (i)}
			{@const current = i === crumbs.length - 1}
			<Breadcrumb.Item class={cn('min-w-0', !current && floor(crumb.label), visibility(i))}>
				{#if current || !crumb.href}
					<Breadcrumb.Page
						class="max-w-[150px] sm:max-w-[240px] inline-block min-w-0 truncate align-bottom"
					>
						{crumb.label}
					</Breadcrumb.Page>
				{:else}
					<Breadcrumb.Link
						href={resolveHref(crumb.href)}
						class="max-w-[120px] sm:max-w-[200px] inline-block min-w-0 truncate align-bottom"
					>
						{crumb.label}
					</Breadcrumb.Link>
				{/if}
			</Breadcrumb.Item>
			{#if !current}
				<Breadcrumb.Separator class={cn('shrink-0', visibility(i))} />
			{/if}
		{/each}
	</Breadcrumb.List>
</Breadcrumb.Root>
