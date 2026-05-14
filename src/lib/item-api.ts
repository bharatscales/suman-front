import api from "./axios"
import type { VariationResponse, Variation } from "./variation-api"
import { mapVariation } from "./variation-api"

type ItemResponse = {
  id: number
  item_code: string
  name: string
  item_group: string
  party_id?: number | null
  party_code?: string | null
  party_name?: string | null
  uom_id?: number | null
  uom?: string | null
  density?: number | null
  created_by?: number | null
  created_at?: string
  variations?: VariationResponse[]
}

export type Item = {
  id: number
  itemCode: string
  itemName: string
  itemGroup: string
  partyId?: number | null
  partyCode?: string | null
  partyName?: string | null
  uom: string
  density?: number | null
  variations?: Variation[]
}

export type VariationInput = {
  size?: number | null
  micron?: number | null
  color?: string | null
  lowQuantity?: number | null
  openingQty?: number
  openingDate?: string | null
}

export type ItemPayload = {
  itemCode: string
  itemName: string
  itemGroup: string
  partyId?: number | null
  uomId?: number
  density?: number | null
  variations?: VariationInput[]
}

const mapItem = (item: ItemResponse): Item => ({
  id: item.id,
  itemCode: item.item_code,
  itemName: item.name,
  itemGroup: item.item_group,
  partyId: item.party_id,
  partyCode: item.party_code,
  partyName: item.party_name,
  uom: item.uom || "",
  density: item.density ?? null,
  variations: item.variations?.map(mapVariation),
})

export const getItems = async (skip = 0, limit = 100): Promise<Item[]> => {
  const response = await api.get<ItemResponse[]>(`/item/?skip=${skip}&limit=${limit}`)
  return response.data.map(mapItem)
}

export const getItemById = async (itemId: number): Promise<Item> => {
  const response = await api.get<ItemResponse>(`/item/${itemId}`)
  return mapItem(response.data)
}

export type MenuItem = { id: number; item_code: string; name: string }

export const getItemsByGroupForMenu = async (group: string): Promise<MenuItem[]> => {
  const response = await api.get<MenuItem[]>(`/item/menu/by-group`, {
    params: { group },
  })
  return response.data
}

/** FG variety items for the given party (for work order item dropdown). */
export const getItemsFgVarietyByParty = async (partyId: number): Promise<Item[]> => {
  const response = await api.get<ItemResponse[]>(`/meta/items-fg-variety-by-party`, {
    params: { party_id: partyId },
  })
  return response.data.map(mapItem)
}

export const createItem = async (payload: ItemPayload) => {
  const variationsPayload = payload.variations?.map((v) => ({
    size: v.size ?? null,
    micron: v.micron ?? null,
    color: v.color ?? null,
    low_quantity: v.lowQuantity ?? null,
    opening_qty: v.openingQty ?? 0,
    opening_date: v.openingDate ?? null,
  }))
  const body: Record<string, unknown> = {
    item_code: payload.itemCode,
    name: payload.itemName,
    item_group: payload.itemGroup,
    party_id: payload.partyId ?? null,
    uom_id: payload.uomId || null,
    variations: variationsPayload,
  }
  if (payload.density !== undefined) body.density = payload.density
  const response = await api.post<ItemResponse>("/item/", body)
  return mapItem(response.data)
}

export const updateItem = async (itemId: number, payload: Partial<ItemPayload>) => {
  const body: Record<string, unknown> = {}
  if (payload.itemCode !== undefined) body.item_code = payload.itemCode
  if (payload.itemName !== undefined) body.name = payload.itemName
  if (payload.itemGroup !== undefined) body.item_group = payload.itemGroup
  if (payload.partyId !== undefined) body.party_id = payload.partyId ?? null
  if (payload.uomId !== undefined) body.uom_id = payload.uomId
  if (payload.density !== undefined) body.density = payload.density
  const response = await api.patch<ItemResponse>(`/item/${itemId}`, body)
  return mapItem(response.data)
}

export const deleteItem = async (itemId: number) => {
  await api.delete(`/item/${itemId}`)
}

