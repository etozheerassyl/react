import { useEffect, useState } from 'react';

/**
 * Custom Hook #1 — Debounce Hook.
 * Delays propagating rapidly changing input values (e.g. search input)
 * until the user pauses typing for `delayMs`, preventing redundant API requests.
 */
export function useDebounce(value, delayMs = 350) {
  const [debouncedValue, setDebouncedValue] = useState(value);

  useEffect(() => {
    const timerId = window.setTimeout(() => {
      setDebouncedValue(value);
    }, delayMs);

    return () => {
      window.clearTimeout(timerId);
    };
  }, [value, delayMs]);

  return debouncedValue;
}
