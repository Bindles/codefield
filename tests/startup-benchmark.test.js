import test from 'node:test';
import assert from 'node:assert/strict';
import {
  percentile,
  summarizeSamples,
  metricsFromEntries,
  describeEnvironment
} from '../tools/startup-benchmark.mjs';

test('percentile returns null for an empty list', () => {
  assert.equal(percentile([], 0.5), null);
  assert.equal(percentile([undefined, NaN], 0.95), null);
});

test('percentile interpolates between neighbours', () => {
  assert.equal(percentile([10, 20, 30, 40, 50], 0.5), 30);
  assert.equal(percentile([10, 20], 0.5), 15);
  assert.equal(percentile([10, 20], 0), 10);
  assert.equal(percentile([10, 20], 1), 20);
  assert.equal(percentile([10, 20, 30, 40, 50], 0.95), 48);
});

test('percentile sorts input instead of trusting order', () => {
  assert.equal(percentile([50, 10, 30, 20, 40], 0.5), 30);
});

test('summarizeSamples reports completion and p50/p95', () => {
  const samples = [
    {readyAt: 100, loadMs: 200, domContentLoadedMs: 150, ttfbMs: 20, transferBytes: 1000, longTaskCount: 1, longTaskTotalMs: 60},
    {readyAt: 300, loadMs: 400, domContentLoadedMs: 350, ttfbMs: 40, transferBytes: 3000, longTaskCount: 3, longTaskTotalMs: 180},
    {readyAt: 200, loadMs: 300, domContentLoadedMs: 250, ttfbMs: 30, transferBytes: 2000, longTaskCount: 2, longTaskTotalMs: 120}
  ];
  const summary = summarizeSamples(samples);
  assert.equal(summary.requested, 3);
  assert.equal(summary.completed, 3);
  assert.equal(summary.failed, 0);
  assert.equal(summary.ready.p50, 200);
  assert.equal(summary.ready.min, 100);
  assert.equal(summary.ready.max, 300);
  assert.equal(summary.transferBytes.p50, 2000);
  assert.equal(summary.longTasks.count.p50, 2);
});

test('a failed sample is counted, not dropped', () => {
  const summary = summarizeSamples([
    {readyAt: 100, loadMs: 100, domContentLoadedMs: 90, ttfbMs: 10, transferBytes: 10, longTaskCount: 0, longTaskTotalMs: 0},
    {error: 'browser did not open'}
  ]);
  assert.equal(summary.requested, 2);
  assert.equal(summary.completed, 1);
  assert.equal(summary.failed, 1);
  assert.equal(summary.ready.p50, 100);
});

test('metricsFromEntries sums transfer bytes and long tasks', () => {
  const metrics = metricsFromEntries({
    navigation: {responseStart: 12.4, domContentLoadedEventEnd: 300.2, loadEventEnd: 402.8, transferSize: 500, encodedBodySize: 400, decodedBodySize: 900},
    resources: [
      {transferSize: 1000, encodedBodySize: 800, decodedBodySize: 2000},
      {transferSize: 0, encodedBodySize: 600, decodedBodySize: 2500}
    ],
    boot: {
      readyAt: 512.345,
      longTasks: [{start: 100, duration: 60}, {start: 200, duration: 90}],
      errors: []
    }
  });
  assert.equal(metrics.readyAt, 512.3);
  assert.equal(metrics.transferBytes, 1500);
  assert.equal(metrics.encodedBytes, 1800);
  assert.equal(metrics.decodedBytes, 5400);
  assert.equal(metrics.resourceCount, 2);
  assert.equal(metrics.cachedResources, 1);
  assert.equal(metrics.longTaskCount, 2);
  assert.equal(metrics.longTaskTotalMs, 150);
  assert.equal(metrics.longTaskMaxMs, 90);
  assert.equal(metrics.ttfbMs, 12);
  assert.equal(metrics.loadMs, 403);
});

test('metricsFromEntries reports a missing readiness as null', () => {
  const metrics = metricsFromEntries({navigation: {}, resources: [], boot: {}});
  assert.equal(metrics.readyAt, null);
  assert.equal(metrics.transferBytes, 0);
  assert.equal(metrics.errors.length, 0);
});

test('describeEnvironment names the machine', () => {
  const environment = describeEnvironment({cpu: 'Test CPU', memoryBytes: 16 * 1024 ** 3});
  assert.equal(environment.cpu, 'Test CPU');
  assert.equal(environment.memoryGiB, 16);
  assert.equal(typeof environment.cores, 'number');
  assert.match(environment.node, /^v\d+/);
});
