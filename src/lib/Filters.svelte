<script lang="ts">
	import type { Writable } from 'svelte/store';
	import { slide } from 'svelte/transition';
	import Checkbox from './Checkbox.svelte';
	import WheelPicker from './WheelPicker.svelte';
	import { statusFilters, mineralFilters, companyFilters } from './stores.ts';
	import { parseMinerals } from './utils.ts';

	export let data: any;

	const features: any[] = data.features;
	const alphabetical = (a: string, b: string) => a.localeCompare(b, 'it');

	function unique(values: unknown[]): string[] {
		return [...new Set(values)].filter((v): v is string => typeof v === 'string');
	}

	// Statuses keep their order from the data, since their colors depend on it
	const uniqueStatuses = unique(features.map((f) => f.properties['Stato']));
	const uniqueMinerals = unique(
		features.flatMap((f) => parseMinerals(f.properties['Minerali']))
	).sort(alphabetical);
	const uniqueCompanies = unique(features.map((f) => f.properties['Titolare'])).sort(alphabetical);

	// Everything is visible at the start
	statusFilters.set(uniqueStatuses);
	mineralFilters.set(uniqueMinerals);
	companyFilters.set(uniqueCompanies);

	const sections: {
		id: string;
		title: string;
		options: string[];
		store: Writable<string[]>;
		columns: number;
	}[] = [
		{
			id: 'minerals',
			title: 'Materiali',
			options: uniqueMinerals,
			store: mineralFilters,
			columns: 3
		},
		{
			id: 'companies',
			title: 'Titolare',
			options: uniqueCompanies,
			store: companyFilters,
			columns: 2
		}
	];

	// Only one section is open at a time, so the panel stays short
	let openSection: string | null = null;

	function toggleSection(id: string) {
		openSection = openSection === id ? null : id;
	}

	function toggle(store: Writable<string[]>, value: string) {
		store.update((selected) =>
			selected.includes(value) ? selected.filter((v) => v !== value) : [...selected, value]
		);
	}

	function summary(selected: string[], options: string[]): string {
		if (selected.length === options.length) return 'Tutti';
		if (selected.length === 0) return 'Nessuno';
		if (selected.length === 1) return selected[0];
		return `${selected.length} di ${options.length}`;
	}

	// Mobile: a wheel picks one option, or "Tutti" for all of them
	const ALL = 'Tutti';
	let innerWidth = 0;
	$: isMobile = innerWidth > 0 && innerWidth <= 480;

	function wheelValue(selected: string[]): string {
		return selected.length === 1 ? selected[0] : ALL;
	}

	function pick(store: Writable<string[]>, options: string[], choice: string) {
		store.set(choice === ALL ? options : [choice]);
	}

	// Svelte cannot subscribe to a store held in an array, so read the values here
	$: selectedBySection = {
		minerals: $mineralFilters,
		companies: $companyFilters
	} as Record<string, string[]>;
</script>

<svelte:window bind:innerWidth />

<div id="filters">
	<div class="filter-section" id="filter-status">
		{#each uniqueStatuses as status}
			<Checkbox
				label={status}
				checked={$statusFilters.includes(status)}
				on:toggle={() => toggle(statusFilters, status)}
			/>
		{/each}
	</div>

	{#each sections as section (section.id)}
		{@const selected = selectedBySection[section.id]}
		{@const isOpen = openSection === section.id}
		<div class="filter-section">
			<button
				class="section-toggle"
				aria-expanded={isOpen}
				aria-controls="options-{section.id}"
				on:click={() => toggleSection(section.id)}
			>
				<span class="section-title">{section.title}</span>
				<span class="section-summary">{summary(selected, section.options)}</span>
				<span class="material-symbols-sharp chevron" class:open={isOpen} aria-hidden="true">
					expand_more
				</span>
			</button>
			<hr />

			{#if isOpen}
				<div class="section-body" id="options-{section.id}" transition:slide={{ duration: 150 }}>
					{#if isMobile}
						<WheelPicker
							label={section.title}
							options={[ALL, ...section.options]}
							value={wheelValue(selected)}
							on:change={(event) => pick(section.store, section.options, event.detail)}
						/>
					{:else}
						<div class="bulk-actions">
							<button
								class="text-button"
								disabled={selected.length === section.options.length}
								on:click={() => section.store.set(section.options)}>Seleziona tutti</button
							>
							<button
								class="text-button"
								disabled={selected.length === 0}
								on:click={() => section.store.set([])}>Deseleziona tutti</button
							>
						</div>
						<div class="checkbox-container" style="--columns: {section.columns}">
							{#each section.options as option}
								<Checkbox
									label={option}
									checked={selected.includes(option)}
									on:toggle={() => toggle(section.store, option)}
								/>
							{/each}
						</div>
					{/if}
				</div>
			{/if}
		</div>
	{/each}
</div>

<style>
	#filters {
		margin-top: auto;
		font-size: 10px;
		font-weight: 700;
		font-family: Helvetica, Arial, sans-serif;
		pointer-events: all;
	}

	hr {
		border: 0;
		border-top: 2px solid #e5fc59;
		margin: 0;
	}

	.section-toggle {
		display: flex;
		align-items: center;
		gap: 10px;
		width: 100%;
		margin-top: 14px;
		padding: 4px 0 4px 10px;
		border-radius: 0;
		background: none;
		color: inherit;
		text-align: left;
		font-size: 10px;
		font-weight: 700;
	}

	.section-title {
		flex: 1;
	}

	.section-summary {
		font-weight: 500;
		opacity: 0.7;
		/* A single chosen company name can be long */
		max-width: 60%;
		white-space: nowrap;
		overflow: hidden;
		text-overflow: ellipsis;
	}

	.chevron {
		font-size: 16px;
		transition: transform 0.15s;
	}

	.chevron.open {
		transform: rotate(180deg);
	}

	.section-body {
		padding: 8px 0 0 10px;
	}

	.bulk-actions {
		display: flex;
		gap: 12px;
		margin-bottom: 8px;
	}

	.text-button {
		padding: 0;
		border-radius: 0;
		background: none;
		color: inherit;
		font-size: 9px;
		font-weight: 500;
		text-decoration: underline;
		text-underline-offset: 2px;
	}

	.text-button:disabled {
		opacity: 0.4;
		cursor: default;
		text-decoration: none;
	}

	.checkbox-container {
		display: grid;
		grid-template-columns: repeat(var(--columns), minmax(0, 1fr));
		column-gap: 10px;
		row-gap: 6px;
	}

	#filter-status {
		display: flex;
		flex-direction: column;
		row-gap: 4px;
		margin-left: 10px;
	}

	#filter-status > :global(:nth-child(1)) {
		color: var(--acquamarine);
	}

	#filter-status > :global(:nth-child(3)) {
		color: var(--gray);
	}
</style>
