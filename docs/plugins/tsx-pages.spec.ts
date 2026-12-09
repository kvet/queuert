import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

import { dedent, extractRegion, readPageMeta, transformPage } from "./tsx-pages.ts";

const file = "/content/guides/a.tsx";

const page = (body: string) =>
  `export const meta = { title: "A" };\n\nconst Page = () => (\n  <>\n${body}\n  </>\n);\n\nexport default Page;\n`;

describe("transformPage", () => {
  it("gives h2-h4 slugged ids and anchors, and exports the h2/h3 outline", async () => {
    const { code, headings } = await transformPage(
      page(
        [
          "    <h2>First step</h2>",
          "    <h3>",
          "      Inner <code>detail</code>",
          "    </h3>",
          "    <h4>Too deep</h4>",
          "    <h2>First step</h2>",
        ].join("\n"),
      ),
      file,
    );

    expect(headings).toEqual([
      { depth: 2, text: "First step", id: "first-step" },
      { depth: 3, text: "Inner detail", id: "inner-detail" },
      { depth: 2, text: "First step", id: "first-step-1" },
    ]);
    expect(code).toContain(
      '<h2 id={"first-step"}>First step<a class="heading-anchor" href={"#first-step"}',
    );
    expect(code).toContain('<h4 id={"too-deep"}>');
    expect(code).toContain('<h2 id={"first-step-1"}>');
    expect(code).toContain(`export const headings = ${JSON.stringify(headings)};`);
  });

  it("keeps an explicit heading id and reads text from string expressions", async () => {
    const { code, headings } = await transformPage(
      page('    <h2 id="custom">Options {"{ id }"} &amp; more</h2>'),
      file,
    );

    expect(headings).toEqual([{ depth: 2, text: "Options { id } & more", id: "custom" }]);
    expect(code).toContain('<h2 id="custom">');
    expect(code).toContain('href={"#custom"}');
  });

  it("replaces Code children with the dedented source and highlighted html", async () => {
    const { code } = await transformPage(
      page(
        [
          '    <Code lang="ts" title="client.ts">{`',
          "      const client = createClient();",
          "",
          "      if (ready) {",
          "        start(\\`\\${name}\\`);",
          "      }",
          "    `}</Code>",
        ].join("\n"),
      ),
      file,
    );

    const source = "const client = createClient();\n\nif (ready) {\n  start(`${name}`);\n}";
    expect(code).toContain(
      `<Code lang={"ts"} title={"client.ts"} code={${JSON.stringify(source)}} html={`,
    );
    expect(code).toContain("--shiki-token-keyword");
    expect(code).not.toContain("{`");
  });

  it("rejects a Code block whose source is not static", async () => {
    await expect(transformPage(page('    <Code lang="ts">{source}</Code>'), file)).rejects.toThrow(
      "<Code> needs a static lang and a single string child",
    );
  });
});

describe("dedent", () => {
  it("drops the opening newline, trailing indentation and the common indent", () => {
    expect(dedent("\n    a\n\n      b\n  ")).toBe("a\n\n  b");
  });
});

describe("readPageMeta", () => {
  it("reads string fields of the exported meta object", () => {
    expect(
      readPageMeta(
        'export const meta = { title: "Guide", description: "About it.", layout: "wide" };',
        file,
      ),
    ).toEqual({ title: "Guide", description: "About it.", layout: "wide" });
    expect(readPageMeta('export const meta = { title: "Guide" };', file)).toEqual({
      title: "Guide",
      description: null,
      layout: "default",
    });
  });

  it("fails when meta is missing or not static", () => {
    expect(() => readPageMeta("export const other = 1;", file)).toThrow("export const meta");
    expect(() => readPageMeta("export const meta = { title: name };", file)).toThrow(
      "meta.title must be a string literal",
    );
  });
});

describe("extractRegion", () => {
  const source = [
    "import { a } from 'a';",
    "",
    "// #region setup",
    "  const pool = createPool();",
    "  // #region inner",
    "  const adapter = createAdapter(pool);",
    "  // #endregion",
    "// #endregion",
    "run();",
  ].join("\n");

  it("returns the named region dedented, without nested markers", () => {
    expect(extractRegion(source, "setup", "x")).toBe(
      "const pool = createPool();\nconst adapter = createAdapter(pool);",
    );
    expect(extractRegion(source, "inner", "x")).toBe("const adapter = createAdapter(pool);");
  });

  it("returns the whole file without marker lines when no region is given", () => {
    expect(extractRegion(source, undefined, "x")).not.toContain("#region");
    expect(extractRegion(source, undefined, "x")).toContain("run();");
  });

  it("drops #hide blocks", () => {
    const hidden = ["a();", "// #hide", "b();", "// #endhide", "c();"].join("\n");
    expect(extractRegion(hidden, undefined, "x")).toBe("a();\nc();");
    expect(() => extractRegion("// #hide\na();", undefined, "x")).toThrow('no "// #endhide"');
  });

  it("throws for a missing region", () => {
    expect(() => extractRegion(source, "nope", "x")).toThrow('no "// #region nope"');
  });
});

