import { useEffect, useMemo, useRef, useState } from 'react';
import * as d3 from 'd3';
import { feature, mesh } from 'topojson-client';
import type { FeatureCollection, Feature } from 'geojson';
import type { Topology, GeometryCollection } from 'topojson-specification';
import worldAtlas from '../../scripts/countries-110m.json';
import { api } from '../../lib/api';
import { fmtVolume } from '../../lib/format';
import { useFilters } from '../../context/FilterContext';
import { COUNTRY_DATA, type CountryDataMap } from './globalData';

interface CountrySignalRow {
  country_code: string;
  volume_current: number;
  delta_pct: number;
}

let worldCache: Topology | null = null;

async function loadWorld(): Promise<Topology | null> {
  if (worldCache) return worldCache;
  worldCache = worldAtlas as unknown as Topology;
  return worldCache;
}

async function loadCountryOverride(
  months: number,
  range?: { start: string; end: string },
): Promise<CountryDataMap> {
  try {
    const params: Record<string, string | number> =
      range?.start && range?.end
        ? { start: range.start, end: range.end }
        : { months };
    const { data } = await api.get('/api/country-signals', { params });
    const rows: CountrySignalRow[] | undefined = data?.rows;
    if (!rows?.length) return COUNTRY_DATA;

    const overridden: CountryDataMap = {};
    for (const [id, base] of Object.entries(COUNTRY_DATA)) {
      const match = rows.find(r => r.country_code === base.code);
      overridden[id] = match
        ? { ...base, volume: match.volume_current, delta: match.delta_pct }
        : base;
    }
    return overridden;
  } catch {
    return COUNTRY_DATA;
  }
}

/**
 * Fetches the country-level demand map, honouring the header's active
 * time window (preset months or custom range).
 */
