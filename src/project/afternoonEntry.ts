export const AFTERNOON_TITLE = '把下午带回家';

export function isAfternoonRelease(search: string) {
  return new URLSearchParams(search).get('play') === 'afternoon';
}

export function usesAfternoonStory(search: string) {
  return isAfternoonRelease(search) || new URLSearchParams(search).get('story') === 'rehearsal';
}

export const afternoonRelease = typeof window !== 'undefined' && isAfternoonRelease(window.location.search);
