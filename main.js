// ============================================================
// main.js — Road Injuries in Australia Data Visualisation
// Author: [Your Name]
// Data: BITRE Hospitalised Injury Data 2011-2021
// AI assistance: Used Claude (Anthropic) for D3 chart structure
// ============================================================

// ----- SHARED CONSTANTS -----
const MARGIN = { top: 30, right: 130, bottom: 50, left: 75 };
const WIDTH  = 900 - MARGIN.left - MARGIN.right;
const HEIGHT = 420 - MARGIN.top  - MARGIN.bottom;

// Colourblind-friendly palette
const COLORS = {
  total:         '#1a1a2e',
  firstNations:  '#e74c3c',
  nonIndigenous: '#3498db',
  nsw: '#e74c3c', vic: '#3498db', qld: '#f39c12',
  sa:  '#9b59b6', wa:  '#1abc9c'
};

// Shared tooltip (one div reused by all charts)
const tooltip = d3.select('body').append('div').attr('class', 'tooltip');

// Helper: create a base SVG group with margins
function makeSVG(selector) {
  return d3.select(selector)
    .append('svg')
    .attr('viewBox', `0 0 ${WIDTH + MARGIN.left + MARGIN.right} ${HEIGHT + MARGIN.top + MARGIN.bottom}`)
    .append('g')
    .attr('transform', `translate(${MARGIN.left},${MARGIN.top})`);
}

// Helper: add light horizontal grid lines
function addGrid(svg, yScale) {
  const g = svg.append('g').attr('class', 'grid')
    .call(d3.axisLeft(yScale).tickSize(-WIDTH).tickFormat(''));
  g.selectAll('line').style('stroke', '#efefef').style('stroke-dasharray', '3,3');
  g.select('.domain').remove();
}

// Helper: add X and Y axes + Y label
function addAxes(svg, xScale, yScale, yLabel) {
  svg.append('g').attr('class', 'axis')
    .attr('transform', `translate(0,${HEIGHT})`)
    .call(d3.axisBottom(xScale).tickFormat(d3.format('d')));
  svg.append('g').attr('class', 'axis')
    .call(d3.axisLeft(yScale).tickFormat(d3.format(',d')));
  svg.append('text').attr('class', 'axis-label')
    .attr('transform', 'rotate(-90)')
    .attr('x', -HEIGHT / 2).attr('y', -60)
    .attr('text-anchor', 'middle').text(yLabel);
}

// =================================================================
// CHART 1 — National Total Trend (line + area + annotation)
// =================================================================
d3.csv('data/fn_annual.csv').then(raw => {
  // Parse numbers; year column may be string
  const data = raw.map(d => ({
    year:           +d.year,
    total:          +d.total,
    first_nations:  +d.first_nations,
    non_indigenous: +d.non_indigenous
  })).filter(d => d.year >= 2011 && d.year <= 2021);

  const svg = makeSVG('#chart-national-trend');
  const x = d3.scaleLinear().domain([2011, 2021]).range([0, WIDTH]);
  const y = d3.scaleLinear().domain([0, d3.max(data, d => d.total) * 1.15]).range([HEIGHT, 0]);

  addGrid(svg, y);

  // Area fill under line
  svg.append('path').datum(data)
    .attr('fill', '#1a1a2e').attr('opacity', 0.07)
    .attr('d', d3.area().x(d => x(d.year)).y0(HEIGHT).y1(d => y(d.total)).curve(d3.curveMonotoneX));

  // Main line
  svg.append('path').datum(data)
    .attr('fill', 'none').attr('stroke', COLORS.total).attr('stroke-width', 3)
    .attr('d', d3.line().x(d => x(d.year)).y(d => y(d.total)).curve(d3.curveMonotoneX));

  // Interactive dots
  svg.selectAll('.dot-total').data(data).enter().append('circle')
    .attr('r', 5).attr('fill', COLORS.total)
    .attr('cx', d => x(d.year)).attr('cy', d => y(d.total))
    .style('cursor', 'pointer')
    .on('mouseover', (event, d) => {
      tooltip.style('opacity', 1)
        .html(`<strong>${d.year}</strong><br>Hospitalisations: <strong>${d3.format(',')(d.total)}</strong>`)
        .style('left', (event.pageX + 12) + 'px').style('top', (event.pageY - 30) + 'px');
    })
    .on('mouseout', () => tooltip.style('opacity', 0));

  // COVID-19 annotation
  svg.append('line')
    .attr('x1', x(2020)).attr('x2', x(2020)).attr('y1', 0).attr('y2', HEIGHT)
    .attr('stroke', '#e74c3c').attr('stroke-dasharray', '5,4').attr('stroke-width', 1.5);
  svg.append('text').attr('x', x(2020) + 5).attr('y', 18)
    .attr('fill', '#e74c3c').attr('font-size', '11px').text('COVID-19 dip');

  addAxes(svg, x, y, 'Hospitalisations');
});

