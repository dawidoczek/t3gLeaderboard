"use client"

import { useState, useMemo, useEffect, useRef } from "react"
import rawData from "../dane.json"
import {
  sortOptions,
  SortField,
  InstagramAccount,
  InstagramSnapshot,
  RankedInstagramAccount,
} from "@/lib/instagram-data"
import { LeaderboardCard, PodiumCard } from "./leaderboard-card"
import { ArrowUpDown, Check, ChevronDown } from "lucide-react"
import { DateRangePicker } from "./date-range-picker"

const LAST_SEEN_STORAGE_KEY = "cyberiada_last_seen"

function toSafeNumber(value: unknown): number {
  if (typeof value === "number" && Number.isFinite(value)) return value
  if (typeof value === "string") {
    const parsed = parseFloat(value)
    if (Number.isFinite(parsed)) return parsed
  }
  return 0
}

function formatTeamCount(count: number): string {
  if (count === 1) return "1 zespół"
  const mod10 = count % 10
  const mod100 = count % 100
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) {
    return `${count} zespoły`
  }
  return `${count} zespołów`
}

function formatPolishDate(isoString: string | null): string | null {
  if (!isoString) return null
  const date = new Date(isoString)
  if (Number.isNaN(date.getTime())) return null
  return date.toLocaleDateString("pl-PL", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  })
}

