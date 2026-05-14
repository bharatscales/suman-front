import { useEffect, useState } from "react"
import { Plus, Save, Trash2, X } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { OpeningDateField } from "@/components/opening-date-field"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { localDateYYYYMMDD } from "@/lib/date-local"
import {
  addVariationForItem,
  deleteVariation,
  listVariationsForItem,
  updateOpeningStock,
  updateVariation,
  type Variation,
  type VariationPayload,
} from "@/lib/variation-api"
import { stockOnHandTextClass } from "@/lib/stock-level-style"

type Group = "rm film" | "ink" | "adhesive" | "chemical" | "fg variety" | string

type Props = {
  open: boolean
  itemId: number | null
  itemCode?: string
  itemGroup?: Group
  onClose: () => void
}

const isRmFilm = (g?: Group) => g === "rm film"
const isInk = (g?: Group) => g === "ink"

function emptyNewVariationPayload(): VariationPayload {
  return {
    size: null,
    micron: null,
    color: "",
    lowQuantity: null,
    openingQty: 0,
    openingDate: localDateYYYYMMDD(),
  }
}

/**
 * Manages variations for an existing item: list, add (rm-film/ink only), edit opening
 * stock with backdate support, and delete (blocked server-side if movements exist).
 */
export function VariationManagerDialog({ open, itemId, itemCode, itemGroup, onClose }: Props) {
  const [rows, setRows] = useState<Variation[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [busyId, setBusyId] = useState<number | "new" | null>(null)
  const [draftOpening, setDraftOpening] = useState<Record<number, { qty: number; date: string }>>({})
  const [draftLowQty, setDraftLowQty] = useState<Record<number, string>>({})
  const [newRow, setNewRow] = useState<VariationPayload>(emptyNewVariationPayload)

  const reload = async () => {
    if (!itemId) return
    setLoading(true)
    setError(null)
    try {
      const data = await listVariationsForItem(itemId)
      setRows(data)
      const draft: Record<number, { qty: number; date: string }> = {}
      for (const v of data) {
        draft[v.id] = {
          qty: v.openingQty,
          date: v.openingDate ?? localDateYYYYMMDD(),
        }
      }
      setDraftOpening(draft)
      const lowDraft: Record<number, string> = {}
      for (const v of data) {
        lowDraft[v.id] =
          v.lowQuantity != null && !Number.isNaN(v.lowQuantity) ? String(v.lowQuantity) : ""
      }
      setDraftLowQty(lowDraft)
    } catch (e: any) {
      setError(e.response?.data?.detail ?? "Failed to load variations")
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (open && itemId) reload()
    if (!open) {
      setRows([])
      setError(null)
      setDraftLowQty({})
      setNewRow(emptyNewVariationPayload())
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, itemId])

  const handleSaveOpening = async (variationId: number) => {
    const d = draftOpening[variationId]
    if (!d) return
    setBusyId(variationId)
    setError(null)
    try {
      await updateOpeningStock(variationId, {
        openingQty: d.qty,
        openingDate: d.date || null,
      })
      await reload()
    } catch (e: any) {
      setError(e.response?.data?.detail ?? "Failed to save opening stock")
    } finally {
      setBusyId(null)
    }
  }

  const handleSaveLowQty = async (variationId: number) => {
    const raw = draftLowQty[variationId] ?? ""
    const s = raw.trim()
    let lowQuantity: number | null
    if (s === "") {
      lowQuantity = null
    } else {
      const n = Number(s)
      if (Number.isNaN(n) || n < 0) {
        setError("Low quantity must be empty or a non-negative number")
        return
      }
      lowQuantity = n
    }
    setBusyId(variationId)
    setError(null)
    try {
      await updateVariation(variationId, { lowQuantity })
      await reload()
    } catch (e: any) {
      setError(e.response?.data?.detail ?? "Failed to save low quantity")
    } finally {
      setBusyId(null)
    }
  }

  const handleDelete = async (variationId: number, label?: string | null) => {
    if (!window.confirm(`Delete variation "${label ?? variationId}"? This cannot be undone.`)) return
    setBusyId(variationId)
    setError(null)
    try {
      await deleteVariation(variationId)
      await reload()
    } catch (e: any) {
      setError(e.response?.data?.detail ?? "Failed to delete variation")
    } finally {
      setBusyId(null)
    }
  }

  const handleAddNew = async () => {
    if (!itemId) return
    setBusyId("new")
    setError(null)
    try {
      const payload: VariationPayload = { ...newRow }
      if (isRmFilm(itemGroup)) {
        if (payload.size == null || payload.micron == null) {
          setError("Size and micron are required")
          setBusyId(null)
          return
        }
      } else if (isInk(itemGroup)) {
        if (!payload.color || !payload.color.trim()) {
          setError("Color is required")
          setBusyId(null)
          return
        }
      }
      await addVariationForItem(itemId, payload)
      setNewRow(emptyNewVariationPayload())
      await reload()
    } catch (e: any) {
      setError(e.response?.data?.detail ?? "Failed to add variation")
    } finally {
      setBusyId(null)
    }
  }

  if (!open) return null

  const allowMultiple = isRmFilm(itemGroup) || isInk(itemGroup)

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <Card className="w-full max-w-3xl">
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-4">
          <div>
            <CardTitle>Variations & opening stock</CardTitle>
            <CardDescription>
              {itemCode ? `${itemCode} - ` : ""}Manage variations and edit opening stock (backdate allowed).
            </CardDescription>
          </div>
          <Button variant="ghost" size="sm" onClick={onClose} className="h-8 w-8 p-0">
            <X className="h-4 w-4" />
          </Button>
        </CardHeader>

        <CardContent className="space-y-4">
          {error && (
            <div className="rounded-md border border-red-200 bg-red-50 p-2 text-sm text-red-700 dark:border-red-800 dark:bg-red-900/30 dark:text-red-300">
              {error}
            </div>
          )}

          {loading ? (
            <div className="py-8 text-center text-sm text-muted-foreground">Loading...</div>
          ) : rows.length === 0 ? (
            <div className="py-8 text-center text-sm text-muted-foreground">No variations yet.</div>
          ) : (
            <div className="space-y-2">
              {rows.map((v) => {
                const draft = draftOpening[v.id] ?? {
                  qty: v.openingQty,
                  date: v.openingDate ?? localDateYYYYMMDD(),
                }
                const lowDraft = draftLowQty[v.id]
                const lowForColor =
                  lowDraft === undefined
                    ? v.lowQuantity
                    : lowDraft.trim() === ""
                      ? null
                      : (() => {
                          const n = Number(lowDraft.trim())
                          return Number.isNaN(n) ? v.lowQuantity : n
                        })()
                return (
                  <div
                    key={v.id}
                    className="grid grid-cols-1 gap-2 rounded-md border bg-background p-2 md:grid-cols-12 md:items-end md:gap-x-3"
                  >
                    <div className="min-w-0 space-y-1 md:col-span-2">
                      <Label className="text-xs">Variation</Label>
                      <div className="text-sm font-medium">{v.specLabel ?? "(unlabeled)"}</div>
                    </div>
                    <div className="min-w-0 space-y-1 md:col-span-2">
                      <Label className="text-xs">Current</Label>
                      <div
                        className={`text-sm tabular-nums ${stockOnHandTextClass(v.currentQty, lowForColor)}`}
                      >
                        {v.currentQty}
                      </div>
                    </div>
                    <div className="min-w-0 space-y-1 md:col-span-2">
                      <Label className="text-xs">Low qty</Label>
                      <Input
                        type="number"
                        step="0.001"
                        min={0}
                        value={draftLowQty[v.id] ?? ""}
                        onChange={(e) =>
                          setDraftLowQty((prev) => ({
                            ...prev,
                            [v.id]: e.target.value,
                          }))
                        }
                        placeholder="Optional"
                      />
                    </div>
                    <div className="min-w-0 space-y-1 md:col-span-2">
                      <Label className="text-xs">Opening qty</Label>
                      <Input
                        type="number"
                        step="0.001"
                        value={draft.qty}
                        onChange={(e) =>
                          setDraftOpening((prev) => ({
                            ...prev,
                            [v.id]: { ...draft, qty: Number(e.target.value || 0) },
                          }))
                        }
                      />
                    </div>
                    <div className="min-w-0 space-y-1 md:col-span-2">
                      <Label className="text-xs">Opening date</Label>
                      <OpeningDateField
                        dateInputId={`vm-opening-${v.id}`}
                        value={draft.date || null}
                        onValueChange={(iso) =>
                          setDraftOpening((prev) => ({
                            ...prev,
                            [v.id]: { ...draft, date: iso ?? "" },
                          }))
                        }
                      />
                    </div>
                    <div className="flex min-w-0 shrink-0 flex-wrap justify-end gap-1 md:col-span-2 md:justify-end md:pl-2">
                      <Button
                        type="button"
                        size="sm"
                        variant="secondary"
                        onClick={() => handleSaveLowQty(v.id)}
                        disabled={busyId === v.id}
                        title="Save low quantity"
                      >
                        Save low
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() => handleSaveOpening(v.id)}
                        disabled={busyId === v.id}
                        title="Save opening"
                      >
                        <Save className="h-4 w-4" />
                      </Button>
                      {allowMultiple && (
                        <Button
                          type="button"
                          size="sm"
                          variant="ghost"
                          className="text-red-600"
                          onClick={() => handleDelete(v.id, v.specLabel)}
                          disabled={busyId === v.id}
                          title="Delete variation"
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      )}
                    </div>
                  </div>
                )
              })}
            </div>
          )}

          {allowMultiple && (
            <div className="rounded-md border border-dashed p-3">
              <Label className="text-xs font-semibold">Add another variation</Label>
              <div className="mt-2 grid grid-cols-1 gap-2 md:grid-cols-12 md:items-end md:gap-x-3">
                {isRmFilm(itemGroup) && (
                  <>
                    <div className="min-w-0 space-y-1 md:col-span-2">
                      <Label className="text-xs">Size (mm)</Label>
                      <Input
                        type="number"
                        step="0.01"
                        value={newRow.size ?? ""}
                        onChange={(e) =>
                          setNewRow((prev) => ({
                            ...prev,
                            size: e.target.value === "" ? null : Number(e.target.value),
                          }))
                        }
                      />
                    </div>
                    <div className="min-w-0 space-y-1 md:col-span-2">
                      <Label className="text-xs">Micron</Label>
                      <Input
                        type="number"
                        step="0.01"
                        value={newRow.micron ?? ""}
                        onChange={(e) =>
                          setNewRow((prev) => ({
                            ...prev,
                            micron: e.target.value === "" ? null : Number(e.target.value),
                          }))
                        }
                      />
                    </div>
                  </>
                )}
                {isInk(itemGroup) && (
                  <div className="min-w-0 space-y-1 md:col-span-4">
                    <Label className="text-xs">Color</Label>
                    <Input
                      type="text"
                      value={newRow.color ?? ""}
                      onChange={(e) =>
                        setNewRow((prev) => ({ ...prev, color: e.target.value }))
                      }
                      placeholder="e.g. Magenta"
                    />
                  </div>
                )}
                {(isRmFilm(itemGroup) || isInk(itemGroup)) && (
                  <div className="min-w-0 space-y-1 md:col-span-2">
                    <Label className="text-xs">Low qty</Label>
                    <Input
                      type="number"
                      step="0.001"
                      min={0}
                      value={newRow.lowQuantity ?? ""}
                      onChange={(e) =>
                        setNewRow((prev) => ({
                          ...prev,
                          lowQuantity:
                            e.target.value === "" ? null : Number(e.target.value),
                        }))
                      }
                      placeholder="Optional"
                    />
                  </div>
                )}
                <div className="min-w-0 space-y-1 md:col-span-2">
                  <Label className="text-xs">Opening qty</Label>
                  <Input
                    type="number"
                    step="0.001"
                    value={newRow.openingQty ?? 0}
                    onChange={(e) =>
                      setNewRow((prev) => ({
                        ...prev,
                        openingQty: e.target.value === "" ? 0 : Number(e.target.value),
                      }))
                    }
                  />
                </div>
                <div className="min-w-0 space-y-1 md:col-span-3">
                  <Label className="text-xs">Opening date</Label>
                  <OpeningDateField
                    dateInputId="vm-new-opening"
                    value={newRow.openingDate ?? undefined}
                    onValueChange={(iso) =>
                      setNewRow((prev) => ({
                        ...prev,
                        openingDate: iso,
                      }))
                    }
                  />
                </div>
                <div className="flex min-w-0 shrink-0 justify-end gap-1 md:col-span-3 md:justify-end md:pl-2">
                  <Button type="button" size="sm" onClick={handleAddNew} disabled={busyId === "new"}>
                    <Plus className="mr-1 h-4 w-4" /> Add
                  </Button>
                </div>
              </div>
            </div>
          )}
        </CardContent>

        <CardContent className="flex justify-end gap-2 pt-0">
          <Button type="button" variant="outline" onClick={onClose}>
            Close
          </Button>
        </CardContent>
      </Card>
    </div>
  )
}
