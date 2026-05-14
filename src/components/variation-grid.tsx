import { Plus, Trash2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { OpeningDateField } from "@/components/opening-date-field"
import { localDateYYYYMMDD } from "@/lib/date-local"
import type { VariationInput } from "@/lib/item-api"

type Group = "rm film" | "ink" | "adhesive" | "chemical" | "fg variety" | string | null | undefined

type Props = {
  itemGroup: Group
  rows: VariationInput[]
  onChange: (rows: VariationInput[]) => void
  disabled?: boolean
}

const isRmFilm = (g: Group) => g === "rm film"
const isInk = (g: Group) => g === "ink"
const isAdhesiveOrChemical = (g: Group) => g === "adhesive" || g === "chemical"
const showSubGrid = (g: Group) => isRmFilm(g) || isInk(g) || isAdhesiveOrChemical(g)

const blankRow = (g: Group): VariationInput => {
  const today = localDateYYYYMMDD()
  if (isRmFilm(g)) return { size: null, micron: null, lowQuantity: null, openingQty: 0, openingDate: today }
  if (isInk(g)) return { color: "", lowQuantity: null, openingQty: 0, openingDate: today }
  return { lowQuantity: null, openingQty: 0, openingDate: today }
}

/**
 * Sub-grid for opening-stock-bearing variations attached to an Item.
 * - RM Film: size + micron columns shown.
 * - Ink: color column shown.
 * - Adhesive / Chemical: only opening qty + date (single auto 'Default' row).
 */
export function VariationGrid({ itemGroup, rows, onChange, disabled }: Props) {
  if (!showSubGrid(itemGroup)) return null

  const allowMultiple = isRmFilm(itemGroup) || isInk(itemGroup)

  // Ensure at least one row for adhesive/chemical (auto default) and rm-film/ink.
  if (rows.length === 0) {
    queueMicrotask(() => onChange([blankRow(itemGroup)]))
  }

  const updateRow = (idx: number, patch: Partial<VariationInput>) => {
    const next = rows.slice()
    next[idx] = { ...next[idx], ...patch }
    onChange(next)
  }

  const addRow = () => onChange([...rows, blankRow(itemGroup)])
  const removeRow = (idx: number) => onChange(rows.filter((_, i) => i !== idx))

  return (
    <div className="space-y-3 rounded-md border bg-muted/30 p-3">
      <div className="flex items-center justify-between">
        <Label className="text-sm font-semibold">
          {isRmFilm(itemGroup)
            ? "Variations (size + micron)"
            : isInk(itemGroup)
            ? "Variations (color)"
            : "Opening stock"}
        </Label>
        {allowMultiple && !disabled && (
          <Button type="button" size="sm" variant="outline" onClick={addRow}>
            <Plus className="mr-1 h-3 w-3" />
            Add variation
          </Button>
        )}
      </div>

      <div className="space-y-2">
        {rows.map((row, idx) => (
          <div
            key={idx}
            className="grid grid-cols-1 gap-2 rounded-md border bg-background p-2 md:grid-cols-12 md:items-end"
          >
            {isRmFilm(itemGroup) && (
              <>
                <div className="space-y-1 md:col-span-3">
                  <Label className="text-xs">Size (mm) *</Label>
                  <Input
                    type="number"
                    step="0.01"
                    value={row.size ?? ""}
                    onChange={(e) =>
                      updateRow(idx, { size: e.target.value === "" ? null : Number(e.target.value) })
                    }
                    disabled={disabled}
                  />
                </div>
                <div className="space-y-1 md:col-span-3">
                  <Label className="text-xs">Micron *</Label>
                  <Input
                    type="number"
                    step="0.01"
                    value={row.micron ?? ""}
                    onChange={(e) =>
                      updateRow(idx, { micron: e.target.value === "" ? null : Number(e.target.value) })
                    }
                    disabled={disabled}
                  />
                </div>
              </>
            )}
            {isInk(itemGroup) && (
              <div className="space-y-1 md:col-span-6">
                <Label className="text-xs">Color *</Label>
                <Input
                  type="text"
                  value={row.color ?? ""}
                  onChange={(e) => updateRow(idx, { color: e.target.value })}
                  placeholder="e.g. Cyan"
                  disabled={disabled}
                />
              </div>
            )}
            {isAdhesiveOrChemical(itemGroup) && (
              <div className="space-y-1 md:col-span-6">
                <Label className="text-xs text-muted-foreground">
                  This item uses a single default variation for stock tracking.
                </Label>
              </div>
            )}

            <div className="min-w-0 space-y-1 md:col-span-2">
              <Label className="text-xs">Low qty (optional)</Label>
              <Input
                type="number"
                step="0.001"
                min={0}
                value={row.lowQuantity ?? ""}
                onChange={(e) =>
                  updateRow(idx, {
                    lowQuantity:
                      e.target.value === "" ? null : Number(e.target.value),
                  })
                }
                placeholder="Yellow threshold"
                disabled={disabled}
              />
            </div>

            <div className="min-w-0 space-y-1 md:col-span-2">
              <Label className="text-xs">Opening qty</Label>
              <Input
                type="number"
                step="0.001"
                value={row.openingQty ?? 0}
                onChange={(e) =>
                  updateRow(idx, { openingQty: e.target.value === "" ? 0 : Number(e.target.value) })
                }
                disabled={disabled}
              />
            </div>

            <div className="min-w-0 space-y-1 md:col-span-3">
              <Label className="text-xs">Opening date</Label>
              <OpeningDateField
                dateInputId={`variation-opening-date-${idx}`}
                value={row.openingDate ?? undefined}
                onValueChange={(iso) => updateRow(idx, { openingDate: iso })}
                disabled={disabled}
              />
            </div>

            {allowMultiple && (
              <div className="flex md:col-span-1 md:justify-end">
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  onClick={() => removeRow(idx)}
                  disabled={disabled || rows.length === 1}
                  className="text-red-600"
                  title="Remove variation"
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  )
}

export const variationGroupSupportsVariations = (g: Group) => showSubGrid(g)
