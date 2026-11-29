import type { AnyCircuitElement } from "circuit-json"
import { type Matrix, applyToPoint } from "transformation-matrix"

type PcbSilkscreenGraphic = Extract<
  AnyCircuitElement,
  { type: "pcb_silkscreen_graphic" }
>

export const transformSilkscreenGraphic = ({
  absoluteToComponentLocalTransform,
  graphic,
  isMirrored,
}: {
  absoluteToComponentLocalTransform: Matrix
  graphic: PcbSilkscreenGraphic
  isMirrored: boolean
}): void => {
  if (graphic.shape !== "brep") return
  graphic.brep_shape.outer_ring.vertices =
    graphic.brep_shape.outer_ring.vertices.map((vertex) => ({
      ...applyToPoint(absoluteToComponentLocalTransform, vertex),
      ...(vertex.bulge === undefined
        ? {}
        : {
            bulge:
              isMirrored && vertex.bulge !== 0 ? -vertex.bulge : vertex.bulge,
          }),
    }))
  graphic.brep_shape.inner_rings = graphic.brep_shape.inner_rings.map(
    (ring) => ({
      ...ring,
      vertices: ring.vertices.map((vertex) => ({
        ...applyToPoint(absoluteToComponentLocalTransform, vertex),
        ...(vertex.bulge === undefined
          ? {}
          : {
              bulge:
                isMirrored && vertex.bulge !== 0 ? -vertex.bulge : vertex.bulge,
            }),
      })),
    }),
  )
}
