import type { AnyCircuitElement } from "circuit-json"
import type { BoardConversionContext } from "../board-conversion-context"

/** PCB text IDs mapped to literal segments separated by the instance name. */
export type ReferenceTextBindings = Readonly<Record<string, readonly string[]>>

export type FootprintElementConverter = (
  circuitJson: AnyCircuitElement[],
  context?: BoardConversionContext,
  referenceTextBindings?: ReferenceTextBindings,
) => string[]
