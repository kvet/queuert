import { Tooltip } from "@kobalte/core/tooltip";
import { CloseIcon } from "@queuert/ui/components";
import type { JSX } from "@solidjs/web";
import { Errored, Loading, Repeat, Show, createEffect, createSignal, onSettled } from "solid-js";

import { errorMessage, isNotFound } from "../api.ts";
import { appHref } from "../base.ts";
import { queryClient } from "../state/queries.ts";

export const buttonClass = {
  primary:
    "inline-flex items-center justify-center gap-1.5 rounded-xs bg-accent px-3 py-1.5 text-sm font-medium text-white hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50 dark:text-zinc-950",
  secondary:
    "inline-flex items-center justify-center gap-1.5 rounded-xs border border-border-strong bg-surface px-3 py-1.5 text-sm font-medium text-fg hover:bg-surface-2 disabled:cursor-not-allowed disabled:opacity-50",
  ghost:
    "inline-flex items-center justify-center gap-1.5 rounded-xs px-2 py-1 text-sm text-fg-muted hover:bg-surface-2 hover:text-fg disabled:cursor-not-allowed disabled:opacity-50",
  toggle:
    "inline-flex shrink-0 items-center gap-1 rounded-xs border border-border-strong px-1.5 py-0.5 text-xs text-fg-muted hover:bg-surface-2 hover:text-fg aria-expanded:bg-surface-2 aria-expanded:text-fg aria-pressed:bg-surface-2 aria-pressed:text-fg",
  danger:
    "inline-flex items-center justify-center gap-1.5 rounded-xs bg-red-600 px-3 py-1.5 text-sm font-medium text-white hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50",
} as const;

export const linkClass = "text-accent-fg hover:underline";

export const EmptyState = (props: { title: string; children?: JSX.Element }) => {
  return (
    <div class="rounded-xs border border-dashed border-border-strong px-6 py-10 text-center">
      <p class="text-sm font-medium">{props.title}</p>
      <Show when={props.children}>
        <div class="mt-3 flex flex-wrap items-center justify-center gap-2 text-sm text-fg-muted">
          {props.children}
        </div>
      </Show>
    </div>
  );
};

export const ErrorState = (props: { thing: string; error: unknown; onRetry: () => void }) => {
  return (
    <div
      class="flex flex-wrap items-center gap-3 rounded-xs border border-error-border bg-error-bg px-4 py-3 text-sm text-error-fg"
      role="alert"
    >
      <span class="min-w-0 flex-1 wrap-break-word">
        Couldn't load {props.thing}: {errorMessage(props.error)}
      </span>
      <button
        type="button"
        class={buttonClass.secondary}
        onClick={() => {
          props.onRetry();
        }}
      >
        Retry
      </button>
    </div>
  );
};

export const NotFoundState = (props: {
  kind: "Chain" | "Job" | "Worker";
  href: string;
  children?: JSX.Element;
}) => {
  return (
    <EmptyState title={`${props.kind} not found`}>
      <Show when={props.children}>
        <p class="w-full">{props.children}</p>
      </Show>
      <a href={appHref(props.href)} class={linkClass}>
        Go to the {props.kind.toLowerCase()} list
      </a>
    </EmptyState>
  );
};

export const Fact = (props: {
  label: string;
  hint?: string;
  wide?: boolean;
  children: JSX.Element;
}) => (
  <div class={["min-w-0", { "col-span-2": props.wide === true }]}>
    <dt class="text-xs text-fg-muted">
      {props.label}
      <Show when={props.hint}>
        {(hint) => (
          <Tooltip openDelay={300} placement="top">
            <Tooltip.Trigger
              class="ml-1 cursor-help rounded-xs text-fg-subtle hover:text-fg"
              aria-label={`About ${props.label}`}
            >
              ⓘ
            </Tooltip.Trigger>
            <Tooltip.Portal>
              <Tooltip.Content class="z-40 max-w-64 rounded-xs border border-border bg-surface px-2 py-1 text-xs text-fg shadow-lg">
                {hint()}
              </Tooltip.Content>
            </Tooltip.Portal>
          </Tooltip>
        )}
      </Show>
    </dt>
    <dd class="mt-0.5 text-sm wrap-break-word">{props.children}</dd>
  </div>
);

