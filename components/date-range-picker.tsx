"use client"

import { useEffect, useMemo, useState } from "react"
import { Calendar as CalendarIcon, ChevronLeft, ChevronRight, X } from "lucide-react"

interface DateRangePickerProps {
  dateRange: { from: Date | null; to: Date | null }
  setDateRange: (range: { from: Date | null; to: Date | null }) => void
  updateDates: Set<string>
  disabled?: boolean
}

function getInitialMonth(updateDates: Set<string>): Date {
  if (updateDates.size > 0) {
    const sorted = Array.from(updateDates).sort()
    const latest = sorted[sorted.length - 1]
    const [year, month] = latest.split("-").map(Number)
    if (year && month) {
      return new Date(year, month - 1, 1)
    }
  }
  const now = new Date()
  return new Date(now.getFullYear(), now.getMonth(), 1)
}

function formatDate(date: Date | null): string {
  if (!date) return ""
  return date.toLocaleDateString("pl-PL", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  })
}

function formatMonthLabel(date: Date): string {
  const raw = date.toLocaleDateString("pl-PL", { month: "long", year: "numeric" })
  return raw.charAt(0).toUpperCase() + raw.slice(1)
}

export function DateRangePicker({
  dateRange,
  setDateRange,
  updateDates,
  disabled = false,
}: DateRangePickerProps) {
  const [isOpen, setIsOpen] = useState(false)
  const initialMonth = useMemo(() => getInitialMonth(updateDates), [updateDates])
  const [currentMonth, setCurrentMonth] = useState<Date>(initialMonth)

  useEffect(() => {
    setCurrentMonth(initialMonth)
  }, [initialMonth])

  useEffect(() => {
    if (!isOpen) return
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setIsOpen(false)
    }
    window.addEventListener("keydown", handleKeyDown)
    return () => window.removeEventListener("keydown", handleKeyDown)
  }, [isOpen])

  const daysInMonth = new Date(
    currentMonth.getFullYear(),
    currentMonth.getMonth() + 1,
    0
  ).getDate()
  const firstDayOfMonth = new Date(
    currentMonth.getFullYear(),
    currentMonth.getMonth(),
    1
  ).getDay()
  const startDay = firstDayOfMonth === 0 ? 6 : firstDayOfMonth - 1

  const prevMonth = () =>
    setCurrentMonth(new Date(currentMonth.getFullYear(), currentMonth.getMonth() - 1, 1))
  const nextMonth = () =>
    setCurrentMonth(new Date(currentMonth.getFullYear(), currentMonth.getMonth() + 1, 1))

  const handleDayClick = (day: number) => {
    const clickedDate = new Date(currentMonth.getFullYear(), currentMonth.getMonth(), day)

    if (!dateRange.from || (dateRange.from && dateRange.to)) {
      setDateRange({ from: clickedDate, to: null })
    } else if (clickedDate < dateRange.from) {
      setDateRange({ from: clickedDate, to: dateRange.from })
    } else {
      setDateRange({ from: dateRange.from, to: clickedDate })
    }
  }

  const resetDates = () => {
    setDateRange({ from: null, to: null })
  }

  const hasSelection = Boolean(dateRange.from)
  const buttonText = dateRange.from
    ? `${formatDate(dateRange.from)} – ${dateRange.to ? formatDate(dateRange.to) : "..."}`
    : "Zakres dat"

  return (
    <div className="relative">
      <div
        className={`flex items-center h-9 bg-card border rounded-md transition-colors duration-150 ${
          hasSelection ? "border-primary/60" : "border-border"
        } ${disabled ? "opacity-50" : ""}`}
      >
        <button
          type="button"
          disabled={disabled}
          onClick={() => setIsOpen((prev) => !prev)}
          aria-expanded={isOpen}
          className={`h-full px-3 flex items-center gap-2 text-sm text-foreground hover:bg-secondary flex-1 sm:flex-initial transition-colors duration-150 cursor-pointer disabled:cursor-not-allowed disabled:hover:bg-transparent ${
            hasSelection ? "rounded-l-md" : "rounded-md"
          }`}
        >
          <CalendarIcon className="w-4 h-4 text-muted-foreground shrink-0" />
          <span className={hasSelection ? "font-medium tabular-nums" : "text-foreground"}>
            {buttonText}
          </span>
        </button>

        {hasSelection && (
          <button
            type="button"
            onClick={resetDates}
            aria-label="Wyczyść zakres dat"
            className="h-full px-2 border-l border-border text-muted-foreground hover:text-foreground hover:bg-secondary rounded-r-md transition-colors duration-150 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      {isOpen && (
        <>
          <div className="fixed inset-0 z-10" onClick={() => setIsOpen(false)} />
          <div className="absolute right-0 mt-1.5 p-3.5 w-72 bg-popover border border-border rounded-lg shadow-[0_4px_12px_rgba(0,0,0,0.3)] z-20">
            <div className="flex items-center justify-between mb-3">
              <button
                type="button"
                onClick={prevMonth}
                aria-label="Poprzedni miesiąc"
                className="p-1.5 hover:bg-secondary rounded-md text-muted-foreground hover:text-foreground transition-colors duration-150 cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <span className="font-medium text-sm text-foreground">
                {formatMonthLabel(currentMonth)}
              </span>
              <button
                type="button"
                onClick={nextMonth}
                aria-label="Następny miesiąc"
                className="p-1.5 hover:bg-secondary rounded-md text-muted-foreground hover:text-foreground transition-colors duration-150 cursor-pointer"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-7 gap-1 mb-1.5 text-center">
              {["Pn", "Wt", "Śr", "Cz", "Pt", "Sb", "Nd"].map((day) => (
                <div key={day} className="text-xs text-muted-foreground py-1">
                  {day}
                </div>
              ))}
            </div>

            <div className="grid grid-cols-7 gap-1">
              {Array.from({ length: startDay }).map((_, i) => (
                <div key={`empty-${i}`} className="h-8" />
              ))}

              {Array.from({ length: daysInMonth }).map((_, i) => {
                const day = i + 1
                const dateObj = new Date(
                  currentMonth.getFullYear(),
                  currentMonth.getMonth(),
                  day
                )
                const dateString = `${dateObj.getFullYear()}-${String(
                  dateObj.getMonth() + 1
                ).padStart(2, "0")}-${String(day).padStart(2, "0")}`

                const hasUpdate = updateDates.has(dateString)

                const isFrom = dateRange.from?.getTime() === dateObj.getTime()
                const isTo = dateRange.to?.getTime() === dateObj.getTime()
                const isInRange =
                  dateRange.from &&
                  dateRange.to &&
                  dateObj > dateRange.from &&
                  dateObj < dateRange.to

                let dayClasses =
                  "relative h-8 rounded-md flex items-center justify-center text-sm tabular-nums transition-colors duration-150 cursor-pointer "

                if (isFrom || isTo) {
                  dayClasses += "bg-primary text-primary-foreground font-semibold"
                } else if (isInRange) {
                  dayClasses += "bg-accent text-foreground"
                } else {
                  dayClasses += "text-foreground hover:bg-secondary"
                }

                return (
                  <button
                    type="button"
                    key={day}
                    onClick={() => handleDayClick(day)}
                    className={dayClasses}
                  >
                    {day}
                    {hasUpdate && (
                      <span
                        aria-hidden="true"
                        className={`absolute bottom-0.5 w-1 h-1 rounded-full ${
                          isFrom || isTo ? "bg-primary-foreground" : "bg-primary"
                        }`}
                      />
                    )}
                  </button>
                )
              })}
            </div>

            <div className="mt-3 pt-2.5 border-t border-border text-xs text-muted-foreground flex items-center justify-between gap-2">
              <span className="flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-primary inline-block" />
                Dni z zapisanym stanem
              </span>
              {hasSelection && (
                <button
                  type="button"
                  onClick={resetDates}
                  className="text-foreground hover:text-primary transition-colors duration-150 cursor-pointer"
                >
                  Wyczyść
                </button>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  )
}
