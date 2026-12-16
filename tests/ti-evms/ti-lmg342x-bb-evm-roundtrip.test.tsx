import { expect, test } from "bun:test"
import { getCopperPourOutline } from "../../lib/get-copper-pour-outline"
import { createTiEvmRoundtrip } from "../fixtures/create-ti-evm-roundtrip"

test(
  "TI LMG342X-BB-EVM Circuit JSON to tscircuit round trip",
  async () => {
    const result = await createTiEvmRoundtrip({
      componentName: "Lmg342xBbEvm",
      fixtureName: "lmg342x-bb-evm",
    })

    expect(result.generatedTscircuit).toMatchSnapshot()
    if (process.env.CI) {
      await Bun.write("lmg342x-actual.svg", result.pcbComparisonSvg)
    }
    // Check every source outline independently of the runtime's pour solver.
    const pours = result.sourceCircuitJson.filter(
      (element) => element.type === "pcb_copper_pour",
    )
    expect(pours).toHaveLength(43)
    for (const pour of pours) {
      const outline = getCopperPourOutline(pour)
      expect(outline).toBeDefined()
      expect(result.generatedTscircuit).toContain(
        `outline={${JSON.stringify(outline)}}`,
      )
    }
    await expect(result.pcbComparisonSvg).toMatchSvgSnapshot(
      import.meta.path,
      "pcb-comparison",
    )
    await expect(result.schematicComparisonSvg).toMatchSvgSnapshot(
      import.meta.path,
      "schematic-comparison",
    )
  },
  { timeout: 120_000 },
)
