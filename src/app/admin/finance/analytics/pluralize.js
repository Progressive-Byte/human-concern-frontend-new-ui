export function pluralize(count, singular, plural = `${singular}s`) {
  const n = Number(count) || 0;
  return `${n.toLocaleString()} ${n === 1 ? singular : plural}`;
}
