import { z } from 'zod'

const phoneRegex = /^\+?[0-9\s-]{7,20}$/

export const loginSchema = z.object({
  identifier: z.string().trim().min(3, 'Email yoki telefon raqamni kiriting.'),
  password: z.string().min(6, 'Parol kamida 6 belgidan iborat bo‘lishi kerak.'),
})

export const registerSchema = z
  .object({
    fullName: z.string().trim().min(2, 'Ism kamida 2 harf bo‘lishi kerak.').max(80, 'Ism juda uzun.'),
    identifier: z.string().trim().min(3, 'Email yoki telefon raqamni kiriting.'),
    password: z.string().min(6, 'Parol kamida 6 belgidan iborat bo‘lishi kerak.').max(100),
    role: z.enum(['PARENT', 'TEACHER']),
    inviteCode: z.string().trim().max(30).optional().or(z.literal('')),
    childName: z.string().trim().max(40).optional().or(z.literal('')),
    childAge: z.coerce.number().int().min(3, 'Yosh 3 dan 7 gacha.').max(7, 'Yosh 3 dan 7 gacha.').optional(),
  })
  .refine((data) => data.identifier.includes('@') || phoneRegex.test(data.identifier), {
    message: 'Email yoki telefon raqamni to‘g‘ri kiriting.',
    path: ['identifier'],
  })

export const episodeSchema = z.object({
  title: z.string().trim().min(3, 'Epizod nomi kamida 3 harf.').max(120),
  topic: z.enum(['HONESTY', 'FAIRNESS', 'QUEUE', 'PROPERTY']),
  age_min: z.coerce.number().int().min(3, 'Yosh 3 dan 7 gacha.').max(7),
  age_max: z.coerce.number().int().min(3, 'Yosh 3 dan 7 gacha.').max(7),
  base_video_url: z.string().trim().max(600).optional().or(z.literal('')),
  choice_a_label: z.string().trim().min(2, 'A tanlov matnini kiriting.').max(120),
  choice_a_video_url: z.string().trim().max(600).optional().or(z.literal('')),
  choice_b_label: z.string().trim().min(2, 'B tanlov matnini kiriting.').max(120),
  choice_b_video_url: z.string().trim().max(600).optional().or(z.literal('')),
  pause_at_sec: z.coerce.number().int().min(3, 'Pauza kamida 3-soniyada.').max(600, 'Pauza 600 soniyadan oshmasin.'),
  fair_option: z.enum(['A', 'B']),
  parent_questions: z.array(z.string().trim().max(200)).max(5),
  home_task_text: z.string().trim().max(500).optional().or(z.literal('')),
  cover_image: z.string().trim().max(600).optional().or(z.literal('')),
  is_published: z.boolean(),
}).refine((data) => data.age_max >= data.age_min, {
  message: 'Eng katta yosh eng kichigidan kam bo‘lmasin.',
  path: ['age_max'],
})

export const childSchema = z.object({
  nickname: z.string().trim().min(2, 'Farzand ismini kiriting.').max(40),
  age: z.coerce.number().int().min(3, 'Yosh 3 dan 7 gacha.').max(7, 'Yosh 3 dan 7 gacha.'),
  avatar_id: z.string().trim().max(20).default('star'),
  screen_limit_min: z.coerce.number().int().min(5, 'Kamida 5 daqiqa.').max(120, 'Ko‘pi bilan 120 daqiqa.'),
  invite_code: z.string().trim().max(30).optional().or(z.literal('')),
})

export const childUpdateSchema = z.object({
  id: z.string().min(1),
  screen_limit_min: z.coerce.number().int().min(5, 'Kamida 5 daqiqa.').max(120, 'Ko‘pi bilan 120 daqiqa.'),
})

export const attemptSchema = z.object({
  episode_id: z.string().min(1),
  chosen_option: z.enum(['A', 'B']),
  child_id: z.string().min(1).optional(),
  demo: z.boolean().optional(),
})

export const gameScoreSchema = z.object({
  game_key: z.enum(['fair-sort', 'queue-order']),
  score: z.coerce.number().int().min(0).max(100),
  max_score: z.coerce.number().int().min(1).max(100),
  child_id: z.string().min(1).optional(),
  demo: z.boolean().optional(),
})

export const shareSchema = z.object({
  episode_id: z.string().min(1, 'Epizodni tanlang.'),
  hours: z.coerce.number().int().min(1).max(24 * 30),
  demo: z.boolean().optional(),
})

export const partnerSchema = z.object({
  org_name: z.string().trim().min(2, 'Tashkilot nomini kiriting.').max(120),
  contact_name: z.string().trim().min(2, 'Mas’ul shaxs ismini kiriting.').max(80),
  email: z.string().trim().email('Email manzilni to‘g‘ri kiriting.').max(120),
  phone: z.string().trim().max(30).optional().or(z.literal('')),
  org_type: z.enum(['KINDERGARTEN', 'GOVERNMENT', 'PRIVATE', 'SPONSOR', 'OTHER']),
  message: z.string().trim().max(1000).optional().or(z.literal('')),
})

export function firstError(error: z.ZodError): string {
  return error.issues[0]?.message ?? 'Ma’lumotlarni tekshirib qayta urinib ko‘ring.'
}
