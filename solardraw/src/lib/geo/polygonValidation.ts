import * as turf from '@turf/turf'

export interface ValidationResult {
  isValid: boolean
  errors: string[]
}

export interface ValidationOptions {
  minAreaSquareMeters?: number
  maxVertices?: number
}

const DEFAULT_OPTIONS: Required<ValidationOptions> = {
  minAreaSquareMeters: 25, // Minimum 5m x 5m area
  maxVertices: 100, // Reasonable limit for performance
}

/**
 * Validates a polygon for common issues that would prevent proper solar panel placement
 */
export function validatePolygon(
  coordinates: number[][][],
  options: ValidationOptions = {}
): ValidationResult {
  const opts = { ...DEFAULT_OPTIONS, ...options }
  const errors: string[] = []

  try {
    // Create turf polygon for validation
    const polygon = turf.polygon(coordinates)

    // Check for self-intersection using kinks
    const kinks = turf.kinks(polygon)
    if (kinks.features.length > 0) {
      errors.push('Polygon cannot cross itself. Please redraw without overlapping lines.')
    }

    // Check minimum area
    const area = turf.area(polygon)
    if (area < opts.minAreaSquareMeters) {
      errors.push(
        `Area is too small (${Math.round(area)}m²). Minimum area is ${opts.minAreaSquareMeters}m².`
      )
    }

    // Check vertex count
    const vertices = coordinates[0].length - 1 // Subtract 1 for closing vertex
    if (vertices > opts.maxVertices) {
      errors.push(
        `Too many vertices (${vertices}). Maximum allowed is ${opts.maxVertices}.`
      )
    }

    // Check for minimum vertices (triangle)
    if (vertices < 3) {
      errors.push('Polygon must have at least 3 vertices.')
    }

    // Check if polygon is properly closed
    const firstPoint = coordinates[0][0]
    const lastPoint = coordinates[0][coordinates[0].length - 1]
    if (
      firstPoint[0] !== lastPoint[0] ||
      firstPoint[1] !== lastPoint[1]
    ) {
      errors.push('Polygon must be closed (first and last points must match).')
    }

  } catch {
    errors.push('Invalid polygon geometry. Please try drawing again.')
  }

  return {
    isValid: errors.length === 0,
    errors,
  }
}

/**
 * Validates a polygon and returns user-friendly error messages
 */
export function getPolygonValidationMessage(
  coordinates: number[][][],
  options?: ValidationOptions
): string | null {
  const result = validatePolygon(coordinates, options)
  
  if (result.isValid) {
    return null
  }

  return result.errors.join(' ')
}

/**
 * Checks if a polygon is suitable for solar panel placement
 */
export function isPolygonSuitableForPanels(coordinates: number[][][]): boolean {
  const result = validatePolygon(coordinates, {
    minAreaSquareMeters: 50, // Larger minimum for panel placement
  })
  
  return result.isValid
}