// =================================================================
// CHART 2 — Road User Types (multi-line + dropdown highlight)
// =================================================================
d3.csv('data/national_roaduser.csv').then(raw => {
  // Column names come from original Excel headers
  const keys   = ['Car driver', 'Motorcyclist', 'Pedal cyclist', 'Pedestrian'];
  const colors = {
    'Car driver':   '#1a1a2e',
    'Motorcyclist': '#e74c3c',
    'Pedal cyclist':'#f39c12',
    'Pedestrian':   '#3498db'
  };

  const data = raw.map(d => {
    const obj = { year: +d['Calendar year'] };
    keys.forEach(k => obj[k] = +d[k]);
    return obj;
  }).filter(d => d.year >= 2011 && d.year <= 2021);

  const svg = makeSVG('#chart-roaduser');
  const x = d3.scaleLinear().domain([2011, 2021]).range([0, WIDTH]);
  const y = d3.scaleLinear().domain([0, d3.max(data, d => d['Car driver']) * 1.25]).range([HEIGHT, 0]);

  addGrid(svg, y);

  const lineGen = d3.line().curve(d3.curveMonotoneX);

  // Draw one line + dots per road user
  keys.forEach(key => {
    const safe = key.replace(/ /g, '-');

    svg.append('path').datum(data)
      .attr('class', `ru-line line-${safe}`)
      .attr('fill', 'none').attr('stroke', colors[key]).attr('stroke-width', 2.5)
      .attr('d', lineGen.x(d => x(d.year)).y(d => y(d[key])));

    svg.selectAll(`.dot-${safe}`).data(data).enter().append('circle')
      .attr('class', `ru-dot dot-${safe}`)
      .attr('r', 4).attr('fill', colors[key])
      .attr('cx', d => x(d.year)).attr('cy', d => y(d[key]))
      .style('cursor', 'pointer')
      .on('mouseover', (event, d) => {
        tooltip.style('opacity', 1)
          .html(`<strong>${d.year}</strong><br>${key}: <strong>${d3.format(',')(d[key])}</strong>`)
          .style('left', (event.pageX + 12) + 'px').style('top', (event.pageY - 30) + 'px');
      })
      .on('mouseout', () => tooltip.style('opacity', 0));

    // End-of-line label
    const last = data[data.length - 1];
    svg.append('text').attr('class', `ru-label label-${safe}`)
      .attr('x', x(last.year) + 8).attr('y', y(last[key]))
      .attr('fill', colors[key]).attr('font-size', '12px')
      .attr('dominant-baseline', 'middle').text(key);
  });

  // Dropdown interaction — highlight selected user
  d3.select('#roaduser-select').on('change', function () {
    const sel = this.value;
    keys.forEach(k => {
      const safe = k.replace(/ /g, '-');
      const active = sel === 'all' || sel === k;
      svg.select(`.line-${safe}`)
        .attr('stroke-width', active ? 3 : 1).attr('opacity', active ? 1 : 0.15);
      svg.selectAll(`.dot-${safe}`).attr('opacity', active ? 1 : 0.15);
      svg.select(`.label-${safe}`).attr('opacity', active ? 1 : 0.15);
    });
  });

  addAxes(svg, x, y, 'Hospitalisations');
});

