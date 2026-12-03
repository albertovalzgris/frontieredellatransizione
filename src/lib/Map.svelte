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
	import { encodeMinerals, calculateBoundingBox, parseMinerals } from './utils.ts';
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

	// Permit colors by status, shared by every permit layer and the hover label
	const STATUS_COLORS: Record<string, string> = {
		'Permesso di ricerca': '#E5FC59',
		'Istanza di permesso di ricerca': '#5DEFBF',
		'Istanza archiviata': '#D9D9D9'
	};
	const DEFAULT_STATUS_COLOR = '#E5FC59';
	const STATUS_COLOR = [
		'match',
		['get', 'Stato'],
		...Object.entries(STATUS_COLORS).flat(),
		DEFAULT_STATUS_COLOR
	];
	const IS_HOVERED = ['boolean', ['feature-state', 'hover'], false];

	// Small label shown next to the cursor: name, status and minerals
	function hoverLabelContent(properties: Record<string, any>) {
		const root = document.createElement('div');
		// Same color as the permit's shape on the map
		root.style.color = STATUS_COLORS[properties['Stato']] ?? DEFAULT_STATUS_COLOR;
		const name = document.createElement('div');
		name.className = 'hover-label-name';
		name.textContent = properties['Nome'] ?? '';
		const status = document.createElement('div');
		status.className = 'hover-label-status';
		status.textContent = properties['Stato'] ?? '';
		const minerals = document.createElement('div');
		minerals.className = 'hover-label-minerals';
		minerals.textContent = parseMinerals(properties['Minerali']).join(', ');
		root.append(name, status, minerals);
		return root;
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
				data: mapData,
				// Simplify outlines a bit more than the default, so small permits read as clean shapes
				tolerance: 1
			});

			// Soft glow around the hovered permit, so it "lifts" off the map
			map.addLayer({
				id: 'frontiere-glow',
				type: 'line',
				source: 'frontiere',
				paint: {
					'line-color': STATUS_COLOR as any,
					'line-width': 14,
					'line-blur': 10,
					'line-opacity': ['case', IS_HOVERED, 0.7, 0] as any
				}
			});

			// Thick rounded outline when zoomed out: the shape reads bigger and simpler,
			// and shrinks back to the real outline as you zoom in
			map.addLayer({
				id: 'frontiere-halo',
				type: 'line',
				source: 'frontiere',
				layout: { 'line-join': 'round', 'line-cap': 'round' },
				paint: {
					'line-color': STATUS_COLOR as any,
					'line-width': [
						'interpolate', ['linear'], ['zoom'],
						5, ['case', IS_HOVERED, 12, 9],
						7, ['case', IS_HOVERED, 8, 6],
						9, 0
					] as any,
					'line-opacity': 0.6
				}
			});

			map.addLayer({
				id: 'frontiere-fill',
				type: 'fill',
				source: 'frontiere',
				paint: {
					'fill-color': STATUS_COLOR as any,
					'fill-opacity': ['case', IS_HOVERED, 0.85, 0.5] as any
				}
			});

			map.addLayer({
				id: 'frontiere-stroke',
				type: 'line',
				source: 'frontiere',
				paint: {
					'line-color': STATUS_COLOR as any,
					'line-opacity': 1,
					// Slightly thicker when zoomed out, and thicker still on hover
					'line-width': [
						'interpolate', ['linear'], ['zoom'],
						5, ['case', IS_HOVERED, 4, 2.5],
						10, ['case', IS_HOVERED, 3.5, 2]
					] as any
				}
			});

			filterExpression.subscribe((expression) => {
				for (const layer of ['frontiere-glow', 'frontiere-halo', 'frontiere-fill', 'frontiere-stroke']) {
					map.setFilter(layer, expression);
				}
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

			// Hover: highlight the permit under the mouse and show its label (mouse devices only)
			// The halo is included so the larger zoomed-out shape is also hoverable and clickable
			const INTERACTIVE_LAYERS = ['frontiere-fill', 'frontiere-halo'];
			const hoverLabel = new mapboxgl.Popup({
				className: 'hover-label',
				closeButton: false,
				closeOnClick: false,
				offset: 16,
				maxWidth: '240px'
			});
			let hoveredId: string | number | null = null;

			function setHovered(id: string | number | null) {
				if (id === hoveredId) return;
				if (hoveredId !== null) map.setFeatureState({ source: 'frontiere', id: hoveredId }, { hover: false });
				if (id !== null) map.setFeatureState({ source: 'frontiere', id }, { hover: true });
				hoveredId = id;
			}

			map.on('mousemove', (e) => {
				const [feature] = map.queryRenderedFeatures(e.point, { layers: INTERACTIVE_LAYERS });
				map.getCanvas().style.cursor = feature ? 'pointer' : '';
				if (!feature || feature.id === undefined) {
					setHovered(null);
					hoverLabel.remove();
					return;
				}
				if (feature.id !== hoveredId) hoverLabel.setDOMContent(hoverLabelContent(feature.properties ?? {}));
				setHovered(feature.id);
				hoverLabel.setLngLat(e.lngLat);
				if (!hoverLabel.isOpen() && window.matchMedia('(hover: hover)').matches) hoverLabel.addTo(map);
			});

			map.getCanvas().addEventListener('mouseleave', () => {
				setHovered(null);
				hoverLabel.remove();
			});

			//TODO: I am taking the first feature because i can only display one tooltip at a time
			//      check what the ordering logic is and change this accordingly
			map.on('click', (e) => {
				const features = map.queryRenderedFeatures(e.point, { layers: INTERACTIVE_LAYERS });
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
