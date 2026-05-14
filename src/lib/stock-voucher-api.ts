import api from "./axios"

export type StockVoucherPayload = {
  vendorId: number
  invoiceNo: string
  invoiceDate: string
  stockType?: string
}

type StockVoucherResponse = {
  id: number
  vendor_id: number | null
  vendor_code?: string | null
  vendor_name?: string | null
  vendor_type?: string | null
  invoice_no?: string | null
  invoice_date?: string | null
  stock_type?: string | null
  created_by?: number | null
  created_at?: string | null
}

const mapVoucher = (voucher: StockVoucherResponse) => ({
  id: voucher.id,
  vendorId: voucher.vendor_id ?? 0,
  vendorCode: voucher.vendor_code ?? "",
  vendorName: voucher.vendor_name ?? "",
  vendorType: voucher.vendor_type ?? "",
  vendor: voucher.vendor_code && voucher.vendor_name
    ? `${voucher.vendor_code} - ${voucher.vendor_name} (${voucher.vendor_type ?? ""})`.trim()
    : voucher.vendor_name ?? "-",
  invoiceNo: voucher.invoice_no ?? "",
  invoiceDate: voucher.invoice_date ?? "",
  stockType: voucher.stock_type ?? "",
})

export type PartyStockSummaryResponse = {
  vendor_id: number
  vendor_code?: string | null
  vendor_name?: string | null
  voucher_count: number
  rolls_count: number
}

export const getPartyStockSummaries = async () => {
  const response = await api.get<PartyStockSummaryResponse[]>("/stock-voucher/party-summary")
  return response.data
}

export const getStockVouchers = async (skip = 0, limit = 100, vendorId?: number) => {
  let url = `/stock-voucher/?skip=${skip}&limit=${limit}`
  if (vendorId != null) {
    url += `&vendor_id=${vendorId}`
  }
  const response = await api.get<StockVoucherResponse[]>(url)
  return response.data.map(mapVoucher)
}

export const createStockVoucher = async (payload: StockVoucherPayload) => {
  const response = await api.post<StockVoucherResponse>("/stock-voucher/", {
    vendor_id: payload.vendorId,
    invoice_no: payload.invoiceNo,
    invoice_date: payload.invoiceDate,
    stock_type: payload.stockType,
  })
  return mapVoucher(response.data)
}

export const getStockVoucher = async (voucherId: number) => {
  const response = await api.get<StockVoucherResponse>(`/stock-voucher/${voucherId}`)
  return mapVoucher(response.data)
}

export const updateStockVoucher = async (voucherId: number, payload: StockVoucherPayload) => {
  const response = await api.patch<StockVoucherResponse>(`/stock-voucher/${voucherId}`, {
    vendor_id: payload.vendorId,
    invoice_no: payload.invoiceNo,
    invoice_date: payload.invoiceDate,
    stock_type: payload.stockType,
  })
  return mapVoucher(response.data)
}

export const deleteStockVoucher = async (voucherId: number) => {
  await api.delete(`/stock-voucher/${voucherId}`)
}


// ----- voucher lines (ledger-backed quantity entries) ------------------------

export type VoucherLineResponse = {
  ledger_id: number
  voucher_id: number
  item_id: number
  item_code?: string | null
  item_name?: string | null
  variation_id: number
  variation_label?: string | null
  qty: number
  entry_date: string
  narration?: string | null
}

export type VoucherLine = {
  ledgerId: number
  voucherId: number
  itemId: number
  itemCode?: string | null
  itemName?: string | null
  variationId: number
  variationLabel?: string | null
  qty: number
  entryDate: string
  narration?: string | null
}

const mapLine = (l: VoucherLineResponse): VoucherLine => ({
  ledgerId: l.ledger_id,
  voucherId: l.voucher_id,
  itemId: l.item_id,
  itemCode: l.item_code ?? null,
  itemName: l.item_name ?? null,
  variationId: l.variation_id,
  variationLabel: l.variation_label ?? null,
  qty: l.qty,
  entryDate: l.entry_date,
  narration: l.narration ?? null,
})

export type VoucherLinePayload = {
  itemId: number
  variationId: number
  qty: number
  entryDate?: string | null
  narration?: string | null
}

export const listVoucherLines = async (voucherId: number): Promise<VoucherLine[]> => {
  const res = await api.get<VoucherLineResponse[]>(`/stock-voucher/${voucherId}/lines`)
  return res.data.map(mapLine)
}

export const addVoucherLine = async (
  voucherId: number,
  payload: VoucherLinePayload,
): Promise<VoucherLine> => {
  const res = await api.post<VoucherLineResponse>(`/stock-voucher/${voucherId}/lines`, {
    item_id: payload.itemId,
    variation_id: payload.variationId,
    qty: payload.qty,
    entry_date: payload.entryDate ?? null,
    narration: payload.narration ?? null,
  })
  return mapLine(res.data)
}

export const deleteVoucherLine = async (voucherId: number, ledgerId: number): Promise<void> => {
  await api.delete(`/stock-voucher/${voucherId}/lines/${ledgerId}`)
}

