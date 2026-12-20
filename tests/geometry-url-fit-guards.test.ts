import { expect, test } from "bun:test"
import type { CadComponent, PcbKeepoutOutline } from "circuit-json"
import { getJscadOperationFitScaleFactors } from "../lib/generate-board-cad-models-tsx/get-jscad-operation-fit-scale-factors"
import { getModelUrlWithFormatHint } from "../lib/generate-board-cad-models-tsx/get-model-url-with-format-hint"
import {
  formatAttributes,
  formatElement,
} from "../lib/generate-board-schematic-tsx/format-attributes"
import { getBrepRingsBounds } from "../lib/generate-footprint-tsx/get-brep-rings-bounds"
import { getFilledCircleFromKeepoutOutline } from "../lib/generate-footprint-tsx/get-filled-circle-from-keepout-outline"
import { getBulgeArc } from "../lib/get-bulge-arc"

test("getModelUrlWithFormatHint avoids double # fragments and matches format case-insensitively", () => {
  expect(
    getModelUrlWithFormatHint({
      format: "glb",
      url: "https://example.com/model#v=2",
    }),
  ).toBe("https://example.com/model#v=2&ext=glb")

  expect(
    getModelUrlWithFormatHint({
      format: "glb",
      url: "https://example.com/model#ext=glb",
    }),
  ).toBe("https://example.com/model#ext=glb")

  expect(
    getModelUrlWithFormatHint({
      format: "GLB" as any,
      url: "https://example.com/model.glb",
    }),
  ).toBe("https://example.com/model.glb")
})

test("getBulgeArc returns null for non-finite bulge or endpoint coordinates", () => {
  expect(
    getBulgeArc({
      start: { x: 0, y: 0, bulge: Number.NaN },
      end: { x: 10, y: 0 },
    }),
  ).toBeNull()

  expect(
    getBulgeArc({
      start: { x: 0, y: 0, bulge: Number.POSITIVE_INFINITY },
      end: { x: 10, y: 0 },
    }),
  ).toBeNull()

  expect(
    getBulgeArc({
      start: { x: Number.NaN, y: 0, bulge: 0.5 },
      end: { x: 10, y: 0 },
    }),
  ).toBeNull()
})

test("getBrepRingsBounds ignores non-finite vertices and handles large vertex counts without stack overflow", () => {
  expect(
    getBrepRingsBounds([
      {
        vertices: [
          { x: Number.NaN, y: 0 },
          { x: 1, y: 2 },
          { x: 5, y: 8 },
        ],
      },
    ]),
  ).toEqual({ minX: 1, minY: 2, maxX: 5, maxY: 8 })

  const hugeRing = {
    vertices: Array.from({ length: 200_000 }, (_, i) => ({
      x: i === 0 ? -3 : i === 1 ? 7 : 0,
      y: i === 0 ? -2 : i === 1 ? 9 : 0,
    })),
  }
  expect(getBrepRingsBounds([hugeRing])).toEqual({
    minX: -3,
    minY: -2,
    maxX: 7,
    maxY: 9,
  })
})

test("getFilledCircleFromKeepoutOutline rejects non-finite stroke_width", () => {
  const n = 16
  const r = 2
  const outline = Array.from({ length: n + 1 }, (_, i) => {
    const a = (i / n) * Math.PI * 2
    return { x: Math.cos(a) * r, y: Math.sin(a) * r }
  })

  const nanStroke: PcbKeepoutOutline = {
    type: "pcb_keepout",
    shape: "outline",
    layers: ["top"],
    outline,
    stroke_width: Number.NaN,
  } as unknown as PcbKeepoutOutline
  expect(getFilledCircleFromKeepoutOutline(nanStroke)).toBeNull()

  const infStroke: PcbKeepoutOutline = {
    ...nanStroke,
    stroke_width: Number.POSITIVE_INFINITY,
  }
  expect(getFilledCircleFromKeepoutOutline(infStroke)).toBeNull()
})

test("getJscadOperationFitScaleFactors guards non-finite or non-positive size and scale factors", () => {
  const operation = {
    type: "cuboid",
    size: [2, 2, 2],
  } as any

  const badSizeComp = {
    type: "cad_component",
    cad_component_id: "c1",
    position: { x: 0, y: 0, z: 0 },
    size: { x: Number.NaN, y: -4, z: Number.POSITIVE_INFINITY },
    model_object_fit: "fill_bounds",
  } as unknown as CadComponent
  expect(
    getJscadOperationFitScaleFactors({
      cadComponent: badSizeComp,
      operation,
    }),
  ).toEqual({ x: 1, y: 1, z: 1 })

  const badContainComp = {
    ...badSizeComp,
    size: { x: Number.NaN, y: 0, z: -2 },
    model_object_fit: "contain_within_bounds",
  } as unknown as CadComponent
  expect(
    getJscadOperationFitScaleFactors({
      cadComponent: badContainComp,
      operation,
    }),
  ).toEqual({ x: 1, y: 1, z: 1 })
})

test("formatElement avoids double space with no attributes and formatAttributes omits non-finite numbers", () => {
  expect(formatElement("schematicline", { a: undefined, b: null })).toBe(
    "<schematicline />",
  )
  expect(
    formatAttributes({
      x1: 1,
      y1: Number.NaN,
      x2: Number.POSITIVE_INFINITY,
    }),
  ).toBe("x1={1}")
})
