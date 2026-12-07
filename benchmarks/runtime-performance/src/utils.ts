/**
 * Shared utilities for runtime performance measurements.
 *
 * The {@link runDoubleRunBenchmark} helper drives the full benchmark lifecycle:
 * a discarded warmup run (which JIT-compiles queuert code paths and triggers
 * lazy module loads in transitive dependencies) followed by a measured run
 * whose deltas are reported against an infrastructure baseline captured AFTER
 * the warmup. This isolates queuert's own steady-state heap footprint from
 * one-time runtime/module-loader noise.
 */

import * as fs from "node:fs";
import * as path from "node:path";
import { fileURLToPath } from "node:url";
import * as v8 from "node:v8";

import { defineJobTypes, typed } from "queuert";

import { runProfile } from "./profile.ts";

// ============================================================================
// Memory measurement utilities
// ============================================================================

export type MemorySnapshot = {
  heapUsed: number;
  heapTotal: number;
  external: number;
  rss: number;
};

export function getMemorySnapshot(): MemorySnapshot {
  const mem = process.memoryUsage();
  return {
    heapUsed: mem.heapUsed,
    heapTotal: mem.heapTotal,
    external: mem.external,
    rss: mem.rss,
  };
}

export function formatBytes(bytes: number): string {
  const sign = bytes < 0 ? "-" : "+";
  const abs = Math.abs(bytes);
  if (abs < 1024) return `${sign}${abs} B`;
  if (abs < 1024 * 1024) return `${sign}${(abs / 1024).toFixed(2)} KB`;
  return `${sign}${(abs / 1024 / 1024).toFixed(2)} MB`;
}

export function diffMemory(before: MemorySnapshot, after: MemorySnapshot): void {
  console.log("  Heap used:  ", formatBytes(after.heapUsed - before.heapUsed));
  console.log("  Heap total: ", formatBytes(after.heapTotal - before.heapTotal));
  console.log("  External:   ", formatBytes(after.external - before.external));
  console.log("  RSS:        ", formatBytes(after.rss - before.rss));
}

export async function forceGC(): Promise<void> {
  if (!global.gc) return;
  let last = process.memoryUsage().heapUsed;
  for (let i = 0; i < 8; i++) {
    global.gc();
    await new Promise((resolve) => setImmediate(resolve));
    global.gc();
    await new Promise((resolve) => setTimeout(resolve, 20));
    const cur = process.memoryUsage().heapUsed;
    if (Math.abs(cur - last) < 1024) return;
    last = cur;
  }
}

/**
 * Measure memory usage of an async operation.
 * Returns: [beforeSnapshot, afterSnapshot, operationResult]
 */
export async function measureMemory<T>(
  operation: () => Promise<T>,
): Promise<[MemorySnapshot, MemorySnapshot, T]> {
  await forceGC();
  const before = getMemorySnapshot();
  const result = await operation();
  await forceGC();
  const after = getMemorySnapshot();
  return [before, after, result];
}

// ============================================================================
// Console output utilities
// ============================================================================

export function printHeader(title: string): void {
  console.log("╔════════════════════════════════════════════════════════════════╗");
  console.log(`║${title.padStart(32 + Math.ceil(title.length / 2)).padEnd(64)}║`);
  console.log("╚════════════════════════════════════════════════════════════════╝");

  const gcAvailable = typeof global.gc === "function";
  console.log(`\nGarbage collection: ${gcAvailable ? "available (--expose-gc)" : "not exposed"}`);
  if (!gcAvailable) {
    console.log("Tip: Run with 'node --expose-gc' for more accurate measurements");
  }
}

