import api from "./axios"

export type VariationResponse = {
  id: number
  item_id: number
  item_code?: string | null
  item_name?: string | null
  item_group?: string | null
  size?: number | null
  micron?: number | null
  color?: string | null
  spec_label?: string | null
  opening_qty: number
  opening_date?: string | null
  current_qty: number
  low_quantity?: number | null
  is_active: boolean
  created_by?: number | null
  created_at?: string
}

export type Variation = {
  id: number
  itemId: number
  itemCode?: string | null
  itemName?: string | null
  itemGroup?: string | null
  size?: number | null
  micron?: number | null
  color?: string | null
  specLabel?: string | null
  openingQty: number
  openingDate?: string | null
  currentQty: number
  lowQuantity?: number | null
  isActive: boolean
}

export type VariationPayload = {
  size?: number | null
  micron?: number | null
  color?: string | null
  lowQuantity?: number | null
  openingQty?: number
  openingDate?: string | null
}

export const mapVariation = (v: VariationResponse): Variation => ({
  id: v.id,
  itemId: v.item_id,
  itemCode: v.item_code ?? null,
  itemName: v.item_name ?? null,
  itemGroup: v.item_group ?? null,
  size: v.size ?? null,
  micron: v.micron ?? null,
  color: v.color ?? null,
  specLabel: v.spec_label ?? null,
  openingQty: v.opening_qty ?? 0,
  openingDate: v.opening_date ?? null,
  currentQty: v.current_qty ?? 0,
  lowQuantity: v.low_quantity ?? null,
  isActive: v.is_active,
})

export const listVariationsForItem = async (itemId: number): Promise<Variation[]> => {
  const res = await api.get<VariationResponse[]>(`/item/${itemId}/variations`)
  return res.data.map(mapVariation)
}

export const addVariationForItem = async (
  itemId: number,
  payload: VariationPayload,
): Promise<Variation> => {
  const res = await api.post<VariationResponse>(`/item/${itemId}/variations`, {
    size: payload.size ?? null,
    micron: payload.micron ?? null,
    color: payload.color ?? null,
    low_quantity: payload.lowQuantity ?? null,
    opening_qty: payload.openingQty ?? 0,
    opening_date: payload.openingDate ?? null,
  })
  return mapVariation(res.data)
}

export const updateVariation = async (
  variationId: number,
  payload: {
    size?: number | null
    micron?: number | null
    color?: string | null
    lowQuantity?: number | null
    isActive?: boolean
  },
): Promise<Variation> => {
  const body: Record<string, unknown> = {}
  if (payload.size !== undefined) body.size = payload.size
  if (payload.micron !== undefined) body.micron = payload.micron
  if (payload.color !== undefined) body.color = payload.color
  if (payload.lowQuantity !== undefined) body.low_quantity = payload.lowQuantity
  if (payload.isActive !== undefined) body.is_active = payload.isActive
  const res = await api.patch<VariationResponse>(`/variation/${variationId}`, body)
  return mapVariation(res.data)
}

export const updateOpeningStock = async (
  variationId: number,
  payload: { openingQty: number; openingDate?: string | null },
): Promise<Variation> => {
  const res = await api.patch<VariationResponse>(`/variation/${variationId}/opening`, {
    opening_qty: payload.openingQty,
    opening_date: payload.openingDate ?? null,
  })
  return mapVariation(res.data)
}

export const deleteVariation = async (variationId: number): Promise<void> => {
  await api.delete(`/variation/${variationId}`)
}
