<script lang="ts">
	import { onMount } from 'svelte';
	import mapboxgl from 'mapbox-gl';
	import { PUBLIC_MAPBOX_TOKEN } from '$env/static/public';
	import '../../node_modules/mapbox-gl/dist/mapbox-gl.css';
	import {
		filterExpression,
		featureData,
		aboutVisible,
		activeFilters,
		matchesFilters
	} from './stores.ts';
	import { encodeMinerals, calculateBoundingBox } from './utils.ts';
	import type { MapboxGeoJSONFeature } from 'mapbox-gl';

	export let mapData: any;

	let map: mapboxgl.Map;

	// Read from .env (not committed), see .env.example
	mapboxgl.accessToken = PUBLIC_MAPBOX_TOKEN;

	// Space on screen covered by the interface, so permits are not framed underneath it
	// Desktop start view: the filters panel is closed-up at the bottom left, so keep a wide margin there
	function startPadding() {
		const gap = 40;
		const filtersWidth = document.getElementById('filters')?.getBoundingClientRect().width ?? 0;
		return { top: 100, right: gap * 2, bottom: gap * 2, left: filtersWidth + gap * 2 };
	}

	function interfacePadding() {
		const gap = 40;
		if (window.matchMedia('(max-width: 480px)').matches) {
			// The filters sheet covers the lower half of the screen
			return { top: gap, right: gap, bottom: window.innerHeight * 0.5 + gap, left: gap };
		}
		const filtersWidth = document.getElementById('filters')?.getBoundingClientRect().width ?? 0;
		return { top: 120, right: gap, bottom: gap, left: filtersWidth + gap * 2 };
	}

	// Smallest box containing the given permits (all of them by default)
	function permitsBounds(features: any[] = mapData.features) {
		const bounds = new mapboxgl.LngLatBounds();
		features.forEach((feature: any) => {
			const [minX, minY, maxX, maxY] = calculateBoundingBox(feature.geometry);
			bounds.extend([minX, minY]).extend([maxX, maxY]);
		});
		return bounds;
	}

	function fitToFilters(filters: Parameters<typeof matchesFilters>[1]) {
		const visible = mapData.features.filter((feature: any) =>
			matchesFilters(feature.properties, filters)
		);
		if (!visible.length) return;

		map.fitBounds(permitsBounds(visible), { padding: interfacePadding(), maxZoom: 10, duration: 800 });
	}

	onMount(() => {
		const isMobile = window.matchMedia('(max-width: 480px)').matches;

		map = new mapboxgl.Map({
			container: 'map',
			style: 'mapbox://styles/600mt/clftmhyi800af01t6as145hiq',
			// The Studio style uses the globe projection, which glitches at low zoom while
			// switching between globe and flat rendering: the water briefly disappears and the
			// brown land background shows through the sea. A flat map is all this site needs.
			projection: { name: 'mercator' },
			// Start framed on all permits, leaving room for the interface:
			// on mobile the title (top) and buttons (bottom), on desktop the title and the filters (left)
			bounds: permitsBounds(),
			fitBoundsOptions: { padding: isMobile ? { top: 90, right: 20, bottom: 80, left: 20 } : startPadding() }
		});

		map.setMinZoom(isMobile ? 4.5 : 5.2);

		//////TODO: TEMPORARY FIX, REMOVE LAYER FROM MAPBOX STUDIO LATER////////
		map.on('load', () => {
			map.removeLayer('frontiere-assoluto-57d40r');
			map.removeLayer('frontiere-assoluto-57d40r copy');
		});
		///////////////////////////////////////////////////////////////////////

		mapData.features.forEach((feature: MapboxGeoJSONFeature, index: number) => {
			feature.id = index;
			if (feature.properties) feature.properties._minerali = encodeMinerals(feature.properties['Minerali']);
		});

		map.on('load', () => {
			map.addSource('frontiere', {
				type: 'geojson',
				data: mapData
			});

			map.addLayer({
				id: 'frontiere-fill',
				type: 'fill',
				source: 'frontiere',
				paint: {
					'fill-color': [
						'match',
						['get', 'Stato'],
						'Permesso di ricerca',				'#E5FC59',
						'Istanza di permesso di ricerca',	'#5DEFBF',
						'Istanza archiviata',				'#D9D9D9',
															'#E5FC59' //Default
					],
					'fill-opacity': 0.5
				}
			});

			map.addLayer({
				id: 'frontiere-stroke',
				type: 'line',
				source: 'frontiere',
				paint: {
					'line-color': [
						'match',
						['get', 'Stato'],
						'Permesso di ricerca',				'#E5FC59',
						'Istanza di permesso di ricerca',	'#5DEFBF',
						'Istanza archiviata',				'#D9D9D9',
															'#E5FC59' //Default
					],
					'line-opacity': 1,
					'line-width': 2
				}
			});

			filterExpression.subscribe((expression) => {
				map.setFilter('frontiere-fill', expression);
				map.setFilter('frontiere-stroke', expression);
			});

			// Reframe the map on the permits that match the filters.
			// The first value is the initial "everything selected" state, so the starting view is kept.
			let isInitialFilters = true;
			let reframeTimer: ReturnType<typeof setTimeout>;
			activeFilters.subscribe((filters) => {
				if (isInitialFilters) {
					isInitialFilters = false;
					return;
				}
				// Wait briefly so several quick clicks produce a single camera move
				clearTimeout(reframeTimer);
				reframeTimer = setTimeout(() => fitToFilters(filters), 300);
			});

			map.on('mouseenter', 'frontiere-fill', function () {
				map.getCanvas().style.cursor = 'pointer';
			});

			map.on('mouseleave', 'frontiere-fill', function () {
				map.getCanvas().style.cursor = ''; 
			});

			//TODO: I am taking the first feature because i can only display one tooltip at a time
			//      check what the ordering logic is and change this accordingly
			map.on('click', (e) => {
				const features = map.queryRenderedFeatures(e.point, { layers: ['frontiere-fill'] });
				if (!features.length) {
					featureData.set(null);
					return;
				}
				const selectedFeature = mapData.features.find(
					(feature: MapboxGeoJSONFeature) => feature.id === features[0].id
				);
				featureData.set(selectedFeature ?? null);
			});

			aboutVisible.subscribe((value) => {
				if (value === true) {
					map.getCanvas().style.pointerEvents = 'none';
				} else {
					map.getCanvas().style.pointerEvents = 'all';
				}
			});
		});
	});
</script>

<div id="map" />

<style>
	#map {
		position: absolute;
		margin: 0;
		width: 100%;
		height: 100%;
	}
</style>