describe("ExampleCode", () => {
  const examplesDirectory = mkdtempSync(join(tmpdir(), "examples-"));
  mkdirSync(join(examplesDirectory, "state-demo/src"), { recursive: true });
  writeFileSync(
    join(examplesDirectory, "state-demo/src/index.ts"),
    "// #region usage\nconst x = 1;\n// #endregion\n",
  );

  it("inlines the example file's code and highlighted html at build time", async () => {
    const { code, dependencies } = await transformPage(
      page('    <ExampleCode example="state-demo" file="src/index.ts" region="usage" />'),
      file,
      { examplesDirectory },
    );
    expect(code).toContain('lang={"ts"} example={"state-demo"} file={"src/index.ts"}');
    expect(code).toContain('code={"const x = 1;"}');
    expect(code).toContain("html={");
    expect(dependencies).toEqual([join(examplesDirectory, "state-demo/src/index.ts")]);
  });

  it("reads library source with package=", async () => {
    const packagesDirectory = mkdtempSync(join(tmpdir(), "packages-"));
    mkdirSync(join(packagesDirectory, "postgres/src"), { recursive: true });
    writeFileSync(
      join(packagesDirectory, "postgres/src/schema.ts"),
      "// #region sql\nconst script = 1;\n// #endregion\n",
    );
    const { code } = await transformPage(
      page('    <ExampleCode package="postgres" file="src/schema.ts" region="sql" />'),
      file,
      { examplesDirectory, packagesDirectory },
    );
    expect(code).toContain('package={"postgres"} file={"src/schema.ts"}');
    expect(code).toContain('code={"const script = 1;"}');
  });

  it('collapses multi-line named imports with fold="imports"', async () => {
    writeFileSync(
      join(examplesDirectory, "state-demo/src/imports.ts"),
      'import {\n  a,\n  b,\n} from "queuert";\n\nconst x = a + b;\n',
    );
    const { code } = await transformPage(
      page('    <ExampleCode example="state-demo" file="src/imports.ts" fold="imports" />'),
      file,
      { examplesDirectory },
    );
    expect(code).toContain('code={"import {…} from \\"queuert\\";\\n\\nconst x = a + b;"}');
  });

  it("rejects an unknown fold", async () => {
    await expect(
      transformPage(
        page('    <ExampleCode example="state-demo" file="src/index.ts" fold="types" />'),
        file,
        { examplesDirectory },
      ),
    ).rejects.toThrow('fold="types"');
  });

  it("reads an example nested in a stack directory", async () => {
    mkdirSync(join(examplesDirectory, "postgresql/state-demo/src"), { recursive: true });
    writeFileSync(
      join(examplesDirectory, "postgresql/state-demo/src/index.ts"),
      "// #region usage\nconst nested = 1;\n// #endregion\n",
    );
    const { code } = await transformPage(
      page(
        '    <ExampleCode example="postgresql/state-demo" file="src/index.ts" region="usage" />',
      ),
      file,
      { examplesDirectory },
    );
    expect(code).toContain('code={"const nested = 1;"}');
  });

  it("fills only ExampleCode on a route outside the content directory", async () => {
    const { code } = await transformPage(
      page(
        [
          "    <h2>{props.title}</h2>",
          '    <ExampleCode example="state-demo" file="src/index.ts" region="usage" />',
        ].join("\n"),
      ),
      "/routes/index.tsx",
      { examplesDirectory, exampleCodeOnly: true },
    );
    expect(code).toContain("    <h2>{props.title}</h2>\n");
    expect(code).toContain('code={"const x = 1;"}');
    expect(code).not.toContain("export const headings");
  });

  it("rejects paths outside the examples directory", async () => {
    await expect(
      transformPage(page('    <ExampleCode example=".." file="secret.ts" />'), file, {
        examplesDirectory,
      }),
    ).rejects.toThrow("escapes examples/");
    await expect(
      transformPage(page('    <ExampleCode example="postgresql/.." file="secret.ts" />'), file, {
        examplesDirectory,
      }),
    ).rejects.toThrow("escapes examples/");
  });
});
