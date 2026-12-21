"use client"

import { useState } from "react"
import {
  ArrowDown,
  ArrowUp,
  BarChart2,
  Calendar,
  ExternalLink,
  Heart,
  ImageIcon,
  TrendingUp,
  Users,
} from "lucide-react"
import { RankedInstagramAccount, SortField } from "@/lib/instagram-data"
import { TeamPostsCalendar } from "./team-posts-calendar"

interface CardProps {
  account: RankedInstagramAccount
  rank: number
  sortBy: SortField
}

interface MetricItem {
  key: SortField
  label: string
  value: string
  delta: number
  decimals?: number
  suffix?: string
  Icon: typeof Users
}

function formatNumber(num: number): string {
  if (!Number.isFinite(num)) return "0"
  if (Math.abs(num) >= 1_000_000) return `${(num / 1_000_000).toFixed(1)}M`
  if (Math.abs(num) >= 10_000) return `${(num / 1_000).toFixed(1)}K`
  return num.toLocaleString("pl-PL")
}

function formatDecimal(value: string | number | null | undefined, suffix = ""): string {
  if (value === null || value === undefined || value === "") return "—"
  const parsed = typeof value === "number" ? value : parseFloat(value)
  if (!Number.isFinite(parsed)) return "—"
  return `${parsed.toFixed(1)}${suffix}`
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return "?"
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase()
}

function buildMetrics(account: RankedInstagramAccount): MetricItem[] {
  return [
    {
      key: "followers_count",
      label: "Obserwujący",
      value: formatNumber(account.followers_count),
      delta: account.growth.followers,
      Icon: Users,
    },
    {
      key: "engagement_rate",
      label: "Zaangażowanie",
      value: formatDecimal(account.engagement_rate, "%"),
      delta: account.growth.engagement,
      decimals: 1,
      suffix: "%",
      Icon: TrendingUp,
    },
    {
      key: "total_likes_analyzed",
      label: "Lajki",
      value: formatNumber(account.total_likes_analyzed),
      delta: account.growth.likes,
      Icon: Heart,
    },
    {
      key: "average_likes",
      label: "Śr. lajki",
      value: formatDecimal(account.average_likes),
      delta: account.growth.averageLikes,
      decimals: 1,
      Icon: BarChart2,
    },
    {
      key: "total_media_count",
      label: "Posty",
      value: formatNumber(account.total_media_count),
      delta: account.growth.posts,
      Icon: ImageIcon,
    },
  ]
}

function Delta({
  value,
  decimals = 0,
  suffix = "",
}: {
  value: number
  decimals?: number
  suffix?: string
}) {
  if (!Number.isFinite(value)) return null
  const rounded = decimals > 0 ? Number(value.toFixed(decimals)) : Math.round(value)
  if (rounded === 0) return null

  const isPositive = rounded > 0
  const formatted =
    decimals > 0
      ? Math.abs(rounded).toFixed(decimals)
      : Math.abs(rounded).toLocaleString("pl-PL")

  return (
    <span
      className={`text-xs font-medium tabular-nums ${
        isPositive ? "text-primary" : "text-delta-negative"
      }`}
    >
      {isPositive ? "+" : "−"}
      {formatted}
      {suffix}
    </span>
  )
}

function formatPlaceDeltaLabel(delta: number): string {
  const abs = Math.abs(delta)
  const mod10 = abs % 10
  const mod100 = abs % 100
  const word =
    abs === 1
      ? "miejsce"
      : mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)
        ? "miejsca"
        : "miejsc"
  return delta > 0 ? `Awans o ${abs} ${word}` : `Spadek o ${abs} ${word}`
}

function RankChange({
  rankChange,
  isNew = false,
}: {
  rankChange: number | null
  isNew?: boolean
}) {
  if (isNew) {
    return (
      <span
        title="Nowy zespół od ostatniej wizyty"
        className="inline-flex items-center px-1.5 py-0.5 rounded bg-primary/15 text-primary text-[11px] font-medium leading-none"
      >
        Nowy
      </span>
    )
  }

  if (!rankChange) return null

  const climbed = rankChange > 0
  const Icon = climbed ? ArrowUp : ArrowDown
  const label = formatPlaceDeltaLabel(rankChange)

  return (
    <span
      title={label}
      aria-label={label}
      className={`inline-flex items-center gap-0.5 text-xs font-semibold tabular-nums leading-none ${
        climbed ? "text-primary" : "text-delta-negative"
      }`}
    >
      <Icon className="w-3 h-3 shrink-0" />
      <span>{Math.abs(rankChange)}</span>
    </span>
  )
}

