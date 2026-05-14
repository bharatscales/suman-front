import { useNavigate } from "react-router-dom"
import { ClipboardList } from "lucide-react"
import { Button } from "@/components/ui/button"
import { rmReportBlocks } from "@/pages/home/constants"

export default function Reports() {
  const navigate = useNavigate()

  return (
    <div className="px-6 pt-2 pb-6">
      <div className="mb-6">
        <h1 className="text-lg sm:text-xl font-bold">Reports</h1>
        <p className="text-sm text-gray-600 dark:text-gray-400 mt-2">
          RM film, ink, adhesive, and chemical stock and issue reports.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 max-w-6xl">
        {rmReportBlocks.map(({ label, icon: Icon, path }) => (
          <Button
            key={path}
            type="button"
            variant="outline"
            className="h-auto min-h-[4.5rem] flex-col items-center justify-center gap-2 px-3 py-4 text-center text-sm font-medium"
            onClick={() => navigate(path)}
          >
            <Icon className="h-5 w-5 shrink-0" />
            <span className="leading-snug">{label}</span>
          </Button>
        ))}
      </div>

      <p className="text-sm text-muted-foreground mt-8 max-w-lg flex gap-2">
        <ClipboardList className="h-4 w-4 shrink-0 mt-0.5" />
        <span>
          For <strong>RM film</strong> quantity ledger (by variation), use{" "}
          <strong>Manufacturing → Ledger → RM film ledger</strong>. Other items:{" "}
          <strong>Masters → Item</strong> → row menu <strong>Item ledger</strong>.
        </span>
      </p>
    </div>
  )
}
