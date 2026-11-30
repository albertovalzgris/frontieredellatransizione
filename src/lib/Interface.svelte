<script lang="ts">
	import Filters from '$lib/Filters.svelte';
	import Tooltip from '$lib/Tooltip.svelte';
	import { bottomSheet } from '$lib/bottomSheet';

	import { tooltipData, aboutVisible, filtersVisible } from '$lib/stores';

	import type { FeatureCollection } from 'geojson';

	export let data: FeatureCollection;

	let tooltipVisible = false;

	tooltipData.subscribe((value) => {
		if (value !== null) {
			tooltipVisible = true;
		}
	});

	aboutVisible.subscribe((value) => {
		if (value === true) {
			tooltipVisible = false;
		}
	});
</script>

<div
	id="interface"
	class:open={$filtersVisible}
	use:bottomSheet={{ onClose: () => filtersVisible.set(false) }}
>
	<div class="sheet-header">
		<h2 class="sheet-title">Filtri</h2>
		<button aria-label="Chiudi" on:click={() => filtersVisible.set(false)}>
			<span class="material-symbols-sharp" aria-hidden="true">close</span>
		</button>
	</div>
	<Filters {data} />
	{#if $tooltipData && tooltipVisible}
		<Tooltip
			name={$tooltipData.name}
			status={$tooltipData.status}
			svg={$tooltipData.svg}
			start={$tooltipData.start}
			end={$tooltipData.end}
			company={$tooltipData.company}
			minerals={$tooltipData.minerals}
			documents={$tooltipData.documents}
		/>
	{/if}
</div>

<style>
	#interface {
		position: absolute;
		bottom: 0;
		display: grid;
		grid-template-columns: minmax(0, 1fr) minmax(0, 3fr) minmax(280px, 1fr);
		margin: 19px;
		margin-bottom: 29px;
		column-gap: 19px;
		pointer-events: none;
	}

	/* Only used by the mobile bottom sheet */
	.sheet-header {
		display: none;
	}

	@media (max-width: 480px) {
		#interface {
			display: none;
		}

		/* Bottom sheet covering the lower half of the screen */
		#interface.open {
			display: block;
			position: absolute;
			left: 0;
			bottom: 0;
			box-sizing: border-box;
			width: calc(100% - 24px);
			height: 50vh;
			margin: 12px;
			padding: 19px 24px;
			overflow-y: auto;
			background-color: var(--background-85);
			border-radius: 19px;
			pointer-events: all;
		}

		/* The permit panel stays desktop only */
		#interface.open > :global(.tooltip) {
			display: none;
		}

		.sheet-header {
			display: flex;
			align-items: center;
			justify-content: space-between;
			margin-bottom: 12px;
		}

		.sheet-title {
			margin: 0;
			font-size: 14px;
			color: var(--primary);
		}

		.sheet-header button {
			display: flex;
			align-items: center;
			justify-content: center;
			padding: 2px;
			border-radius: 50%;
			background-color: transparent;
			border: 1px solid var(--primary);
			color: var(--primary);
		}

		.sheet-header button > span {
			font-size: 16px;
		}
	}
</style>