export function Leaderboard() {
  const [sortBy, setSortBy] = useState<SortField>("followers_count")
  const [isDropdownOpen, setIsDropdownOpen] = useState(false)
  const [dateRange, setDateRange] = useState<{ from: Date | null; to: Date | null }>({
    from: null,
    to: null,
  })
  const [isClient, setIsClient] = useState(false)
  const [lastSeenUpdate, setLastSeenUpdate] = useState<string | null>(null)
  const hasInitializedVisit = useRef(false)

  const dataset = useMemo(() => {
    if (!rawData || typeof rawData !== "object") {
      return {} as Record<string, Partial<InstagramAccount>>
    }
    return rawData as Record<string, Partial<InstagramAccount>>
  }, [])

  const latestUpdateIso = useMemo(() => {
    let latest = ""
    Object.values(dataset).forEach((team) => {
      const history = Array.isArray(team?.updates) ? team.updates : []
      if (history.length > 0) {
        const teamLatest = history[history.length - 1]?.updated_at
        if (teamLatest && teamLatest > latest) {
          latest = teamLatest
        }
      } else if (team?.updated_at && team.updated_at > latest) {
        latest = team.updated_at
      }
    })
    return latest || null
  }, [dataset])

  useEffect(() => {
    setIsClient(true)
    if (hasInitializedVisit.current) return
    hasInitializedVisit.current = true

    const storedLastSeen = localStorage.getItem(LAST_SEEN_STORAGE_KEY)
    setLastSeenUpdate(storedLastSeen)

    if (latestUpdateIso && storedLastSeen !== latestUpdateIso) {
      localStorage.setItem(LAST_SEEN_STORAGE_KEY, latestUpdateIso)
    }
  }, [latestUpdateIso])

  useEffect(() => {
    if (!isDropdownOpen) return
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setIsDropdownOpen(false)
    }
    window.addEventListener("keydown", handleKeyDown)
    return () => window.removeEventListener("keydown", handleKeyDown)
  }, [isDropdownOpen])

  const availableUpdateDates = useMemo(() => {
    const dates = new Set<string>()
    Object.values(dataset).forEach((team) => {
      const history = Array.isArray(team?.updates) ? team.updates : []
      history.forEach((entry) => {
        if (entry?.updated_at) {
          dates.add(entry.updated_at.split("T")[0])
        }
      })
      if (team?.updated_at) {
        dates.add(team.updated_at.split("T")[0])
      }
    })
    return dates
  }, [dataset])

  const instagramData = useMemo(() => {
    return Object.entries(dataset).map(([teamName, baseData]) => {
      const base = (baseData ?? {}) as Partial<InstagramAccount>
      const history: InstagramSnapshot[] = Array.isArray(base.updates) ? base.updates : []

      let current: Partial<InstagramSnapshot> = history.length > 0 ? history[history.length - 1] : base
      let previous: Partial<InstagramSnapshot> = current
      let existedAtPrevious = true

      let growth = {
        followers: 0,
        engagement: 0,
        likes: 0,
        averageLikes: 0,
        posts: 0,
      }

      if (isClient) {
        if (dateRange.from && dateRange.to) {
          const toTime = new Date(dateRange.to)
          toTime.setHours(23, 59, 59, 999)

          const fromTime = new Date(dateRange.from)
          fromTime.setHours(0, 0, 0, 0)

          const validCurrents = history.filter((u) => u?.updated_at && new Date(u.updated_at) <= toTime)
          current = validCurrents.length > 0 ? validCurrents[validCurrents.length - 1] : base

          const validPrevious = history.filter((u) => u?.updated_at && new Date(u.updated_at) <= fromTime)
          if (validPrevious.length > 0) {
            previous = validPrevious[validPrevious.length - 1]
          } else if (!base.updated_at || new Date(base.updated_at) <= fromTime) {
            previous = base
          } else {
            previous = base
            existedAtPrevious = false
          }
        } else if (!lastSeenUpdate) {
          previous = base
        } else {
          const seenUpdates = history.filter((u) => u?.updated_at && u.updated_at <= lastSeenUpdate)
          if (seenUpdates.length > 0) {
            previous = seenUpdates[seenUpdates.length - 1]
          } else if (!base.updated_at || base.updated_at <= lastSeenUpdate) {
            previous = base
          } else {
            previous = base
            existedAtPrevious = false
          }
        }

        growth = {
          followers: toSafeNumber(current.followers_count) - toSafeNumber(previous.followers_count),
          engagement: toSafeNumber(current.engagement_rate) - toSafeNumber(previous.engagement_rate),
          likes: toSafeNumber(current.total_likes_analyzed) - toSafeNumber(previous.total_likes_analyzed),
          averageLikes: toSafeNumber(current.average_likes) - toSafeNumber(previous.average_likes),
          posts: toSafeNumber(current.total_media_count) - toSafeNumber(previous.total_media_count),
        }
      }

      const previousValues: Record<SortField, number> = {
        followers_count: toSafeNumber(previous.followers_count),
        engagement_rate: toSafeNumber(previous.engagement_rate),
        total_likes_analyzed: toSafeNumber(previous.total_likes_analyzed),
        average_likes: toSafeNumber(previous.average_likes),
        total_media_count: toSafeNumber(previous.total_media_count),
      }

      return {
        id: base.id ?? null,
        username: base.username ?? null,
        name: base.name ?? teamName,
        biography: base.biography ?? null,
        website: base.website ?? null,
        profile_picture_url: base.profile_picture_url ?? null,
        local_profile_picture: base.local_profile_picture,
        posts: Array.isArray(base.posts) ? base.posts : [],
        followers_count: toSafeNumber(current.followers_count),
        follows_count: toSafeNumber(current.follows_count),
        total_media_count: toSafeNumber(current.total_media_count),
        analyzed_posts: toSafeNumber(current.analyzed_posts),
        total_likes_analyzed: toSafeNumber(current.total_likes_analyzed),
        total_comments_analyzed: toSafeNumber(current.total_comments_analyzed),
        average_likes: current.average_likes ?? "0.0",
        average_comments: current.average_comments ?? "0.0",
        engagement_rate: current.engagement_rate ?? null,
        weekly_posts: current.weekly_posts ?? null,
        comments_to_likes_ratio: current.comments_to_likes_ratio ?? null,
        followers_to_follows_ratio: current.followers_to_follows_ratio ?? null,
        updated_at: current.updated_at ?? base.updated_at ?? "",
        team_name: teamName,
        growth,
        previousValues,
        existedAtPrevious,
      }
    })
  }, [dataset, isClient, lastSeenUpdate, dateRange])

  const sortedAccounts = useMemo<RankedInstagramAccount[]>(() => {
    const activeAccounts = instagramData.filter((account) => Boolean(account.username))

    const previousRanked = activeAccounts
      .filter((account) => account.existedAtPrevious)
      .sort((a, b) => {
        const diff = b.previousValues[sortBy] - a.previousValues[sortBy]
        return diff !== 0 ? diff : a.team_name.localeCompare(b.team_name, "pl")
      })

    const previousRankMap = new Map<string, number>()
    previousRanked.forEach((account, index) => {
      previousRankMap.set(account.team_name, index + 1)
    })

    const currentRanked = [...activeAccounts].sort((a, b) => {
      const diff = toSafeNumber(b[sortBy]) - toSafeNumber(a[sortBy])
      return diff !== 0 ? diff : a.team_name.localeCompare(b.team_name, "pl")
    })

    return currentRanked.map((account, index) => {
      const currentRank = index + 1
      const { previousValues: _prev, existedAtPrevious, ...rest } = account

      if (!isClient) {
        return { ...rest, rankChange: 0, isNew: false }
      }

      if (!existedAtPrevious) {
        return { ...rest, rankChange: null, isNew: true }
      }

      const previousRank = previousRankMap.get(account.team_name)
      const rankChange = previousRank !== undefined ? previousRank - currentRank : 0

      return { ...rest, rankChange, isNew: false }
    })
  }, [sortBy, instagramData, isClient])

  const podiumAccounts = sortedAccounts.slice(0, 3)
  const restAccounts = sortedAccounts.slice(3)

  const currentSortLabel = sortOptions.find((opt) => opt.value === sortBy)?.label ?? "Obserwujący"
  const formattedLastUpdate = formatPolishDate(latestUpdateIso)

  const getPodiumPlacement = (rank: number, total: number): string => {
    if (total === 3) {
      if (rank === 1) return "order-1 md:order-2 md:min-h-[440px]"
      if (rank === 2) return "order-2 md:order-1 md:min-h-[408px]"
      return "order-3 md:order-3 md:min-h-[384px]"
    }
    if (total === 2) {
      return rank === 1 ? "md:min-h-[428px]" : "md:min-h-[392px]"
    }
    return ""
  }

  return (
    <section aria-label="Ranking zespołów">
      {/* Toolbar */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-6">
        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-sm text-muted-foreground">
          <span className="text-foreground font-medium">{formatTeamCount(sortedAccounts.length)}</span>
          {formattedLastUpdate && (
            <>
              <span aria-hidden="true" className="text-border">
                /
              </span>
              <span>Aktualizacja: {formattedLastUpdate}</span>
            </>
          )}
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
          <DateRangePicker
            dateRange={dateRange}
            setDateRange={setDateRange}
            updateDates={availableUpdateDates}
            disabled={availableUpdateDates.size === 0}
          />

          <div className="relative">
            <button
              type="button"
              onClick={() => setIsDropdownOpen((prev) => !prev)}
              aria-expanded={isDropdownOpen}
              aria-haspopup="listbox"
              className="h-9 px-3 bg-card border border-border rounded-md hover:bg-secondary transition-colors duration-150 text-sm text-foreground flex items-center justify-between sm:justify-start gap-2 w-full sm:w-auto cursor-pointer"
            >
              <span className="flex items-center gap-2 min-w-0">
                <ArrowUpDown className="w-4 h-4 text-muted-foreground shrink-0" />
                <span className="text-muted-foreground">Sortuj:</span>
                <span className="font-medium truncate">{currentSortLabel}</span>
              </span>
              <ChevronDown className="w-4 h-4 text-muted-foreground shrink-0" />
            </button>

            {isDropdownOpen && (
              <>
                <div
                  className="fixed inset-0 z-10"
                  onClick={() => setIsDropdownOpen(false)}
                />
                <div
                  role="listbox"
                  aria-label="Sortowanie rankingu"
                  className="absolute right-0 mt-1.5 w-52 bg-popover border border-border rounded-md shadow-[0_4px_12px_rgba(0,0,0,0.3)] z-20 py-1"
                >
                  {sortOptions.map((option) => {
                    const isSelected = sortBy === option.value
                    return (
                      <button
                        type="button"
                        role="option"
                        aria-selected={isSelected}
                        key={option.value}
                        onClick={() => {
                          setSortBy(option.value)
                          setIsDropdownOpen(false)
                        }}
                        className={`w-full px-3 py-2 text-left text-sm flex items-center justify-between transition-colors duration-150 cursor-pointer ${
                          isSelected
                            ? "bg-secondary text-foreground font-medium"
                            : "text-foreground/85 hover:bg-secondary/60 hover:text-foreground"
                        }`}
                      >
                        <span>{option.label}</span>
                        {isSelected && <Check className="w-4 h-4 text-primary shrink-0" />}
                      </button>
                    )
                  })}
                </div>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Empty State */}
      {sortedAccounts.length === 0 ? (
        <div className="bg-card border border-border rounded-lg px-6 py-14 text-center">
          <p className="text-sm font-medium text-foreground">Brak danych w rankingu</p>
          <p className="text-sm text-muted-foreground mt-1">
            Zespoły pojawią się tutaj po pierwszym pobraniu statystyk z Instagrama.
          </p>
        </div>
      ) : (
        <>
          {/* Top 3 Podium */}
          <div
            aria-label="Podium"
            className={
              podiumAccounts.length === 1
                ? "grid grid-cols-1 max-w-sm mx-auto"
                : podiumAccounts.length === 2
                  ? "grid grid-cols-1 md:grid-cols-2 gap-4 items-end"
                  : "grid grid-cols-1 md:grid-cols-3 gap-4 items-end"
            }
          >
            {podiumAccounts.map((account, index) => {
              const rank = index + 1
              return (
                <PodiumCard
                  key={account.id || account.team_name}
                  account={account}
                  rank={rank}
                  sortBy={sortBy}
                  placementClass={getPodiumPlacement(rank, podiumAccounts.length)}
                />
              )
            })}
          </div>

          {/* Remaining Teams (#4+) */}
          {restAccounts.length > 0 && (
            <div className="mt-10 pt-8 border-t border-border">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-sm font-medium text-muted-foreground">
                  Pozostałe zespoły
                </h2>
                <span className="text-xs font-mono tabular-nums text-muted-foreground">
                  4–{sortedAccounts.length}
                </span>
              </div>

              <div className="flex flex-col gap-3.5">
                {restAccounts.map((account, index) => (
                  <LeaderboardCard
                    key={account.id || account.team_name}
                    account={account}
                    rank={index + 4}
                    sortBy={sortBy}
                  />
                ))}
              </div>
            </div>
          )}
        </>
      )}
    </section>
  )
}
