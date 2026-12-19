import { su } from "@tscircuit/soup-util"
import type { FootprintElementConverter } from "./converter-types"
import { formatMm } from "./footprint-tsx-attribute-formatters/format-mm"

const ROTATION_EPSILON = 1e-6

const roundCoord = (value: number): number => {
  const rounded = Math.round(value * 1e6) / 1e6
  return Object.is(rounded, -0) ? 0 : rounded
}

const getRotatedRectPolygonPoints = (
  cx: number,
  cy: number,
  width: number,
  height: number,
  rotationDeg: number,
) => {
  const rad = (rotationDeg * Math.PI) / 180
  const cos = Math.cos(rad)
  const sin = Math.sin(rad)
  const hw = width / 2
  const hh = height / 2
  const localCorners = [
    { x: -hw, y: -hh },
    { x: hw, y: -hh },
    { x: hw, y: hh },
    { x: -hw, y: hh },
  ]
  return localCorners.map(({ x, y }) => ({
    x: roundCoord(cx + x * cos - y * sin),
    y: roundCoord(cy + x * sin + y * cos),
  }))
}

export const convertCutouts: FootprintElementConverter = (circuitJson) => {
  const pcbCutouts = su(circuitJson).pcb_cutout.list()
  const elementStrings: string[] = []

  for (const cutout of pcbCutouts) {
    if (cutout.shape === "rect") {
      const normalizedRotation =
        cutout.rotation !== undefined
          ? ((cutout.rotation % 360) + 360) % 360
          : 0
      const isAxisAligned0Or180 =
        Math.abs(normalizedRotation) < ROTATION_EPSILON ||
        Math.abs(normalizedRotation - 180) < ROTATION_EPSILON ||
        Math.abs(normalizedRotation - 360) < ROTATION_EPSILON
      const isAxisAligned90Or270 =
        Math.abs(normalizedRotation - 90) < ROTATION_EPSILON ||
        Math.abs(normalizedRotation - 270) < ROTATION_EPSILON

      if (isAxisAligned0Or180) {
        elementStrings.push(
          `<cutout shape="rect" pcbX="${formatMm(cutout.center.x)}" pcbY="${formatMm(cutout.center.y)}" width="${formatMm(cutout.width)}" height="${formatMm(cutout.height)}" />`,
        )
      } else if (isAxisAligned90Or270) {
        elementStrings.push(
          `<cutout shape="rect" pcbX="${formatMm(cutout.center.x)}" pcbY="${formatMm(cutout.center.y)}" width="${formatMm(cutout.height)}" height="${formatMm(cutout.width)}" />`,
        )
      } else {
        const points = getRotatedRectPolygonPoints(
          cutout.center.x,
          cutout.center.y,
          cutout.width,
          cutout.height,
          normalizedRotation,
        )
        elementStrings.push(
          `<cutout shape="polygon" points={${JSON.stringify(points)}} />`,
        )
      }
    } else if (cutout.shape === "circle") {
      elementStrings.push(
        `<cutout shape="circle" pcbX="${formatMm(cutout.center.x)}" pcbY="${formatMm(cutout.center.y)}" radius="${formatMm(cutout.radius)}" />`,
      )
    } else if (cutout.shape === "polygon") {
      elementStrings.push(
        `<cutout shape="polygon" points={${JSON.stringify(cutout.points)}} />`,
      )
    } else {
      console.warn(`Unhandled pcb_cutout shape: ${(cutout as any).shape}`)
    }
  }

  return elementStrings
}
