import { useEffect, useRef, useState } from "react"
import { useNavigate } from "react-router-dom"
import { ArrowLeft } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { CreatableCombobox, type CreatableOption } from "@/components/ui/creatable-combobox"
import api from "@/lib/axios"
import { createItem, type ItemPayload, type VariationInput } from "@/lib/item-api"
import { getPartyCustomers } from "@/lib/party-api"
import { useAuth } from "@/contexts/AuthContext"
import { VariationGrid, variationGroupSupportsVariations } from "@/components/variation-grid"
import { isRmItemGroup } from "@/lib/rm-item-groups"

type ItemForm = {
  itemCode: string
  itemName: string
  itemGroup: string
  partyId: string
  uom: string
  density: string
}

const fallbackItemGroups: CreatableOption[] = [
  { value: "rm film", label: "RM Film" },
  { value: "rm ink/adhesive/chemicals", label: "RM Ink/Adhesive/Chemicals" },
  { value: "fg variety", label: "FG Variety" },
  { value: "ink", label: "Ink" },
  { value: "adhesive", label: "Adhesive" },
  { value: "chemical", label: "Chemical" },
]

export default function ItemNew() {
  const navigate = useNavigate()
  const { user } = useAuth()
  const canCreate = user?.role === "admin" || user?.role === "superuser"

  const [formData, setFormData] = useState<ItemForm>({
    itemCode: "",
    itemName: "",
    itemGroup: "",
    partyId: "",
    uom: "",
    density: "",
  })
  const [variationsDraft, setVariationsDraft] = useState<VariationInput[]>([])
  const [formErrors, setFormErrors] = useState<Partial<Record<keyof ItemForm, string>>>({})
  const [itemGroupOptions, setItemGroupOptions] = useState<CreatableOption[]>(fallbackItemGroups)
  const [partyOptions, setPartyOptions] = useState<CreatableOption[]>([])
  const [uomOptions, setUomOptions] = useState<CreatableOption[]>([{ value: "Nos", label: "Nos" }])
  const [uomMap, setUomMap] = useState<Map<string, number>>(new Map())
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const firstFieldRef = useRef<HTMLInputElement | null>(null)

  useEffect(() => {
    if (!canCreate) {
      navigate("/masters/item", { replace: true })
    }
  }, [canCreate, navigate])

  const fetchUomsWithIds = async () => {
    try {
      const response = await api.get<Array<{ id: number; uom: string }>>("/meta/uoms-with-ids")
      const uoms = response.data
      setUomMap(new Map(uoms.map((u) => [u.uom, u.id])))
      setUomOptions(uoms.map((u) => ({ value: u.uom, label: u.uom })))
    } catch {
      const uomsResponse = await api.get<string[]>("/meta/uoms")
      setUomOptions(uomsResponse.data.map((u) => ({ value: u, label: u })))
    }
  }

  const fetchParties = async () => {
    try {
      const data = await getPartyCustomers()
      setPartyOptions(data.map((p) => ({ value: p.id.toString(), label: p.partyCode })))
    } catch (err) {
      console.error("Failed to load parties:", err)
    }
  }

  useEffect(() => {
    const fetchItemGroups = async () => {
      try {
        const response = await api.get<string[]>("/meta/item-groups")
        const labelMap: Record<string, string> = {
          "rm film": "RM Film",
          "rm ink/adhesive/chemicals": "RM Ink/Adhesive/Chemicals",
          "fg variety": "FG Variety",
        }
        const options = response.data.map((value) => ({
          value,
          label: labelMap[value] || value.replace(/^rm\b/i, "RM").replace(/^fg\b/i, "FG"),
        }))
        if (options.length > 0) setItemGroupOptions(options)
      } catch {
        setItemGroupOptions(fallbackItemGroups)
      }
    }

    fetchItemGroups()
    fetchUomsWithIds()
    fetchParties()
    requestAnimationFrame(() => firstFieldRef.current?.focus())
  }, [])

  const getUomId = (uomName: string): number | undefined => {
    if (!uomName.trim()) return undefined
    return uomMap.get(uomName.trim())
  }

  const handleInputChange = (field: keyof ItemForm, value: string) => {
    setFormData((prev) => {
      if (field === "itemCode") {
        const shouldSyncName = !prev.itemName.trim() || prev.itemName === prev.itemCode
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
    if (field === "itemGroup") setVariationsDraft([])
    if (formErrors[field]) setFormErrors((prev) => ({ ...prev, [field]: undefined }))
  }

  const handleCreateUom = async (label: string) => {
    const trimmed = label.trim()
    if (!trimmed) return
    try {
      const response = await api.post<{ id: number; uom: string }>("/meta/uoms", { uom: trimmed })
      const value = response.data.uom
      const id = response.data.id
      if (id) setUomMap((prev) => new Map(prev).set(value, id))
      setUomOptions((prev) =>
        prev.some((o) => o.value.toLowerCase() === value.toLowerCase())
          ? prev
          : [...prev, { value, label: value }],
      )
      handleInputChange("uom", value)
    } catch (e) {
      console.error("Failed to create UOM:", e)
    }
  }

  const validateForm = (): boolean => {
    const errors: Partial<Record<keyof ItemForm, string>> = {}
    if (!formData.itemCode.trim()) errors.itemCode = "Item code is required"
    if (!formData.itemGroup.trim()) errors.itemGroup = "Item group is required"
    if (formData.itemGroup.trim() === "fg variety" && !formData.partyId.trim()) {
      errors.partyId = "Customer is required for FG Variety"
    }
    if (!formData.uom.trim()) errors.uom = "Default unit of measure is required"
    setFormErrors(errors)
    return Object.keys(errors).length === 0
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!validateForm()) return

    const group = formData.itemGroup.trim()
    const supportsVariations = variationGroupSupportsVariations(group)

    if (group === "rm film") {
      if (variationsDraft.length === 0) {
        setError("RM Film items need at least one variation (size + micron).")
        return
      }
      for (let i = 0; i < variationsDraft.length; i++) {
        const v = variationsDraft[i]
        if (v.size == null || v.micron == null) {
          setError(`Variation #${i + 1}: size and micron are required.`)
          return
        }
      }
    } else if (group === "ink") {
      for (let i = 0; i < variationsDraft.length; i++) {
        const v = variationsDraft[i]
        if (!v.color || !v.color.trim()) {
          setError(`Variation #${i + 1}: color is required for ink.`)
          return
        }
      }
    }

    if (supportsVariations && isRmItemGroup(group)) {
      for (let i = 0; i < variationsDraft.length; i++) {
        const v = variationsDraft[i]
        if (v.lowQuantity != null && (Number.isNaN(v.lowQuantity) || v.lowQuantity < 0)) {
          setError(`Variation #${i + 1}: low quantity must be empty or a non-negative number.`)
          return
        }
      }
    }

    let densityPayload: number | null | undefined = undefined
    if (group === "rm film") {
      const ds = formData.density.trim()
      if (ds !== "") {
        const n = Number(ds)
        if (Number.isNaN(n)) {
          setError("Density must be a valid number.")
          return
        }
        densityPayload = n
      } else {
        densityPayload = null
      }
    }

    setIsSubmitting(true)
    setError(null)

    try {
      const uomId = getUomId(formData.uom)
      const payload: ItemPayload = {
        itemCode: formData.itemCode.trim(),
        itemName: formData.itemName.trim() || formData.itemCode.trim(),
        itemGroup: group,
        partyId: formData.partyId.trim() ? parseInt(formData.partyId, 10) : undefined,
        uomId,
        variations: supportsVariations ? variationsDraft : undefined,
      }
      if (densityPayload !== undefined) payload.density = densityPayload

      await createItem(payload)
      navigate("/masters/item", { replace: false })
    } catch (err: any) {
      const msg = err.response?.data?.detail || "Failed to create item. Please try again."
      setError(typeof msg === "string" ? msg : "Failed to create item. Please try again.")
      if (err.response?.status === 400 && String(err.response?.data?.detail).includes("already exists")) {
        setFormErrors({ itemCode: "Item code already exists" })
      }
    } finally {
      setIsSubmitting(false)
    }
  }

  if (!canCreate) return null

  return (
    <div className="mx-auto max-w-4xl px-6 pb-10 pt-2">
      <div className="mb-6">
        <Button type="button" variant="outline" size="sm" className="mb-4 gap-2" onClick={() => navigate("/masters/item")}>
          <ArrowLeft className="h-4 w-4" />
          Back to items
        </Button>
        <h1 className="text-xl font-bold tracking-tight sm:text-2xl">Add item</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Create item with variations and opening stock where applicable.
        </p>
      </div>

      {error && (
        <div className="mb-4 rounded-lg border border-red-200 bg-red-50 p-4 dark:border-red-800 dark:bg-red-900/20">
          <p className="text-sm text-red-600 dark:text-red-300">{error}</p>
        </div>
      )}

      <Card>
        <CardHeader>
          <CardTitle>Item details</CardTitle>
          <CardDescription>Fields marked * are required.</CardDescription>
        </CardHeader>
        <form onSubmit={handleSubmit}>
          <CardContent className="space-y-8">
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="new-itemCode">Item code *</Label>
                <Input
                  id="new-itemCode"
                  ref={firstFieldRef}
                  value={formData.itemCode}
                  onChange={(e) => handleInputChange("itemCode", e.target.value)}
                  placeholder="Enter item code"
                  className={formErrors.itemCode ? "border-red-500" : ""}
                />
                {formErrors.itemCode && <p className="text-sm text-red-500">{formErrors.itemCode}</p>}
              </div>
              <div className="space-y-2">
                <Label htmlFor="new-itemName">Item name</Label>
                <Input
                  id="new-itemName"
                  value={formData.itemName}
                  onChange={(e) => handleInputChange("itemName", e.target.value)}
                  placeholder="Enter item name"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
              <div className="space-y-2">
                <Label>Item group *</Label>
                <CreatableCombobox
                  options={itemGroupOptions}
                  value={formData.itemGroup || null}
                  onValueChange={(value) => handleInputChange("itemGroup", value ?? "")}
                  placeholder="Select item group"
                  searchPlaceholder="Search item group..."
                />
                {formErrors.itemGroup && <p className="text-sm text-red-500">{formErrors.itemGroup}</p>}
              </div>

              {formData.itemGroup === "fg variety" && (
                <div className="space-y-2">
                  <Label>Customer *</Label>
                  <CreatableCombobox
                    options={partyOptions}
                    value={formData.partyId || null}
                    onValueChange={(value) => handleInputChange("partyId", value ?? "")}
                    placeholder="Select customer"
                    searchPlaceholder="Search customer..."
                  />
                  {formErrors.partyId && <p className="text-sm text-red-500">{formErrors.partyId}</p>}
                </div>
              )}

              <div className="space-y-2 sm:col-span-2">
                <Label>Default unit of measure *</Label>
                <CreatableCombobox
                  options={uomOptions}
                  value={formData.uom || null}
                  onValueChange={(value) => handleInputChange("uom", value ?? "")}
                  onCreateOption={handleCreateUom}
                  placeholder="Select unit of measure"
                  searchPlaceholder="Search unit of measure..."
                  createLabel="Create a new UOM"
                />
                {formErrors.uom && <p className="text-sm text-red-500">{formErrors.uom}</p>}
              </div>

              {formData.itemGroup.trim() === "rm film" && (
                <div className="space-y-2 sm:col-span-2">
                  <Label htmlFor="new-density">Density</Label>
                  <Input
                    id="new-density"
                    type="number"
                    step="0.0001"
                    value={formData.density}
                    onChange={(e) => handleInputChange("density", e.target.value)}
                    placeholder="Optional (e.g. g/cm³)"
                  />
                </div>
              )}
            </div>

            <VariationGrid
              itemGroup={formData.itemGroup}
              rows={variationsDraft}
              onChange={setVariationsDraft}
              disabled={isSubmitting}
            />

            <div className="flex flex-col-reverse gap-2 border-t pt-6 sm:flex-row sm:justify-end">
              <Button type="button" variant="outline" onClick={() => navigate("/masters/item")} disabled={isSubmitting}>
                Cancel
              </Button>
              <Button type="submit" disabled={isSubmitting}>
                {isSubmitting ? "Saving…" : "Create item"}
              </Button>
            </div>
          </CardContent>
        </form>
      </Card>
    </div>
  )
}
