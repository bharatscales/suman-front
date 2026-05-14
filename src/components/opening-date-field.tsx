import type { ComponentProps } from "react"
import { Calendar } from "lucide-react"
import { Input } from "@/components/ui/input"
import { cn } from "@/lib/utils"

type Props = Omit<ComponentProps<typeof Input>, "type" | "value" | "onChange" | "id"> & {
  /** Stable id — used to focus / open native date picker */
  dateInputId: string
  value: string | null | undefined
  onValueChange: (iso: string | null) => void
}

/** Native date input plus a calendar control that opens the picker (where supported). */
export function OpeningDateField({
  dateInputId,
  value,
  onValueChange,
  className,
  disabled,
  ...rest
}: Props) {
  const openPicker = () => {
    const el = document.getElementById(dateInputId) as HTMLInputElement | null
    if (!el) return
    if (typeof el.showPicker === "function") {
      void el.showPicker()
    } else {
      el.focus()
    }
  }

  return (
    <div className="flex w-full min-w-0 items-center gap-1.5">
      <Input
        {...rest}
        id={dateInputId}
        type="date"
        className={cn(
          "min-h-9 min-w-0 flex-1 tabular-nums",
          "[&::-webkit-datetime-edit-fields-wrapper]:py-0.5",
          "appearance-none",
          "[&::-webkit-calendar-picker-indicator]:absolute [&::-webkit-calendar-picker-indicator]:inset-y-0 [&::-webkit-calendar-picker-indicator]:right-0 [&::-webkit-calendar-picker-indicator]:w-0 [&::-webkit-calendar-picker-indicator]:min-w-0 [&::-webkit-calendar-picker-indicator]:cursor-pointer [&::-webkit-calendar-picker-indicator]:appearance-none [&::-webkit-calendar-picker-indicator]:border-0 [&::-webkit-calendar-picker-indicator]:bg-transparent [&::-webkit-calendar-picker-indicator]:p-0 [&::-webkit-calendar-picker-indicator]:opacity-0",
          className,
        )}
        value={value ?? ""}
        onChange={(e) =>
          onValueChange(e.target.value === "" ? null : e.target.value)
        }
        disabled={disabled}
      />
      <button
        type="button"
        className={cn(
          "inline-flex size-9 shrink-0 items-center justify-center rounded-md border border-input bg-background text-muted-foreground shadow-xs transition-colors hover:bg-muted hover:text-foreground disabled:pointer-events-none disabled:opacity-50",
          disabled && "opacity-50",
        )}
        onClick={(e) => {
          e.preventDefault()
          openPicker()
        }}
        aria-label="Open calendar"
        title="Pick date"
        disabled={disabled}
      >
        <Calendar className="size-4 shrink-0" aria-hidden />
      </button>
    </div>
  )
}
