import { su } from "@tscircuit/soup-util"
import type { FootprintElementConverter } from "./converter-types"

export const convertPcbTraces: FootprintElementConverter = (
  circuitJson,
  context,
) =>
  su(circuitJson)
    .pcb_trace.list()
    .map((trace) => {
      const name =
        trace.source_trace_id &&
        context?.netBySourceTraceId?.get(trace.source_trace_id)
      if (!name) return `<pcbtrace route={${JSON.stringify(trace.route)}} />`
      // The target board allocates fresh port IDs when its components render.
      const route = trace.route.map((point) => {
        if (point.route_type !== "wire") return point
        const { start_pcb_port_id, end_pcb_port_id, ...wire } = point
        return wire
      })
      return `<pcbtrace connectsTo={${JSON.stringify(`net.${name}`)}} route={${JSON.stringify(route)}} />`
    })
