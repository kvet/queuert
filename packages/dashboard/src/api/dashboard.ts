import { errorResponse, handleRpc } from "@queuert/rpc/server";
import {
  type BaseJobTypeDefinitions,
  type Client,
  type HealthDefinitions,
  mergeHealthDefinitions,
} from "queuert";
import type {
  ExtraHealthDefinitionsTypeNames,
  ValidatedHealthDefinitionsInput,
} from "queuert/internal";

import { renderHtml } from "./html.ts";
import { serverFns } from "./serverFns.ts";

type Assets = Record<string, { content: string; contentType: string }>;

let cachedAssets: Assets | null | undefined;

const loadAssets = async (): Promise<Assets | null> => {
  if (cachedAssets !== undefined) return cachedAssets;
  try {
    const assetsModule = await import("./assets.generated.ts");
    cachedAssets = assetsModule.assets;
  } catch {
    cachedAssets = null;
  }
  return cachedAssets;
};

/**
 * Create an embeddable dashboard request handler. Returns a `{ fetch }` object compatible with standard `Request`/`Response`.
 *
 * When mounting the dashboard at a sub-path (e.g. behind a reverse proxy or framework router),
 * set `basePath` to the mount prefix so that routing and asset loading work correctly.
 *
 * @example
 * ```ts
 * const dashboard = createDashboard({ client, basePath: '/internal/queuert' });
 * ```
 *
 * @param options - Dashboard configuration.
 * @throws DuplicateJobTypeError if two `healthDefinitions` slices define the same job type.
 * @throws TypeError if two `healthDefinitions` slices set different `healthDefault`s.
 * @experimental
 */
export const createDashboard = <
  TJobTypeDefinitions extends BaseJobTypeDefinitions,
  const THealthDefinitions extends HealthDefinitions | readonly HealthDefinitions[] =
    HealthDefinitions,
>(options: {
  /** The Queuert client the dashboard reads jobs, chains and workers from, over a state adapter of either mode. */
  client: Client<TJobTypeDefinitions, any>;
  /**
   * Health thresholds from `createHealthDefinitions`, one slice or an array of slices. With them,
   * the type, chain and job lists get a Health filter, job types failing counts and chain types
   * overdue counts, and jobs are labelled failing and chains overdue; a type without its own
   * threshold takes the `healthDefault`'s, so with the default `healthDefault` every job type is
   * measured for failing. Slices must cover only the client's job types and must not share job
   * types: both are type errors, and an overlap, or slices setting different `healthDefault`s,
   * throws at runtime.
   *
   * @experimental
   */
  healthDefinitions?: [
    ExtraHealthDefinitionsTypeNames<THealthDefinitions, TJobTypeDefinitions>,
  ] extends [never]
    ? ValidatedHealthDefinitionsInput<THealthDefinitions> & THealthDefinitions
    : `Error: health definitions contain job types unknown to the client: ${ExtraHealthDefinitionsTypeNames<THealthDefinitions, TJobTypeDefinitions> & string}`;
  /** Mount prefix without trailing slash (e.g. `'/internal/queuert'`). Defaults to `''` (root). */
  basePath?: string;
}): { fetch: (request: Request) => Response | Promise<Response> } => {
  const { client } = options;
  const healthDefinitions =
    options.healthDefinitions === undefined
      ? undefined
      : (mergeHealthDefinitions(options.healthDefinitions as never) as HealthDefinitions);
  const basePath = options.basePath?.replace(/\/+$/, "") ?? "";

  const handleRequest = async (request: Request): Promise<Response> => {
    const url = new URL(request.url);
    const { pathname } = url;

    if (basePath && !pathname.startsWith(basePath + "/") && pathname !== basePath) {
      return new Response("Not Found", { status: 404 });
    }
    const localPath = basePath ? pathname.slice(basePath.length) || "/" : pathname;
    if (localPath === "/api" || localPath.startsWith("/api/")) {
      if (localPath !== "/api/rpc") return errorResponse("Not found", 404);
      try {
        return await handleRpc(request, { client, healthDefinitions }, serverFns);
      } catch (err) {
        return errorResponse(err instanceof Error ? err.message : String(err), 500);
      }
    }

    const assets = await loadAssets();
    if (!assets)
      return new Response("Dashboard assets not built. Run `pnpm build` first.", {
        status: 503,
      });

    const assetMatch = localPath.match(/^\/(assets\/.+)$/);
    if (assetMatch) {
      const assetPath = "/" + assetMatch[1];
      const asset = assets[assetPath];
      if (asset) {
        const headers: Record<string, string> = { "Content-Type": asset.contentType };
        if (/\.[a-f0-9]{8,}\.\w+$/.test(assetPath)) {
          headers["Cache-Control"] = "public, max-age=31536000, immutable";
        }
        return new Response(asset.content, { headers });
      }
    }

    const html = assets["/index.html"];
    if (!html) return new Response("Not Found", { status: 404 });
    return new Response(renderHtml(html.content, basePath), {
      headers: { "Content-Type": "text/html" },
    });
  };

  return { fetch: handleRequest };
};
