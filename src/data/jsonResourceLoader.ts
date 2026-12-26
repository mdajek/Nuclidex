import { AsyncResourceCache }
    from "./asyncResourceCache.js";

export class JsonResourceLoader<T> {

    private readonly cache =
        new AsyncResourceCache<string, T>();

    public constructor(
        private readonly decode: (data: unknown) => T,
        private readonly request: typeof fetch = fetch.bind(globalThis)
    ) {}

    public load(url: string): Promise<T> {

        return this.cache.get(url, async () => {

            const response = await this.request(url);

            if (!response.ok) {
                throw new Error(
                    `Failed to load ${url}: HTTP ${response.status}`
                );
            }

            const data: unknown = await response.json();

            return this.decode(data);
        });
    }

    public clear(): void {
        this.cache.clear();
    }
}
