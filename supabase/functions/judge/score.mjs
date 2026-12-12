export const threshold = 75;

// Outputs and candidate IDs come only from executions against a trusted reference.
export function score(rows, count) {
  if (!Number.isInteger(count) || count < 1) throw Error('Add at least one incorrect candidate.');
  const caught = new Set(rows.flatMap(row => row.caught));
  const outputs = new Set(rows.map(row => JSON.stringify(row.expected)));
  const detection = Math.round(80 * caught.size / count);
  const variety = 10 * Math.min(2, outputs.size);
  const total = detection + variety;
  return {total,detection,variety,caught:[...caught],accepted:total>=threshold};
}
