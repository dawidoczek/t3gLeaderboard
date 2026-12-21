"use client"

import { ReactNode, useMemo, useState } from "react"
import {
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Heart,
  MessageCircle,
} from "lucide-react"
import { InstagramPost } from "@/lib/instagram-data"

interface TeamPostsCalendarProps {
  posts: InstagramPost[]
  fallbackIso?: string
  variant: "podium" | "row"
  headerAction?: ReactNode
}

const WEEKDAYS = ["Pn", "Wt", "Śr", "Cz", "Pt", "Sb", "Nd"]
const MONTHS_PL = [
  "Styczeń",
  "Luty",
  "Marzec",
  "Kwiecień",
  "Maj",
  "Czerwiec",
  "Lipiec",
  "Sierpień",
  "Wrzesień",
  "Październik",
  "Listopad",
  "Grudzień",
]

const WARSAW_DATE_FMT = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Europe/Warsaw",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
})

const WARSAW_TIME_FMT = new Intl.DateTimeFormat("pl-PL", {
  timeZone: "Europe/Warsaw",
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
})

function toWarsawDateKey(iso: string): string | null {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return null
  return WARSAW_DATE_FMT.format(date)
}

function formatWarsawTime(iso: string): string {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return ""
  return WARSAW_TIME_FMT.format(date)
}

function formatDateKeyShort(dateKey: string): string {
  const [, month, day] = dateKey.split("-")
  if (!month || !day) return dateKey
  return `${day}.${month}`
}

function formatDateKeyFull(dateKey: string): string {
  const [year, month, day] = dateKey.split("-")
  if (!year || !month || !day) return dateKey
  return `${day}.${month}.${year}`
}

function formatPostCount(count: number): string {
  if (count === 1) return "1 post"
  const mod10 = count % 10
  const mod100 = count % 100
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) {
    return `${count} posty`
  }
  return `${count} postów`
}

function getInitialYearMonth(
  latestDateKey: string | null,
  fallbackIso?: string
): { year: number; month: number } {
  const sourceKey = latestDateKey ?? (fallbackIso ? toWarsawDateKey(fallbackIso) : null)
  if (sourceKey) {
    const [y, m] = sourceKey.split("-").map(Number)
    if (y && m) return { year: y, month: m - 1 }
  }
  return { year: 2026, month: 11 }
}

