// Star Harvest — the discovery log: structured entries for harvests, scans,
// pickups and close calls, shown in the side panel and on the end screen.
export function createLog() {
  return { entries: [] };
}

export function logEntry(log, entry) {
  const normalised = typeof entry === 'string'
    ? { icon: '◆', color: '#ffe066', title: entry, detail: '' }
    : { icon: '◆', color: '#ffe066', detail: '', ...entry };
  log.entries.push(normalised);
  return log.entries.length;
}

export function logCount(log) {
  return log.entries.length;
}
