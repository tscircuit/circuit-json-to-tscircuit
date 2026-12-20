import jscad from "@jscad/modeling"
import type { CadComponent } from "circuit-json"
import type { JscadOperation } from "jscad-planner"
import type { Point3 } from "./converter-types"
import { executeJscadOperation } from "./execute-jscad-operation"

const identityScaleFactors: Point3 = { x: 1, y: 1, z: 1 }

function getSafeScaleFactor({
  sourceLength,
  targetLength,
}: {
  sourceLength: number
  targetLength: number
}): number | null {
  if (
    !Number.isFinite(sourceLength) ||
    !Number.isFinite(targetLength) ||
    sourceLength <= 0 ||
    targetLength <= 0
  ) {
    return null
  }
  const factor = targetLength / sourceLength
  return Number.isFinite(factor) && factor > 0 ? factor : null
}

export function getJscadOperationFitScaleFactors({
  cadComponent,
  operation,
}: {
  cadComponent: CadComponent
  operation: JscadOperation
}): Point3 {
  if (cadComponent.size === undefined) return identityScaleFactors

  const geometry = executeJscadOperation(operation)
  if (!jscad.geometries.geom3.isA(geometry)) return identityScaleFactors

  const [minimumPoint, maximumPoint] =
    jscad.measurements.measureBoundingBox(geometry)
  // CAD size is measured in model units, so the renderer scales both the
  // geometry and its target bounds before applying object fit.
  const rawModelUnitScale = cadComponent.model_unit_to_mm_scale_factor ?? 1
  const modelUnitToMmScaleFactor =
    Number.isFinite(rawModelUnitScale) && rawModelUnitScale > 0
      ? rawModelUnitScale
      : 1
  const rawFactors = {
    x: getSafeScaleFactor({
      sourceLength: maximumPoint[0] - minimumPoint[0],
      targetLength: cadComponent.size.x * modelUnitToMmScaleFactor,
    }),
    y: getSafeScaleFactor({
      sourceLength: maximumPoint[1] - minimumPoint[1],
      targetLength: cadComponent.size.y * modelUnitToMmScaleFactor,
    }),
    z: getSafeScaleFactor({
      sourceLength: maximumPoint[2] - minimumPoint[2],
      targetLength: cadComponent.size.z * modelUnitToMmScaleFactor,
    }),
  }

  if (cadComponent.model_object_fit === "fill_bounds") {
    return {
      x: rawFactors.x ?? 1,
      y: rawFactors.y ?? 1,
      z: rawFactors.z ?? 1,
    }
  }

  const validFactors = [rawFactors.x, rawFactors.y, rawFactors.z].filter(
    (factor): factor is number => factor !== null,
  )
  const uniformScaleFactor =
    validFactors.length > 0 ? Math.min(...validFactors) : 1
  return {
    x: uniformScaleFactor,
    y: uniformScaleFactor,
    z: uniformScaleFactor,
  }
}