// =================================================================
// CHART 3 — First Nations vs Non-Indigenous (dual line)
// =================================================================
d3.csv('data/fn_annual.csv').then(raw => {
  const data = raw.map(d => ({
    year:           +d.year,
    first_nations:  +d.first_nations,
    non_indigenous: +d.non_indigenous
  })).filter(d => d.year >= 2011 && d.year <= 2021);

  const svg = makeSVG('#chart-firstnations');
  const x = d3.scaleLinear().domain([2011, 2021]).range([0, WIDTH]);
  const y = d3.scaleLinear()
    .domain([0, d3.max(data, d => d.non_indigenous) * 1.15])
    .range([HEIGHT, 0]);

  addGrid(svg, y);

  const lineGen = d3.line().curve(d3.curveMonotoneX);
  const series = [
    { key: 'non_indigenous', label: 'Non-Indigenous', color: COLORS.nonIndigenous },
    { key: 'first_nations',  label: 'First Nations',  color: COLORS.firstNations  }
  ];

  series.forEach(s => {
    // Line
    svg.append('path').datum(data)
      .attr('fill', 'none').attr('stroke', s.color).attr('stroke-width', 3)
      .attr('d', lineGen.x(d => x(d.year)).y(d => y(d[s.key])));

    // Dots
    svg.selectAll(`.dot-${s.key}`).data(data).enter().append('circle')
      .attr('r', 5).attr('fill', s.color)
      .attr('cx', d => x(d.year)).attr('cy', d => y(d[s.key]))
      .style('cursor', 'pointer')
      .on('mouseover', (event, d) => {
        tooltip.style('opacity', 1)
          .html(`<strong>${d.year}</strong><br>${s.label}: <strong>${d3.format(',')(d[s.key])}</strong>`)
          .style('left', (event.pageX + 12) + 'px').style('top', (event.pageY - 30) + 'px');
      })
      .on('mouseout', () => tooltip.style('opacity', 0));

    // End label
    const last = data[data.length - 1];
    svg.append('text')
      .attr('x', x(last.year) + 8).attr('y', y(last[s.key]))
      .attr('fill', s.color).attr('font-size', '12px')
      .attr('dominant-baseline', 'middle').text(s.label);
  });

  addAxes(svg, x, y, 'Hospitalisations');
});

// =================================================================
// CHART 4 — State Comparison (multi-line + checkbox toggle)
// =================================================================
d3.csv('data/state_annual.csv').then(raw => {
  const states = ['nsw', 'vic', 'qld', 'wa', 'sa'];
  const labels = { nsw:'NSW', vic:'VIC', qld:'QLD', wa:'WA', sa:'SA' };
  const colors = {
    nsw: '#e74c3c', vic: '#3498db', qld: '#f39c12',
    wa:  '#1abc9c', sa:  '#9b59b6'
  };

  // Handle uppercase or lowercase year column
  const data = raw.map(d => {
    const yr = +d.year || +d.YEAR;
    const obj = { year: yr };
    states.forEach(s => obj[s] = +d[s] || 0);
    return obj;
  }).filter(d => d.year >= 2011 && d.year <= 2021);

  // Build checkboxes dynamically
  const box = d3.select('#state-checkboxes');
  states.forEach(s => {
    const lbl = box.append('label');
    lbl.append('input').attr('type', 'checkbox').attr('value', s).property('checked', true);
    lbl.append('span').text(' ' + labels[s])
      .style('color', colors[s]).style('font-weight', '600');
  });

  const svg = makeSVG('#chart-states');
  const x = d3.scaleLinear().domain([2011, 2021]).range([0, WIDTH]);
  const y = d3.scaleLinear().domain([0, 14000]).range([HEIGHT, 0]);

  addGrid(svg, y);

  const lineGen = d3.line().curve(d3.curveMonotoneX);

  states.forEach(s => {
    // Line
    svg.append('path').datum(data)
      .attr('class', `state-path state-${s}`)
      .attr('fill', 'none').attr('stroke', colors[s]).attr('stroke-width', 2.5)
      .attr('d', lineGen.x(d => x(d.year)).y(d => y(d[s])));

    // Dots
    svg.selectAll(`.dot-state-${s}`).data(data).enter().append('circle')
      .attr('class', `dot-state-${s}`)
      .attr('r', 4).attr('fill', colors[s])
      .attr('cx', d => x(d.year)).attr('cy', d => y(d[s]))
      .style('cursor', 'pointer')
      .on('mouseover', (event, d) => {
        tooltip.style('opacity', 1)
          .html(`<strong>${d.year}</strong><br>${labels[s]}: <strong>${d3.format(',')(d[s])}</strong>`)
          .style('left', (event.pageX + 12) + 'px').style('top', (event.pageY - 30) + 'px');
      })
      .on('mouseout', () => tooltip.style('opacity', 0));

    // End label
    const last = data[data.length - 1];
    svg.append('text').attr('class', `state-label-${s}`)
      .attr('x', x(last.year) + 8).attr('y', y(last[s]))
      .attr('fill', colors[s]).attr('font-size', '12px')
      .attr('dominant-baseline', 'middle').text(labels[s]);
  });

  // Checkbox toggle interaction
  d3.selectAll('#state-checkboxes input').on('change', function () {
    const s     = this.value;
    const show  = this.checked;
    const opacity = show ? 1 : 0;
    svg.select(`.state-${s}`).attr('opacity', opacity);
    svg.selectAll(`.dot-state-${s}`).attr('opacity', opacity);
    svg.select(`.state-label-${s}`).attr('opacity', opacity);
  });

  addAxes(svg, x, y, 'Hospitalisations');
});
