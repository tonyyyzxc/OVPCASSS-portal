const DAY = 86400000;

export const startOfDay = (d) => {
  const x = new Date(d);
  x.setHours(0, 0, 0, 0);
  return x;
};
export const addDays = (d, n) => {
  const x = new Date(d);
  x.setDate(x.getDate() + n);
  return x;
};
export const startOfWeek = (d) => addDays(startOfDay(d), -new Date(d).getDay());
export const isSameDay = (a, b) => startOfDay(a).getTime() === startOfDay(b).getTime();

// Events that touch a day, so multi-day events show on each of their days.
export const eventsOn = (events, day) => {
  const from = startOfDay(day).getTime();
  const to = addDays(from, 1).getTime();
  return events.filter((e) => e.start.getTime() < to && e.end.getTime() > from);
};

// Value for <input type="datetime-local"> in local time.
export const toInput = (d) => new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);

// Places one day's events side by side where they overlap.
// Adds top/height in hours and the column each event sits in.
export function layOutDay(events, day) {
  const from = startOfDay(day).getTime();
  const items = events
    .map((event) => {
      const top = Math.max(0, (event.start.getTime() - from) / 3600000);
      const bottom = Math.min(24, (event.end.getTime() - from) / 3600000);
      return { event, top, height: Math.max(0.5, bottom - top), col: 0, cols: 1 };
    })
    .sort((a, b) => a.top - b.top || b.height - a.height);

  let group = [];
  let groupEnd = -1;
  const close = () => {
    const cols = Math.max(0, ...group.map((i) => i.col)) + 1;
    for (const i of group) i.cols = cols;
  };
  for (const item of items) {
    if (item.top >= groupEnd) {
      close();
      group = [];
      groupEnd = -1;
    }
    const taken = new Set(group.filter((i) => i.top + i.height > item.top).map((i) => i.col));
    while (taken.has(item.col)) item.col += 1;
    group.push(item);
    groupEnd = Math.max(groupEnd, item.top + item.height);
  }
  close();
  return items;
}

// The next whole hour on the given day, for a sensible default start time.
export const defaultStart = (day = new Date()) => {
  const x = new Date(day);
  if (isSameDay(x, new Date()) && new Date().getHours() < 22) x.setHours(new Date().getHours() + 1, 0, 0, 0);
  else x.setHours(9, 0, 0, 0);
  return x;
};
export const daysBetween = (a, b) => Math.round((startOfDay(b) - startOfDay(a)) / DAY);