export function printSummary(name: string, rows: [string, number][]): void {
  console.log("\n───────────────────────────────────────────────────────────────");
  console.log("  SUMMARY");
  console.log("───────────────────────────────────────────────────────────────");
  const lines = rows.map(([label, bytes]) => `  ${label.padEnd(31)}${formatBytes(bytes)}`);
  console.log(lines.join("\n"));
  fs.mkdirSync(MEMORY_RESULTS_DIR, { recursive: true });
  fs.writeFileSync(
    path.join(MEMORY_RESULTS_DIR, `${name}.txt`),
    [`-- ${name}, ${MEMORY_JOB_COUNT} jobs`, "", ...lines].join("\n") + "\n",
  );
}

// ============================================================================
// Shared job configuration
// ============================================================================

export const jobTypes = defineJobTypes({
  "test-job": {
    entry: true,
    input: typed<{ message: string }>(),
    output: typed<{ processed: boolean }>(),
  },
});

/** Resolves `done` once `record` has been called `target` times. */
export const createCompletionCounter = (
  target: number,
): { record: () => void; done: Promise<void> } => {
  const { promise, resolve } = Promise.withResolvers<void>();
  let recorded = 0;
  return {
    record: () => {
      recorded++;
      if (recorded === target) resolve();
    },
    done: promise,
  };
};

// ============================================================================
// Double-run benchmark scaffold
// ============================================================================

const HEAP_DUMP_DIR = path.resolve(process.cwd(), "heap-dumps");
const MEMORY_RESULTS_DIR = fileURLToPath(new URL("../results/memory/", import.meta.url));
const MEMORY_JOB_COUNT = 100;

/**
 * Capture a heap snapshot and return the live-object size, split into
 * application data (queuert objects, closures, strings, etc.) and V8/Node
 * runtime artifacts (JIT-compiled code, instruction streams, system data
 * structures).
 *
 * `process.memoryUsage().heapUsed` over-reports retention: it includes V8 heap
 * fragmentation, code arena, and internal accounting outside the live JS
 * object graph. Summing self_size across snapshot nodes is much more accurate.
 *
 * Splitting code vs non-code matters because some "retention" between two
 * snapshots is actually V8 lazily JIT-compiling code paths the warmup didn't
 * cover (e.g. driver internals only used at certain query paths). That code
 * is module-permanent — it's a one-time cost of executing the library, not a
 * leak — so the *non-code* delta is the meaningful "what queuert holds onto"
 * number.
 *
 * Native nodes (ArrayBuffer backing stores) are left out of both: they are not
 * JS objects, and the heap snapshot stream's own 64 KB read buffer shows up in
 * one snapshot or the other at random, swinging the delta by ±64 KB.
 *
 * The snapshot is streamed in-memory via `v8.getHeapSnapshot()` and parsed
 * directly — no disk I/O unless `HEAP_DUMPS=1` is set, in which case a copy is
 * also written to `heap-dumps/` for inspection in Chrome DevTools.
 */
const captureSnapshot = async (
  name: string,
  label: string,
): Promise<{ code: number; nonCode: number }> => {
  const stream = v8.getHeapSnapshot();
  const chunks: Buffer[] = [];
  for await (const chunk of stream) {
    chunks.push(chunk as Buffer);
  }
  const raw = Buffer.concat(chunks).toString("utf8");

  if (process.env.HEAP_DUMPS === "1") {
    fs.mkdirSync(HEAP_DUMP_DIR, { recursive: true });
    const filename = `${name}-${label}-${Date.now()}.heapsnapshot`;
    const fullPath = path.join(HEAP_DUMP_DIR, filename);
    fs.writeFileSync(fullPath, raw);
    console.log(`  → heap snapshot: ${fullPath}`);
  }

  return liveSizeFromSnapshotJson(raw);
};

