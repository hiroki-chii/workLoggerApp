export function handleLegendSelection(chart, index, clickCount, selection) {
  clearTimeout(selection.pendingSingleClick);
  if (clickCount >= 2) {
    const showAll = selection.exclusiveIndex === index;
    chart.data.datasets.forEach((_, i) => chart.setDatasetVisibility(i, showAll || i === index));
    selection.exclusiveIndex = showAll ? null : index;
  } else {
    const wasExclusive = selection.exclusiveIndex === index &&
      chart.data.datasets.every((_, i) => chart.isDatasetVisible(i) === (i === index));
    chart.setDatasetVisibility(index, !chart.isDatasetVisible(index));
    if (wasExclusive) {
      // 二度目のクリックが来なければ、通常の表示切り替えとして扱う。
      selection.pendingSingleClick = setTimeout(() => { selection.exclusiveIndex = null; }, 450);
    } else {
      selection.exclusiveIndex = null;
    }
  }
  chart.update();
}
