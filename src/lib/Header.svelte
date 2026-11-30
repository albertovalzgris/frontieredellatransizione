<script lang="ts">
	import { aboutVisible, filtersVisible, openAbout, openFilters } from './stores';

	let innerWidth: number = 0,
		innerHeight: number = 0;

	let copy = '';

	$: if (innerWidth > 480) {
		copy =
			"Questa carta interattiva permette di visualizzare i permessi di ricerca mineraria per materie prime critiche attualmente autorizzati o in fase di autorizzazione in Italia. Si propone come uno strumento informativo per indagare la dimensione estrattiva della transizione a forme di energia pulita e di proiettarne l'impatto reale sui territori.";
	} else {
		copy = 'Database sui permessi di ricerca per materie prime critiche';
	}
</script>

<svelte:window bind:innerWidth bind:innerHeight />

<header>
	<h1>
		Frontiere della Transizione Energetica
	</h1>
	<p>
		{@html copy}
	</p>
	<div class="button-wrapper">
		{#if !$filtersVisible}
			<button class="mobile-only" on:click={openFilters}>Filtri</button>
		{/if}
		{#if !$aboutVisible}
			<button on:click={openAbout}>About</button>
		{/if}
	</div>
</header>

<style>
	header {
		position: absolute;
		top: 0;
		display: grid;
		/* Title 30%, description 60%, About button 10% of the width */
		width: calc(100% - 38px);
		grid-template-columns: minmax(0, 3fr) minmax(0, 6fr) minmax(0, 1fr);
		padding: 0;
		margin: 19px;
		column-gap: 19px;
		pointer-events: none;
	}

	h1 {
		font-size: 14px;
		margin: 0;
		/* A monospace space is as wide as a letter; tighten it to look like a normal space */
		word-spacing: -0.3em;
	}

	p {
		font-family: 'IBM Plex Sans', sans-serif;
		font-size: 11px;
		margin: 0;
		text-transform: none;
		font-weight: 500;
	}

	.button-wrapper {
		display: flex;
		justify-content: flex-end;
		gap: 10px;
	}

	.mobile-only {
		display: none;
	}

	button {
		color: var(--primary);
		background-color: var(--background-85);
		pointer-events: all;
	}

	@media (max-width: 480px) {
		/* Title and description side by side (half each), buttons at the bottom */
		header {
			grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
			grid-template-rows: auto 1fr auto;
			column-gap: 12px;
			width: calc(100% - 38px);
			height: calc(100% - 38px);
		}

		/* Same size for both; only the title is in capitals */
		h1,
		p {
			font-size: 11px;
			line-height: 14px;
		}

		.button-wrapper {
			grid-column: 1 / -1;
			grid-row: 3;
			justify-content: center;
		}

		.mobile-only {
			display: block;
		}
	}
</style>
