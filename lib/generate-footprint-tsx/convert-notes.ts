import { su } from "@tscircuit/soup-util"
import type { FootprintElementConverter } from "./converter-types"
import { formatTextAttr } from "./footprint-tsx-attribute-formatters/format-text-attr"
import { convertPcbNoteDimension } from "./convert-pcb-note-dimension"

export const convertNotes: FootprintElementConverter = (circuitJson) => {
  const noteTexts = su(circuitJson).pcb_note_text.list()
  const noteRects = su(circuitJson).pcb_note_rect.list()
  const notePaths = su(circuitJson).pcb_note_path.list()
  const noteLines = su(circuitJson).pcb_note_line.list()
  const noteDimensions = su(circuitJson).pcb_note_dimension.list()
  const elementStrings: string[] = []

  for (const noteText of noteTexts) {
    const anchorPosition = noteText.anchor_position ?? { x: 0, y: 0 }
    const colorAttr = noteText.color ? ` color="${noteText.color}"` : ""
    const layerAttr = noteText.layer === "bottom" ? ` layer="bottom"` : ""

    elementStrings.push(
      `<pcbnotetext pcbX={${anchorPosition.x}} pcbY={${anchorPosition.y}} anchorAlignment="${noteText.anchor_alignment ?? "center"}" font="${noteText.font ?? "tscircuit2024"}" fontSize={${noteText.font_size ?? 0}} ${formatTextAttr(noteText.text)}${colorAttr}${layerAttr} />`,
    )
  }

  for (const noteRect of noteRects) {
    const center = noteRect.center ?? { x: 0, y: 0 }
    const attrs = [
      `pcbX={${center.x}}`,
      `pcbY={${center.y}}`,
      `width={${noteRect.width ?? 0}}`,
      `height={${noteRect.height ?? 0}}`,
      `strokeWidth={${noteRect.stroke_width ?? 0}}`,
    ]

    if (noteRect.is_filled !== undefined) {
      attrs.push(`isFilled={${noteRect.is_filled}}`)
    }
    if (noteRect.has_stroke !== undefined) {
      attrs.push(`hasStroke={${noteRect.has_stroke}}`)
    }
    if (noteRect.is_stroke_dashed !== undefined) {
      attrs.push(`isStrokeDashed={${noteRect.is_stroke_dashed}}`)
    }
    if (noteRect.color !== undefined) {
      attrs.push(`color="${noteRect.color}"`)
    }
    if (noteRect.corner_radius !== undefined) {
      attrs.push(`cornerRadius={${noteRect.corner_radius}}`)
    }
    if (noteRect.layer === "bottom") {
      attrs.push(`layer="bottom"`)
    }

    elementStrings.push(`<pcbnoterect ${attrs.join(" ")} />`)
  }

  for (const notePath of notePaths) {
    const attrs = [`route={${JSON.stringify(notePath.route ?? [])}}`]

    if (notePath.stroke_width !== undefined) {
      attrs.push(`strokeWidth={${notePath.stroke_width}}`)
    }
    if (notePath.color !== undefined) {
      attrs.push(`color="${notePath.color}"`)
    }
    if (notePath.layer === "bottom") {
      attrs.push(`layer="bottom"`)
    }

    elementStrings.push(`<pcbnotepath ${attrs.join(" ")} />`)
  }

  for (const noteLine of noteLines) {
    const attrs = [
      `x1={${noteLine.x1 ?? 0}}`,
      `y1={${noteLine.y1 ?? 0}}`,
      `x2={${noteLine.x2 ?? 0}}`,
      `y2={${noteLine.y2 ?? 0}}`,
    ]

    if (noteLine.stroke_width !== undefined) {
      attrs.push(`strokeWidth={${noteLine.stroke_width}}`)
    }
    if (noteLine.color !== undefined) {
      attrs.push(`color="${noteLine.color}"`)
    }
    if (noteLine.is_dashed !== undefined) {
      attrs.push(`isDashed={${noteLine.is_dashed}}`)
    }
    if (noteLine.layer === "bottom") {
      attrs.push(`layer="bottom"`)
    }

    elementStrings.push(`<pcbnoteline ${attrs.join(" ")} />`)
  }

  for (const noteDimension of noteDimensions) {
    elementStrings.push(...convertPcbNoteDimension(noteDimension))
  }

  return elementStrings
}
