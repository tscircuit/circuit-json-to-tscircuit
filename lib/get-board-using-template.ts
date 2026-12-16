import type { AnyCircuitElement } from "circuit-json"
import { convertBoardCircuitJson } from "./board-converter/convert-board-circuit-json"

export interface BoardTemplateParams {
  circuitJson: AnyCircuitElement[]
  componentName?: string
  /** Emit net selectors for runtimes supporting pcbtrace connectsTo. */
  preserveTraceNets?: boolean
  /** Emit connectsTo={null} when supported by the target runtime. */
  preserveUnassignedPours?: boolean
  /** Preserve imported artwork by default; recompute uses explicit board clearances. */
  copperPourMode?: "preserve" | "recompute"
}

export const getBoardUsingTemplate = ({
  circuitJson,
  componentName,
  preserveUnassignedPours,
  copperPourMode,
  preserveTraceNets,
}: BoardTemplateParams) =>
  convertBoardCircuitJson({
    circuitJson,
    componentName,
    preserveUnassignedPours,
    copperPourMode,
    preserveTraceNets,
  })