export function TeamPostsCalendar({
  posts,
  fallbackIso,
  variant,
  headerAction,
}: TeamPostsCalendarProps) {
  const normalizedPosts = useMemo(() => {
    return posts
      .map((post) => {
        const dateKey = toWarsawDateKey(post.posted_at)
        if (!dateKey) return null
        return {
          ...post,
          dateKey,
          timeLabel: formatWarsawTime(post.posted_at),
          isReel: post.url.includes("/reel/"),
        }
      })
      .filter((item): item is NonNullable<typeof item> => item !== null)
      .sort((a, b) => (a.posted_at < b.posted_at ? 1 : -1))
  }, [posts])

  const postsByDay = useMemo(() => {
    const map = new Map<string, typeof normalizedPosts>()
    for (const post of normalizedPosts) {
      const existing = map.get(post.dateKey)
      if (existing) {
        existing.push(post)
      } else {
        map.set(post.dateKey, [post])
      }
    }
    return map
  }, [normalizedPosts])

  const latestPost = normalizedPosts[0] ?? null
  const initialYM = useMemo(
    () => getInitialYearMonth(latestPost?.dateKey ?? null, fallbackIso),
    [latestPost, fallbackIso]
  )

  const [viewYM, setViewYM] = useState(initialYM)
  const [selectedDay, setSelectedDay] = useState<string | null>(null)

  const monthPrefix = `${viewYM.year}-${String(viewYM.month + 1).padStart(2, "0")}`
  const monthPosts = useMemo(
    () => normalizedPosts.filter((p) => p.dateKey.startsWith(monthPrefix)),
    [normalizedPosts, monthPrefix]
  )

  const visiblePosts = selectedDay ? (postsByDay.get(selectedDay) ?? []) : monthPosts

  const daysInMonth = new Date(viewYM.year, viewYM.month + 1, 0).getDate()
  const firstDayOfWeek = new Date(viewYM.year, viewYM.month, 1).getDay()
  const startOffset = firstDayOfWeek === 0 ? 6 : firstDayOfWeek - 1
  const rowCount = Math.ceil((startOffset + daysInMonth) / 7)

  const goPrevMonth = () => {
    setSelectedDay(null)
    setViewYM((prev) =>
      prev.month === 0
        ? { year: prev.year - 1, month: 11 }
        : { year: prev.year, month: prev.month - 1 }
    )
  }

  const goNextMonth = () => {
    setSelectedDay(null)
    setViewYM((prev) =>
      prev.month === 11
        ? { year: prev.year + 1, month: 0 }
        : { year: prev.year, month: prev.month + 1 }
    )
  }

  const jumpToLatest = () => {
    if (!latestPost) return
    const [y, m] = latestPost.dateKey.split("-").map(Number)
    if (y && m) {
      setViewYM({ year: y, month: m - 1 })
      setSelectedDay(null)
    }
  }

  const isPodium = variant === "podium"
  const cellHeightClass = isPodium
    ? rowCount >= 6
      ? "h-[26px]"
      : "h-[28px]"
    : rowCount >= 6
      ? "h-[17px]"
      : "h-[19px]"

  const monthGrid = (
    <div className="shrink-0">
      <div className={`flex items-center justify-between gap-1 ${isPodium ? "mb-1.5" : "mb-1"}`}>
        <button
          type="button"
          onClick={goPrevMonth}
          aria-label="Poprzedni miesiąc"
          className="p-0.5 rounded hover:bg-secondary text-muted-foreground hover:text-foreground transition-colors duration-150 cursor-pointer"
        >
          <ChevronLeft className={isPodium ? "w-4 h-4" : "w-3.5 h-3.5"} />
        </button>
        <span className={`${isPodium ? "text-xs" : "text-[11px]"} font-medium text-foreground truncate`}>
          {MONTHS_PL[viewYM.month]} {viewYM.year}
        </span>
        <button
          type="button"
          onClick={goNextMonth}
          aria-label="Następny miesiąc"
          className="p-0.5 rounded hover:bg-secondary text-muted-foreground hover:text-foreground transition-colors duration-150 cursor-pointer"
        >
          <ChevronRight className={isPodium ? "w-4 h-4" : "w-3.5 h-3.5"} />
        </button>
      </div>

      <div className={`grid grid-cols-7 ${isPodium ? "gap-1 mb-1" : "gap-0.5 mb-0.5"} text-center`}>
        {WEEKDAYS.map((day) => (
          <div
            key={day}
            className={`${isPodium ? "text-[11px] leading-4" : "text-[10px] leading-3"} text-muted-foreground`}
          >
            {day}
          </div>
        ))}
      </div>

      <div className={`grid grid-cols-7 ${isPodium ? "gap-1" : "gap-0.5"}`}>
        {Array.from({ length: startOffset }).map((_, idx) => (
          <div key={`empty-${idx}`} className={cellHeightClass} />
        ))}

        {Array.from({ length: daysInMonth }).map((_, idx) => {
          const day = idx + 1
          const dateKey = `${viewYM.year}-${String(viewYM.month + 1).padStart(
            2,
            "0"
          )}-${String(day).padStart(2, "0")}`
          const dayPosts = postsByDay.get(dateKey)
          const hasPosts = Boolean(dayPosts && dayPosts.length > 0)
          const isSelected = selectedDay === dateKey

          if (!hasPosts) {
            return (
              <div
                key={day}
                className={`${cellHeightClass} rounded flex items-center justify-center ${isPodium ? "text-xs" : "text-[11px]"} leading-none tabular-nums text-muted-foreground/40 select-none`}
              >
                {day}
              </div>
            )
          }

          const postCount = dayPosts!.length
          const cellClasses = `relative ${cellHeightClass} rounded flex items-center justify-center ${isPodium ? "text-xs" : "text-[11px]"} leading-none tabular-nums transition-colors duration-150 cursor-pointer ${
            isSelected
              ? "bg-primary text-primary-foreground font-semibold"
              : "bg-primary/15 border border-primary/40 text-foreground font-semibold hover:bg-primary/25"
          }`

          if (postCount === 1) {
            const singlePost = dayPosts![0]
            return (
              <a
                key={day}
                href={singlePost.url}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => setSelectedDay(dateKey)}
                title={`${formatDateKeyFull(dateKey)}${singlePost.timeLabel ? `, ${singlePost.timeLabel}` : ""} — otwórz post na Instagramie`}
                aria-label={`${formatDateKeyFull(dateKey)}, otwórz post na Instagramie`}
                className={cellClasses}
              >
                {day}
              </a>
            )
          }

          return (
            <button
              key={day}
              type="button"
              onClick={() =>
                setSelectedDay((prev) => (prev === dateKey ? null : dateKey))
              }
              title={`${formatDateKeyFull(dateKey)} — ${formatPostCount(postCount)} (kliknij, aby wybrać post)`}
              aria-label={`${formatDateKeyFull(dateKey)}, ${formatPostCount(postCount)}`}
              aria-pressed={isSelected}
              className={cellClasses}
            >
              {day}
              <span
                aria-hidden="true"
                className={`absolute top-0.5 right-1 text-[8px] leading-none font-bold ${
                  isSelected ? "text-primary-foreground" : "text-primary"
                }`}
              >
                {postCount}
              </span>
            </button>
          )
        })}
      </div>
    </div>
  )

  const postsList = (
    <div className="flex-1 min-w-0 min-h-0 flex flex-col">
      <div className="flex items-center justify-between gap-2 mb-1.5 shrink-0">
        <div className="flex items-center gap-2 min-w-0">
          <span className="text-[11px] font-medium text-muted-foreground truncate">
            {selectedDay
              ? formatDateKeyFull(selectedDay)
              : `${isPodium ? "Posty" : "Posty w miesiącu"} (${monthPosts.length})`}
          </span>
          {selectedDay && (
            <button
              type="button"
              onClick={() => setSelectedDay(null)}
              className="text-[11px] text-primary hover:underline shrink-0 cursor-pointer"
            >
              Wszystkie
            </button>
          )}
        </div>
        {headerAction}
      </div>

      {visiblePosts.length === 0 ? (
        <div className="flex-1 min-h-0 flex items-center justify-center rounded border border-border/60 bg-background/40 px-2.5 py-2 text-center text-xs text-muted-foreground">
          {normalizedPosts.length === 0 ? (
            <p>Brak zaliczonych postów od 20.11.2026.</p>
          ) : (
            <div className="flex flex-col items-center gap-1">
              <p>Brak postów w tym miesiącu.</p>
              {latestPost && (
                <button
                  type="button"
                  onClick={jumpToLatest}
                  className="text-primary hover:underline cursor-pointer"
                >
                  Ostatni: {formatDateKeyFull(latestPost.dateKey)}
                </button>
              )}
            </div>
          )}
        </div>
      ) : (
        <ul className="flex-1 min-h-0 overflow-y-auto flex flex-col gap-1 pr-0.5">
          {visiblePosts.map((post) => (
            <li key={post.code}>
              <a
                href={post.url}
                target="_blank"
                rel="noopener noreferrer"
                title={`${formatDateKeyFull(post.dateKey)}${post.timeLabel ? `, ${post.timeLabel}` : ""}`}
                className="flex items-center justify-between gap-2 px-2 py-1 rounded border border-border/70 bg-background/55 hover:border-primary/45 hover:bg-secondary/60 transition-colors duration-150"
              >
                <div className="min-w-0 flex items-center gap-1.5">
                  <span className="text-[11px] font-medium text-foreground tabular-nums truncate">
                    {isPodium
                      ? formatDateKeyShort(post.dateKey)
                      : formatDateKeyFull(post.dateKey)}
                    {post.timeLabel ? `, ${post.timeLabel}` : ""}
                  </span>
                  {post.is_collab && (
                    <span className="text-[10px] font-medium text-primary shrink-0">
                      Collab
                    </span>
                  )}
                  {post.isReel && (
                    <span className="text-[10px] text-muted-foreground shrink-0">
                      Reel
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-2 shrink-0 text-[11px] text-muted-foreground tabular-nums">
                  <span className="inline-flex items-center gap-0.5" title="Polubienia">
                    <Heart className="w-3 h-3 shrink-0" />
                    {post.likes}
                  </span>
                  <span className="inline-flex items-center gap-0.5" title="Komentarze">
                    <MessageCircle className="w-3 h-3 shrink-0" />
                    {post.comments}
                  </span>
                  <ExternalLink className="w-3 h-3 text-foreground/70 shrink-0" />
                </div>
              </a>
            </li>
          ))}
        </ul>
      )}
    </div>
  )

  if (isPodium) {
    return (
      <div className="h-full flex flex-col overflow-hidden">
        {monthGrid}
        <div className="mt-2.5 pt-2 border-t border-border/60 flex-1 min-h-0 flex flex-col">
          {postsList}
        </div>
      </div>
    )
  }

  return (
    <div className="h-full flex flex-col sm:grid sm:grid-cols-[204px_1fr] gap-3 sm:gap-4 min-h-0 overflow-hidden">
      <div className="sm:border-l sm:border-border/60 sm:pl-4 flex flex-col justify-center shrink-0">
        {monthGrid}
      </div>
      <div className="flex-1 min-h-0 sm:border-l sm:border-border/60 sm:pl-4 flex flex-col">
        {postsList}
      </div>
    </div>
  )
}
