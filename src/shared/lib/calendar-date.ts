const dateFormatter = new Intl.DateTimeFormat('ru-RU', {
  dateStyle: 'long',
  timeZone: 'UTC',
});

export function formatCalendarDate(value: string) {
  return dateFormatter.format(new Date(value));
}
