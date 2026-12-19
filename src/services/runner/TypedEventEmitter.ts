/**
 * @fileoverview Generic typed event emitter base class for OOP services.
 * Zero-DOM module usable in Node/Vitest and browser runtimes.
 *
 * @example
 * ```ts
 * interface MyEvents { tick: number; done: string; }
 * class Clock extends TypedEventEmitter<MyEvents> {
 *   fire() { this.emit("tick", 1); }
 * }
 * const clock = new Clock();
 * clock.on("tick", (n) => console.log(n));
 * ```
 */

export type TypedEventListener<TPayload> = (payload: TPayload) => void;

/**
 * Reusable typed pub/sub base class supporting strongly-typed event maps.
 */
export class TypedEventEmitter<TEvents extends object> {
  private readonly listeners = new Map<keyof TEvents, Set<TypedEventListener<never>>>();

  /**
   * Registers a listener for the given event key.
   */
  public on<K extends keyof TEvents>(event: K, listener: TypedEventListener<TEvents[K]>): void {
    if (!this.listeners.has(event)) {
      this.listeners.set(event, new Set());
    }
    this.listeners.get(event)!.add(listener as TypedEventListener<never>);
  }

  /**
   * Unregisters a previously registered listener.
   */
  public off<K extends keyof TEvents>(event: K, listener: TypedEventListener<TEvents[K]>): void {
    this.listeners.get(event)?.delete(listener as TypedEventListener<never>);
  }

  /**
   * Dispatches an event payload to all registered listeners.
   */
  protected emit<K extends keyof TEvents>(event: K, payload: TEvents[K]): void {
    const set = this.listeners.get(event);
    if (!set) return;
    for (const listener of set) {
      (listener as TypedEventListener<TEvents[K]>)(payload);
    }
  }
}