export const TruncatedText = (props: { text: string; class?: string }) => {
  let element!: HTMLSpanElement;
  const [truncated, setTruncated] = createSignal(false);
  const [open, setOpen] = createSignal(false);
  onSettled(() => {
    const observer = new ResizeObserver(() => {
      setTruncated(element.scrollWidth > element.clientWidth);
    });
    observer.observe(element);
    return () => {
      observer.disconnect();
    };
  });
  return (
    <Tooltip openDelay={300} placement="top" open={open() && truncated()} onOpenChange={setOpen}>
      <Tooltip.Trigger
        as="span"
        ref={(node: HTMLSpanElement) => {
          element = node;
        }}
        tabindex={truncated() ? "0" : undefined}
        class={["inline-block max-w-full truncate align-bottom", props.class]}
      >
        {props.text}
      </Tooltip.Trigger>
      <Tooltip.Portal>
        <Tooltip.Content class="z-40 max-w-md rounded-xs border border-border bg-surface px-2 py-1 font-mono text-xs wrap-break-word text-fg shadow-lg">
          {props.text}
        </Tooltip.Content>
      </Tooltip.Portal>
    </Tooltip>
  );
};

export const SkeletonRows = (props: { count?: number; class?: string }) => {
  return (
    <div class="divide-y divide-border" aria-busy="true" aria-label="Loading">
      <Repeat count={props.count ?? 6}>
        {() => (
          <div class={["flex flex-col gap-2 px-4 py-3", props.class]}>
            <div class="h-4 w-2/3 animate-pulse rounded-xs bg-surface-2" />
            <div class="h-3 w-1/2 animate-pulse rounded-xs bg-surface-2" />
          </div>
        )}
      </Repeat>
    </div>
  );
};

export const SkeletonCard = (props: { count?: number }) => (
  <div class="rounded-xs border border-border">
    <SkeletonRows count={props.count} />
  </div>
);

export const LiveRegion = (props: { text: string }) => {
  return (
    <div class="sr-only" aria-live="polite">
      {props.text}
    </div>
  );
};

export const Dialog = (props: {
  open: boolean;
  onClose: () => void;
  title: string;
  busy?: boolean;
  children: JSX.Element;
  class?: string;
}) => {
  let dialog!: HTMLDialogElement;
  let pressedBackdrop = false;

  createEffect(
    () => props.open,
    (open) => {
      if (open && !dialog.open) dialog.showModal();
      else if (!open && dialog.open) dialog.close();
    },
  );

  return (
    <dialog
      ref={(element) => {
        dialog = element;
      }}
      class={[
        "m-auto w-[min(560px,calc(100vw-32px))] rounded-xs border border-border bg-surface p-0 text-fg shadow-2xl",
        props.class,
      ]}
      aria-label={props.title}
      onClose={() => {
        props.onClose();
      }}
      onCancel={(event) => {
        if (props.busy) event.preventDefault();
      }}
      onPointerDown={(event) => {
        pressedBackdrop = event.target === dialog;
      }}
      onClick={(event) => {
        if (event.target === dialog && pressedBackdrop && !props.busy) dialog.close();
      }}
    >
      <div class="flex items-center justify-between gap-3 border-b border-border px-4 py-3">
        <h2 class="text-sm font-semibold">{props.title}</h2>
        <button
          type="button"
          class={buttonClass.ghost}
          aria-label="Close"
          disabled={props.busy}
          onClick={() => {
            dialog.close();
          }}
        >
          <CloseIcon />
        </button>
      </div>
      <div class="p-4">{props.children}</div>
    </dialog>
  );
};

export const QueryBoundary = (props: {
  thing: string;
  fallback: JSX.Element;
  notFound?: JSX.Element;
  children: JSX.Element;
}) => (
  <Errored
    fallback={(error, reset) => (
      <Show
        when={props.notFound !== undefined && isNotFound(error())}
        fallback={
          <ErrorState
            thing={props.thing}
            error={error()}
            onRetry={() => {
              void queryClient
                .refetchQueries({
                  type: "active",
                  predicate: (query) => query.state.status === "error",
                })
                .then(reset);
            }}
          />
        }
      >
        {props.notFound}
      </Show>
    )}
  >
    <Loading fallback={props.fallback}>{props.children}</Loading>
  </Errored>
);
