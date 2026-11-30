<script lang="ts">
	// iOS-style wheel: scroll the list and the option that lands in the middle band is selected.
	import { createEventDispatcher, onMount, tick } from 'svelte';

	export let options: string[];
	export let value: string;
	export let label: string;

	const ITEM_HEIGHT = 32; // px, keep in sync with --item in the styles
	const VISIBLE_ITEMS = 5; // odd, so one item sits in the middle

	const dispatch = createEventDispatcher<{ change: string }>();

	let list: HTMLDivElement;
	let centeredIndex = Math.max(0, options.indexOf(value));
	let isUserScrolling = false;
	let settleTimer: ReturnType<typeof setTimeout>;

	const clampIndex = (i: number) => Math.min(options.length - 1, Math.max(0, i));

	onMount(() => {
		list.scrollTop = centeredIndex * ITEM_HEIGHT;
	});

	// Follow changes made elsewhere (e.g. a reset) without fighting the user's own scrolling
	$: if (list && !isUserScrolling) {
		const target = options.indexOf(value);
		if (target >= 0 && target !== Math.round(list.scrollTop / ITEM_HEIGHT)) {
			scrollToIndex(target);
		}
	}

	function scrollToIndex(index: number) {
		list.scrollTo({ top: clampIndex(index) * ITEM_HEIGHT, behavior: 'smooth' });
	}

	function handleScroll() {
		isUserScrolling = true;
		centeredIndex = clampIndex(Math.round(list.scrollTop / ITEM_HEIGHT));
		clearTimeout(settleTimer);
		// Commit the choice once the wheel has stopped moving
		settleTimer = setTimeout(settle, 150);
	}

	async function settle() {
		const choice = options[centeredIndex];
		if (choice !== value) dispatch('change', choice);
		// Let the parent pass the new value down before following outside changes again
		await tick();
		isUserScrolling = false;
	}

	function handleKeydown(event: KeyboardEvent) {
		if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
			event.preventDefault();
			scrollToIndex(centeredIndex + (event.key === 'ArrowDown' ? 1 : -1));
		}
	}
</script>

<div class="wheel" style="--item: {ITEM_HEIGHT}px; --visible: {VISIBLE_ITEMS}">
	<div class="band" aria-hidden="true" />
	<!-- data-sheet-ignore: swiping here turns the wheel instead of dragging the bottom sheet -->
	<div
		class="list"
		bind:this={list}
		on:scroll={handleScroll}
		on:keydown={handleKeydown}
		role="listbox"
		tabindex="0"
		aria-label={label}
		aria-activedescendant="{label}-option-{centeredIndex}"
		data-sheet-ignore
	>
		{#each options as option, i}
			<div
				class="item"
				class:selected={i === centeredIndex}
				id="{label}-option-{i}"
				role="option"
				aria-selected={i === centeredIndex}
				tabindex="-1"
				on:click={() => scrollToIndex(i)}
				on:keydown={(event) => event.key === 'Enter' && scrollToIndex(i)}
			>
				{option}
			</div>
		{/each}
	</div>
</div>

<style>
	.wheel {
		position: relative;
		height: calc(var(--item) * var(--visible));
		font-family: 'IBM Plex Mono', monospace;
	}

	/* Lines framing the selected row */
	.band {
		position: absolute;
		left: 0;
		right: 0;
		top: calc(var(--item) * (var(--visible) - 1) / 2);
		height: var(--item);
		border-top: 1px solid var(--primary-60);
		border-bottom: 1px solid var(--primary-60);
		pointer-events: none;
	}

	.list {
		box-sizing: border-box;
		height: 100%;
		/* Room above the first and below the last option, so both can reach the middle */
		padding: calc(var(--item) * (var(--visible) - 1) / 2) 0;
		overflow-y: auto;
		overscroll-behavior: contain;
		scroll-snap-type: y mandatory;
		scrollbar-width: none;
		/* Fade the rows towards the top and bottom, like a wheel turning away */
		-webkit-mask-image: linear-gradient(to bottom, transparent, black 35%, black 65%, transparent);
		mask-image: linear-gradient(to bottom, transparent, black 35%, black 65%, transparent);
	}

	.list::-webkit-scrollbar {
		display: none;
	}

	.list:focus-visible {
		outline: 2px solid var(--primary-60);
		outline-offset: 2px;
	}

	.item {
		height: var(--item);
		line-height: var(--item);
		padding: 0 8px;
		scroll-snap-align: center;
		text-align: center;
		text-transform: uppercase;
		font-size: 11px;
		font-weight: 500;
		white-space: nowrap;
		overflow: hidden;
		text-overflow: ellipsis;
		opacity: 0.5;
		cursor: pointer;
		transition: opacity 0.15s;
	}

	.item.selected {
		opacity: 1;
		font-weight: 700;
	}
</style>
