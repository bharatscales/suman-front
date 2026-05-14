import { useEffect, useMemo, useState } from "react"
import { Link, useNavigate, useParams } from "react-router-dom"
import { ArrowLeft, ChevronRight, Plus, RefreshCw, Trash2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { CreatableCombobox, type CreatableOption } from "@/components/ui/creatable-combobox"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import {
  addVoucherLine,
  deleteVoucherLine,
  getStockVoucher,
  listVoucherLines,
  type VoucherLine,
} from "@/lib/stock-voucher-api"
import { getItems, type Item } from "@/lib/item-api"
import { listVariationsForItem, type Variation } from "@/lib/variation-api"
import { OpeningDateField } from "@/components/opening-date-field"
import { formatISODateToDDMMYYYY } from "@/lib/date-local"

const STOCK_GROUPS = new Set(["rm film", "ink", "adhesive", "chemical"])

export default function StockEntryLines() {
  const { voucherId: voucherIdStr } = useParams<{ voucherId: string }>()
  const voucherId = voucherIdStr ? parseInt(voucherIdStr, 10) : NaN
  const navigate = useNavigate()

  const [voucher, setVoucher] = useState<any | null>(null)
  const [lines, setLines] = useState<VoucherLine[]>([])
  const [items, setItems] = useState<Item[]>([])
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  // Add-line form state
  const [draftItem, setDraftItem] = useState<string>("")
  const [draftVariation, setDraftVariation] = useState<string>("")
  const [draftQty, setDraftQty] = useState<string>("")
  const [draftDate, setDraftDate] = useState<string>("")
  const [draftNarration, setDraftNarration] = useState<string>("")
  const [variationsByItem, setVariationsByItem] = useState<Record<number, Variation[]>>({})
  const [busy, setBusy] = useState(false)

  const reload = async () => {
    if (Number.isNaN(voucherId)) return
    setLoading(true)
    setError(null)
    try {
      const [v, ls, allItems] = await Promise.all([
        getStockVoucher(voucherId),
        listVoucherLines(voucherId),
        getItems(0, 500),
      ])
      setVoucher(v)
      setLines(ls)
      setItems(allItems.filter((i) => STOCK_GROUPS.has(i.itemGroup)))
    } catch (e: any) {
      setError(e.response?.data?.detail ?? "Failed to load purchase")
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    reload()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [voucherId])

  const itemOptions: CreatableOption[] = useMemo(
    () => items.map((i) => ({ value: String(i.id), label: `${i.itemCode} - ${i.itemName}` })),
    [items],
  )

  const variationOptions: CreatableOption[] = useMemo(() => {
    const id = parseInt(draftItem, 10)
    if (!id || !variationsByItem[id]) return []
    return variationsByItem[id].map((v) => ({
      value: String(v.id),
      label: v.specLabel ?? `#${v.id}`,
    }))
  }, [draftItem, variationsByItem])

  const loadVariationsFor = async (itemId: number) => {
    if (variationsByItem[itemId]) return
    try {
      const vars = await listVariationsForItem(itemId)
      setVariationsByItem((prev) => ({ ...prev, [itemId]: vars }))
    } catch (e: any) {
      console.error("Failed to load variations", e)
    }
  }

  const handlePickItem = async (value: string | null) => {
    const next = value ?? ""
    setDraftItem(next)
    setDraftVariation("")
    if (next) await loadVariationsFor(parseInt(next, 10))
  }

  const handleAddLine = async () => {
    const itemId = parseInt(draftItem, 10)
    const variationId = parseInt(draftVariation, 10)
    const qty = parseFloat(draftQty)
    if (!itemId || !variationId || Number.isNaN(qty) || qty <= 0) {
      setError("Pick an item, variation, and qty greater than zero.")
      return
    }
    setBusy(true)
    setError(null)
    try {
      await addVoucherLine(voucherId, {
        itemId,
        variationId,
        qty,
        entryDate: draftDate || null,
        narration: draftNarration || null,
      })
      setDraftItem("")
      setDraftVariation("")
      setDraftQty("")
      setDraftDate("")
      setDraftNarration("")
      const ls = await listVoucherLines(voucherId)
      setLines(ls)
    } catch (e: any) {
      setError(e.response?.data?.detail ?? "Failed to add line")
    } finally {
      setBusy(false)
    }
  }

  const handleDeleteLine = async (ledgerId: number) => {
    if (!window.confirm("Remove this line? Stock balance will be recomputed.")) return
    setBusy(true)
    setError(null)
    try {
      await deleteVoucherLine(voucherId, ledgerId)
      setLines((prev) => prev.filter((l) => l.ledgerId !== ledgerId))
    } catch (e: any) {
      setError(e.response?.data?.detail ?? "Failed to delete line")
    } finally {
      setBusy(false)
    }
  }

  if (Number.isNaN(voucherId)) {
    return <div className="p-6 text-sm text-muted-foreground">Invalid purchase id.</div>
  }

  const totalQty = lines.reduce((s, l) => s + (l.qty || 0), 0)

  return (
    <div className="px-6 pt-2 pb-6 space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Button variant="outline" size="sm" onClick={() => navigate("/manufacturing/stock-entry")}>
            <ArrowLeft className="h-4 w-4" />
            <span className="hidden sm:inline">Back</span>
          </Button>
          <div>
            <h1 className="text-lg sm:text-xl font-bold">
              {voucher
                ? `Purchase #${voucher.id} - ${voucher.invoiceNo || "(no inv #)"}`
                : "Purchase"}
            </h1>
            <p className="text-sm text-gray-600 dark:text-gray-400">
              {voucher
                ? `${voucher.vendor} - ${formatISODateToDDMMYYYY(voucher.invoiceDate) || voucher.invoiceDate || ""}`
                : ""}
            </p>
          </div>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={reload}>
            <RefreshCw className="h-4 w-4" />
            <span className="hidden sm:inline">Refresh</span>
          </Button>
        </div>
      </div>

      {error && (
        <div className="rounded-md border border-red-200 bg-red-50 p-2 text-sm text-red-700 dark:border-red-800 dark:bg-red-900/30 dark:text-red-300">
          {error}
        </div>
      )}

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Add purchase line</CardTitle>
          <CardDescription>
            Pick an item and one of its variations, then enter the received quantity.
          </CardDescription>
        </CardHeader>
        <CardContent className="grid grid-cols-1 gap-3 md:grid-cols-12 md:items-end md:gap-x-3">
          <div className="min-w-0 space-y-1 md:col-span-3">
            <Label className="text-xs">Item</Label>
            <CreatableCombobox
              options={itemOptions}
              value={draftItem || null}
              onValueChange={handlePickItem}
              placeholder="Select item"
              searchPlaceholder="Search item..."
            />
          </div>
          <div className="min-w-0 space-y-1 md:col-span-3">
            <Label className="text-xs">Variation</Label>
            <CreatableCombobox
              options={variationOptions}
              value={draftVariation || null}
              onValueChange={(v) => setDraftVariation(v ?? "")}
              placeholder="Pick a variation"
              searchPlaceholder="Search variation..."
            />
          </div>
          <div className="min-w-0 space-y-1 md:col-span-2">
            <Label className="text-xs">Qty</Label>
            <Input
              type="number"
              step="0.001"
              value={draftQty}
              onChange={(e) => setDraftQty(e.target.value)}
              placeholder="0"
            />
          </div>
          <div className="min-w-0 space-y-1 md:col-span-2">
            <Label className="text-xs">Date</Label>
            <OpeningDateField
              dateInputId="stock-entry-line-date"
              value={draftDate || null}
              onValueChange={(iso) => setDraftDate(iso ?? "")}
              disabled={busy}
            />
          </div>
          <div className="flex min-w-[7.5rem] shrink-0 justify-end md:col-span-2 md:justify-end">
            <Button className="shrink-0" onClick={handleAddLine} disabled={busy}>
              <Plus className="mr-1 h-4 w-4" /> Add
            </Button>
          </div>
          <div className="space-y-1 md:col-span-12">
            <Label className="text-xs">Narration (optional)</Label>
            <Input
              value={draftNarration}
              onChange={(e) => setDraftNarration(e.target.value)}
              placeholder="e.g. partial receipt, damaged etc."
            />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base flex items-center justify-between">
            <span>Lines on this purchase</span>
            <span className="text-sm text-muted-foreground">Total qty: {totalQty}</span>
          </CardTitle>
        </CardHeader>
        <CardContent className="overflow-x-auto p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Date</TableHead>
                <TableHead>Item</TableHead>
                <TableHead>Variation</TableHead>
                <TableHead className="text-right">Qty</TableHead>
                <TableHead>Narration</TableHead>
                <TableHead className="w-[60px]" />
              </TableRow>
            </TableHeader>
            <TableBody>
              {lines.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="py-6 text-center text-sm text-muted-foreground">
                    {loading ? "Loading..." : "No lines yet."}
                  </TableCell>
                </TableRow>
              ) : (
                lines.map((l) => (
                  <TableRow key={l.ledgerId}>
                    <TableCell>{formatISODateToDDMMYYYY(l.entryDate) || l.entryDate || "-"}</TableCell>
                    <TableCell>
                      <div className="font-medium">{l.itemCode}</div>
                      <div className="text-xs text-muted-foreground">{l.itemName}</div>
                    </TableCell>
                    <TableCell>{l.variationLabel ?? "-"}</TableCell>
                    <TableCell className="text-right tabular-nums">{l.qty}</TableCell>
                    <TableCell className="text-sm">{l.narration ?? ""}</TableCell>
                    <TableCell>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="text-red-600"
                        onClick={() => handleDeleteLine(l.ledgerId)}
                        disabled={busy}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <div className="flex items-center justify-end gap-2 text-sm text-muted-foreground">
        <Link to="/manufacturing/stock-entry" className="flex items-center gap-1 hover:underline">
          <span>Other purchases</span>
          <ChevronRight className="h-4 w-4" />
        </Link>
      </div>
    </div>
  )
}