const liveSizeFromSnapshotJson = (json: string): { code: number; nonCode: number } => {
  const snap = JSON.parse(json) as {
    snapshot: { meta: { node_fields: string[]; node_types: (string[] | string)[] } };
    nodes: number[];
  };
  const fields = snap.snapshot.meta.node_fields;
  const stride = fields.length;
  const selfSizeIdx = fields.indexOf("self_size");
  const typeFieldIdx = fields.indexOf("type");
  const nodeTypes = snap.snapshot.meta.node_types[typeFieldIdx] as string[];
  const codeTypeIdx = nodeTypes.indexOf("code");
  const nativeTypeIdx = nodeTypes.indexOf("native");
  let code = 0;
  let nonCode = 0;
  for (let i = 0; i < snap.nodes.length; i += stride) {
    const size = snap.nodes[i + selfSizeIdx];
    const type = snap.nodes[i + typeFieldIdx];
    if (type === nativeTypeIdx) continue;
    if (type === codeTypeIdx) code += size;
    else nonCode += size;
  }
  return { code, nonCode };
};

/**
 * Helpers passed to {@link DoubleRunBenchmarkOptions.runLifecycle}. During the
 * warmup run these are no-ops (so the warmup output stays quiet); during the
 * measured run they print heap deltas from the infrastructure baseline and
 * track the peak.
 */
export type LifecycleContext = {
  /** Number of chains the work step creates and awaits. */
  jobCount: number;
  /** Wrap a queuert setup step: runs `fn`, logs delta from infra baseline, returns the result. */
  step: <T>(label: string, fn: () => Promise<T>) => Promise<T>;
  /** Wrap the job-processing step: same as `step` but also records the post-step heap delta as the in-flight peak. */
  processStep: <T>(label: string, fn: () => Promise<T>) => Promise<T>;
};

export type DoubleRunBenchmarkOptions<TInfra> = {
  /** Short slug used in heap snapshot filenames (e.g. "notify-redis"). */
  name: string;
  /**
   * Sets up shared infrastructure (containers, driver clients, etc.). Called
   * once, before warmup. Should print its own per-step deltas using
   * {@link measureMemory} + {@link diffMemory}.
   */
  setupInfrastructure: () => Promise<{ infra: TInfra; teardown: () => Promise<void> }>;
  /**
   * Builds queuert adapters, does work, and closes everything. Called TWICE:
   * first as a warmup (helpers no-op), then measured. Locals defined inside
   * this function are guaranteed to go out of scope between runs, so
   * destructured refs from {@link measureMemory} will not pin adapters past
   * close.
   */
  runLifecycle: (infra: TInfra, ctx: LifecycleContext) => Promise<void>;
};

export type MeasurementResult =
  | {
      name: string;
      phase: "memory";
      setupBytes: number;
      peakBytes: number;
      liveJsBytes: number;
      jitCodeBytes: number;
    }
  | {
      name: string;
      phase: "profile";
      cpuMicrosecondsPerJob: Record<string, number>;
      allocatedBytesPerJob: number;
    };

