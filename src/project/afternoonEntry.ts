export const AFTERNOON_TITLE = '星落满溪';

export function isAfternoonRelease(search: string) {
  return new URLSearchParams(search).get('play') === 'afternoon';
}

export function usesAfternoonStory(search: string) {
  return isAfternoonRelease(search) || new URLSearchParams(search).get('story') === 'rehearsal';
}

export const afternoonRelease = typeof window !== 'undefined' && isAfternoonRelease(window.location.search);
