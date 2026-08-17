/**
 * Jest setup — runs once per test file AFTER the test framework loads.
 *
 *   - `@testing-library/jest-dom` adds DOM matchers (`toBeInTheDocument`, etc.).
 *   - `IntersectionObserver` is stubbed since jsdom doesn't ship one and
 *     several of our components rely on it for scroll-reveal animations.
 *   - `localStorage` is already provided by jsdom; nothing to do there.
 */

import '@testing-library/jest-dom';

class IntersectionObserverStub implements IntersectionObserver {
  readonly root: Element | Document | null = null;
  readonly rootMargin: string = '';
  readonly thresholds: ReadonlyArray<number> = [];
  observe(): void {}
  unobserve(): void {}
  disconnect(): void {}
  takeRecords(): IntersectionObserverEntry[] {
    return [];
  }
}

// Wire onto globals so component imports referencing the class succeed.
(globalThis as unknown as { IntersectionObserver: typeof IntersectionObserver }).IntersectionObserver =
  IntersectionObserverStub as unknown as typeof IntersectionObserver;
