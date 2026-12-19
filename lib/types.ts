export type Role = 'CHILD' | 'PARENT' | 'TEACHER' | 'ADMIN'

export type Topic = 'HONESTY' | 'FAIRNESS' | 'QUEUE' | 'PROPERTY'

export const TOPICS: Topic[] = ['HONESTY', 'FAIRNESS', 'QUEUE', 'PROPERTY']

export const TOPIC_LABELS: Record<Topic, string> = {
  HONESTY: 'Halollik',
  FAIRNESS: 'Adolat',
  QUEUE: 'Navbat',
  PROPERTY: 'Birovning haqi',
}

export const TOPIC_TONE: Record<Topic, 'primary' | 'sun' | 'mint' | 'sky'> = {
  HONESTY: 'primary',
  FAIRNESS: 'sun',
  QUEUE: 'mint',
  PROPERTY: 'sky',
}

export const ROLE_LABELS: Record<Role, string> = {
  CHILD: 'Bola',
  PARENT: 'Ota-ona',
  TEACHER: 'Tarbiyachi',
  ADMIN: 'Admin',
}

export const ROLE_HOME: Record<Role, string> = {
  CHILD: '/play',
  PARENT: '/parent',
  TEACHER: '/teacher',
  ADMIN: '/admin',
}

export const AVATARS = ['star', 'sun', 'leaf', 'cloud', 'heart', 'rocket'] as const
export type AvatarId = (typeof AVATARS)[number]

export interface SessionUser {
  id: string
  fullName: string
  email: string | null
  phone: string | null
  role: Role
}

export interface Episode {
  id: string
  title: string
  topic: Topic
  age_min: number
  age_max: number
  base_video_url: string | null
  choice_a_label: string
  choice_a_video_url: string | null
  choice_b_label: string
  choice_b_video_url: string | null
  pause_at_sec: number
  fair_option: 'A' | 'B'
  parent_questions_json: string
  home_task_text: string
  cover_image: string | null
  is_published: number
  sort_order: number
  created_at: string
  updated_at: string
}

export interface ChildProfile {
  id: string
  parent_id: string | null
  user_id: string | null
  group_id: string | null
  nickname: string
  age: number
  avatar_id: string
  stars_count: number
  screen_limit_min: number
  created_at: string
}

export interface Attempt {
  id: string
  child_id: string
  episode_id: string
  chosen_option: 'A' | 'B'
  is_fair: number
  stars_earned: number
  created_at: string
}

export interface AttemptWithEpisode extends Attempt {
  episode_title: string
  episode_topic: Topic
}

export interface GameScore {
  id: string
  child_id: string
  game_key: string
  score: number
  max_score: number
  created_at: string
}

export interface ShareLink {
  id: string
  group_id: string
  episode_id: string | null
  token: string
  expires_at: string
  created_by: string | null
  created_at: string
}

export interface AuditEntry {
  id: string
  actor_id: string | null
  actor_name: string | null
  action: string
  entity: string
  entity_id: string | null
  details: string | null
  created_at: string
}

export interface PartnerRequest {
  id: string
  org_name: string
  contact_name: string
  email: string
  phone: string | null
  org_type: string
  message: string | null
  status: string
  created_at: string
}

export interface PublicStats {
  children: number
  kindergartens: number
  attempts: number
  fairPercent: number
  stars: number
  episodes: number
  byTopic: { topic: Topic; label: string; attempts: number; fairPercent: number }[]
  monthly: { month: string; label: string; attempts: number; fairPercent: number }[]
}
