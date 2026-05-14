import { useEffect, useMemo, useState } from "react"
import { useSearchParams } from "react-router-dom"
import { ItemLedgerPanel } from "@/components/item-ledger-panel"
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { getItemsByGroupForMenu, type MenuItem } from "@/lib/item-api"

const NO_ITEM = "__none__"

export default function RmFilmLedger() {
  const [searchParams, setSearchParams] = useSearchParams()
  const itemIdParam = searchParams.get("itemId") ?? ""
  const [menuItems, setMenuItems] = useState<MenuItem[]>([])

  useEffect(() => {
    getItemsByGroupForMenu("rm film")
      .then(setMenuItems)
      .catch(() => setMenuItems([]))
  }, [])

  const sorted = useMemo(
    () => [...menuItems].sort((a, b) => a.item_code.localeCompare(b.item_code)),
    [menuItems],
  )

  const selectedId = itemIdParam ? parseInt(itemIdParam, 10) : NaN
  const validId = !Number.isNaN(selectedId) && sorted.some((i) => i.id === selectedId)

  return (
    <div className="px-6 pt-2 pb-6">
      <div className="mb-6">
        <h1 className="text-lg font-bold sm:text-xl">RM film ledger</h1>
        <p className="mt-2 text-sm text-gray-600 dark:text-gray-400">
          Quantity ledger by size and micron (kg) for RM film items. Choose an item below.
        </p>
      </div>

      <div className="mb-6 max-w-md space-y-2">
        <Label htmlFor="rm-film-ledger-item">RM film item *</Label>
        <Select
          value={validId ? itemIdParam : NO_ITEM}
          onValueChange={(v) => {
            if (v === NO_ITEM) setSearchParams({})
            else setSearchParams({ itemId: v })
          }}
        >
          <SelectTrigger id="rm-film-ledger-item" className="w-full sm:w-[320px]">
            <SelectValue placeholder="Select item" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={NO_ITEM}>Select item…</SelectItem>
            {sorted.map((it) => (
              <SelectItem key={it.id} value={String(it.id)}>
                {it.item_code} — {it.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {validId && <ItemLedgerPanel key={selectedId} itemId={selectedId} showBack={false} />}
    </div>
  )
}
