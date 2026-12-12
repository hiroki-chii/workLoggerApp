import test from 'node:test';
import assert from 'node:assert/strict';
import { handleLegendSelection } from '../frontend/src/utils/legend-selection.js';

function chartWithThreeLines() {
  const visibility = [true, true, true];
  return {
    data: { datasets: [{}, {}, {}] },
    isDatasetVisible: index => visibility[index],
    setDatasetVisibility: (index, visible) => { visibility[index] = visible; },
    update: () => {},
    visible: () => [...visibility]
  };
}

test('a double click isolates a legend item and another double click restores all', () => {
  const chart = chartWithThreeLines();
  const selection = { exclusiveIndex: null, pendingSingleClick: null };
  handleLegendSelection(chart, 1, 1, selection);
  handleLegendSelection(chart, 1, 2, selection);
  assert.deepEqual(chart.visible(), [false, true, false]);
  handleLegendSelection(chart, 1, 1, selection);
  handleLegendSelection(chart, 1, 2, selection);
  assert.deepEqual(chart.visible(), [true, true, true]);
});

test('a single click still toggles one line independently', () => {
  const chart = chartWithThreeLines();
  const selection = { exclusiveIndex: null, pendingSingleClick: null };
  handleLegendSelection(chart, 0, 1, selection);
  assert.deepEqual(chart.visible(), [false, true, true]);
  handleLegendSelection(chart, 0, 1, selection);
  assert.deepEqual(chart.visible(), [true, true, true]);
});
