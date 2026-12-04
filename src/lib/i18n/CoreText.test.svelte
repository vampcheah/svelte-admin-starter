<!-- Renders every portable core component that carries built-in text, for locale tests. -->
<script lang="ts">
	import * as Breadcrumb from '#lib/core/components/ui/breadcrumb/index.ts';
	import * as Carousel from '#lib/core/components/ui/carousel/index.ts';
	import * as Command from '#lib/core/components/ui/command/index.ts';
	import * as Dialog from '#lib/core/components/ui/dialog/index.ts';
	import * as Pagination from '#lib/core/components/ui/pagination/index.ts';
	import * as Sheet from '#lib/core/components/ui/sheet/index.ts';
	import { Switch } from '#lib/core/components/ui/switch/index.ts';
	import DataTable from '#lib/core/components/shared/DataTable.svelte';
	import PasswordInput from '#lib/core/components/shared/PasswordInput.svelte';
	import SearchInput from '#lib/core/components/shared/SearchInput.svelte';
	import Spinner from '#lib/core/components/shared/Spinner.svelte';
	import ThemeToggle from '#lib/core/components/shared/ThemeToggle.svelte';
</script>

<Breadcrumb.Root><Breadcrumb.List><Breadcrumb.Ellipsis /></Breadcrumb.List></Breadcrumb.Root>
<Pagination.Root count={30} perPage={10} page={2}>
	{#snippet children({ pages })}
		<Pagination.Content>
			<Pagination.Item><Pagination.Previous /></Pagination.Item>
			<Pagination.Item><Pagination.PrevButton /></Pagination.Item>
			{#each pages as page (page.key)}
				{#if page.type === 'page'}
					<Pagination.Item><Pagination.Link {page} isActive={page.value === 2} /></Pagination.Item>
				{/if}
			{/each}
			<Pagination.Item><Pagination.Ellipsis /></Pagination.Item>
			<Pagination.Item><Pagination.NextButton /></Pagination.Item>
			<Pagination.Item><Pagination.Next /></Pagination.Item>
		</Pagination.Content>
	{/snippet}
</Pagination.Root>
<Carousel.Root>
	<Carousel.Content><Carousel.Item>1</Carousel.Item></Carousel.Content>
	<Carousel.Previous />
	<Carousel.Next />
</Carousel.Root>
<Switch />
<Spinner />
<ThemeToggle />
<PasswordInput value="secret" />
<SearchInput value="query" />
<DataTable
	data={[]}
	columns={[{ key: 'name', header: 'Name', sortable: true }]}
	searchable
	selectable
/>
<Dialog.Root open><Dialog.Content><Dialog.Title>Dialog</Dialog.Title></Dialog.Content></Dialog.Root>
<Sheet.Root open><Sheet.Content><Sheet.Title>Sheet</Sheet.Title></Sheet.Content></Sheet.Root>
<Command.Dialog open><Command.Input /></Command.Dialog>