function TeamAvatar({
  src,
  name,
  className,
}: {
  src?: string
  name: string
  className: string
}) {
  const [hasError, setHasError] = useState(false)

  if (src && !hasError) {
    return (
      <img
        src={src}
        alt={name}
        onError={() => setHasError(true)}
        className={`${className} object-cover bg-secondary shrink-0`}
      />
    )
  }

  return (
    <div
      aria-hidden="true"
      className={`${className} bg-secondary flex items-center justify-center text-sm font-semibold text-muted-foreground shrink-0`}
    >
      {getInitials(name)}
    </div>
  )
}

const PODIUM_STYLES = {
  1: {
    card: "bg-podium-gold-surface border-podium-gold-border",
    topBar: "bg-podium-gold",
    badge: "bg-podium-gold text-primary-foreground",
    accentText: "text-podium-gold",
    avatar: "w-20 h-20 rounded-lg border-2 border-podium-gold",
    placeLabel: "1. miejsce",
  },
  2: {
    card: "bg-podium-silver-surface border-podium-silver-border",
    topBar: "bg-podium-silver",
    badge: "bg-podium-silver text-primary-foreground",
    accentText: "text-podium-silver",
    avatar: "w-16 h-16 rounded-lg border-2 border-podium-silver",
    placeLabel: "2. miejsce",
  },
  3: {
    card: "bg-podium-bronze-surface border-podium-bronze-border",
    topBar: "bg-podium-bronze",
    badge: "bg-podium-bronze text-primary-foreground",
    accentText: "text-podium-bronze",
    avatar: "w-16 h-16 rounded-lg border-2 border-podium-bronze",
    placeLabel: "3. miejsce",
  },
} as const

function CardHeaderActions({
  teamName,
  instagramUrl,
  postCount,
  showCalendar,
  onToggleCalendar,
  compact = false,
}: {
  teamName: string
  instagramUrl: string | null
  postCount: number
  showCalendar: boolean
  onToggleCalendar: () => void
  compact?: boolean
}) {
  const heightClass = compact ? "h-7 px-2 gap-1" : "h-8 px-2.5 gap-1.5"
  const linkPaddingClass = compact ? "p-1.5" : "p-2"
  const baseButtonTone = compact
    ? "border-border/80 bg-background/40 text-muted-foreground hover:text-foreground hover:bg-secondary"
    : "border-border bg-secondary/50 text-muted-foreground hover:text-foreground hover:bg-secondary hover:border-primary/45"

  return (
    <div className="flex items-center gap-1.5 shrink-0">
      <button
        type="button"
        onClick={onToggleCalendar}
        aria-pressed={showCalendar}
        aria-label={
          showCalendar
            ? `Pokaż wyniki zespołu ${teamName}`
            : `Pokaż kalendarz postów zespołu ${teamName}`
        }
        title={showCalendar ? "Wróć do wyników" : "Kalendarz postów"}
        className={`${heightClass} rounded-md border inline-flex items-center text-xs font-medium tabular-nums transition-colors duration-150 cursor-pointer ${
          showCalendar
            ? "border-primary/60 bg-primary/15 text-foreground"
            : baseButtonTone
        }`}
      >
        {showCalendar ? (
          <>
            <BarChart2 className="w-3.5 h-3.5 shrink-0" />
            <span>Wyniki</span>
          </>
        ) : (
          <>
            <Calendar className="w-3.5 h-3.5 shrink-0" />
            <span>{postCount}</span>
          </>
        )}
      </button>

      {instagramUrl && (
        <a
          href={instagramUrl}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`Otwórz profil ${teamName} na Instagramie`}
          className={`shrink-0 ${linkPaddingClass} rounded-md border transition-colors duration-150 ${baseButtonTone}`}
        >
          <ExternalLink className="w-4 h-4" />
        </a>
      )}
    </div>
  )
}

