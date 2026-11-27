'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const { summarize } = require('./ingestion-health.js');

// Exercise the shipped orchestration and text renderers without network or DB writes.
const html = fs.readFileSync('index.html', 'utf8');
const functionSource = name => {
  const source = html.match(new RegExp(`(?:async )?function ${name}\\([^]*?\\n\\}`));
  assert.ok(source, `Missing application function ${name}`);
  return source[0];
};
const partial = { run_type: 'poll', status: 'partial', active_sites: 2, processed_readings: 1,
  completed_at: new Date().toISOString(), skipped: [{ site_id: 'empty', reason: 'no_data' }] };
const reading = siteId => ({ siteId, stationId: 1, wlMsl: 12.3, wlDesign: null,
  measuredAt: new Date().toISOString(), fetchedAt: new Date().toISOString(), cadenceMinutes: 15 });

test('90-day chart reads beyond the first RPC page and ends at the exact last measurement', async () => {
  const start = Date.UTC(2026, 0, 1);
  const stamp = ms => new Date(start + ms).toISOString();
  const buckets = Array.from({ length: 2160 }, (_, i) => ({ measured_at: stamp(i * 3600000), wl_msl: 1 }));
  const latest = { measured_at: stamp(2159.5 * 3600000), wl_msl: 2 };
  const offsets = [];
  const sb = {
    rpc() {
      return { order() { return this; }, range(from, to) {
        offsets.push(from);
        return { data: buckets.slice(from, to + 1) };
      } };
    },
    from() {
      return {
        select() { return this; }, eq() { return this; }, gte() { return this; }, lte() { return this; },
        order(_, { ascending }) { this.row = ascending ? buckets[0] : latest; return this; },
        limit() { return this; }, maybeSingle() { return { data: this.row }; }
      };
    }
  };
  const fetchRange = vm.runInNewContext('(' + functionSource('fetchRangeFromDB') + ')', { sb });
  const result = await fetchRange('test', stamp(0), stamp(2160 * 3600000));
  assert.deepEqual(offsets, [0, 1000, 2000]);
  assert.ok(result.graph_data.some(p => p.datetime === buckets[1500].measured_at));
  assert.equal(result.graph_data.at(-1).datetime, latest.measured_at);
  assert.equal(result.graph_data.at(-1).value, latest.wl_msl);
});

function harness() {
  const elements = new Map();
  const element = id => {
    if (!elements.has(id)) elements.set(id, { textContent: '', innerHTML: '', className: '', dataset: {} });
    return elements.get(id);
  };
  const c = { loadSequence: 0, currentSite: { id: 'empty', name: 'Empty site', stationId: 1, stationCode: 'TEST', datumOffsetLocal: true },
    currentReading: null, readingLoadError: false, currentDays: 3, currentScale: 'msl', rangeCache: {}, allStations: [], latestIngestion: null,
    SITES: [{ id: 'empty', name: 'Empty site' }], realtimeState: 'SUBSCRIBED',
    SamcoIngestionHealth: { summarize }, formatAge: () => '0 min', formatThaiDateTime: x => x,
    designLevelsFor: () => [], selectedSection: () => null,
    fetchLatestReadingFromDB: async () => null, fetchLatestIngestion: async () => partial,
    drawing: null, infoReading: null, chartReadings: [], logs: [], errors: [],
    document: { getElementById: element },
    renderWarningBanner() {},
    renderSiteInfo() { c.infoReading = c.currentReading; },
    renderCrossSection() { c.drawing = c.currentReading; },
    async renderRecentChart() { c.chartReadings.push(['recent', c.currentReading]); },
    async renderHistoricalChart() { c.chartReadings.push(['historical', c.currentReading]); },
    console: { log: (...args) => c.logs.push(args), error: e => c.errors.push(e), warn() {} },
  };
  vm.createContext(c);
  for (const name of ['getFreshness', 'renderFreshnessStatus', 'renderKPIs', 'renderConnectionStatus', 'loadSite']) {
    vm.runInContext(functionSource(name), c);
  }
  return { c, element };
}

function assertEmpty({ c, element }) {
  assert.equal(c.currentReading, null);
  assert.equal(c.drawing, null, 'old water must disappear from the drawing');
  assert.equal(c.infoReading, null, 'old source receipt time must disappear');
  assert.match(element('last-updated').textContent, /^NO DATA/);
  assert.equal(element('live-dot').className, 'status-dot no-data');
  assert.match(element('kpi-row').innerHTML, /NO DATA/);
  assert.doesNotMatch(element('kpi-row').innerHTML, /class="error"|Load error|12\.300/);
  assert.equal(c.errors.length, 0);
  assert.equal(c.chartReadings.length, 2, 'both charts must refresh even on a telemetry-only empty refresh');
  assert.ok(c.chartReadings.every(([, r]) => r === null));
}

test('Successful empty boot shows NO DATA while preserving named PARTIAL health', async () => {
  const h = harness();
  await h.c.loadSite({ reason: 'boot' });
  assertEmpty(h);
  assert.match(h.element('connection-status').textContent, /PARTIAL.*Empty site ไม่มีข้อมูล/);
  assert.equal(h.element('connection-status').dataset.ingestionStatus, 'partial');
  assert.equal(h.c.logs[0][2], 'NO DATA');
});

