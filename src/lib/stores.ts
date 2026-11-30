import { writable, derived } from 'svelte/store';
import { renderSVGfromFeature, parseMinerals } from './utils';
import type { Feature } from '@turf/helpers';
import type { MultiPolygon, Polygon } from 'geojson';
import type { MapboxGeoJSONFeature } from 'mapbox-gl';
export const statusFilters = writable<string[]>([]);
export const mineralFilters = writable<string[]>([]);
export const companyFilters = writable<string[]>([]);

export const filterExpression = derived(
	[statusFilters, mineralFilters, companyFilters],
	([$statusFilters, $mineralFilters, $companyFilters]) => {
		return [
			'all',
			['in', ['get', 'Stato'], ['literal', $statusFilters]],
			// "_minerali" is "|A|B|", so wrapping the name in pipes matches whole names only
			['any', ...$mineralFilters.map((mineral) => ['in', `|${mineral}|`, ['get', '_minerali']])],
			['in', ['get', 'Titolare'], ['literal', $companyFilters]]
		];
	}
);

// The current filter choices, emitted together whenever any of them changes
export const activeFilters = derived(
	[statusFilters, mineralFilters, companyFilters],
	([statuses, minerals, companies]) => ({ statuses, minerals, companies })
);

// Same rules as filterExpression, for use outside the map (e.g. to frame the visible permits)
export function matchesFilters(
	properties: Record<string, any>,
	filters: { statuses: string[]; minerals: string[]; companies: string[] }
): boolean {
	return (
		filters.statuses.includes(properties['Stato']) &&
		filters.companies.includes(properties['Titolare']) &&
		parseMinerals(properties['Minerali']).some((mineral) => filters.minerals.includes(mineral))
	);
}

export const featureData = writable(<MapboxGeoJSONFeature | null>{});

export const tooltipData = derived(featureData, ($featureData) => {
	if (!$featureData || !$featureData.properties || $featureData == null) return null;
	console.log($featureData);
	const svg = renderSVGfromFeature($featureData as Feature<Polygon | MultiPolygon>);
	return {
		name: $featureData.properties?.Nome ?? 'N/A',
		status: $featureData.properties?.Stato ?? 'N/A',
		svg: svg,
		start: $featureData.properties?.Inizio ?? 'N/A',
		end: $featureData.properties?.Scadenz ?? 'N/A',
		company: $featureData.properties?.Titolare ?? 'N/A',
		minerals: $featureData.properties?.Minerali ?? 'N/A',
		documents: $featureData.properties?.Documenti ?? 'N/A'
	};
});

export const aboutVisible = writable(<boolean>false);
// Mobile only: on desktop the filters are always shown
export const filtersVisible = writable(<boolean>false);

// About and the mobile filters share the bottom of the screen, so only one is open at a time
export function openAbout() {
	filtersVisible.set(false);
	aboutVisible.set(true);
}

export function openFilters() {
	aboutVisible.set(false);
	filtersVisible.set(true);
}
export const landingVisible = writable(<boolean>true);
