const KEY = 'hu-banner-dismissed';

export function prefersHungarian(languages: readonly string[]): boolean {
  return languages.some((l) => {
    const tag = l.toLowerCase();
    return tag === 'hu' || tag.startsWith('hu-');
  });
}

export function isDismissed(storage: Pick<Storage, 'getItem'> | null): boolean {
  try {
    return storage?.getItem(KEY) === '1';
  } catch {
    return false;
  }
}

export function dismiss(storage: Pick<Storage, 'setItem'> | null): void {
  try {
    storage?.setItem(KEY, '1');
  } catch {
    // Storage unavailable (private mode, blocked cookies): the banner just comes back next visit.
  }
}
