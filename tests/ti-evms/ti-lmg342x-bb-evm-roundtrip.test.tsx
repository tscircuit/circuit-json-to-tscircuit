import { expect, test } from "bun:test"
import { createTiEvmRoundtrip } from "../fixtures/create-ti-evm-roundtrip"

test(
  "TI LMG342X-BB-EVM Circuit JSON to tscircuit round trip",
  async () => {
    const result = await createTiEvmRoundtrip({
      componentName: "Lmg342xBbEvm",
      fixtureName: "lmg342x-bb-evm",
    })

    const sourceBottomPours = result.sourceCircuitJson.filter(
      (el) => el.type === "pcb_copper_pour" && el.layer === "bottom",
    )
    const renderedBottomPours = result.renderedCircuitJson.filter(
      (el) => el.type === "pcb_copper_pour" && el.layer === "bottom",
    )
    expect(sourceBottomPours).toHaveLength(21)
    expect(result.generatedTscircuit).toContain(
      '"x":75.55076838,"y":128.68936416',
    )
    // Core doInitialPcbCopperPourCleanup removes the 9 physically isolated bottom-layer
    // dead-copper islands (including pcb_copper_pour_altium_region_1855 on AGND, whose
    // nearest same-net AGND trace is 1.764 mm away), retaining all 12 connected pours.
    expect(renderedBottomPours).toHaveLength(12)

    expect(result.generatedTscircuit).toMatchSnapshot()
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
