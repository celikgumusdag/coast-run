type Listener<T> = (payload: T) => void;

/** Observer: the game announces what happened, the feedback layers react. */
export class EventBus<Events extends object> {
  private readonly listeners: { [K in keyof Events]?: Listener<Events[K]>[] } = {};

  on<K extends keyof Events>(event: K, listener: Listener<Events[K]>): void {
    const list: Listener<Events[K]>[] = this.listeners[event] ?? [];
    list.push(listener);
    this.listeners[event] = list;
  }

  emit<K extends keyof Events>(event: K, payload: Events[K]): void {
    for (const listener of this.listeners[event] ?? []) listener(payload);
  }
}
