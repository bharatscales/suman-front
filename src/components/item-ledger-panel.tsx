import { useEffect, useMemo, useState } from "react"
import { useNavigate } from "react-router-dom"
import { ArrowLeft, Plus, RefreshCw } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { getItemById, type Item } from "@/lib/item-api"
import { listVariationsForItem, type Variation } from "@/lib/variation-api"
import {
  getItemLedger,
  getItemSummary,
  postAdjustment,
  type LedgerRow,
  type LedgerSummary,
} from "@/lib/ledger-api"
import { formatISODateToDDMMYYYY } from "@/lib/date-local"
import { cn } from "@/lib/utils"

const ALL_VARIATIONS = "all"

/** Summary labels — maroon accent aligned with report-style ledgers in the app. */
const ledgerLabelClass =
  "text-xs font-semibold uppercase tracking-wide text-red-900 dark:text-red-300"

/** Ledger table header cells — same pattern as work-order BOM (`bg-muted/40`, compact caps). */
const ledgerTableHeadClass =
  "bg-muted/40 text-xs font-semibold border-b text-foreground first:rounded-tl-md last:rounded-tr-md"

const entryTypeLabel: Record<string, string> = {
  opening: "Opening",
  purchase: "Purchase",
  issue: "Issue",
  return_in: "Return In",
  return_out: "Return Out",
  adjustment: "Adjustment",
}

export type ItemLedgerPanelProps = {
  itemId: number
  /** When false, hides back navigation (e.g. embedded on stock report). */
  showBack?: boolean
  /** Tailwind classes for outer wrapper (omit default page padding when embedded). */
  className?: string
}

