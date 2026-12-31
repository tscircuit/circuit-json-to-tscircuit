import { expect, test } from "bun:test"
import { resolve } from "node:path"
import { convertCircuitJsonToTscircuit } from "lib"
import ts from "typescript"

const transpiler = new Bun.Transpiler({ loader: "tsx" })

test("preserves the exported component name when it matches the pin labels binding", () => {
  const tsx = convertCircuitJsonToTscircuit([], {
    componentName: "pinLabels",
    pinLabels: { pin1: "IN" },
  })

  expect(transpiler.transformSync(tsx)).toContain("export const pinLabels")
  expect(tsx).toMatchInlineSnapshot(`
    "import { type ChipProps } from "tscircuit"
    const componentPinLabels = {
      "pin1": "IN"
    } as const
    export const pinLabels = (props: ChipProps<typeof componentPinLabels>) => (
      <chip
        pinLabels={componentPinLabels}
        {...props}
      />
    )"
  `)
})

test("supports the same export name without a pin labels binding", () => {
  const tsx = convertCircuitJsonToTscircuit([], { componentName: "pinLabels" })

  expect(transpiler.transformSync(tsx)).toContain("export const pinLabels")
  expect(tsx).not.toContain("pinLabels={")
})

test("typechecks a generated component named ChipProps", () => {
  const tsx = convertCircuitJsonToTscircuit([], {
    componentName: "ChipProps",
    pinLabels: { pin1: "IN" },
  })
  const fileName = resolve("generated-chip-props.tsx")
  const options: ts.CompilerOptions = {
    target: ts.ScriptTarget.ESNext,
    module: ts.ModuleKind.ESNext,
    moduleResolution: ts.ModuleResolutionKind.Bundler,
    jsx: ts.JsxEmit.ReactJSX,
    strict: true,
    skipLibCheck: true,
    noEmit: true,
  }
  const source = ts.createSourceFile(fileName, tsx, ts.ScriptTarget.ESNext)
  const host = ts.createCompilerHost(options)
  const getSourceFile = host.getSourceFile
  host.getSourceFile = (name, ...args) =>
    name === fileName ? source : getSourceFile(name, ...args)
  const program = ts.createProgram([fileName], options, host)

  expect(
    program.getSemanticDiagnostics(source).map((item) => item.code),
  ).toEqual([])
  expect(tsx).toMatchInlineSnapshot(`
    "import { type ChipProps as GeneratedChipProps } from "tscircuit"
    const pinLabels = {
      "pin1": "IN"
    } as const
    export const ChipProps = (props: GeneratedChipProps<typeof pinLabels>) => (
      <chip
        pinLabels={pinLabels}
        {...props}
      />
    )"
  `)
})
