import type { AnyCircuitElement } from "circuit-json"
import type {
  BoardConversionContext,
  ImportedPortHint,
  PcbPortId,
  PcbPortSelector,
  RuntimeNetName,
  SourceNetId,
  SourcePortId,
} from "./board-conversion-types"
import { getRuntimeNetNames } from "./get-runtime-net-names"

export type { BoardConversionContext } from "./board-conversion-types"

export const DEFAULT_PCB_CHIP_NAME = "ImportedBoard"

export const createBoardConversionContext = ({
  circuitJson,
  pcbChipName = DEFAULT_PCB_CHIP_NAME,
  preserveTraceNets,
}: {
  circuitJson: AnyCircuitElement[]
  pcbChipName?: string
  preserveTraceNets?: boolean
}): BoardConversionContext => {
  const sourceNetIdsRequiringSelector =
    getSourceNetIdsRequiringSelector(circuitJson)
  const routedNets = new Map<string, SourceNetId>()
  if (preserveTraceNets) {
    for (const element of circuitJson) {
      if (element.type !== "source_trace") continue
      const ids = element.connected_source_net_ids
      if (ids.length === 1) routedNets.set(element.source_trace_id, ids[0]!)
    }
    for (const element of circuitJson) {
      if (element.type !== "pcb_trace" || !element.source_trace_id) continue
      const id = routedNets.get(element.source_trace_id)
      if (id) sourceNetIdsRequiringSelector.add(id)
    }
  }
  const runtimeNetNameBySourceNetId = getRuntimeNetNames(
    circuitJson,
    sourceNetIdsRequiringSelector,
  )
  const netBySourceTraceId = new Map<string, RuntimeNetName>()
  for (const [traceId, netId] of routedNets) {
    const name = runtimeNetNameBySourceNetId.get(netId)
    if (name) netBySourceTraceId.set(traceId, name)
  }
  const portHintByPcbPortId = new Map<PcbPortId, ImportedPortHint>()
  const sourcePortIdByPcbPortId = new Map<PcbPortId, SourcePortId>()

  for (const element of circuitJson) {
    if (element.type !== "pcb_port") continue
    const portHint = `imported_pcb_port_${portHintByPcbPortId.size + 1}`
    portHintByPcbPortId.set(element.pcb_port_id, portHint)
    sourcePortIdByPcbPortId.set(element.pcb_port_id, element.source_port_id)
  }

  const runtimeNetNamesBySourcePortId = getRuntimeNetNamesBySourcePortId({
    circuitJson,
    runtimeNetNameBySourceNetId,
  })
  const pcbPortSelectorsBySourcePortId = new Map<
    SourcePortId,
    PcbPortSelector[]
  >()
  const pcbPortSelectorsByRuntimeNetName = new Map<
    RuntimeNetName,
    PcbPortSelector[]
  >()
  for (const [pcbPortId, sourcePortId] of sourcePortIdByPcbPortId) {
    const portHint = portHintByPcbPortId.get(pcbPortId)
    if (!portHint) continue
    const selector = `.${pcbChipName} > .${portHint}`
    const sourcePortSelectors =
      pcbPortSelectorsBySourcePortId.get(sourcePortId) ?? []
    sourcePortSelectors.push(selector)
    pcbPortSelectorsBySourcePortId.set(sourcePortId, sourcePortSelectors)
    for (const runtimeNetName of runtimeNetNamesBySourcePortId.get(
      sourcePortId,
    ) ?? []) {
      const selectors =
        pcbPortSelectorsByRuntimeNetName.get(runtimeNetName) ?? []
      selectors.push(selector)
      pcbPortSelectorsByRuntimeNetName.set(runtimeNetName, selectors)
    }
  }

  return {
    pcbChipName,
    netBySourceTraceId,
    pcbPortIdsWithSafeOriginalHints: new Set<PcbPortId>(),
    portHintByPcbPortId,
    runtimeNetNameBySourceNetId,
    pcbPortSelectorsBySourcePortId,
    pcbPortSelectorsByRuntimeNetName,
  }
}

const getSourceNetIdsRequiringSelector = (
  circuitJson: AnyCircuitElement[],
): Set<SourceNetId> => {
  const sourcePortIdsWithPcbPorts = new Set<SourcePortId>()
  const result = new Set<SourceNetId>()
  for (const element of circuitJson) {
    if (element.type === "pcb_port") {
      sourcePortIdsWithPcbPorts.add(element.source_port_id)
    } else if (element.type === "pcb_via" && element.source_net_id) {
      result.add(element.source_net_id)
    }
  }
  for (const element of circuitJson) {
    if (
      element.type === "source_trace" &&
      element.connected_source_port_ids.some((sourcePortId) =>
        sourcePortIdsWithPcbPorts.has(sourcePortId),
      )
    ) {
      for (const sourceNetId of element.connected_source_net_ids) {
        result.add(sourceNetId)
      }
    }
  }
  return result
}

const getRuntimeNetNamesBySourcePortId = ({
  circuitJson,
  runtimeNetNameBySourceNetId,
}: {
  circuitJson: AnyCircuitElement[]
  runtimeNetNameBySourceNetId: Map<SourceNetId, RuntimeNetName>
}): Map<SourcePortId, Set<RuntimeNetName>> => {
  const result = new Map<SourcePortId, Set<RuntimeNetName>>()
  for (const element of circuitJson) {
    if (element.type !== "source_trace") continue
    const runtimeNames = element.connected_source_net_ids.flatMap(
      (sourceNetId) => {
        const name = runtimeNetNameBySourceNetId.get(sourceNetId)
        return name ? [name] : []
      },
    )
    for (const sourcePortId of element.connected_source_port_ids) {
      const names = result.get(sourcePortId) ?? new Set<string>()
      for (const runtimeName of runtimeNames) names.add(runtimeName)
      result.set(sourcePortId, names)
    }
  }
  return result
}
