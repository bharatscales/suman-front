import api from "./axios"

export type LedgerEntryType =
  | "opening"
  | "purchase"
  | "issue"
  | "return_in"
  | "return_out"
  | "adjustment"

export type LedgerRowResponse = {
  id: number
  item_id: number
  item_code?: string | null
  item_name?: string | null
  variation_id: number
  variation_label?: string | null
  entry_date: string
  entry_type: LedgerEntryType
  qty_in: number
  qty_out: number
  balance_qty: number
  source_type?: string | null
  source_id?: number | null
  voucher_no?: string | null
  party_id?: number | null
  party_name?: string | null
  narration?: string | null
  created_by?: number | null
  created_at: string
}

export type LedgerRow = {
  id: number
  itemId: number
  itemCode?: string | null
  itemName?: string | null
  variationId: number
  variationLabel?: string | null
  entryDate: string
  entryType: LedgerEntryType
  qtyIn: number
  qtyOut: number
  balanceQty: number
  sourceType?: string | null
  sourceId?: number | null
  voucherNo?: string | null
  partyId?: number | null
  partyName?: string | null
  narration?: string | null
  createdAt: string
}

export type LedgerSummaryResponse = {
  item_id: number
  variation_id?: number | null
  opening_qty: number
  total_in: number
  total_out: number
  closing_qty: number
}

export type LedgerSummary = {
  itemId: number
  variationId?: number | null
  openingQty: number
  totalIn: number
  totalOut: number
  closingQty: number
}

const mapRow = (r: LedgerRowResponse): LedgerRow => ({
  id: r.id,
  itemId: r.item_id,
  itemCode: r.item_code ?? null,
  itemName: r.item_name ?? null,
  variationId: r.variation_id,
  variationLabel: r.variation_label ?? null,
  entryDate: r.entry_date,
  entryType: r.entry_type,
  qtyIn: r.qty_in ?? 0,
  qtyOut: r.qty_out ?? 0,
  balanceQty: r.balance_qty ?? 0,
  sourceType: r.source_type ?? null,
  sourceId: r.source_id ?? null,
  voucherNo: r.voucher_no ?? null,
  partyId: r.party_id ?? null,
  partyName: r.party_name ?? null,
  narration: r.narration ?? null,
  createdAt: r.created_at,
})

const mapSummary = (s: LedgerSummaryResponse): LedgerSummary => ({
  itemId: s.item_id,
  variationId: s.variation_id ?? null,
  openingQty: s.opening_qty ?? 0,
  totalIn: s.total_in ?? 0,
  totalOut: s.total_out ?? 0,
  closingQty: s.closing_qty ?? 0,
})

export type LedgerQuery = {
  variationId?: number | null
  dateFrom?: string | null
  dateTo?: string | null
  skip?: number
  limit?: number
}

const buildParams = (q: LedgerQuery): Record<string, string | number> => {
  const params: Record<string, string | number> = {}
  if (q.dateFrom) params.date_from = q.dateFrom
  if (q.dateTo) params.date_to = q.dateTo
  if (q.skip !== undefined) params.skip = q.skip
  if (q.limit !== undefined) params.limit = q.limit
  return params
}

export const getVariationLedger = async (
  variationId: number,
  q: LedgerQuery = {},
): Promise<LedgerRow[]> => {
  const res = await api.get<LedgerRowResponse[]>(`/ledger/variation/${variationId}`, {
    params: buildParams(q),
  })
  return res.data.map(mapRow)
}

export const getVariationSummary = async (
  variationId: number,
  q: LedgerQuery = {},
): Promise<LedgerSummary> => {
  const res = await api.get<LedgerSummaryResponse>(`/ledger/variation/${variationId}/summary`, {
    params: buildParams(q),
  })
  return mapSummary(res.data)
}

export const getItemLedger = async (
  itemId: number,
  q: LedgerQuery = {},
): Promise<LedgerRow[]> => {
  const params = buildParams(q)
  if (q.variationId) params.variation_id = q.variationId
  const res = await api.get<LedgerRowResponse[]>(`/ledger/item/${itemId}`, { params })
  return res.data.map(mapRow)
}

export const getItemSummary = async (
  itemId: number,
  q: LedgerQuery = {},
): Promise<LedgerSummary> => {
  const params = buildParams(q)
  if (q.variationId) params.variation_id = q.variationId
  const res = await api.get<LedgerSummaryResponse>(`/ledger/item/${itemId}/summary`, { params })
  return mapSummary(res.data)
}

export type AdjustmentPayload = {
  variationId: number
  qty: number // signed
  entryDate?: string | null
  narration?: string | null
}

export const postAdjustment = async (payload: AdjustmentPayload): Promise<LedgerRow> => {
  const res = await api.post<LedgerRowResponse>(`/ledger/adjustment`, {
    variation_id: payload.variationId,
    qty: payload.qty,
    entry_date: payload.entryDate ?? null,
    narration: payload.narration ?? null,
  })
  return mapRow(res.data)
}

export const deleteLedgerEntry = async (ledgerId: number): Promise<void> => {
  await api.delete(`/ledger/${ledgerId}`)
}
