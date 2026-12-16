import { getCopperPourRecomputeAttributes } from "./get-copper-pour-recompute-attributes"
import { su } from "@tscircuit/soup-util"
import type { AnyCircuitElement } from "circuit-json"
import { getCopperPourOutline } from "./get-copper-pour-outline"
import type { BoardConversionContext } from "./board-conversion-context"

export function generateCopperPoursTsx(
  circuitJson: AnyCircuitElement[],
  context?: BoardConversionContext & {
    preserveUnassignedPours?: boolean
    copperPourMode?: "preserve" | "recompute"
  },
): string[] {
  const clearanceAttributes =
    context?.copperPourMode === "recompute" &&
    circuitJson.some((element) => element.type === "pcb_copper_pour")
      ? getCopperPourRecomputeAttributes(circuitJson)
      : "padMargin={0} traceMargin={0} clearance={0} boardEdgeMargin={0} cutoutMargin={0}"
  const sourceNetNameById = new Map(
    su(circuitJson)
      .source_net.list()
      .map((sourceNet) => [sourceNet.source_net_id, sourceNet.name]),
  )
  const reservedNetNames = new Set(sourceNetNameById.values())
  const usedNetNames = new Set<string>()
  const copperPours = su(circuitJson)
    .pcb_copper_pour.list()
    .flatMap((pour) => {
      const resolvedSourceNetName = pour.source_net_id
        ? (context?.runtimeNetNameBySourceNetId.get(pour.source_net_id) ??
          sourceNetNameById.get(pour.source_net_id))
        : undefined
      const sourceNetName =
        resolvedSourceNetName ??
        (context?.preserveUnassignedPours && !pour.source_net_id
          ? null
          : getUnassignedCopperPourNetName({
              pcbCopperPourId: pour.pcb_copper_pour_id,
              reservedNetNames,
            }))

      const outline = getCopperPourOutline(pour)
      if (!outline || outline.length < 3) return []
      if (sourceNetName !== null) usedNetNames.add(sourceNetName)
      const netSelector =
        sourceNetName === null
          ? null
          : `net[name=${JSON.stringify(sourceNetName)}]`

      return [
        `<copperpour layer={${JSON.stringify(pour.layer)}} connectsTo={${JSON.stringify(netSelector)}} outline={${JSON.stringify(outline)}} ${clearanceAttributes} useThermalReliefs={false} coveredWithSolderMask={${pour.covered_with_solder_mask ?? true}} />`,
      ]
    })
  const contextNetNames = new Set(
    context?.runtimeNetNameBySourceNetId.values() ?? [],
  )
  const nets = [...usedNetNames]
    .filter((sourceNetName) => !contextNetNames.has(sourceNetName))
    .map((sourceNetName) => `<net name={${JSON.stringify(sourceNetName)}} />`)

  return [...nets, ...copperPours]
}

const getUnassignedCopperPourNetName = ({
  pcbCopperPourId,
  reservedNetNames,
}: {
  pcbCopperPourId: string
  reservedNetNames: Set<string>
}): string => {
  const baseName = `__circuit_json_unassigned_${pcbCopperPourId}`
  let name = baseName
  let suffix = 2

  while (reservedNetNames.has(name)) {
    name = `${baseName}_${suffix}`
    suffix += 1
  }

  reservedNetNames.add(name)
  return name
}
