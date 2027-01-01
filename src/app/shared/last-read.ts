/** The chapter a reader opened last. It stays in this browser. */
export interface LastRead {
  bookId: string;
  /** As in the address: 1 is the first chapter */
  chapter: number;
  chapterTitle?: string;
}

const key = (userId: string) => `last-read-${userId}`;

export function saveLastRead(userId: string | undefined, place: LastRead) {
  if (userId && typeof localStorage !== 'undefined') {
    localStorage.setItem(key(userId), JSON.stringify(place));
  }
}

export function getLastRead(userId: string | undefined): LastRead | null {
  if (!userId || typeof localStorage === 'undefined') {
    return null;
  }
  return JSON.parse(localStorage.getItem(key(userId)) ?? 'null');
}
