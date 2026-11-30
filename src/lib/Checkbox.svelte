<script lang="ts">
	import { createEventDispatcher } from 'svelte';

	export let label: string;
	export let checked: boolean;

	const dispatch = createEventDispatcher<{ toggle: void }>();
</script>

<label class:unchecked={!checked}>
	<input type="checkbox" {checked} on:change={() => dispatch('toggle')} />
	<span class="custom-checkbox" class:checked />
	{label}
</label>

<style>
	label {
		position: relative;
		cursor: pointer;
		padding-left: 20px; /* Space for custom checkbox */
		line-height: 12px;
		font-size: 10px;
		text-transform: uppercase;
		transition: opacity 0.15s;
	}

	label.unchecked {
		opacity: 0.6;
	}

	label:hover {
		opacity: 1;
	}

	input[type='checkbox'] {
		opacity: 0;
		position: absolute;
		cursor: pointer;
		height: 0;
		width: 0;
	}

	.custom-checkbox {
		position: absolute;
		top: 1px;
		left: 0;
		height: 8px;
		width: 8px;
		border-radius: 2px;
		border: 2px solid currentColor;
	}

	.custom-checkbox.checked {
		background-color: currentColor;
	}

	/* Show keyboard focus on the visible box */
	input:focus-visible + .custom-checkbox {
		outline: 2px solid var(--primary-60);
		outline-offset: 2px;
	}

</style>
