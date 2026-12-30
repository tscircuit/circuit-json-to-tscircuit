import "bun-match-svg"
import { convertCircuitJsonToPcbSvg } from "circuit-to-svg"
import { expect, test } from "bun:test"
import type { AnyCircuitElement } from "circuit-json"
import { convertCircuitJsonToTscircuit } from "../lib"
import { runTscircuitCode } from "tscircuit"

const circuitJson: AnyCircuitElement[] = [
  {
    type: "pcb_silkscreen_text",
    pcb_silkscreen_text_id: "reference_label",
    pcb_component_id: "pcb_component_0",
    text: "REF**",
    anchor_position: { x: 0, y: 2 },
    anchor_alignment: "center",
    font: "tscircuit2024",
    font_size: 1,
    layer: "bottom",
  },
  {
    type: "pcb_silkscreen_text",
    pcb_silkscreen_text_id: "literal_label",
    pcb_component_id: "pcb_component_0",
    text: "REF**",
    anchor_position: { x: 0, y: 3 },
    anchor_alignment: "center",
    font: "tscircuit2024",
    font_size: 0.5,
    layer: "top",
  },
  {
    type: "pcb_fabrication_note_text",
    pcb_fabrication_note_text_id: "fabrication_label",
    pcb_component_id: "pcb_component_0",
    text: "Ref: REF** / REF**",
    anchor_position: { x: 0, y: -2 },
    anchor_alignment: "center",
    font: "tscircuit2024",
    font_size: 0.5,
    layer: "top",
  },
  {
    type: "pcb_copper_text",
    pcb_copper_text_id: "copper_label",
    pcb_component_id: "pcb_component_0",
    text: "REF**",
    anchor_position: { x: 0, y: -3 },
    anchor_alignment: "center",
    font: "tscircuit2024",
    font_size: 0.5,
    layer: "top",
  },
]

async function renderInstances() {
  const options = {
    componentName: "ReferenceFields",
    referenceTextBindings: {
      reference_label: ["", ""],
      fabrication_label: ["Ref: ", " / ", ""],
      copper_label: ["", ""],
    },
  }
  const tsx = convertCircuitJsonToTscircuit(circuitJson, options)
  return runTscircuitCode(`${tsx}
    export default () => <board width={18} height={10} routingDisabled>
      <ReferenceFields name="U1" pcbX={-4} />
      <ReferenceFields name="U2" pcbX={4} />
    </board>
  `)
}

test("reference and literal labels on two footprint instances", async () => {
  const output = await renderInstances()
  for (const layer of ["top", "bottom"] as const) {
    await expect(
      convertCircuitJsonToPcbSvg(output, {
        width: 720,
        height: 400,
        layer,
        showFabricationNotes: true,
      }),
    ).toMatchSvgSnapshot(import.meta.path, `reference-labels-${layer}`)
  }
})

test("reference bindings target exact text IDs and render each instance name", async () => {
  const output = await renderInstances()
  const silkscreen = output.filter(
    (text) => text.type === "pcb_silkscreen_text",
  )
  expect(silkscreen.map((text) => text.text).sort()).toEqual([
    "REF**",
    "REF**",
    "U1",
    "U2",
  ])
  expect(silkscreen.filter((text) => text.layer === "bottom")).toMatchObject([
    { text: "U1", anchor_position: { x: -4, y: 2 }, font_size: 1 },
    { text: "U2", anchor_position: { x: 4, y: 2 }, font_size: 1 },
  ])
  expect(
    output
      .filter((text) => text.type === "pcb_fabrication_note_text")
      .map((text) => text.text),
  ).toEqual(["Ref: U1 / U1", "Ref: U2 / U2"])
  expect(
    output
      .filter((text) => text.type === "pcb_copper_text")
      .map((text) => text.text),
  ).toEqual(["U1", "U2"])
})

test("reference composite literals are emitted as JavaScript strings", async () => {
  const prefix = 'Ω " \\ ` ${UNKNOWN} & '
  const tsx = convertCircuitJsonToTscircuit(
    circuitJson.map((element) =>
      element.type === "pcb_silkscreen_text" &&
      element.pcb_silkscreen_text_id === "literal_label"
        ? { ...element, text: prefix }
        : element,
    ),
    {
      componentName: "EscapedReference",
      referenceTextBindings: { fabrication_label: [prefix, " / ", ""] },
    },
  )
  const output = await runTscircuitCode(`${tsx}
    export default () => <board width={10} height={10} routingDisabled>
      <EscapedReference name="U1" />
    </board>
  `)
  expect(
    output
      .filter((text) => text.type === "pcb_fabrication_note_text")
      .map((text) => text.text),
  ).toEqual([`${prefix}U1 / U1`])
  expect(
    output
      .filter((text) => text.type === "pcb_silkscreen_text")
      .map((text) => text.text),
  ).toContain(prefix)
})

test("unbound text retains literal reference-looking values", () => {
  const tsx = convertCircuitJsonToTscircuit(circuitJson, {
    componentName: "LiteralText",
  })
  expect(tsx).not.toContain("props.name")
  expect(tsx).toContain('text="REF**"')
  expect(tsx).toContain('text="Ref: REF** / REF**"')
})

test("only explicitly bound PCB notes use each footprint instance name", async () => {
  const note = {
    type: "pcb_note_text",
    text: "Check REF**",
    font: "tscircuit2024",
    font_size: 0.5,
    anchor_alignment: "center",
    layer: "top",
    color: "#ffffff",
  } as const
  const tsx = convertCircuitJsonToTscircuit(
    [
      { ...note, pcb_note_text_id: "bound", anchor_position: { x: 0, y: 1 } },
      {
        ...note,
        pcb_note_text_id: "literal",
        anchor_position: { x: 0, y: -1 },
      },
    ],
    {
      componentName: "InspectionNotes",
      referenceTextBindings: { bound: ["Check ", ""] },
    },
  )
  const output = await runTscircuitCode(`${tsx}
    export default () => <board width={18} height={8} routingDisabled>
      <InspectionNotes name="U1" pcbX={-4} />
      <InspectionNotes name="U2" pcbX={4} />
    </board>
  `)
  const notes = output.filter((element) => element.type === "pcb_note_text")
  expect(notes).toHaveLength(4)
  expect(notes).toMatchObject([
    { text: "Check U1", anchor_position: { x: -4, y: 1 } },
    { text: "Check REF**", anchor_position: { x: -4, y: -1 } },
    { text: "Check U2", anchor_position: { x: 4, y: 1 } },
    { text: "Check REF**", anchor_position: { x: 4, y: -1 } },
  ])
})
