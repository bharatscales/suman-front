/**
 * Tailwind text classes for variation on-hand qty vs reorder threshold only
 * (no “required for this job” amount). Used in variation manager and similar.
 * Green: strictly above low threshold (or any positive stock if no threshold).
 * Yellow: positive but at or below low threshold.
 * Red: zero or negative.
 */
export function stockOnHandTextClass(currentQty: number, lowQuantity: number | null | undefined): string {
  const q = Number(currentQty)
  if (!Number.isFinite(q) || q <= 0) {
    return "text-red-600 dark:text-red-400 font-medium"
  }
  const low = lowQuantity
  if (low == null || !Number.isFinite(low) || low <= 0) {
    return "text-green-600 dark:text-green-400 font-medium"
  }
  if (q > low) {
    return "text-green-600 dark:text-green-400 font-medium"
  }
  return "text-amber-600 dark:text-amber-500 font-medium"
}

/** Parse BOM layer "Qty (kg)" display string; returns null if unknown or non-positive. */
export function parseBomLayerRequiredKg(qtyDisplay: string): number | null {
  const s = qtyDisplay.trim()
  if (s === "" || s === "—") return null
  const n = Number.parseFloat(s.replace(/,/g, ""))
  return Number.isFinite(n) && n > 0 ? n : null
}

/**
 * Work order BOM "On hand" cell: compares on-hand to this layer’s required kg and optional variation low qty.
 * - Red: not enough for this layer (on hand is less than required), or on-hand is zero / invalid.
 * - Yellow: enough for this layer, but projected balance after this job (on hand − required) is at or below low qty.
 * - Green: enough for this layer, and projected balance stays above low qty (or low qty is not set).
 * If required kg is unknown ("—"), falls back to {@link stockOnHandTextClass} vs low qty only.
 */
export function bomLineOnHandTextClass(
  onHand: number,
  requiredKg: number | null | undefined,
  lowQuantity: number | null | undefined,
): string {
  const q = Number(onHand)
  if (!Number.isFinite(q) || q <= 0) {
    return "text-red-600 dark:text-red-400 font-medium"
  }

  const req = requiredKg == null ? NaN : Number(requiredKg)
  const hasRequired = Number.isFinite(req) && req > 0

  if (!hasRequired) {
    return stockOnHandTextClass(q, lowQuantity)
  }

  if (q < req) {
    return "text-red-600 dark:text-red-400 font-medium"
  }

  const low = lowQuantity
  if (low != null && Number.isFinite(low) && low > 0) {
    const projected = q - req
    if (projected <= low) {
      return "text-amber-600 dark:text-amber-500 font-medium"
    }
  }

  return "text-green-600 dark:text-green-400 font-medium"
}
