/** Tracks active swarm tool executions so plugin unload can cancel and drain them. */
export declare class SwarmRuntime {
    private readonly controller;
    private readonly tasks;
    private disposing;
    /** Cancellation owned by the plugin lifetime. */
    get signal(): AbortSignal;
    /**
     * Execute one tool operation under the link of caller and plugin cancellation.
     * @param callerSignal - signal supplied by the tool runtime.
     * @param operation - work receiving the combined signal.
     * @returns the operation result.
     */
    track<T>(callerSignal: AbortSignal, operation: (signal: AbortSignal) => Promise<T>): Promise<T>;
    /** Abort active work and wait for every tracked task to settle. */
    dispose(): Promise<void>;
}
//# sourceMappingURL=runtime.d.ts.map