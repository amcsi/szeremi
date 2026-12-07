import { describe, expect, it } from 'vitest';
import { dismiss, isDismissed, prefersHungarian } from '../../src/lib/hu-banner';

describe('prefersHungarian', () => {
  it('matches a regional Hungarian tag among others', () => {
    expect(prefersHungarian(['en-GB', 'hu-HU'])).toBe(true);
  });
  it('matches case-insensitively', () => {
    expect(prefersHungarian(['HU'])).toBe(true);
  });
  it('ignores other languages', () => {
    expect(prefersHungarian(['en-US', 'de'])).toBe(false);
  });
  it('is false for no languages', () => {
    expect(prefersHungarian([])).toBe(false);
  });
});

describe('dismissal storage', () => {
  it('is not dismissed without storage', () => {
    expect(isDismissed(null)).toBe(false);
  });
  it('is not dismissed when getItem throws', () => {
    const storage = {
      getItem: () => {
        throw new Error('SecurityError');
      },
    };
    expect(isDismissed(storage)).toBe(false);
  });
  it('dismiss does not throw when setItem throws', () => {
    const storage = {
      setItem: () => {
        throw new Error('QuotaExceededError');
      },
    };
    expect(() => dismiss(storage)).not.toThrow();
  });
  it('dismiss does not throw without storage', () => {
    expect(() => dismiss(null)).not.toThrow();
  });
  it('remembers a dismissal', () => {
    const map = new Map<string, string>();
    const storage = {
      getItem: (key: string) => map.get(key) ?? null,
      setItem: (key: string, value: string) => {
        map.set(key, value);
      },
    };
    expect(isDismissed(storage)).toBe(false);
    dismiss(storage);
    expect(isDismissed(storage)).toBe(true);
  });
});
