import { expect, test } from "bun:test"
import { convertCircuitJsonToTscircuit } from "lib"
import { runTscircuitCode } from "tscircuit"

test("PCB notes and both dimension types preserve literal text through TSX", async () => {
  const text = 'REF** "A" &amp; <B> \\ path\nSecond line'
  const label = {
    text,
    font: "tscircuit2024" as const,
    font_size: 0.8,
    layer: "top" as const,
    color: "#ffffff",
  }
  const dimension = {
    ...label,
    from: { x: -3, y: 0 },
    to: { x: 3, y: 0 },
    arrow_size: 0.5,
  }
  const tsx = convertCircuitJsonToTscircuit(
    [
      {
        ...label,
        type: "pcb_note_text",
        pcb_note_text_id: "note",
        anchor_position: { x: 0, y: 1 },
        anchor_alignment: "center",
      },
      {
        ...dimension,
        type: "pcb_note_dimension",
        pcb_note_dimension_id: "dimension",
      },
      {
        ...dimension,
        type: "pcb_fabrication_note_dimension",
        pcb_fabrication_note_dimension_id: "fab_dimension",
        pcb_component_id: "pcb_component_0",
      },
    ],
    { componentName: "LiteralLabels" },
  )

  const output = await runTscircuitCode(`${tsx}
    export default () => <board width={20} height={10} routingDisabled>
      <LiteralLabels name="U1" />
    </board>
  `)
  for (const type of [
    "pcb_note_text",
    "pcb_note_dimension",
    "pcb_fabrication_note_dimension",
  ]) {
    expect(output.find((element) => element.type === type)).toMatchObject({
      text,
    })
  }
})
