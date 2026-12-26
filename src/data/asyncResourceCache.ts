export class AsyncResourceCache<K, V> {

    private readonly resources =
        new Map<K, Promise<V>>();

    public get(
        key: K,
        loader: () => Promise<V>
    ): Promise<V> {

        const cached = this.resources.get(key);

        if (cached !== undefined) {
            return cached;
        }

        const pending = Promise.resolve().then(loader);

        this.resources.set(key, pending);

        void pending.catch(() => {
            if (this.resources.get(key) === pending) {
                this.resources.delete(key);
            }
        });

        return pending;
    }

    public clear(): void {
        this.resources.clear();
    }
}
