/** Item groups treated as raw material (BOM, low-qty threshold, etc.). */
export const RM_ITEM_GROUP_SET = new Set([
  "rm film",
  "rm ink/adhesive/chemicals",
  "ink",
  "adhesive",
  "chemical",
])

export function isRmItemGroup(g: string | null | undefined): boolean {
  return RM_ITEM_GROUP_SET.has((g ?? "").trim().toLowerCase())
}
