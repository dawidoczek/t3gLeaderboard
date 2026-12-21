"use client"

import { useState } from "react"
import {
  ArrowDown,
  ArrowUp,
  BarChart2,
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

export function PodiumCard({
  account,
  rank,
  sortBy,
  placementClass = "",
}: CardProps & { placementClass?: string }) {
  const tier = (rank === 1 || rank === 2 || rank === 3 ? rank : 3) as 1 | 2 | 3
  const style = PODIUM_STYLES[tier]
  const instagramUrl = account.username ? `https://www.instagram.com/${account.username}` : null

  const metrics = buildMetrics(account)
  const primaryMetric = metrics.find((m) => m.key === sortBy) ?? metrics[0]
  const secondaryMetrics = metrics.filter((m) => m.key !== primaryMetric.key)
  const PrimaryIcon = primaryMetric.Icon

  return (
    <article
      className={`border rounded-lg overflow-hidden flex flex-col transition-colors duration-150 ${style.card} ${placementClass}`}
    >
      <div className={`h-1 w-full shrink-0 ${style.topBar}`} />

      <div className="p-5 flex-1 flex flex-col justify-between">
        <div>
          {/* Top row: Rank & Instagram link */}
          <div className="flex items-center justify-between gap-2">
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

            {instagramUrl && (
              <a
                href={instagramUrl}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`Otwórz profil ${account.team_name} na Instagramie`}
                className="p-1.5 rounded-md border border-border/80 bg-background/40 text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors duration-150"
              >
                <ExternalLink className="w-4 h-4" />
              </a>
            )}
          </div>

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

        <div className="mt-4">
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
          <div className="grid grid-cols-2 gap-x-3 gap-y-3 mt-4 pt-3.5 border-t border-border/70">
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

          <TeamPostsCalendar
            posts={account.posts ?? []}
            teamName={account.team_name}
            fallbackIso={account.updated_at}
            compact
          />
        </div>
      </div>
    </article>
  )
}

export function LeaderboardCard({ account, rank, sortBy }: CardProps) {
  const instagramUrl = account.username ? `https://www.instagram.com/${account.username}` : null
  const metrics = buildMetrics(account)

  return (
    <article className="bg-card border border-border rounded-lg p-4 sm:p-5 hover:border-primary/45 transition-colors duration-150">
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

        {instagramUrl && (
          <a
            href={instagramUrl}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`Otwórz profil ${account.team_name} na Instagramie`}
            className="shrink-0 p-2 rounded-md border border-border bg-secondary/50 text-muted-foreground hover:text-foreground hover:bg-secondary hover:border-primary/45 transition-colors duration-150"
          >
            <ExternalLink className="w-4 h-4" />
          </a>
        )}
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

      <TeamPostsCalendar
        posts={account.posts ?? []}
        teamName={account.team_name}
        fallbackIso={account.updated_at}
      />
    </article>
  )
}
