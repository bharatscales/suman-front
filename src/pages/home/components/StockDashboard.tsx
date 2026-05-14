import { BarChart3, Box, ClipboardList } from "lucide-react"

import { Button } from "@/components/ui/button"

type StockDashboardProps = {
  onNavigate: (path: string) => void
}

/** Stock dept home — quantity-based ledger; legacy roll/issue report tiles removed. */
export function StockDashboard({ onNavigate }: StockDashboardProps) {
  return (
    <div className="px-6 pt-2 pb-6">
      <div className="mb-6">
        <h1 className="text-xl font-bold">Home Dashboard</h1>
        <p className="text-sm text-gray-600 dark:text-gray-400 mt-2">
          Welcome to Production ERP
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 max-w-4xl">
        <Button
          type="button"
          variant="outline"
          className="h-24 flex flex-col items-center justify-center gap-2 text-base"
          onClick={() => onNavigate("/manufacturing/stock-entry")}
        >
          <Box className="h-6 w-6" />
          <span>Purchase</span>
        </Button>
        <Button
          type="button"
          variant="outline"
          className="h-24 flex flex-col items-center justify-center gap-2 text-base"
          onClick={() => onNavigate("/manufacturing/reports")}
        >
          <BarChart3 className="h-6 w-6" />
          <span>Reports</span>
        </Button>
        <Button
          type="button"
          variant="outline"
          className="h-24 flex flex-col items-center justify-center gap-2 text-base"
          onClick={() => onNavigate("/masters/item")}
        >
          <ClipboardList className="h-6 w-6" />
          <span>Items</span>
        </Button>
      </div>

      <p className="text-sm text-muted-foreground mt-6 max-w-md">
        Use <strong>Reports</strong> for RM film / ink / adhesive / chemical stock and issued reports.
        RM film quantity ledger: <strong>Manufacturing → Ledger → RM film ledger</strong>.
        Other items: <strong>Masters → Item</strong>, row menu → <strong>Item ledger</strong>.
        Record supplier receipts under <strong>Purchase</strong>.
      </p>
    </div>
  )
}
