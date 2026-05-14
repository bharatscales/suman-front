import { useParams } from "react-router-dom"
import { ItemLedgerPanel } from "@/components/item-ledger-panel"

export default function ItemLedger() {
  const params = useParams<{ itemId?: string; id?: string }>()
  const rawId = params.itemId ?? params.id
  const itemId = rawId ? parseInt(rawId, 10) : NaN

  if (Number.isNaN(itemId)) {
    return (
      <div className="p-6 text-sm text-muted-foreground">
        Invalid item id.
      </div>
    )
  }

  return <ItemLedgerPanel itemId={itemId} showBack />
}
