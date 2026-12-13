/*
 * Prevents duplicate sends. React state updates are asynchronous, so two
 * quick taps can both see "not loading". This guard flips synchronously.
 */
export function createSendGuard() {
  let busy = false;

  return {
    /** Returns false when a send is already in progress. */
    tryAcquire(): boolean {
      if (busy) return false;

      busy = true;

      return true;
    },
    release(): void {
      busy = false;
    },
    isBusy(): boolean {
      return busy;
    },
  };
}
