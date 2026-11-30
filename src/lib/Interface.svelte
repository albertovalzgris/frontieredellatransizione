<script lang="ts">
	import Filters from '$lib/Filters.svelte';
	import Tooltip from '$lib/Tooltip.svelte';
	import { bottomSheet } from '$lib/bottomSheet';

	import { tooltipData, aboutVisible, filtersVisible } from '$lib/stores';

	import type { FeatureCollection } from 'geojson';

	export let data: FeatureCollection;

	let tooltipVisible = false;

	const isMobile = () =>
		typeof window !== 'undefined' && window.matchMedia('(max-width: 480px)').matches;

	tooltipData.subscribe((value) => {
		if (value !== null) {
			tooltipVisible = true;
			// On mobile the permit panel shares the bottom of the screen with About and Filtri
			if (isMobile()) {
				aboutVisible.set(false);
				filtersVisible.set(false);
			}
		}
	});

	aboutVisible.subscribe((value) => {
		if (value === true) {
			tooltipVisible = false;
		}
	});

	filtersVisible.subscribe((value) => {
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

<!-- Mobile only: the permit panel as a bottom sheet (on desktop it sits in the grid above) -->
{#if $tooltipData && tooltipVisible}
	<div class="permit-sheet" use:bottomSheet={{ onClose: () => (tooltipVisible = false) }}>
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
	</div>
{/if}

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

	/* Only used by the mobile bottom sheets */
	.sheet-header,
	.permit-sheet {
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

		/* Permit details: bottom sheet covering the lower half of the screen */
		.permit-sheet {
			display: block;
			position: absolute;
			left: 0;
			bottom: 0;
			box-sizing: border-box;
			width: calc(100% - 24px);
			height: 50vh;
			margin: 12px;
			padding: 24px 12px 12px;
			overflow-y: auto;
			background-color: var(--background-85);
			border-radius: 19px;
			pointer-events: all;
			/* The sheet already provides the background and spacing */
			--tooltip-background: none;
			--tooltip-padding: 0 12px;
			--tooltip-min-width: 0;
		}

		/* Grab handle hinting that the sheet can be swiped down */
		.permit-sheet::before {
			content: '';
			position: absolute;
			top: 8px;
			left: 50%;
			width: 32px;
			height: 3px;
			border-radius: 2px;
			background-color: var(--primary-60);
			transform: translateX(-50%);
		}
	}
</style>
