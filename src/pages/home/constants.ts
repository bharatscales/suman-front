import {
  Box,
  ClipboardCheck,
  Cylinder,
  Droplets,
  Factory,
  FlaskConical,
  Layers,
  Printer,
  Scissors,
  StickyNote,
  Truck,
} from "lucide-react"

export const homeActions = [
  { label: "Purchase", icon: Box, path: "/manufacturing/stock-entry" },
  { label: "Work Order", icon: Factory, path: "/manufacturing/work-order" },
  { label: "Printing", icon: Printer },
  { label: "Inspection", icon: ClipboardCheck },
  { label: "ECL Department", icon: Factory },
  { label: "Laminations", icon: Layers },
  { label: "Slitter", icon: Scissors },
  { label: "Dispatch", icon: Truck },
]

export type FloorDepartmentId = "printing" | "inspection" | "lamination" | "ecl" | "slitting"

export const floorDepartmentBlocks = [
  { id: "printing", label: "Printing", icon: Printer },
  { id: "inspection", label: "Inspection", icon: ClipboardCheck },
  { id: "ecl", label: "ECL", icon: Factory },
  { id: "lamination", label: "Lamination", icon: Layers },
  { id: "slitting", label: "Slitting", icon: Scissors },
] as const

export const rmReportBlocks = [
  { label: "RM Film stock", icon: Cylinder, path: "/manufacturing/reports/stock" },
  { label: "RM Film issued", icon: Cylinder, path: "/manufacturing/reports/roll-issues" },
  { label: "RM Ink stock", icon: Droplets, path: "/manufacturing/reports/ink-stock" },
  { label: "RM Ink issued", icon: Droplets, path: "/manufacturing/reports/ink-issues" },
  { label: "RM Adhesive stock", icon: StickyNote, path: "/manufacturing/reports/adhesive-stock" },
  { label: "RM Adhesive issued", icon: StickyNote, path: "/manufacturing/reports/adhesive-issues" },
  { label: "RM Chemical stock", icon: FlaskConical, path: "/manufacturing/reports/chemical-stock" },
  { label: "RM Chemical issued", icon: FlaskConical, path: "/manufacturing/reports/chemical-issues" },
]

/** Ledgers submenu (quantity / item ledger), parallel to Reports in the sidebar. */
export const ledgerMenuBlocks = [
  { label: "RM film ledger", path: "/manufacturing/ledger/rm-film" },
] as const