async function runMemory<TInfra>({
  name,
  setupInfrastructure,
  runLifecycle,
}: DoubleRunBenchmarkOptions<TInfra>): Promise<MeasurementResult> {
  // ─── Phase 1: process baseline ───
  console.log("\n── Infrastructure setup (not queuert) ──");
  await forceGC();
  const processBaseline = getMemorySnapshot();
  console.log("\nProcess baseline:");
  console.log("  Heap used:  ", formatBytes(processBaseline.heapUsed));

  // ─── Phase 2: infrastructure setup (caller logs its own deltas) ───
  const { infra, teardown } = await setupInfrastructure();

  // ─── Phase 3: WARMUP run (discarded — warms V8 JIT + lazy module loads) ───
  console.log("\n── WARMUP run (discarded — warms V8 JIT + lazy loads) ──");
  const originalWrite = process.stdout.write.bind(process.stdout);
  process.stdout.write = () => true;
  const warmupCtx: LifecycleContext = {
    jobCount: MEMORY_JOB_COUNT,
    step: async <T>(label: string, fn: () => Promise<T>): Promise<T> => {
      const [before, after, result] = await measureMemory(fn);
      console.log(`\n${label} (warmup):`);
      diffMemory(before, after);
      return result;
    },
    processStep: async <T>(label: string, fn: () => Promise<T>): Promise<T> => {
      const [before, after, result] = await measureMemory(fn);
      console.log(`\n${label} (warmup):`);
      diffMemory(before, after);
      return result;
    },
  };
  try {
    await runLifecycle(infra, warmupCtx);
  } finally {
    process.stdout.write = originalWrite;
  }

  // ─── Phase 4: infrastructure baseline established (post-warmup) ───
  await forceGC();
  const infraBaselineLive = await captureSnapshot(name, "infra-baseline");
  await forceGC();
  const infraBaseline = getMemorySnapshot();
  console.log("\n── Infrastructure ready (post-warmup) — queuert measured from here ──");
  console.log(
    "  Infra heap above process baseline: ",
    formatBytes(infraBaseline.heapUsed - processBaseline.heapUsed),
  );

  // ─── Phase 5: MEASURED run ───
  console.log("\n── MEASURED run ──");
  let peakHeapDelta = 0;
  let setupHeapDelta = 0;
  const measuredCtx: LifecycleContext = {
    jobCount: MEMORY_JOB_COUNT,
    step: async <T>(label: string, fn: () => Promise<T>): Promise<T> => {
      const [, after, result] = await measureMemory(fn);
      console.log(`\n${label} (delta from infra baseline):`);
      diffMemory(infraBaseline, after);
      return result;
    },
    processStep: async <T>(label: string, fn: () => Promise<T>): Promise<T> => {
      await forceGC();
      setupHeapDelta = process.memoryUsage().heapUsed - infraBaseline.heapUsed;
      const [, after, result] = await measureMemory(fn);
      console.log(`\n${label} (delta from infra baseline):`);
      diffMemory(infraBaseline, after);
      const delta = after.heapUsed - infraBaseline.heapUsed;
      if (delta > peakHeapDelta) peakHeapDelta = delta;
      return result;
    },
  };
  await runLifecycle(infra, measuredCtx);

  // ─── Phase 6: measure retention after queuert lifecycle returns ───
  await forceGC();
  const afterQueuertClose = getMemorySnapshot();
  console.log("\n── Queuert closed (lifecycle returned, GC'd) ──");
  console.log("\nDelta from infra baseline:");
  diffMemory(infraBaseline, afterQueuertClose);
  const afterCloseLive = await captureSnapshot(name, "after-queuert-close");

  // ─── Phase 7: tear down infrastructure ───
  await teardown();

  printSummary(name, [
    ["Queuert setup overhead:", setupHeapDelta],
    ["Queuert in-flight (peak):", peakHeapDelta],
    ["After close (heapUsed):", afterQueuertClose.heapUsed - infraBaseline.heapUsed],
    ["After close (live JS objects):", afterCloseLive.nonCode - infraBaselineLive.nonCode],
    ["After close (V8 JIT code):", afterCloseLive.code - infraBaselineLive.code],
  ]);

  return {
    name,
    phase: "memory",
    setupBytes: setupHeapDelta,
    peakBytes: peakHeapDelta,
    liveJsBytes: afterCloseLive.nonCode - infraBaselineLive.nonCode,
    jitCodeBytes: afterCloseLive.code - infraBaselineLive.code,
  };
}

/**
 * Runs one phase of the benchmark, picked by `--phase=memory` (the default) or `--phase=profile`.
 * Each phase runs in its own child process.
 */
export const runDoubleRunBenchmark = async <TInfra>(
  options: DoubleRunBenchmarkOptions<TInfra>,
): Promise<void> => {
  const phase = process.argv.find((arg) => arg.startsWith("--phase="))?.split("=")[1] ?? "memory";
  const result = phase === "profile" ? await runProfile(options) : await runMemory(options);
  const resultFile = process.argv.find((arg) => arg.startsWith("--result-file="))?.split("=")[1];
  if (resultFile !== undefined) {
    fs.appendFileSync(resultFile, `${JSON.stringify(result)}\n`);
  }
};