export function PodiumCard({
  account,
  rank,
  sortBy,
  placementClass = "",
}: CardProps & { placementClass?: string }) {
  const [showCalendar, setShowCalendar] = useState(false)
  const tier = (rank === 1 || rank === 2 || rank === 3 ? rank : 3) as 1 | 2 | 3
  const style = PODIUM_STYLES[tier]
  const instagramUrl = account.username ? `https://www.instagram.com/${account.username}` : null
  const posts = account.posts ?? []

  const metrics = buildMetrics(account)
  const primaryMetric = metrics.find((m) => m.key === sortBy) ?? metrics[0]
  const secondaryMetrics = metrics.filter((m) => m.key !== primaryMetric.key)
  const PrimaryIcon = primaryMetric.Icon

  const topRow = (
    <div className="flex items-center justify-between gap-2 shrink-0">
      <div className="flex items-center gap-2 min-w-0">
        <span
          className={`w-7 h-7 rounded-md inline-flex items-center justify-center font-mono text-sm font-bold tabular-nums shrink-0 ${style.badge}`}
        >
          {rank}
        </span>
        <span className={`text-xs font-medium truncate ${style.accentText}`}>
          {style.placeLabel}
        </span>
        <RankChange rankChange={account.rankChange} isNew={account.isNew} />
      </div>

      <CardHeaderActions
        teamName={account.team_name}
        instagramUrl={instagramUrl}
        postCount={posts.length}
        showCalendar={showCalendar}
        onToggleCalendar={() => setShowCalendar((prev) => !prev)}
        compact
      />
    </div>
  )

  return (
    <article
      className={`border rounded-lg overflow-hidden flex flex-col transition-colors duration-150 ${style.card} ${placementClass}`}
    >
      <div className={`h-1 w-full shrink-0 ${style.topBar}`} />

      <div className="p-5 flex-1 min-h-0 flex flex-col justify-between">
        {showCalendar ? (
          <div className="flex-1 min-h-0 flex flex-col">
            {topRow}

            {/* Compact team name right above the larger calendar */}
            <div className="mt-3 flex items-center gap-2.5 shrink-0 min-w-0">
              <TeamAvatar
                src={account.local_profile_picture}
                name={account.team_name}
                className="w-9 h-9 rounded-md border border-border/80"
              />
              <div className="min-w-0">
                <h2 className="text-sm sm:text-base font-semibold text-foreground leading-tight truncate">
                  {account.team_name}
                </h2>
                {account.username && (
                  <a
                    href={instagramUrl ?? undefined}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-xs text-muted-foreground hover:text-foreground block truncate transition-colors duration-150"
                  >
                    @{account.username}
                  </a>
                )}
              </div>
            </div>

            {/* Larger calendar filling the remaining podium bounding box */}
            <div className="mt-3 h-[332px] md:h-auto md:flex-1 min-h-0 rounded-md bg-background/55 border border-border/80 p-3 overflow-hidden">
              <TeamPostsCalendar
                posts={posts}
                fallbackIso={account.updated_at}
                variant="podium"
              />
            </div>
          </div>
        ) : (
          <>
            <div>
              {topRow}

              {/* Team avatar & name */}
              <div className="flex flex-col items-center text-center mt-4">
                <TeamAvatar
                  src={account.local_profile_picture}
                  name={account.team_name}
                  className={style.avatar}
                />
                <h2 className="mt-3 text-base sm:text-lg font-semibold text-foreground leading-snug max-w-full truncate">
                  {account.team_name}
                </h2>
                {account.username && (
                  <a
                    href={instagramUrl ?? undefined}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-sm text-muted-foreground hover:text-foreground max-w-full truncate transition-colors duration-150"
                  >
                    @{account.username}
                  </a>
                )}
              </div>
            </div>

            <div className="mt-4 h-[212px] flex flex-col justify-between">
              {/* Highlighted sorted metric */}
              <div className="rounded-md bg-background/55 border border-border/80 px-3.5 py-2.5 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <PrimaryIcon className={`w-4 h-4 shrink-0 ${style.accentText}`} />
                  <span className="text-xs text-muted-foreground truncate">
                    {primaryMetric.label}
                  </span>
                </div>
                <div className="flex items-baseline gap-1.5 shrink-0">
                  <span className="text-lg font-bold tabular-nums text-foreground">
                    {primaryMetric.value}
                  </span>
                  <Delta
                    value={primaryMetric.delta}
                    decimals={primaryMetric.decimals}
                    suffix={primaryMetric.suffix}
                  />
                </div>
              </div>

              {/* Remaining 4 metrics */}
              <div className="grid grid-cols-2 gap-x-3 gap-y-3 pt-3.5 border-t border-border/70">
                {secondaryMetrics.map((metric) => {
                  const Icon = metric.Icon
                  return (
                    <div key={metric.key} className="min-w-0">
                      <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                        <Icon className="w-3.5 h-3.5 shrink-0" />
                        <span className="truncate">{metric.label}</span>
                      </div>
                      <div className="flex items-baseline gap-1.5 mt-0.5">
                        <span className="text-sm font-semibold tabular-nums text-foreground">
                          {metric.value}
                        </span>
                        <Delta
                          value={metric.delta}
                          decimals={metric.decimals}
                          suffix={metric.suffix}
                        />
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>
          </>
        )}
      </div>
    </article>
  )
}

export function LeaderboardCard({ account, rank, sortBy }: CardProps) {
  const [showCalendar, setShowCalendar] = useState(false)
  const instagramUrl = account.username ? `https://www.instagram.com/${account.username}` : null
  const posts = account.posts ?? []
  const metrics = buildMetrics(account)
  const toggleCalendar = () => setShowCalendar((prev) => !prev)

  return (
    <article className="bg-card border border-border rounded-lg p-4 sm:px-5 sm:py-4 sm:h-[178px] overflow-hidden flex flex-col justify-between hover:border-primary/45 transition-colors duration-150">
      {showCalendar ? (
        <div className="h-[260px] sm:h-full flex flex-col sm:grid sm:grid-cols-[200px_1fr] gap-3 sm:gap-4 min-h-0">
          {/* Compact team identity */}
          <div className="flex items-center justify-between sm:flex-col sm:items-start sm:justify-between gap-2 shrink-0 min-w-0">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-7 h-7 rounded-md bg-secondary border border-border flex items-center justify-center font-mono text-xs font-semibold text-muted-foreground tabular-nums shrink-0">
                {rank}
              </div>
              <TeamAvatar
                src={account.local_profile_picture}
                name={account.team_name}
                className="w-9 h-9 rounded-md border border-border"
              />
              <div className="min-w-0">
                <h3 className="text-sm font-semibold text-foreground truncate leading-snug">
                  {account.team_name}
                </h3>
                {account.username && (
                  <p className="text-xs text-muted-foreground truncate">
                    @{account.username}
                  </p>
                )}
              </div>
            </div>

            <div className="sm:hidden shrink-0">
              <CardHeaderActions
                teamName={account.team_name}
                instagramUrl={instagramUrl}
                postCount={posts.length}
                showCalendar={showCalendar}
                onToggleCalendar={toggleCalendar}
              />
            </div>

            <div className="hidden sm:flex items-center gap-2 text-xs text-muted-foreground tabular-nums">
              <RankChange rankChange={account.rankChange} isNew={account.isNew} />
              <span>Kalendarz postów</span>
            </div>
          </div>

          <TeamPostsCalendar
            posts={posts}
            fallbackIso={account.updated_at}
            variant="row"
            headerAction={
              <div className="hidden sm:block shrink-0">
                <CardHeaderActions
                  teamName={account.team_name}
                  instagramUrl={instagramUrl}
                  postCount={posts.length}
                  showCalendar={showCalendar}
                  onToggleCalendar={toggleCalendar}
                />
              </div>
            }
          />
        </div>
      ) : (
        <>
          <div className="flex items-center gap-3.5 sm:gap-4">
            <div className="w-10 flex flex-col items-center justify-center gap-1 shrink-0">
              <div className="w-8 h-8 rounded-md bg-secondary border border-border flex items-center justify-center font-mono text-sm font-semibold text-muted-foreground tabular-nums">
                {rank}
              </div>
              <RankChange rankChange={account.rankChange} isNew={account.isNew} />
            </div>

            <TeamAvatar
              src={account.local_profile_picture}
              name={account.team_name}
              className="w-13 h-13 sm:w-14 sm:h-14 rounded-lg border border-border"
            />

            <div className="min-w-0 flex-1">
              <h3 className="text-base font-semibold text-foreground truncate leading-snug">
                {account.team_name}
              </h3>
              {account.username && (
                <a
                  href={instagramUrl ?? undefined}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-sm text-muted-foreground hover:text-foreground truncate block transition-colors duration-150"
                >
                  @{account.username}
                </a>
              )}
            </div>

            <CardHeaderActions
              teamName={account.team_name}
              instagramUrl={instagramUrl}
              postCount={posts.length}
              showCalendar={showCalendar}
              onToggleCalendar={toggleCalendar}
            />
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 mt-4 pt-3.5 border-t border-border/70">
            {metrics.map((metric) => {
              const Icon = metric.Icon
              const isActive = metric.key === sortBy
              return (
                <div key={metric.key} className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <Icon
                      className={`w-4 h-4 shrink-0 ${
                        isActive ? "text-primary" : "text-muted-foreground"
                      }`}
                    />
                    <span className="text-sm font-semibold tabular-nums text-foreground">
                      {metric.value}
                    </span>
                    <Delta
                      value={metric.delta}
                      decimals={metric.decimals}
                      suffix={metric.suffix}
                    />
                  </div>
                  <div
                    className={`text-xs mt-0.5 truncate ${
                      isActive ? "text-foreground/85" : "text-muted-foreground"
                    }`}
                  >
                    {metric.label}
                  </div>
                </div>
              )
            })}
          </div>
        </>
      )}
    </article>
  )
}
