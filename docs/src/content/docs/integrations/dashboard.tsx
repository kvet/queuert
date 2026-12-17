import { ExampleCode } from "../../../components/ExampleCode.tsx";
import { ExampleRows } from "../../../components/ExampleList.tsx";
import { FieldList } from "../../../components/FieldList.tsx";
import { DashboardDemo } from "../../../components/integrations/dashboard/DashboardDemo.tsx";
import { Code } from "../../../components/mdx/Code.tsx";
import { Steps } from "../../../components/mdx/Steps.tsx";
import { siteHref } from "../../../docs/href.ts";

export const meta = {
  title: "Dashboard",
  description: "Embeddable web UI for observing chains, jobs and workers.",
};

const Page = () => (
  <>
    <p>
      <code>@queuert/dashboard</code> provides an embeddable web UI for observing chains, jobs and
      workers. It mounts as a single <code>fetch</code> handler on your existing server — no
      external build steps or runtime dependencies beyond <code>queuert</code>.
    </p>

    <h2>Quick start</h2>
    <Steps>
      <ol>
        <li>
          <p>Install the package:</p>
          <Code lang="bash">{`npm install @queuert/dashboard`}</Code>
        </li>
        <li>
          <p>
            Create the dashboard with your Queuert client and, for the failing and overdue views,{" "}
            <code>healthDefinitions</code> from <code>createHealthDefinitions</code>:
          </p>
          <ExampleCode
            example="observability/dashboard"
            file="src/dashboard.ts"
            region="dashboard"
          />
        </li>
        <li>
          <p>Mount it on your server:</p>
          <ExampleCode example="observability/dashboard" file="src/dashboard.ts" region="server" />
          <p>
            When mounting at a sub-path, set <code>basePath</code>:
          </p>
          <ExampleCode
            example="observability/dashboard"
            file="src/dashboard-mounted.ts"
            region="base-path"
          />
        </li>
      </ol>
    </Steps>
    <p>
      <code>createDashboard</code> accepts a Queuert <code>client</code>, created with{" "}
      <code>createClient</code> over a state adapter of either mode, and returns{" "}
      <code>{"{ fetch }"}</code> — a standard web <code>fetch</code> handler. Pass it to any server
      runtime (Node.js, Bun, Deno, etc.). The handler serves both the dashboard API and the
      pre-built frontend.
    </p>

    <h2>Configuration</h2>
    <FieldList
      title="createDashboard options"
      idPrefix="option"
      items={[
        {
          name: "client",
          chips: [{ label: "required", tone: "strong" }],
          meta: <code>Client</code>,
          description: <>The Queuert client the dashboard reads from, async or synchronous.</>,
        },
        {
          name: "healthDefinitions",
          chips: [{ label: "experimental", tone: "caution" }],
          meta: <code>HealthDefinitions | HealthDefinitions[]</code>,
          description: (
            <>
              The health thresholds of one slice or an array of slices, each from{" "}
              <code>createHealthDefinitions</code> (see{" "}
              <a href={siteHref("/guides/health/")}>Health</a>), which enable the Health filter and
              the failing and overdue labels. A job type without its own threshold takes the{" "}
              <code>healthDefault</code>&apos;s, so with the default <code>healthDefault</code>{" "}
              every job type is measured for failing.
            </>
          ),
        },
        {
          name: "basePath",
          meta: <code>string</code>,
          description: "The sub-path the dashboard is mounted at.",
        },
      ]}
    />

    <h2>What it provides</h2>
    <FieldList
      proseNames
      items={[
        {
          name: "Home page",
          description:
            "Totals across all chain and job types and workers with their health: overdue chains, due jobs and the oldest one's wait, failing jobs, job types with due jobs and no live worker, workers that lost their lease and how busy the live workers are; and a zoomable map of chain types with their health, steps and dependencies.",
        },
        {
          name: "Chain and job types",
          description:
            "Every type with its per-status counts, each job type's due count with the oldest due job's wait and its failing count, and each chain type's overdue count, filterable by status and health, and each job type's live workers with a warning when it has due jobs and no live worker.",
        },
        {
          name: "Chain and job lists",
          description:
            "One type at a time, with status, health and role filters, sorting, and input and output previews on every row, and, for described job types, the chain type's steps with health per step.",
        },
        {
          name: "Chain detail",
          description:
            "The chain's run as a timeline, its jobs in sequence, its priority, the blockers each job waited on, and the jobs in other chains that wait on this chain.",
        },
        {
          name: "Job detail",
          description:
            "Input, output, the last error, attempt info, the chain priority, the continuation link, and a link to its row in the chain's run.",
        },
        {
          name: "Workers",
          description:
            "Every worker with its job types, concurrency and lease, and the jobs running under each.",
        },
        {
          name: "Find by ID or type",
          description:
            "Look up any chain, job or worker by ID, or jump to a chain or job type by name.",
        },
      ]}
    />
    <p>
      Besides read queries, it supports a small set of mutations: running a scheduled job now,
      setting a chain's priority and deleting a chain.
    </p>

    <h2>Authentication</h2>
    <p>
      The dashboard does not include authentication or authorization. To restrict access, add
      middleware before the dashboard handler:
    </p>
    <ExampleCode example="observability/dashboard" file="src/dashboard-mounted.ts" region="auth" />

    <h2>Content Security Policy</h2>
    <p>
      The frontend uses no inline scripts, no <code>eval</code> and no external resources, so a CSP
      without <code>unsafe-eval</code> works. The favicon is a <code>data:</code> URI, so{" "}
      <code>img-src</code> must allow <code>data:</code>.
    </p>

    <h2>UI views</h2>
    <p>
      The top bar shows the dashboard's version next to the logo, which opens the home page, and
      holds the navigation (Chains, Jobs, Workers), <strong>Find by ID or type</strong> (
      <kbd>⌘K</kbd> / <kbd>Ctrl+K</kbd>), an <strong>Auto-refresh</strong> toggle, a refresh button
      (↻), a theme switch (System, Light, Dark) and a link to these docs. Every filter lives in the
      URL, so any view can be bookmarked or shared.
    </p>
    <p>
      While Auto-refresh is on, the dashboard reloads the data on screen every 5 seconds, and skips
      the reloads while its tab is hidden. It is on by default, and the browser keeps the choice
      across visits and open tabs. The refresh button reloads the data on screen at once, without
      reloading the page, and spins until the reload finishes.
    </p>

    <h3>Home page</h3>
    <DashboardDemo view="overview" title="Dashboard home page" />
    <p>
      The home page (<code>/</code>), opened by the logo. The status panel shows a row per kind with
      a bar of the totals of every status across all types: pending, running and completed chains;
      blocked, pending, running and completed jobs; and a Workers row with the number of live and
      expired workers and a bar of the live workers' running jobs over their summed concurrency.
      Next to the totals, chips show what needs attention, and only when it is non-zero: overdue
      chains and the number of chain types with any; due jobs (pending jobs whose scheduled time has
      passed) with the oldest one's wait, failing jobs and the number of job types with any, and the
      number of job types with due jobs and no live worker; and the workers that lost their lease.
      Each chip links to the types or workers it counts.
    </p>
    <p>
      Counts stop at the state adapter's{" "}
      <a href={siteHref("/api/core/type-aliases/stateadapterconfig/")}>
        <code>countCap</code>
      </a>{" "}
      (10,000 by default) per type and status, so a total that includes a capped count is shown as a
      lower bound (<code>≥</code>).
    </p>
    <p>
      Below the status panel, a map draws a tile for each chain type the registry describes (its
      entry types) and each chain type name already stored, grouped into domains by the part of the
      name before the first <code>.</code>, <code>:</code> or <code>/</code> (<code>orders</code> in{" "}
      <code>orders.process</code>), with names that have none under <em>other</em>. Domains are laid
      out in name order, so a domain keeps its place between visits, and a domain with one chain
      type, or too little room for a header, shows its tiles under their full names instead. A
      tile's size grows with the number of job types only its chain reaches, but never drops below a
      size that fits its name and incomplete count: when a domain has no room for all its chain
      types at that size, the lightest ones fold into a <strong>+N types</strong> tile that opens
      the domain. A tile's left edge carries its health: red when one of its job types is failing or
      has due jobs and no live worker, amber when it has overdue chains, and violet when it waits on
      a chain type that is red. Sizes, steps and dependencies come from the registry's runtime
      description (see{" "}
      <a href={siteHref("/how-it-works/job-type-references/#runtime-description")}>
        runtime description
      </a>
      ), which the registry provides; a chain type whose references the registry cannot describe,
      such as one declaring a <code>typed&lt;T&gt;()</code> <code>continueWith</code>, is sized as
      one job type and shows only its own health. Stored chain types the registry does not declare
      are listed under the map as <em>Not in registry</em> chips rather than drawn.
    </p>
    <p>
      Pinch or <kbd>⌘</kbd> / <kbd>Ctrl</kbd>+scroll zooms at the pointer, up to where the smallest
      tile fills the map, dragging pans, and the <strong>+</strong>, <strong>−</strong> and{" "}
      <strong>Fit</strong> buttons zoom from the center. Zooming only magnifies, and details appear
      as tiles grow: the name, with an <strong>open ›</strong> link once the tile is wide enough,
      then its incomplete count and health, then its steps as compact boxes from the top left that
      wrap into rows when one row would not fit, red where a job type is failing or has due jobs and
      no live worker and violet where it has blocked jobs, with ↻ on a step that continues with
      itself. The <strong>Types</strong> checkbox adds each step's input and output types and shows
      the step of a one-step chain type, which is otherwise left out. Long names are cut in the
      middle, keeping both ends.
    </p>
    <p>
      Dependencies are dashed violet arcs from a dot on the edge of the chain type a step waits on
      that faces it, into that step: the facing side of a step in the first or last column, else the
      top of a step in the first row, else its left side, or the waiting tile's edge while its steps
      are hidden. The step waits for a whole chain of that type, whichever step ends it. The hovered
      or keyboard-focused tile draws its arcs and dims the unrelated tiles, and hovering a domain's
      name does the same for all its chain types; with <strong>All dependencies</strong>, every arc
      in view is drawn, and an arc whose other end is off screen ends in a chip that focuses the
      chain type there; when several such arcs meet at one step or leave one tile, they share a chip
      that counts them and focuses the tile, which shows them around it.
    </p>
    <p>
      Clicking a domain's name, or its <strong>+N types</strong> tile, opens the domain: the map
      lays out only its chain types. Clicking a tile, or <kbd>Enter</kbd> on it, focuses its chain
      type: the map lays out only that chain type, sized to its steps, with the chain types it waits
      on to its left and those it unblocks to its right, each with arcs into the step that waits;
      its header shows its counts and health, and each of its steps links to that job type's jobs.
      Clicking one of the chain types around it focuses it in turn, and clicking empty map, the
      breadcrumb or <kbd>Esc</kbd> goes back a level, to the domain or to all chain types;{" "}
      <kbd>Esc</kbd> on the full map resets the view. Double-clicking a tile, its{" "}
      <strong>open ›</strong> link, or <kbd>Enter</kbd> on the focused chain type opens the chain
      type's chains. The filter box and the <strong>All</strong>, <strong>Problems</strong>,
      failing, no live workers and overdue choice lay out only the chain types that match, the title
      counts them, an empty result says so, as <em>Nothing needs attention</em> does under{" "}
      <strong>Problems</strong>, and changing either goes back to all matching chain types. A
      breadcrumb follows the view, a minimap shows it once zoomed, and the zoom, position, open
      domain, focused chain type and <strong>Types</strong> are kept in the URL. On a narrow screen
      the map is a list of chain types grouped by domain, each with an <strong>open ›</strong> link
      to its chains, and a focused chain type lists what it waits on and unblocks around it.
    </p>

    <h3>Chain and job types</h3>
    <DashboardDemo view="chain-types" title="Dashboard chain types" />
    <DashboardDemo view="job-types" title="Dashboard job types" />
    <p>
      <code>/chains/types</code> and <code>/jobs/types</code> open with the home page's row for
      their kind, without its label and with the overall total first, followed by its chips. Below
      it they list the types by name, one row each: the name and a chip for each status with a
      non-zero count, which links to the list filtered by that status. A count with a trailing{" "}
      <code>+</code> (e.g. <code>10,000+</code>) is capped. Next to a job type's name, a chip counts
      the live and expired workers that process the type and links to the worker list filtered by
      it. A type with due jobs and no live worker gets a warning chip instead, and a type with no
      workers and no due jobs gets no chip. The same status filter as the lists (All plus each
      status, with the number of types that have anything in it) narrows the page to the types with
      chains or jobs in that status and shows only that status's chip. A job type with due jobs gets
      a chip with their count and the oldest one's wait, linking to its pending jobs, oldest first.
      Failing counts on job types and overdue counts on chain types get their own chips, linking to
      the list filtered by them, and a Health filter (All, plus Failing on job types or Overdue on
      chain types when the health definitions or their <code>healthDefault</code> measure a type for
      it, and No live workers on job types) narrows the page to the types with any, or to the job
      types with due jobs and no live worker. The filter is left out when it has nothing to offer.
    </p>
    <p>
      The job type list also shows the job types the registry declares that have no rows yet, and
      the chain type list the entry types, with zero counts; a stored name the job types do not
      declare is tagged <em>not in registry</em>.
    </p>

    <h3>Chain list</h3>
    <DashboardDemo view="chains-list" title="Dashboard chain list" />
    <p>
      Lists the chains of one type, newest first by default; the selector next to the title switches
      to another chain type, including the registry's entry types that have no chains yet. A filter
      bar holds the status filter (All, Pending, Running, Completed, each with its count), the
      Health filter (All, plus Overdue where the health definitions define it), and, on the right, a
      role select next to the sort options. Overdue matches overdue chains in any status but
      completed. The role select narrows the list to blocking chains, the ones a job references as a
      blocker, or to non-blocking chains. The sort options depend on the selected status and Health
      filter, with Overdue sorting by due time. Picking a status clears the Health filter, and
      picking a Health option clears the status filter. Each row shows the status, chain ID and
      time, how long it has been overdue for an overdue chain, and one-line input and output
      previews below. More rows load as you scroll.
    </p>
    <p>
      When the registry describes its job types, the list opens with the chain type's{" "}
      <strong>Steps</strong>: one card per job type, left to right from a start dot, with the
      longest route to a completion on the first row, detours below it, a ringed dot after a job
      type that can complete the chain, a <em>repeats</em> arc on one that continues to itself and
      an edge under the cards back to an earlier step that a job type continues to. Each card shows
      its blocked, pending and running jobs as a bar and a count line, and a health line: failing,
      due jobs, no live worker, or waiting on a chain type that needs attention, or, for a job type
      several chain types share, the others it appears in. Its left edge is red, amber or violet to
      match. The chain types a job type waits on sit in a lane above it as dashed violet cards with
      their own health, joined to it by dashed edges labelled with how many it waits for. A blocker
      position that accepts chains by input gets a card for <em>any chain type</em> whose input
      fits, showing the shape it accepts, and a job type with more than four cards shows the first
      three and a <em>+N more</em> card that shows the rest. Hovering or focusing a card lights its
      edges and dims the cards not linked to it; a job type opens its job list and a chain type its
      chain list. Steps wider than the panel scroll sideways, with an arrow button on each edge that
      has more. The panel's corner names the chain types that wait on this one, or says nothing
      does, and <strong>On map ›</strong> opens the chain type on the home page's map. For job types
      the registry does not describe, a note in place of the steps links to the runtime description.
      Hovering or focusing a step shows its input and output schemas in a tooltip as TypeScript-like
      shapes, with <em>none, it continues</em> for a job type that declares no output; in a job
      list, a line below the steps shows them instead, for the hovered step or else the list's own
      job type.
    </p>

    <h3>Chain detail</h3>
    <DashboardDemo view="chain-detail" title="Dashboard chain detail" />
    <p>
      Shows one chain. Its <strong>Run</strong> box draws the chain's jobs over time: one row per
      job, numbered in run order, with a status square, the job type, notes such as the attempt
      count, how long it waited on blockers or when it runs next, and its duration. Clicking a row
      opens the job. Each bar is split into the phases its stored times prove: waiting for its
      schedule, blocked from its start until its last blocker chain completed (a job blocked right
      now waits for its schedule and is then blocked up to now), earlier attempts (their timing is
      not stored), waiting for the schedule an earlier attempt set, and queued and ran, or running,
      pending or scheduled while it is incomplete, and a job completed by no worker shows one{" "}
      <em>completed without a worker</em> phase; a red mark shows where an attempt ended with an
      error. Three or more completed jobs of the same type fold into one row with a tick per job,
      which also takes in the next job when it has the same type and no blockers and notes{" "}
      <em>next poll in …</em> while that job waits for its schedule. Under a job that waited on
      blockers, one row per blocker chain shows its chain type, status and duration, marks the one
      that finished last and connects it to the moment the job was unblocked, and marks one that
      started before the box begins as <em>started before this run</em>; expanding a blocker row
      lists that chain's jobs. A job with more than six blocker chains shows the first five and the
      one that finished last, with the rest a click away, and a blocker chain whose type none of the
      job's declared blocker positions names is shown in red. Long quiet stretches are compressed
      into a labelled break, and a chain that has not completed shows a line at the current time.
      The box covers the first loaded jobs and the current one, with a labelled gap for the jobs in
      between that loads more on request. <code>?job=</code> in the URL loads jobs until that job's
      row is in the box and highlights it.
    </p>
    <p>
      Below it, <strong>Jobs</strong> lists the chain's jobs as a vertical sequence, oldest first.
      Each job shows its status, how many attempts in a row failed, the last error and attempt count
      if it was rescheduled after an error (with a <strong>Run now</strong> button while the next
      attempt is still scheduled), and the blocker chains it waits on (or waited on) with a "done /
      total" count. A job rescheduled with a reason shows that reason. Expand{" "}
      <strong>Details</strong> to see a job's input and, for the tail job, its output. Three or more
      repeated completed jobs of the same type in a row are folded into one item that can be
      expanded.
    </p>
    <p>
      Until the chain completes, its header names the current job and that job's status, and marks
      an overdue chain and a failing current job. The page reads top to bottom: the chain's details
      with a link to its chain type's steps, its <strong>Run</strong>, its input, its output once it
      completes, <strong>Blocked jobs</strong>, and the chain's <strong>Jobs</strong>.{" "}
      <strong>Blocked jobs</strong> lists jobs in other chains that declared this chain as a
      blocker. Those jobs keep that reference even after they finish, and a chain cannot be deleted
      while any job still references it: the delete dialog says so up front and names the job whose
      chain must be deleted first. Long job sequences and blocked-job lists load more as you scroll.
    </p>
    <p>
      A chain shows its priority in its details, and so does each of its jobs. The chain's actions
      menu sets its priority, from -5 to 5, on every job of the chain with{" "}
      <code>client.setChainPriority</code>.
    </p>

    <h3>Job list</h3>
    <DashboardDemo view="jobs-list" title="Dashboard job list" />
    <p>
      Lists the jobs of one type, with a filter bar holding the status filter (All, Blocked,
      Pending, Running and Completed, each with its count), the Health filter (All, plus Failing
      where the health definitions or their <code>healthDefault</code> define it, which sorts by
      creation time) and the sort options. Each row links to the job and to its chain (as "#2 of
      chain-type · chain-id"), links a running job's worker, and shows one-line input and, for a
      tail job, output previews. A warning icon marks an incomplete job whose last attempt failed;
      hover it for the error. A failing job is labelled failing. Timing, attempts and the full error
      live on the job's page. More rows load as you scroll.
    </p>
    <p>
      When the registry describes its job types, the list opens with where the job type sits: the{" "}
      <strong>Steps</strong> of each chain type that uses it, with this job type outlined, or, for a
      job type the registry does not describe, a note linking to the runtime description. Each Steps
      title links to the chain type's chains, and <strong>Chain type ›</strong> and{" "}
      <strong>On map ›</strong> sit in its corner. When more than two chain types use it, the Steps
      show one at a time, with a <strong>Show in chain type</strong> select to switch.
    </p>

    <h3>Job detail</h3>
    <DashboardDemo view="job-detail" title="Dashboard job detail" />
    <p>
      Shows one job, top to bottom: its attempts, with how many failed in a row and whether it is
      failing, and timing, the reason its handler or a client gave when it last rescheduled it, the
      current attempt's worker, linked to its page, with its start time and its deadline while it
      runs, or the worker that completed it, the error of its last attempt if that attempt failed,
      input and its output, each with its job type's schema above it as a TypeScript-like shape when
      the registry describes it, the job it continued to, and the blocker chains it waited on. A
      pending job scheduled in the future gets a <strong>Run now</strong> button that makes it due
      immediately; a failure is reported under the button. <strong>Open full run</strong> opens the
      chain's <strong>Run</strong> with this job's row highlighted.
    </p>

    <h3>Worker list</h3>
    <DashboardDemo view="workers-list" title="Dashboard worker list" />
    <p>
      <code>/workers</code> opens with the home page's Workers row, without its label: how busy the
      live workers are, the live and expired counts and a chip when a worker lost its lease. Below
      it, it lists every worker, newest first, including a worker whose lease is gone and that was
      not reclaimed yet. A job type select narrows the list to the workers that process that type.
      Each row shows the worker's ID, how many jobs it runs out of its concurrency, when it started,
      and its first three job types by name with the number of the others, with a warning icon once
      its lease is lost. More rows load as you scroll.
    </p>

    <h3>Worker detail</h3>
    <DashboardDemo view="worker-detail" title="Dashboard worker detail" />
    <p>
      Shows one worker: its ID, its running job count out of its concurrency, lease end, start time
      and number of job types. A worker that lost its lease gets a notice.{" "}
      <strong>Running jobs</strong> follows, listing the jobs running under the worker and loading
      more as you scroll. <strong>Job types</strong> comes last, one chip per type in name order,
      each linking to that type's running jobs: the first 24 show with a button for the rest, and a
      worker with more than 12 gets a filter that narrows them by name. A worker is removed when it
      stops or when its lease is reclaimed and no history is kept, so a worker with no row shows as
      not found, still listing the jobs left running under it until a reclaim takes them.
    </p>

    <h3>Find by ID or type</h3>
    <p>
      Press <kbd>⌘K</kbd> (<kbd>Ctrl+K</kbd>) or click the find box (a search icon on narrow
      screens) and type part of a type name or paste one or more IDs. While the text could be a type
      name, the dialog lists up to five matching chain types and five matching job types. Matching
      works like <a href="https://github.com/junegunn/fzf">fzf</a>: a name matches when it contains
      the text's letters in order (<code>ordval</code> finds <code>order:validate</code>), words
      separated by spaces must all match in any order, and text with an uppercase letter is
      case-sensitive; the best matches come first. Press <kbd>↓</kbd> to move into them and{" "}
      <kbd>Enter</kbd> to open that type's chain or job list; <kbd>Enter</kbd> in the box also opens
      the top type when no chain, job or worker has that ID.
    </p>
    <DashboardDemo view="find" title="Dashboard find results" />
    <p>
      To look up by ID, paste one or more IDs, separated by commas, spaces or new lines (up to 100).
      A single ID opens the chain, job or worker directly; a chain and its head job share an ID, and
      when several items match you choose which to open. Several IDs open <code>/find</code>, which
      lists the matching chains, jobs and workers and the IDs that were not found.
    </p>

    <h2>Examples</h2>
    <ExampleRows title="Examples" names={["observability/dashboard"]} />
  </>
);

export default Page;
