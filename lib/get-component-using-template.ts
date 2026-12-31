import type { AnyCircuitElement } from "circuit-json"
import { generateFootprintTsx } from "./generate-footprint-tsx"
import type { ReferenceTextBindings } from "./generate-footprint-tsx/converter-types"
import { generateSymbolTsx } from "./generate-symbol-tsx"
import { getPinAttributes } from "./get-pin-attributes"

export interface ComponentTemplateParams {
  pinLabels?: Record<string, string[]> | Record<string, string> // ChipProps["pinLabels"]
  componentName: string
  objUrl?: string
  circuitJson: AnyCircuitElement[]
  supplierPartNumbers?: Record<string, string[]>
  manufacturerPartNumber?: string
  referenceTextBindings?: ReferenceTextBindings
}

export const getComponentUsingTemplate = ({
  pinLabels,
  componentName,
  objUrl,
  circuitJson,
  supplierPartNumbers,
  manufacturerPartNumber,
  referenceTextBindings,
}: ComponentTemplateParams) => {
  const footprintTsx = generateFootprintTsx(
    circuitJson,
    undefined,
    referenceTextBindings,
  )
  const symbolTsx = generateSymbolTsx(circuitJson)
  const pinAttributes = getPinAttributes(circuitJson)
  const pinLabelsBinding =
    componentName === "pinLabels" ? "componentPinLabels" : "pinLabels"
  const aliasesChipProps = componentName === "ChipProps"
  const chipPropsBinding = aliasesChipProps ? "GeneratedChipProps" : "ChipProps"
  return `
import { type ChipProps${aliasesChipProps ? ` as ${chipPropsBinding}` : ""} } from "tscircuit"
${pinLabels ? `const ${pinLabelsBinding} = ${JSON.stringify(pinLabels, null, "  ")} as const\n` : ""}export const ${componentName} = (props: ${chipPropsBinding}${pinLabels ? `<typeof ${pinLabelsBinding}>` : ""}) => (
  <chip
    ${footprintTsx ? `footprint={${footprintTsx}}` : ""}
    ${symbolTsx ? `symbol={${symbolTsx}}` : ""}
    ${pinLabels ? `pinLabels={${pinLabelsBinding}}` : ""}
    ${pinAttributes ? `pinAttributes={${JSON.stringify(pinAttributes, null, "  ")}}` : ""}
    ${objUrl ? `cadModel={{\n        objUrl: \"${objUrl}\",\n        rotationOffset: { x: 0, y: 0, z: 0 },\n        positionOffset: { x: 0, y: 0, z: 0 },\n      }}` : ""}
    ${supplierPartNumbers ? `supplierPartNumbers={${JSON.stringify(supplierPartNumbers, null, "  ")}}` : ""}
    ${manufacturerPartNumber ? `manufacturerPartNumber=\"${manufacturerPartNumber}\"` : ""}
    {...props}
  />
)
`
    .replace(/\n\s*\n/g, "\n")
    .trim()
}
