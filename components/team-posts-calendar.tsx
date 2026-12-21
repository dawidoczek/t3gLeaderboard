"use client"

import { useMemo, useState } from "react"
import {
  Calendar,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Heart,
  MessageCircle,
} from "lucide-react"
import { InstagramPost } from "@/lib/instagram-data"

interface TeamPostsCalendarProps {
  posts: InstagramPost[]
  teamName: string
  fallbackIso?: string
  compact?: boolean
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

function formatDateKeyFull(dateKey: string): string {
  const [year, month, day] = dateKey.split("-")
  if (!year || !month || !day) return dateKey
  return `${day}.${month}.${year}`
}

function formatDateKeyShort(dateKey: string): string {
  const [, month, day] = dateKey.split("-")
  if (!month || !day) return dateKey
  return `${day}.${month}`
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
  teamName,
  fallbackIso,
  compact = false,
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

  const [isOpen, setIsOpen] = useState(false)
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

  return (
    <div className="mt-3.5 pt-3 border-t border-border/70">
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        aria-expanded={isOpen}
        aria-label={`Kalendarz postów zespołu ${teamName}`}
        className="w-full flex items-center justify-between gap-2 text-xs text-muted-foreground hover:text-foreground transition-colors duration-150 cursor-pointer"
      >
        <span className="flex items-center gap-1.5 min-w-0">
          <Calendar className="w-3.5 h-3.5 shrink-0" />
          <span className="font-medium truncate">Kalendarz postów</span>
        </span>

        <span className="flex items-center gap-2 shrink-0 tabular-nums">
          {latestPost ? (
            <span className="text-muted-foreground">
              {formatPostCount(normalizedPosts.length)}
              {!compact && ` · ost. ${formatDateKeyShort(latestPost.dateKey)}`}
            </span>
          ) : (
            <span className="text-muted-foreground/70">Brak</span>
          )}
          <ChevronDown
            className={`w-3.5 h-3.5 shrink-0 transition-transform duration-150 ${
              isOpen ? "rotate-180" : ""
            }`}
          />
        </span>
      </button>

      {isOpen && (
        <div className="mt-3 rounded-md border border-border/80 bg-background/55 p-3">
          <div
            className={
              compact
                ? "flex flex-col gap-3"
                : "grid grid-cols-1 md:grid-cols-[232px_1fr] gap-4 items-start"
            }
          >
            {/* Mini month grid */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <button
                  type="button"
                  onClick={goPrevMonth}
                  aria-label="Poprzedni miesiąc"
                  className="p-1 rounded hover:bg-secondary text-muted-foreground hover:text-foreground transition-colors duration-150 cursor-pointer"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                </button>
                <span className="text-xs font-medium text-foreground">
                  {MONTHS_PL[viewYM.month]} {viewYM.year}
                </span>
                <button
                  type="button"
                  onClick={goNextMonth}
                  aria-label="Następny miesiąc"
                  className="p-1 rounded hover:bg-secondary text-muted-foreground hover:text-foreground transition-colors duration-150 cursor-pointer"
                >
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="grid grid-cols-7 gap-1 mb-1 text-center">
                {WEEKDAYS.map((day) => (
                  <div key={day} className="text-[11px] text-muted-foreground py-0.5">
                    {day}
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-7 gap-1">
                {Array.from({ length: startOffset }).map((_, idx) => (
                  <div key={`empty-${idx}`} className="h-7" />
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
                        className="h-7 rounded flex items-center justify-center text-xs tabular-nums text-muted-foreground/45 select-none"
                      >
                        {day}
                      </div>
                    )
                  }

                  const postCount = dayPosts!.length
                  return (
                    <button
                      key={day}
                      type="button"
                      onClick={() =>
                        setSelectedDay((prev) => (prev === dateKey ? null : dateKey))
                      }
                      title={`${formatDateKeyFull(dateKey)} — ${formatPostCount(postCount)}`}
                      aria-label={`${formatDateKeyFull(dateKey)}, ${formatPostCount(postCount)}`}
                      aria-pressed={isSelected}
                      className={`relative h-7 rounded flex items-center justify-center text-xs tabular-nums transition-colors duration-150 cursor-pointer ${
                        isSelected
                          ? "bg-primary text-primary-foreground font-semibold"
                          : "bg-primary/15 border border-primary/40 text-foreground font-semibold hover:bg-primary/25"
                      }`}
                    >
                      {day}
                      <span
                        aria-hidden="true"
                        className={`absolute bottom-0.5 w-1 h-1 rounded-full ${
                          isSelected ? "bg-primary-foreground" : "bg-primary"
                        }`}
                      />
                    </button>
                  )
                })}
              </div>
            </div>

            {/* Posts list */}
            <div className="min-w-0">
              <div className="flex items-center justify-between gap-2 mb-2">
                <span className="text-xs font-medium text-muted-foreground truncate">
                  {selectedDay
                    ? `Posty: ${formatDateKeyFull(selectedDay)}`
                    : `Posty w miesiącu (${monthPosts.length})`}
                </span>
                {selectedDay && (
                  <button
                    type="button"
                    onClick={() => setSelectedDay(null)}
                    className="text-xs text-primary hover:underline shrink-0 cursor-pointer"
                  >
                    Cały miesiąc
                  </button>
                )}
              </div>

              {visiblePosts.length === 0 ? (
                <div className="rounded-md border border-border/70 bg-card/60 px-3 py-3 text-xs text-muted-foreground">
                  {normalizedPosts.length === 0 ? (
                    <p>Brak własnych postów od 20.11.2026.</p>
                  ) : (
                    <div className="flex flex-col gap-1.5 items-start">
                      <p>Brak postów w tym miesiącu.</p>
                      {latestPost && (
                        <button
                          type="button"
                          onClick={jumpToLatest}
                          className="text-primary hover:underline cursor-pointer"
                        >
                          Przejdź do ostatniego posta ({formatDateKeyFull(latestPost.dateKey)})
                        </button>
                      )}
                    </div>
                  )}
                </div>
              ) : (
                <ul className="flex flex-col gap-1.5 max-h-48 overflow-y-auto pr-0.5">
                  {visiblePosts.map((post) => (
                    <li key={post.code}>
                      <a
                        href={post.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center justify-between gap-2 px-2.5 py-2 rounded-md border border-border/70 bg-card hover:border-primary/45 hover:bg-secondary/60 transition-colors duration-150"
                      >
                        <div
                          className="min-w-0 flex items-center gap-1.5"
                          title={`${formatDateKeyFull(post.dateKey)}${post.timeLabel ? `, ${post.timeLabel}` : ""}`}
                        >
                          <span className="text-xs font-medium text-foreground tabular-nums truncate">
                            {compact
                              ? formatDateKeyShort(post.dateKey)
                              : formatDateKeyFull(post.dateKey)}
                            {post.timeLabel ? `, ${post.timeLabel}` : ""}
                          </span>
                          {post.isReel && (
                            <span className="text-[11px] text-muted-foreground shrink-0">
                              Reel
                            </span>
                          )}
                        </div>

                        <div className="flex items-center gap-2.5 shrink-0 text-xs text-muted-foreground tabular-nums">
                          <span className="inline-flex items-center gap-1" title="Polubienia">
                            <Heart className="w-3 h-3 shrink-0" />
                            {post.likes}
                          </span>
                          <span className="inline-flex items-center gap-1" title="Komentarze">
                            <MessageCircle className="w-3 h-3 shrink-0" />
                            {post.comments}
                          </span>
                          <ExternalLink className="w-3.5 h-3.5 text-foreground/70 shrink-0" />
                        </div>
                      </a>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
