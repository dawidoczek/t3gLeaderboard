export interface InstagramSnapshot {
  followers_count: number
  follows_count: number
  total_media_count: number
  analyzed_posts: number
  total_likes_analyzed: number
  total_comments_analyzed: number
  average_likes: string
  average_comments: string
  engagement_rate: string | null
  weekly_posts: string | null
  comments_to_likes_ratio: string | null
  followers_to_follows_ratio: string | null
  updated_at: string
}

export interface InstagramPost {
  code: string
  url: string
  posted_at: string
  likes: number
  comments: number
  is_collab?: boolean
}

export interface InstagramAccount extends InstagramSnapshot {
  team_name: string
  id: string | null
  username: string | null
  name: string
  biography: string | null
  website: string | null
  profile_picture_url: string | null
  local_profile_picture?: string
  posts?: InstagramPost[]
  updates?: InstagramSnapshot[]
}

export interface AccountGrowth {
  followers: number
  engagement: number
  likes: number
  averageLikes: number
  posts: number
}

export interface RankedInstagramAccount extends InstagramAccount {
  growth: AccountGrowth
  rankChange: number | null
  isNew?: boolean
}

export type SortField =
  | "followers_count"
  | "engagement_rate"
  | "total_likes_analyzed"
  | "average_likes"
  | "total_media_count"

export const sortOptions: { value: SortField; label: string; shortLabel: string }[] = [
  { value: "followers_count", label: "Obserwujący", shortLabel: "Obserwujący" },
  { value: "engagement_rate", label: "Zaangażowanie", shortLabel: "Zaangażowanie" },
  { value: "total_likes_analyzed", label: "Łącznie lajków", shortLabel: "Lajki" },
  { value: "average_likes", label: "Średnie lajki na post", shortLabel: "Śr. lajki" },
  { value: "total_media_count", label: "Posty", shortLabel: "Posty" },
]