test('Switch from a populated site to an empty site never retains the old reading', async () => {
  const h = harness();
  h.c.currentReading = reading('previous');
  h.c.currentSite = { ...h.c.currentSite, id: 'empty' };
  await h.c.loadSite();
  assertEmpty(h);
});

for (const refreshCharts of [true, false]) {
  test(`Empty refresh clears previous telemetry and range cache (refreshCharts=${refreshCharts})`, async () => {
    const h = harness();
    h.c.currentReading = reading('empty');
    h.c.rangeCache = { 'empty-3': { graph_data: [{ value: 12.3 }] } };
    await h.c.loadSite({ refreshCharts, reason: 'realtime' });
    assertEmpty(h);
    assert.equal(Object.keys(h.c.rangeCache).length, 0);
  });
}

test('A later real record recovers NO DATA to LIVE with the actual value', async () => {
  const h = harness();
  await h.c.loadSite();
  const next = reading('empty');
  h.c.fetchLatestReadingFromDB = async () => next;
  await h.c.loadSite();
  assert.equal(h.c.currentReading, next);
  assert.equal(h.c.drawing, next);
  assert.match(h.element('last-updated').textContent, /^LIVE/);
  assert.match(h.element('kpi-row').innerHTML, /12\.300/);
  assert.doesNotMatch(h.element('kpi-row').innerHTML, /NO DATA|Load error/);
});

test('A valid zero level is a real reading, never classified as NO DATA', async () => {
  const h = harness();
  const zero = { ...reading('empty'), wlMsl: 0 };
  h.c.fetchLatestReadingFromDB = async () => zero;
  await h.c.loadSite();
  assert.equal(h.c.currentReading, zero);
  assert.match(h.element('last-updated').textContent, /^LIVE/);
  assert.match(h.element('kpi-row').innerHTML, /0\.000/);
  assert.doesNotMatch(h.element('kpi-row').innerHTML, /NO DATA/);
});

test('An error after a valid reading stays ERROR on the age tick and recovers on success', async () => {
  const h = harness();
  const valid = reading('empty');
  h.c.fetchLatestReadingFromDB = async () => valid;
  await h.c.loadSite();
  h.c.fetchLatestReadingFromDB = async () => { throw Error('Failed to fetch'); };
  await h.c.loadSite();
  h.c.renderFreshnessStatus();
  assert.match(h.element('last-updated').textContent, /^ERROR/);
  h.c.fetchLatestReadingFromDB = async () => valid;
  await h.c.loadSite();
  assert.match(h.element('last-updated').textContent, /^LIVE/);
  assert.equal(h.c.readingLoadError, false);
});

test('Empty reading with unavailable health stays NO DATA and reports health unavailable separately', async () => {
  const h = harness();
  h.c.fetchLatestIngestion = async () => { throw Error('Health unavailable'); };
  await h.c.loadSite();
  assertEmpty(h);
  assert.match(h.element('connection-status').textContent, /health unavailable/);
});

for (const message of ['HTTP 503', 'Failed to fetch']) {
  test(`Actual reading request failure stays ERROR: ${message}`, async () => {
    const h = harness();
    h.c.fetchLatestReadingFromDB = async () => { throw Error(message); };
    await h.c.loadSite();
    assert.match(h.element('last-updated').textContent, /^ERROR/);
    assert.match(h.element('kpi-row').innerHTML, new RegExp(message));
    assert.equal(h.element('live-dot').className, 'status-dot error');
    assert.equal(h.c.errors.length, 1);
    h.c.renderFreshnessStatus(); // Same callback as the one-minute age tick.
    assert.match(h.element('last-updated').textContent, /^ERROR/);
    h.c.fetchLatestReadingFromDB = async () => null;
    await h.c.loadSite();
    assert.match(h.element('last-updated').textContent, /^NO DATA/);
  });
}

test('A rejected history request is still ERROR, even if the latest SELECT was empty', async () => {
  const h = harness();
  h.c.renderRecentChart = async () => { throw Error('History HTTP 503'); };
  await h.c.loadSite();
  assert.match(h.element('last-updated').textContent, /^ERROR/);
  assert.match(h.element('kpi-row').innerHTML, /History HTTP 503/);
});

test('A superseded empty request cannot erase the next site reading or health', async () => {
  const h = harness();
  let finish;
  h.c.fetchLatestReadingFromDB = () => new Promise(resolve => { finish = resolve; });
  const pending = h.c.loadSite();
  const next = reading('next');
  h.c.currentSite = { id: 'next', stationId: 2, stationCode: 'NEXT', datumOffsetLocal: true };
  h.c.fetchLatestReadingFromDB = async () => next;
  await h.c.loadSite();
  finish(null);
  await pending;
  assert.equal(h.c.currentReading, next);
  assert.equal(h.c.drawing, next);
  assert.match(h.element('last-updated').textContent, /^LIVE.*NEXT/);
  assert.equal(h.c.errors.length, 0);
});
