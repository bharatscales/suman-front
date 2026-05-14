import { useEffect, useState } from "react"
import { useNavigate } from "react-router-dom"
import { Plus, RefreshCw, X } from "lucide-react"
import { DataTable } from "@/components/data-table"
import { getItemColumns, type Item } from "@/components/columns/item-columns"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { CreatableCombobox, type CreatableOption } from "@/components/ui/creatable-combobox"
import api from "@/lib/axios"
import { getItems, deleteItem, updateItem, type ItemPayload } from "@/lib/item-api"
import { getPartyCustomers } from "@/lib/party-api"
import { useAuth } from "@/contexts/AuthContext"
import { VariationManagerDialog } from "@/components/variation-manager-dialog"

type ItemForm = {
  itemCode: string
  itemName: string
  itemGroup: string
  partyId: string
  uom: string
  density: string
}

export default function Item() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const canEdit = user?.role === "admin" || user?.role === "superuser"

  const fallbackItemGroups: CreatableOption[] = [
    { value: "rm film", label: "RM Film" },
    { value: "rm ink/adhesive/chemicals", label: "RM Ink/Adhesive/Chemicals" },
    { value: "fg variety", label: "FG Variety" },
    { value: "ink", label: "Ink" },
    { value: "adhesive", label: "Adhesive" },
    { value: "chemical", label: "Chemical" },
  ]
  const fallbackUoms: CreatableOption[] = [{ value: "Nos", label: "Nos" }]
  const [isEditItemOpen, setIsEditItemOpen] = useState(false)
  const [editItemId, setEditItemId] = useState<number | null>(null)
  const [items, setItems] = useState<Item[]>([])
  const [variationsTarget, setVariationsTarget] = useState<Item | null>(null)
  const [editFormData, setEditFormData] = useState<ItemForm>({
    itemCode: "",
    itemName: "",
    itemGroup: "",
    partyId: "",
    uom: "",
    density: "",
  })
  const [editErrors, setEditErrors] = useState<Partial<Record<keyof ItemForm, string>>>({})
  const [itemGroupOptions, setItemGroupOptions] = useState<CreatableOption[]>(fallbackItemGroups)
  const [partyOptions, setPartyOptions] = useState<CreatableOption[]>([])
  const [uomOptions, setUomOptions] = useState<CreatableOption[]>(fallbackUoms)
  const [uomMap, setUomMap] = useState<Map<string, number>>(new Map()) // Map UOM name to ID
  const [isLoading, setIsLoading] = useState(true)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const fetchItems = async () => {
    try {
      setIsLoading(true)
      setError(null)
      const data = await getItems()
      setItems(data)
    } catch (err: any) {
      console.error("Error fetching items:", err)
      setError("Failed to load items. Please try again.")
    } finally {
      setIsLoading(false)
    }
  }

  const fetchUomsWithIds = async () => {
    try {
      const response = await api.get<Array<{ id: number; uom: string }>>("/meta/uoms-with-ids")
      const uoms = response.data
      setUomMap(new Map(uoms.map(u => [u.uom, u.id])))
      setUomOptions(uoms.map(u => ({ value: u.uom, label: u.uom })))
    } catch (error) {
      console.error("Failed to load UOMs:", error)
      // Fallback to string-only endpoint
      const uomsResponse = await api.get<string[]>("/meta/uoms")
      setUomOptions(uomsResponse.data.map(u => ({ value: u, label: u })))
    }
  }

  const getUomId = (uomName: string): number | undefined => {
    if (!uomName.trim()) return undefined
    return uomMap.get(uomName.trim())
  }

  const handleRefresh = () => {
    fetchItems()
  }

  const handleAddItem = () => {
    navigate("/masters/item/new")
  }

  const handleEditItemOpen = (item: Item) => {
    setEditItemId(item.id)
    setEditFormData({
      itemCode: item.itemCode,
      itemName: item.itemName,
      itemGroup: item.itemGroup,
      partyId: item.partyId != null ? String(item.partyId) : "",
      uom: item.uom,
      density:
        item.itemGroup === "rm film" && item.density != null && !Number.isNaN(item.density)
          ? String(item.density)
          : "",
    })
    setEditErrors({})
    setIsEditItemOpen(true)
    void (async () => {
      try {
        const data = await getPartyCustomers()
        const opts = data.map((p) => ({ value: p.id.toString(), label: p.partyCode }))
        if (
          item.itemGroup === "fg variety" &&
          item.partyId != null &&
          !opts.some((o) => o.value === String(item.partyId))
        ) {
          opts.push({
            value: String(item.partyId),
            label: item.partyCode
              ? `${item.partyCode} (not customer/both — change party)`
              : `Party #${item.partyId}`,
          })
        }
        setPartyOptions(opts)
      } catch {
        /* keep options from initial fetch */
      }
    })()
  }

  const handleEditInputChange = (field: keyof ItemForm, value: string) => {
    setEditFormData(prev => {
      if (field === "itemCode") {
        const shouldSyncName =
          !prev.itemName.trim() || prev.itemName === prev.itemCode
        return {
          ...prev,
          itemCode: value,
          itemName: shouldSyncName ? value : prev.itemName,
        }
      }
      if (field === "itemGroup") {
        const g = (value ?? "").trim()
        if (g === "fg variety") {
          return { ...prev, [field]: value, density: "" }
        }
        return {
          ...prev,
          [field]: value,
          partyId: "",
          density: g === "rm film" ? prev.density : "",
        }
      }
      return { ...prev, [field]: value }
    })
    if (editErrors[field]) {
      setEditErrors(prev => ({ ...prev, [field]: undefined }))
    }
  }

  const handleCreateUom = async (label: string) => {
    const trimmed = label.trim()
    if (!trimmed) return
    try {
      const response = await api.post<{ id: number; uom: string }>("/meta/uoms", { uom: trimmed })
      const value = response.data.uom
      const id = response.data.id
      if (id) {
        setUomMap(prev => new Map(prev).set(value, id))
      }
      setUomOptions(prev => {
        if (prev.some(option => option.value.toLowerCase() === value.toLowerCase())) {
          return prev
        }
        return [...prev, { value, label: value }]
      })
      handleEditInputChange("uom", value)
    } catch (error) {
      console.error("Failed to create UOM:", error)
    }
  }

  const validateEditForm = (): boolean => {
    const errors: Partial<Record<keyof ItemForm, string>> = {}

    if (!editFormData.itemCode.trim()) {
      errors.itemCode = "Item code is required"
    }
    if (!editFormData.itemGroup.trim()) {
      errors.itemGroup = "Item group is required"
    }
    if (!editFormData.uom.trim()) {
      errors.uom = "Default unit of measure is required"
    }
    if (editFormData.itemGroup.trim() === "rm film") {
      const ds = editFormData.density.trim()
      if (ds !== "" && Number.isNaN(Number(ds))) {
        errors.density = "Density must be a valid number"
      }
    }
    if (editFormData.itemGroup.trim() === "fg variety" && !editFormData.partyId.trim()) {
      errors.partyId = "Customer is required for FG Variety"
    }
    // Item code uniqueness will be checked by API

    setEditErrors(errors)
    return Object.keys(errors).length === 0
  }

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!editItemId || !validateEditForm()) return

    setIsSubmitting(true)
    setError(null)

    try {
      const uomId = getUomId(editFormData.uom)
      const payload: Partial<ItemPayload> = {
        itemCode: editFormData.itemCode.trim(),
        itemName: editFormData.itemName.trim() || editFormData.itemCode.trim(),
        itemGroup: editFormData.itemGroup.trim(),
        partyId: editFormData.partyId.trim() ? parseInt(editFormData.partyId, 10) : null,
        uomId: uomId,
      }
      if (editFormData.itemGroup.trim() === "rm film") {
        const ds = editFormData.density.trim()
        payload.density = ds === "" ? null : Number(ds)
      } else {
        payload.density = null
      }

      const updatedItem = await updateItem(editItemId, payload)
      setItems(prev =>
        prev.map(item =>
          item.id === editItemId ? updatedItem : item
        )
      )
      handleCloseEditModal()
    } catch (err: any) {
      console.error("Error updating item:", err)
      const errorMsg = err.response?.data?.detail || "Failed to update item. Please try again."
      setError(errorMsg)
      if (err.response?.status === 400 && err.response?.data?.detail?.includes("already exists")) {
        setEditErrors({ itemCode: "Item code already exists" })
      }
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleDeleteItem = async (item: Item) => {
    if (!window.confirm(`Delete item "${item.itemCode}"? This cannot be undone.`)) {
      return
    }

    setIsSubmitting(true)
    try {
      await deleteItem(item.id)
      setItems(prev => prev.filter(row => row.id !== item.id))
      setError(null)
    } catch (err: any) {
      console.error("Error deleting item:", err)
      const msg = err.response?.data?.detail ?? "Failed to delete item. Please try again."
      setError(typeof msg === "string" ? msg : "Failed to delete item. Please try again.")
    } finally {
      setIsSubmitting(false)
    }
  }

  useEffect(() => {
    const fetchItemGroups = async () => {
      try {
        const response = await api.get<string[]>("/meta/item-groups")
        // Map backend values to display labels (matching backend enum values exactly)
        const labelMap: Record<string, string> = {
          "rm film": "RM Film",
          "rm ink/adhesive/chemicals": "RM Ink/Adhesive/Chemicals",
          "fg variety": "FG Variety",
        }
        const options = response.data.map((value) => ({
          value, // Use exact backend value (e.g., "rm film")
          label: labelMap[value] || value.replace(/^rm\b/i, "RM").replace(/^fg\b/i, "FG"),
        }))
        if (options.length > 0) {
          setItemGroupOptions(options)
        }
      } catch (error) {
        console.error("Failed to load item groups:", error)
        setItemGroupOptions(fallbackItemGroups)
      }
    }

    fetchItemGroups()
  }, [])

  const fetchParties = async () => {
    try {
      const data = await getPartyCustomers()
      setPartyOptions(data.map((p) => ({ value: p.id.toString(), label: p.partyCode })))
    } catch (err) {
      console.error("Failed to load parties:", err)
    }
  }

  useEffect(() => {
    fetchItems()
    fetchUomsWithIds()
    fetchParties()
  }, [])

  useEffect(() => {
    const fetchUoms = async () => {
      try {
        await fetchUomsWithIds()
      } catch (error) {
        console.error("Failed to load UOMs:", error)
        // Fallback to string-only endpoint
        try {
          const response = await api.get<string[]>("/meta/uoms")
          const options = response.data.map((value) => ({
            value,
            label: value,
          }))
          if (options.length > 0) {
            setUomOptions(options)
          }
        } catch (err) {
          setUomOptions(fallbackUoms)
        }
      }
    }

    fetchUoms()
  }, [])

  const handleCloseEditModal = () => {
    setIsEditItemOpen(false)
    setEditItemId(null)
    setEditFormData({
      itemCode: "",
      itemName: "",
      itemGroup: "",
      partyId: "",
      uom: "",
      density: "",
    })
    setEditErrors({})
  }

  return (
    <div className="px-6 pt-2 pb-6">
      <div className="mb-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-lg sm:text-xl font-bold">Item</h1>
            <p className="text-sm text-gray-600 dark:text-gray-400 mt-2">
              Manage item master data.
            </p>
          </div>
          <div className="flex items-center space-x-2">
            <Button onClick={handleRefresh} variant="outline" size="sm">
              <RefreshCw className="h-4 w-4" />
              <span className="hidden sm:inline">Refresh</span>
            </Button>
            {canEdit && (
              <Button onClick={handleAddItem} size="sm">
                <Plus className="h-4 w-4" />
                <span className="hidden sm:inline">Add Item</span>
              </Button>
            )}
          </div>
        </div>
      </div>

      {error && (
        <div className="mb-4 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg p-4">
          <p className="text-red-600 dark:text-red-300 text-sm">{error}</p>
        </div>
      )}

      {isLoading ? (
        <div className="flex items-center justify-center h-64">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-green-500 mx-auto mb-4"></div>
            <p className="text-gray-600 dark:text-gray-400">Loading items...</p>
          </div>
        </div>
      ) : (
        <div>
          <DataTable
            columns={getItemColumns({
              onEdit: handleEditItemOpen,
              onDelete: handleDeleteItem,
              onOpenVariations: (it) => setVariationsTarget(it),
              onOpenLedger: (it) => navigate(`/masters/item/${it.id}/ledger`),
              canEdit,
            })}
            data={items}
          />
        </div>
      )}

      {items.length === 0 && !isLoading && (
        <div className="text-center py-8">
          <p className="text-gray-500 dark:text-gray-400">
            No items found. Create your first item to get started.
          </p>
        </div>
      )}

      <VariationManagerDialog
        open={variationsTarget !== null}
        itemId={variationsTarget?.id ?? null}
        itemCode={variationsTarget?.itemCode}
        itemGroup={variationsTarget?.itemGroup}
        onClose={() => setVariationsTarget(null)}
      />

      {isEditItemOpen && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <Card className="w-full max-w-2xl">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-4">
              <div>
                <CardTitle>Edit Item</CardTitle>
                <CardDescription>
                  Update the item details.
                </CardDescription>
              </div>
              <Button
                variant="ghost"
                size="sm"
                onClick={handleCloseEditModal}
                className="h-8 w-8 p-0"
              >
                <X className="h-4 w-4" />
              </Button>
            </CardHeader>

            <form onSubmit={handleEditSubmit}>
              <CardContent className="space-y-6">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="edit-itemCode">Item Code *</Label>
                    <Input
                      id="edit-itemCode"
                      value={editFormData.itemCode}
                      onChange={(e) => handleEditInputChange("itemCode", e.target.value)}
                      placeholder="Enter item code"
                      className={editErrors.itemCode ? "border-red-500" : ""}
                    />
                    {editErrors.itemCode && (
                      <p className="text-sm text-red-500">{editErrors.itemCode}</p>
                    )}
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="edit-itemName">Item Name</Label>
                    <Input
                      id="edit-itemName"
                      value={editFormData.itemName}
                      onChange={(e) => handleEditInputChange("itemName", e.target.value)}
                      placeholder="Enter item name"
                      className={editErrors.itemName ? "border-red-500" : ""}
                    />
                    {editErrors.itemName && (
                      <p className="text-sm text-red-500">{editErrors.itemName}</p>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="edit-itemGroup">Item Group *</Label>
                    <CreatableCombobox
                      options={itemGroupOptions}
                      value={editFormData.itemGroup || null}
                      onValueChange={(value) =>
                        handleEditInputChange("itemGroup", value ?? "")
                      }
                      placeholder="Select item group"
                      searchPlaceholder="Search item group..."
                      footerText="Filtered by: Is Group is disabled."
                    />
                    {editErrors.itemGroup && (
                      <p className="text-sm text-red-500">{editErrors.itemGroup}</p>
                    )}
                  </div>

                  {editFormData.itemGroup === "fg variety" && (
                    <div className="space-y-2">
                      <Label htmlFor="edit-partyId">Customer *</Label>
                      <CreatableCombobox
                        options={partyOptions}
                        value={editFormData.partyId || null}
                        onValueChange={(value) =>
                          handleEditInputChange("partyId", value ?? "")
                        }
                        placeholder="Select customer"
                        searchPlaceholder="Search customer..."
                      />
                      {editErrors.partyId && (
                        <p className="text-sm text-red-500">{editErrors.partyId}</p>
                      )}
                    </div>
                  )}

                  <div className="space-y-2">
                    <Label htmlFor="edit-uom">Default Unit of Measure *</Label>
                    <CreatableCombobox
                      options={uomOptions}
                      value={editFormData.uom || null}
                      onValueChange={(value) =>
                        handleEditInputChange("uom", value ?? "")
                      }
                      onCreateOption={handleCreateUom}
                      placeholder="Select unit of measure"
                      searchPlaceholder="Search unit of measure..."
                      createLabel="Create a new UOM"
                    />
                    {editErrors.uom && (
                      <p className="text-sm text-red-500">{editErrors.uom}</p>
                    )}
                  </div>
                </div>

                {editFormData.itemGroup.trim() === "rm film" && (
                  <div className="space-y-2">
                    <Label htmlFor="edit-density">Density</Label>
                    <Input
                      id="edit-density"
                      type="number"
                      step="0.0001"
                      value={editFormData.density}
                      onChange={(e) => handleEditInputChange("density", e.target.value)}
                      placeholder="Optional (e.g. g/cm³)"
                    />
                    {editErrors.density && (
                      <p className="text-sm text-red-500">{editErrors.density}</p>
                    )}
                  </div>
                )}

              </CardContent>

              <CardContent className="flex gap-2 mt-6">
                <Button
                  type="button"
                  variant="outline"
                  onClick={handleCloseEditModal}
                  className="flex-1"
                  disabled={isSubmitting}
                >
                  Cancel
                </Button>
                <Button type="submit" className="flex-1" disabled={isSubmitting}>
                  {isSubmitting ? "Saving..." : "Save Changes"}
                </Button>
              </CardContent>
            </form>
          </Card>
        </div>
      )}
    </div>
  )
}