export function useCountryData(months = 1): CountryDataMap {
  const { customRange } = useFilters();
  const [data, setData] = useState<CountryDataMap>(COUNTRY_DATA);
  const rangeKey = customRange ? `${customRange.start}:${customRange.end}` : '';
  useEffect(() => {
    let cancelled = false;
    loadCountryOverride(months, customRange).then(d => {
      if (!cancelled) setData(d);
    });
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [months, rangeKey]);
  return data;
}

export default function WorldMap({ countryData }: { countryData: CountryDataMap }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const tooltipRef   = useRef<HTMLDivElement>(null);
  const [world, setWorld] = useState<Topology | null>(worldCache);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (world) return;
    let cancelled = false;
    loadWorld().then(w => {
      if (cancelled) return;
      if (!w) setFailed(true);
      else setWorld(w);
    });
    return () => { cancelled = true; };
  }, [world]);

  const maxVol = useMemo(
    () => d3.max(Object.values(countryData), d => d.volume) ?? 1,
    [countryData],
  );

  useEffect(() => {
    const container = containerRef.current;
    if (!container || !world) return;

    container.innerHTML = '';
    const rect = container.getBoundingClientRect();
    const W = rect.width  || container.offsetWidth  || 900;
    const H = rect.height || container.offsetHeight || 520;

    const projection = d3.geoNaturalEarth1()
      .scale(W / 6.3)
      .translate([W / 2, H / 2]);
    const pathGen = d3.geoPath().projection(projection);

    const colorScale = d3.scaleSequential<string>()
      .domain([0, maxVol])
      .interpolator(d3.interpolateRgbBasis([
        '#D6E8F5', '#90C4E8', '#4B9FFF', '#1B5FBE', '#001B3D',
      ]));

    const noDataColor = '#E8EEF4';
    const hoverStroke = '#FFCD11';

    const svg = d3.select(container)
      .append('svg')
      .attr('viewBox', `0 0 ${W} ${H}`)
      .style('width', '100%')
      .style('height', '100%')
      .style('display', 'block');

    // Legend gradient defs
    const defs = svg.append('defs');
    const grad = defs.append('linearGradient')
      .attr('id', 'vol-legend-grad')
      .attr('x1', '0%').attr('x2', '100%');
    [0, 0.25, 0.5, 0.75, 1].forEach(t => {
      grad.append('stop')
        .attr('offset', `${t * 100}%`)
        .attr('stop-color', colorScale(t * maxVol));
    });

    // Ocean
    svg.append('rect')
      .attr('width', W).attr('height', H)
      .attr('fill', '#C8DCF0');

    const g = svg.append('g').attr('class', 'map-g');

    const countriesObj = world.objects.countries as GeometryCollection;
    const featureColl  = feature(world, countriesObj) as unknown as FeatureCollection;
    const borders      = mesh(world, countriesObj, (a, b) => a !== b);

    // Graticule
    g.append('path')
      .datum(d3.geoGraticule()())
      .attr('d', pathGen)
      .attr('fill', 'none')
      .attr('stroke', '#A8C8E0')
      .attr('stroke-width', 0.35)
      .attr('opacity', 0.6);

    const tooltip = tooltipRef.current;
    g.selectAll<SVGPathElement, Feature>('.country')
      .data(featureColl.features)
      .enter()
      .append('path')
      .attr('class', 'country')
      .attr('d', pathGen)
      .attr('fill', d => {
        const cd = countryData[String(d.id ?? '')];
        return cd ? colorScale(cd.volume) : noDataColor;
      })
      .attr('stroke', '#B0C8DF')
      .attr('stroke-width', 0.4)
      .style('transition', 'fill 0.15s')
      .on('mouseover', function (_e, d) {
        const cd = countryData[String(d.id ?? '')];
        if (!cd) return;
        d3.select(this)
          .attr('stroke', hoverStroke)
          .attr('stroke-width', 1.5)
          .style('filter', 'brightness(1.12)');
        if (!tooltip) return;
        const sign = cd.delta >= 0 ? '+' : '';
        const col  = cd.delta > 0 ? '#059669' : '#DC2626';
        tooltip.style.display = 'block';
        tooltip.innerHTML = `
          <div class="mtt-country">${cd.label}</div>
          <div class="mtt-vol">Search Volume: <strong>${fmtVolume(cd.volume)}</strong></div>
          <div class="mtt-delta" style="color:${col}">${sign}${cd.delta.toFixed(1)}% vs prior period</div>`;
      })
      .on('mousemove', function (e: MouseEvent) {
        if (!tooltip) return;
        tooltip.style.left = (e.clientX + 14) + 'px';
        tooltip.style.top  = (e.clientY - 10) + 'px';
      })
      .on('mouseout', function (_e, d) {
        const cd = countryData[String(d.id ?? '')];
        d3.select(this)
          .attr('stroke', '#B0C8DF')
          .attr('stroke-width', 0.4)
          .style('filter', null)
          .attr('fill', cd ? colorScale(cd.volume) : noDataColor);
        if (tooltip) tooltip.style.display = 'none';
      });

    // Borders
    g.append('path')
      .datum(borders)
      .attr('d', pathGen)
      .attr('fill', 'none')
      .attr('stroke', '#A8C0D8')
      .attr('stroke-width', 0.3);

    // Legend
    const lW = 180, lH = 10, lX = 20, lY = H - 44;
    const legendG = svg.append('g').attr('class', 'map-legend-g');

    legendG.append('rect')
      .attr('x', lX - 8).attr('y', lY - 18)
      .attr('width', lW + 16).attr('height', lH + 34)
      .attr('fill', 'rgba(255,255,255,0.88)')
      .attr('rx', 7)
      .attr('stroke', 'rgba(0,0,0,0.08)')
      .attr('stroke-width', 1);

    legendG.append('text')
      .attr('x', lX).attr('y', lY - 5)
      .attr('font-size', 9).attr('font-weight', '600')
      .attr('fill', '#4D6680')
      .attr('font-family', 'Segoe UI, sans-serif')
      .text('SEARCH VOLUME');

    legendG.append('rect')
      .attr('x', lX).attr('y', lY)
      .attr('width', lW).attr('height', lH)
      .attr('fill', 'url(#vol-legend-grad)')
      .attr('rx', 3);

    [
      { x: lX,      anchor: 'start' as const, text: 'Low' },
      { x: lX + lW, anchor: 'end'   as const, text: fmtVolume(maxVol) },
    ].forEach(({ x, anchor, text }) => {
      legendG.append('text')
        .attr('x', x).attr('y', lY + lH + 12)
        .attr('text-anchor', anchor)
        .attr('font-size', 9).attr('fill', '#6B7280')
        .attr('font-family', 'Segoe UI, sans-serif')
        .text(text);
    });

    legendG.append('rect')
      .attr('x', lX).attr('y', lY + lH + 18)
      .attr('width', 10).attr('height', 8)
      .attr('fill', noDataColor)
      .attr('stroke', '#B0C8DF').attr('stroke-width', 0.5).attr('rx', 2);
    legendG.append('text')
      .attr('x', lX + 14).attr('y', lY + lH + 25)
      .attr('font-size', 9).attr('fill', '#9CA3AF')
      .attr('font-family', 'Segoe UI, sans-serif')
      .text('No data');

    const zoom = d3.zoom<SVGSVGElement, unknown>()
      .scaleExtent([1, 8])
      .translateExtent([[0, 0], [W, H]])
      .on('zoom', event => g.attr('transform', event.transform.toString()));
    svg.call(zoom as never);

    return () => { container.innerHTML = ''; };
  }, [world, countryData, maxVol]);

  if (failed) {
    return (
      <div className="map-canvas-wrap" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <div style={{ color: '#95A8BC', fontSize: 13, textAlign: 'center' }}>
          <div style={{ fontSize: 28 }}>🌐</div>
          <div>World map requires an internet connection.</div>
        </div>
      </div>
    );
  }

  return (
    <>
      <div ref={containerRef} className="map-canvas-wrap" id="world-map-container" />
      <div ref={tooltipRef} id="map-tooltip" className="map-tooltip" style={{ display: 'none' }} />
    </>
  );
}