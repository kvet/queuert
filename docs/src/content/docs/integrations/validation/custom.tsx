import { ExampleCode } from "../../../../components/ExampleCode.tsx";
import { siteHref } from "../../../../docs/href.ts";

export const meta = {
  title: "Custom validation adapter",
  description:
    "Wrap any schema library into a JobTypes registry and check it with the conformance suite.",
};

const Page = () => (
  <>
    <p>
      Validation adapters are thin wrappers around schema libraries that produce a{" "}
      <code>JobTypes</code> registry with <code>defineCustomJobTypes</code>. A library that
      implements Standard Schema needs none, since <code>defineJobTypes</code> takes its schemas
      directly (see{" "}
      <a href={siteHref("/integrations/validation/#standard-schema")}>Standard Schemas</a>). For any
      other library, or for a codec, write one following the same pattern as the{" "}
      <a href={siteHref("/integrations/validation/")}>TypeBox</a> adapter, and validate it with the
      conformance suite.
    </p>

    <h2 id="conformance">Conformance</h2>
    <p>
      <code>createValidationAdapterConformanceCases</code> from <code>queuert/conformance</code>{" "}
      returns the cases, ready to run, that check that:
    </p>
    <ul>
      <li>
        The adapter's eight runtime methods (<code>getTypeNames</code>, <code>validateEntry</code>,{" "}
        <code>encodeInput</code>, <code>decodeInput</code>, <code>encodeOutput</code>,{" "}
        <code>decodeOutput</code>, <code>validateContinueWith</code>, <code>validateBlockers</code>)
        behave correctly.
      </li>
      <li>
        <code>describeJobType</code>, when the adapter implements it, describes every registered job
        type of every fixture, its <code>entry</code> agrees with <code>validateEntry</code>, its
        input and output schemas and the shapes it references by input are object schemas in plain
        JSON (not <code>true</code>) that give the fixtures' fields their types, its references and
        blocker positions, by name or by input shape, match the fixtures, and the continuation names
        it describes pass <code>validateContinueWith</code>. An adapter that describes none of its
        job types passes these cases.
      </li>
      <li>
        Schema validation failures are wrapped in <code>JobTypeValidationError</code> with the right{" "}
        <code>code</code>, <code>typeName</code> and <code>cause</code>.
      </li>
      <li>
        The schema-to-shape inference (<code>{"Static<>"}</code> for TypeBox, <code>z.output</code>{" "}
        for a Zod codec, etc.) threads through to the phantom job type definitions correctly.
      </li>
    </ul>
    <p>
      The last point is enforced at compile time: each builder you pass has a precise return type,
      so an inference bug in your adapter trips a TypeScript error where you pass it, before any
      case runs. The suite drives no test runner: register one test per case. The TypeBox example's
      spec:
    </p>
    <ExampleCode example="validation/typebox" file="src/typebox-adapter.spec.ts" />
    <p>
      The exact phantom shape each builder must produce is encoded in the{" "}
      <a href="https://github.com/kvet/queuert/blob/main/packages/core/src/conformance.validation-adapter/types.ts">
        <code>ValidationAdapterConformanceContext</code>
      </a>{" "}
      type. Every builder is required except <code>blockers.buildPrefixedRest</code>, which an
      adapter whose schema library has no tuple with a rest element (such as TypeBox) leaves out;
      the case that uses it is then skipped. The full API is in the{" "}
      <a href={siteHref("/api/conformance/readme/")}>conformance reference</a>.
    </p>
  </>
);

export default Page;