export function ItemLedgerPanel({ itemId, showBack = true, className }: ItemLedgerPanelProps) {
  const navigate = useNavigate()

  const [item, setItem] = useState<Item | null>(null)
  const [variations, setVariations] = useState<Variation[]>([])
  const [selectedVariation, setSelectedVariation] = useState<string>(ALL_VARIATIONS)
  const [dateFrom, setDateFrom] = useState<string>("")
  const [dateTo, setDateTo] = useState<string>("")
  const [rows, setRows] = useState<LedgerRow[]>([])
  const [summary, setSummary] = useState<LedgerSummary | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const [adjOpen, setAdjOpen] = useState(false)
  const [adjVariation, setAdjVariation] = useState<string>("")
  const [adjQty, setAdjQty] = useState<string>("")
  const [adjDate, setAdjDate] = useState<string>("")
  const [adjNarration, setAdjNarration] = useState<string>("")
  const [adjBusy, setAdjBusy] = useState(false)

  const loadLedger = async (
    _variations: Variation[],
    variationKey: string,
    from: string,
    to: string,
  ) => {
    if (Number.isNaN(itemId)) return
    const variationId = variationKey !== ALL_VARIATIONS ? parseInt(variationKey, 10) : null
    const [r, s] = await Promise.all([
      getItemLedger(itemId, {
        variationId,
        dateFrom: from || null,
        dateTo: to || null,
        limit: 1000,
      }),
      getItemSummary(itemId, {
        variationId,
        dateFrom: from || null,
        dateTo: to || null,
      }),
    ])
    setRows(r)
    setSummary(s)
  }

  const loadAll = async () => {
    if (Number.isNaN(itemId)) return
    setLoading(true)
    setError(null)
    try {
      const [it, vars] = await Promise.all([
        getItemById(itemId),
        listVariationsForItem(itemId),
      ])
      setItem(it)
      setVariations(vars)
      await loadLedger(vars, selectedVariation, dateFrom, dateTo)
    } catch (e: unknown) {
      const msg =
        e && typeof e === "object" && "response" in e
          ? (e as { response?: { data?: { detail?: string } } }).response?.data?.detail
          : undefined
      setError(msg ?? "Failed to load ledger")
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadAll()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [itemId])

  const handleFilter = async () => {
    setLoading(true)
    setError(null)
    try {
      await loadLedger(variations, selectedVariation, dateFrom, dateTo)
    } catch (e: unknown) {
      const msg =
        e && typeof e === "object" && "response" in e
          ? (e as { response?: { data?: { detail?: string } } }).response?.data?.detail
          : undefined
      setError(msg ?? "Failed to load ledger")
    } finally {
      setLoading(false)
    }
  }

  const variationOptions = useMemo(
    () =>
      variations.map((v) => ({
        value: String(v.id),
        label: v.specLabel ?? `#${v.id}`,
      })),
    [variations],
  )

  const handleOpenAdjust = () => {
    setAdjVariation(
      selectedVariation !== ALL_VARIATIONS
        ? selectedVariation
        : variations[0]
          ? String(variations[0].id)
          : "",
    )
    setAdjQty("")
    setAdjDate("")
    setAdjNarration("")
    setAdjOpen(true)
  }

  const handlePostAdjust = async () => {
    const variationId = parseInt(adjVariation, 10)
    const qty = parseFloat(adjQty)
    if (!variationId || Number.isNaN(qty) || qty === 0) {
      setError("Pick a variation and a non-zero qty (use negative for outflow).")
      return
    }
    setAdjBusy(true)
    setError(null)
    try {
      await postAdjustment({
        variationId,
        qty,
        entryDate: adjDate || null,
        narration: adjNarration || null,
      })
      setAdjOpen(false)
      await loadLedger(variations, selectedVariation, dateFrom, dateTo)
    } catch (e: unknown) {
      const msg =
        e && typeof e === "object" && "response" in e
          ? (e as { response?: { data?: { detail?: string } } }).response?.data?.detail
          : undefined
      setError(msg ?? "Failed to post adjustment")
    } finally {
      setAdjBusy(false)
    }
  }

  const exportCsv = () => {
    if (!rows.length) return
    const header = [
      "Date",
      "Variation",
      "Type",
      "Voucher",
      "Party",
      "Qty In",
      "Qty Out",
      "Balance",
      "Narration",
    ]
    const lines = rows.map((r) => [
      formatISODateToDDMMYYYY(r.entryDate),
      r.variationLabel ?? "",
      entryTypeLabel[r.entryType] ?? r.entryType,
      r.voucherNo ?? "",
      r.partyName ?? "",
      r.qtyIn,
      r.qtyOut,
      r.balanceQty,
      (r.narration ?? "").replace(/[\r\n,]+/g, " "),
    ])
    const csv = [header, ...lines]
      .map((row) => row.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(","))
      .join("\n")
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" })
    const url = URL.createObjectURL(blob)
    const a = document.createElement("a")
    a.href = url
    a.download = `ledger_${item?.itemCode ?? itemId}.csv`
    a.click()
    URL.revokeObjectURL(url)
  }

  if (Number.isNaN(itemId)) {
    return (
      <div className="p-6 text-sm text-muted-foreground">
        Invalid item id.
      </div>
    )
  }

  return (
    <div className={cn(showBack ? "px-6 pt-2 pb-6 space-y-4" : "space-y-4", className)}>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          {showBack && (
            <Button variant="outline" size="sm" onClick={() => navigate(-1)}>
              <ArrowLeft className="h-4 w-4" />
              <span className="hidden sm:inline">Back</span>
            </Button>
          )}
          <div>
            {showBack ? (
              <h1 className="text-lg sm:text-xl font-bold">
                {item ? `${item.itemCode} - Stock ledger` : "Stock ledger"}
              </h1>
            ) : (
              <h2 className="text-base sm:text-lg font-bold">
                {item ? `${item.itemCode} — Item ledger` : "Item ledger"}
              </h2>
            )}
            <p className="text-sm text-gray-600 dark:text-gray-400">
              {item?.itemName} {item?.itemGroup ? `(${item.itemGroup})` : ""}
              {!showBack ? " — quantity ledger by variation (kg)" : ""}
            </p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" size="sm" onClick={handleFilter}>
            <RefreshCw className="h-4 w-4" />
            <span className="hidden sm:inline">Refresh</span>
          </Button>
          <Button variant="outline" size="sm" onClick={exportCsv}>
            Export (Excel CSV)
          </Button>
          <Button size="sm" onClick={handleOpenAdjust}>
            <Plus className="h-4 w-4" />
            <span className="hidden sm:inline">Adjustment</span>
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
          <CardTitle className="text-base">Filters</CardTitle>
          <CardDescription>Filter the ledger by variation and date range.</CardDescription>
        </CardHeader>
        <CardContent className="grid grid-cols-1 gap-3 md:grid-cols-4 md:items-end">
          <div className="space-y-1">
            <Label className="text-xs">Variation</Label>
            <Select value={selectedVariation} onValueChange={setSelectedVariation}>
              <SelectTrigger>
                <SelectValue placeholder="All variations" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={ALL_VARIATIONS}>All variations</SelectItem>
                {variationOptions.map((opt) => (
                  <SelectItem key={opt.value} value={opt.value}>
                    {opt.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1">
            <Label className="text-xs">From</Label>
            <Input type="date" value={dateFrom} onChange={(e) => setDateFrom(e.target.value)} />
          </div>
          <div className="space-y-1">
            <Label className="text-xs">To</Label>
            <Input type="date" value={dateTo} onChange={(e) => setDateTo(e.target.value)} />
          </div>
          <div className="flex justify-end">
            <Button onClick={handleFilter} disabled={loading}>
              {loading ? "Loading..." : "Apply"}
            </Button>
          </div>
        </CardContent>
      </Card>

      {summary && (
        <div className="rounded-lg border bg-card px-4 py-4 shadow-sm">
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            <div className="space-y-1">
              <div className={ledgerLabelClass}>Opening</div>
              <div className="text-xl font-semibold tabular-nums text-foreground">{summary.openingQty}</div>
            </div>
            <div className="space-y-1">
              <div className={ledgerLabelClass}>Total In</div>
              <div className="text-xl font-semibold tabular-nums text-emerald-600 dark:text-emerald-400">
                {summary.totalIn}
              </div>
            </div>
            <div className="space-y-1">
              <div className={ledgerLabelClass}>Total Out</div>
              <div className="text-xl font-semibold tabular-nums text-red-600 dark:text-red-400">
                {summary.totalOut}
              </div>
            </div>
            <div className="space-y-1">
              <div className={ledgerLabelClass}>Closing</div>
              <div className="text-xl font-semibold tabular-nums text-foreground">{summary.closingQty}</div>
            </div>
          </div>
        </div>
      )}

      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base">Ledger entries</CardTitle>
          <CardDescription className="text-xs">
            Movements in the selected range (kg). Balance is running total.
          </CardDescription>
        </CardHeader>
        <CardContent className="overflow-x-auto p-0">
          <Table>
            <TableHeader>
              <TableRow className="border-0 hover:bg-transparent">
                <TableHead className={ledgerTableHeadClass}>Date</TableHead>
                <TableHead className={ledgerTableHeadClass}>Variation</TableHead>
                <TableHead className={ledgerTableHeadClass}>Type</TableHead>
                <TableHead className={ledgerTableHeadClass}>Voucher</TableHead>
                <TableHead className={ledgerTableHeadClass}>Party</TableHead>
                <TableHead className={`${ledgerTableHeadClass} text-right`}>Qty In</TableHead>
                <TableHead className={`${ledgerTableHeadClass} text-right`}>Qty Out</TableHead>
                <TableHead className={`${ledgerTableHeadClass} text-right`}>Balance</TableHead>
                <TableHead className={ledgerTableHeadClass}>Narration</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={9} className="py-6 text-center text-sm text-muted-foreground">
                    {loading ? "Loading..." : "No ledger entries in this range."}
                  </TableCell>
                </TableRow>
              ) : (
                rows.map((r) => (
                  <TableRow key={r.id}>
                    <TableCell className="tabular-nums">
                      {formatISODateToDDMMYYYY(r.entryDate) || "-"}
                    </TableCell>
                    <TableCell>{r.variationLabel ?? "-"}</TableCell>
                    <TableCell>{entryTypeLabel[r.entryType] ?? r.entryType}</TableCell>
                    <TableCell>{r.voucherNo ?? "-"}</TableCell>
                    <TableCell>{r.partyName ?? "-"}</TableCell>
                    <TableCell
                      className={cn(
                        "text-right tabular-nums",
                        r.qtyIn > 0 && "font-medium text-emerald-600 dark:text-emerald-400",
                      )}
                    >
                      {r.qtyIn > 0 ? r.qtyIn : "—"}
                    </TableCell>
                    <TableCell
                      className={cn(
                        "text-right tabular-nums",
                        r.qtyOut > 0 && "font-medium text-red-600 dark:text-red-400",
                      )}
                    >
                      {r.qtyOut > 0 ? r.qtyOut : "—"}
                    </TableCell>
                    <TableCell className="text-right font-semibold tabular-nums">{r.balanceQty}</TableCell>
                    <TableCell className="max-w-[14rem] truncate text-sm text-muted-foreground sm:max-w-none sm:whitespace-normal">
                      {r.narration ?? ""}
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {adjOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <Card className="w-full max-w-md">
            <CardHeader>
              <CardTitle>Stock adjustment</CardTitle>
              <CardDescription>
                Positive qty increases stock, negative decreases. Backdate allowed.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="space-y-1">
                <Label className="text-xs">Variation</Label>
                <Select value={adjVariation} onValueChange={setAdjVariation}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select variation" />
                  </SelectTrigger>
                  <SelectContent>
                    {variationOptions.map((opt) => (
                      <SelectItem key={opt.value} value={opt.value}>
                        {opt.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div className="space-y-1">
                  <Label className="text-xs">Qty (signed)</Label>
                  <Input
                    type="number"
                    step="0.001"
                    value={adjQty}
                    onChange={(e) => setAdjQty(e.target.value)}
                    placeholder="e.g. -5"
                  />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs">Date</Label>
                  <Input type="date" value={adjDate} onChange={(e) => setAdjDate(e.target.value)} />
                </div>
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Narration</Label>
                <Input
                  value={adjNarration}
                  onChange={(e) => setAdjNarration(e.target.value)}
                  placeholder="optional reason"
                />
              </div>
            </CardContent>
            <CardContent className="flex justify-end gap-2 pt-0">
              <Button variant="outline" onClick={() => setAdjOpen(false)} disabled={adjBusy}>
                Cancel
              </Button>
              <Button onClick={handlePostAdjust} disabled={adjBusy}>
                {adjBusy ? "Saving..." : "Post adjustment"}
              </Button>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  )
}
