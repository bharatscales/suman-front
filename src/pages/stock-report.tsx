import { useEffect, useState, useMemo, useCallback, useRef } from "react"
import { useSearchParams } from "react-router-dom"
import { RefreshCw, ChevronDown, FileSpreadsheet, Send } from "lucide-react"
import { DataTable } from "@/components/data-table"
import { getRollsStockColumns, type RollsStockRow } from "@/components/columns/rolls-stock-columns"
import { getAllRollsStock, exportRollsStockItemWiseXlsx, exportRollsStockSummaryXlsx, bulkIssueRollsStock } from "@/lib/rolls-stock-api"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { getItems, type Item } from "@/lib/item-api"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { formatLocalDateDDMMYYYY } from "@/lib/date-local"

const PAGE_SIZE = 100

const ROLL_FILTER_ALL = "__all__"

export default function StockReport() {
  const [searchParams, setSearchParams] = useSearchParams()
  const itemCodeFilter = searchParams.get("itemCode") ?? undefined
  const [rollsStock, setRollsStock] = useState<RollsStockRow[]>([])
  const [items, setItems] = useState<Item[]>([])
  const [hasMore, setHasMore] = useState(true)
  const [isLoading, setIsLoading] = useState(true)
  const [isLoadingMore, setIsLoadingMore] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [isExporting, setIsExporting] = useState(false)
  const [isIssuing, setIsIssuing] = useState(false)
  const [tableKey, setTableKey] = useState(0)
  const nextSkipRef = useRef(0)
  const itemCustomerMap = useMemo(() => {
    const map: Record<string, string> = {}
    for (const item of items) {
      if (item.partyName) {
        map[item.itemCode] = item.partyName
      }
    }
    return map
  }, [items])

  const rmFilmItems = useMemo(
    () => items.filter((i) => i.itemGroup.toLowerCase() === "rm film"),
    [items],
  )

  const filteredRollsStock = useMemo(() => {
    const withCustomer: RollsStockRow[] = rollsStock.map((row) => ({
      ...row,
      customerName: itemCustomerMap[row.itemCode] ?? row.customerName ?? null,
    }))
    if (!itemCodeFilter) return withCustomer
    return withCustomer.filter((row) => row.itemCode === itemCodeFilter)
  }, [rollsStock, itemCodeFilter, itemCustomerMap])

  const fetchRollsStock = useCallback(async (reset = true) => {
    try {
      if (reset) {
        setIsLoading(true)
        setHasMore(true)
        nextSkipRef.current = 0
      }
      setError(null)
      const start = reset ? 0 : nextSkipRef.current
      const limit = PAGE_SIZE
      const data = await getAllRollsStock(start, limit, false, "virgin_rm")
      if (reset) {
        setRollsStock(data)
        nextSkipRef.current = data.length
      } else {
        setRollsStock((prev) => [...prev, ...data])
        nextSkipRef.current = start + data.length
      }
      setHasMore(data.length === limit)
    } catch (err: unknown) {
      console.error("Error fetching rolls stock:", err)
      setError("Failed to load film stock")
      if (reset) setRollsStock([])
    } finally {
      setIsLoading(false)
      setIsLoadingMore(false)
    }
  }, [])

  const loadMore = useCallback(() => {
    if (!hasMore || isLoadingMore || isLoading) return
    setIsLoadingMore(true)
    fetchRollsStock(false)
  }, [hasMore, isLoadingMore, isLoading, fetchRollsStock])

  useEffect(() => {
    fetchRollsStock()
  }, [])

  useEffect(() => {
    getItems(0, 1000)
      .then(setItems)
      .catch(() => setItems([]))
  }, [])

  const handleRefresh = () => {
    fetchRollsStock()
  }

  const handleBulkIssue = useCallback(
    async (selectedRows: RollsStockRow[]) => {
      if (selectedRows.length === 0) return
      try {
        setIsIssuing(true)
        setError(null)
        await bulkIssueRollsStock(selectedRows.map((r) => r.id))
        await fetchRollsStock()
        setTableKey((k) => k + 1)
      } catch (err) {
        console.error("Bulk issue failed:", err)
        setError("Failed to issue selected rolls. Please try again.")
      } finally {
        setIsIssuing(false)
      }
    },
    [fetchRollsStock],
  )

  const handleItemWiseExportXlsx = async () => {
    try {
      setIsExporting(true)
      const blob = await exportRollsStockItemWiseXlsx(false, "virgin_rm")
      const url = URL.createObjectURL(blob)
      const a = document.createElement("a")
      a.href = url
      a.download = `Rm-Film-Stock-ItemWise-${formatLocalDateDDMMYYYY(new Date())}.xlsx`
      document.body.appendChild(a)
      a.click()
      document.body.removeChild(a)
      URL.revokeObjectURL(url)
    } catch (err) {
      console.error("Export failed:", err)
      setError("Export failed. Please try again.")
    } finally {
      setIsExporting(false)
    }
  }

  const handleSummaryExportXlsx = async () => {
    try {
      setIsExporting(true)
      const blob = await exportRollsStockSummaryXlsx(itemCodeFilter, false, "virgin_rm")
      const url = URL.createObjectURL(blob)
      const a = document.createElement("a")
      a.href = url
      const dateStr = formatLocalDateDDMMYYYY(new Date())
      a.download =
        itemCodeFilter != null && itemCodeFilter.trim() !== ""
          ? `${itemCodeFilter.trim()}_summary_${dateStr}.xlsx`
          : `Rm-Film-Stock-Summary-${dateStr}.xlsx`
      document.body.appendChild(a)
      a.click()
      document.body.removeChild(a)
      URL.revokeObjectURL(url)
    } catch (err) {
      console.error("Export failed:", err)
      setError("Export failed. Please try again.")
    } finally {
      setIsExporting(false)
    }
  }

  if (isLoading) {
    return (
      <div className="px-6 pt-2 pb-6">
        <div className="mb-6">
          <h1 className="text-lg sm:text-xl font-bold">
            Rm Film Stock{itemCodeFilter ? ` — ${itemCodeFilter}` : ""}
          </h1>
          <p className="text-sm text-gray-600 dark:text-gray-400 mt-2">
            {itemCodeFilter
              ? `Viewing virgin RM film stock for item: ${itemCodeFilter}`
              : "View and analyze RM film stock (virgin RM stage only)."}
          </p>
        </div>
        <div className="flex items-center justify-center h-64">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-green-500 mx-auto mb-4"></div>
            <p className="text-gray-600 dark:text-gray-400">Loading film stock...</p>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="px-6 pt-2 pb-6">
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-lg sm:text-xl font-bold">
            Rm Film Stock{itemCodeFilter ? ` — ${itemCodeFilter}` : ""}
          </h1>
          <p className="text-sm text-gray-600 dark:text-gray-400 mt-2">
            {itemCodeFilter
              ? `Viewing virgin RM film stock for item: ${itemCodeFilter}`
              : "View and analyze RM film stock (virgin RM stage only)."}
          </p>
        </div>
        <div className="flex flex-col items-stretch gap-3 sm:flex-row sm:items-center sm:gap-2">
          <div className="flex min-w-[14rem] flex-col gap-1 sm:mr-2">
            <Label className="text-xs text-muted-foreground">Filter rolls by item</Label>
            <Select
              value={itemCodeFilter ?? ROLL_FILTER_ALL}
              onValueChange={(v) => {
                if (v === ROLL_FILTER_ALL) setSearchParams({})
                else setSearchParams({ itemCode: v })
              }}
            >
              <SelectTrigger className="h-9 w-full sm:w-[220px]">
                <SelectValue placeholder="All items" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={ROLL_FILTER_ALL}>All items</SelectItem>
                {[...rmFilmItems]
                  .sort((a, b) => a.itemCode.localeCompare(b.itemCode))
                  .map((it) => (
                    <SelectItem key={it.id} value={it.itemCode}>
                      {it.itemCode} — {it.itemName}
                    </SelectItem>
                  ))}
              </SelectContent>
            </Select>
          </div>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" size="sm">
                Export
                <ChevronDown className="ml-2 h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              {!itemCodeFilter && (
                <DropdownMenuItem
                  onClick={handleItemWiseExportXlsx}
                  disabled={isExporting}
                >
                  <FileSpreadsheet className="mr-2 h-4 w-4" />
                  {isExporting ? "Exporting..." : "Item wise export .xlsx"}
                </DropdownMenuItem>
              )}
              <DropdownMenuItem
                onClick={handleSummaryExportXlsx}
                disabled={isExporting}
              >
                <FileSpreadsheet className="mr-2 h-4 w-4" />
                {isExporting ? "Exporting..." : "Summary .xlsx"}
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
          <Button onClick={handleRefresh} variant="outline" size="sm">
            <RefreshCw className="h-4 w-4" />
            <span className="hidden sm:inline ml-2">Refresh</span>
          </Button>
        </div>
      </div>

      {error && (
        <div className="mb-4 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg p-4">
          <p className="text-red-600 dark:text-red-300 text-sm">{error}</p>
          <Button onClick={handleRefresh} variant="outline" size="sm" className="mt-2">
            <RefreshCw className="h-4 w-4 mr-2" />
            Try Again
          </Button>
        </div>
      )}

      {!error && (
        <DataTable
          key={tableKey}
          columns={getRollsStockColumns()}
          data={filteredRollsStock}
          getRowId={(row) => String(row.id)}
          scrollable
          scrollHeight="80vh"
          onLoadMore={loadMore}
          isLoadingMore={isLoadingMore}
          hasMore={hasMore}
          bulkActions={(selectedRows) => (
            <Button
              size="sm"
              variant="default"
              onClick={() => handleBulkIssue(selectedRows)}
              disabled={isIssuing}
            >
              <Send className="h-4 w-4 mr-2" />
              {isIssuing ? "Issuing..." : `Issue selected (${selectedRows.length})`}
            </Button>
          )}
        />
      )}
    </div>
  )
}
