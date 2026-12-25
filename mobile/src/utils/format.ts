/** "Today", "Yesterday" or a short date */
export function formatDay(dateString: string): string {
  const date = new Date(dateString);
  const today = new Date();
  const yesterday = new Date(today);
  yesterday.setDate(yesterday.getDate() - 1);

  if (date.toDateString() === today.toDateString()) return 'Today';
  if (date.toDateString() === yesterday.toDateString()) return 'Yesterday';
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

/** "Today's briefing", or "Dec 20 briefing" for older ones */
export function briefingTitle(dateString: string): string {
  const day = formatDay(dateString);
  return day === 'Today' || day === 'Yesterday' ? `${day}'s briefing` : `${day} briefing`;
}

export function formatLongDate(date: Date): string {
  return date.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' });
}

export function formatTimeOfDay(dateString: string): string {
  return new Date(dateString).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
}

export function formatDuration(minutes: number): string {
  if (minutes < 60) return `${minutes} min`;
  return `${Math.floor(minutes / 60)}h ${minutes % 60}m`;
}

export function pluralize(count: number, singular: string, plural = `${singular}s`): string {
  return `${count} ${count === 1 ? singular : plural}`;
}

/** Host name of a feed, for feeds without a name of their own */
export function hostName(url: string): string {
  const host = url.replace(/^[a-z]+:\/\//i, '').split(/[/?#]/)[0];
  return host.replace(/^(www|feeds?|rss)\./, '') || url;
}
