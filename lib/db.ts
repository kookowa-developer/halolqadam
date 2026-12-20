import { DatabaseSync } from 'node:sqlite'
import fs from 'node:fs'
import path from 'node:path'
import { randomUUID, scryptSync, randomBytes } from 'node:crypto'

// Vercel funksiyalarida loyiha papkasi faqat o'qish uchun ochiq, yozish faqat /tmp ga mumkin
export const DATA_DIR = process.env.VERCEL
  ? path.join('/tmp', 'halolqadam')
  : path.join(process.cwd(), '.data')
export const UPLOAD_DIR = path.join(DATA_DIR, 'uploads')
const DB_PATH = path.join(DATA_DIR, 'halolqadam.db')

declare global {
  // eslint-disable-next-line no-var
  var __hqDb: DatabaseSync | undefined
}

export function hashPassword(password: string) {
  const salt = randomBytes(16).toString('hex')
  const hash = scryptSync(password, salt, 64).toString('hex')
  return `${salt}:${hash}`
}

export function verifyPassword(password: string, stored: string) {
  const [salt, hash] = stored.split(':')
  if (!salt || !hash) return false
  const candidate = scryptSync(password, salt, 64).toString('hex')
  return candidate.length === hash.length && candidate === hash
}

function migrate(db: DatabaseSync) {
  db.exec(`
    PRAGMA journal_mode = WAL;
    PRAGMA foreign_keys = ON;

    CREATE TABLE IF NOT EXISTS profiles (
      id TEXT PRIMARY KEY,
      full_name TEXT NOT NULL,
      email TEXT UNIQUE,
      phone TEXT UNIQUE,
      password_hash TEXT NOT NULL,
      created_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS user_roles (
      user_id TEXT NOT NULL,
      role TEXT NOT NULL,
      PRIMARY KEY (user_id, role)
    );
    CREATE TABLE IF NOT EXISTS kindergartens (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      district TEXT NOT NULL,
      type TEXT NOT NULL CHECK (type IN ('PRIVATE', 'PUBLIC')),
      invite_code TEXT UNIQUE NOT NULL,
      created_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS groups (
      id TEXT PRIMARY KEY,
      kindergarten_id TEXT NOT NULL,
      name TEXT NOT NULL,
      teacher_id TEXT,
      created_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS child_profiles (
      id TEXT PRIMARY KEY,
      parent_id TEXT,
      user_id TEXT,
      group_id TEXT,
      nickname TEXT NOT NULL,
      age INTEGER NOT NULL,
      avatar_id TEXT NOT NULL DEFAULT 'star',
      stars_count INTEGER NOT NULL DEFAULT 0,
      screen_limit_min INTEGER NOT NULL DEFAULT 20,
      created_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS episodes (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      topic TEXT NOT NULL,
      age_min INTEGER NOT NULL DEFAULT 3,
      age_max INTEGER NOT NULL DEFAULT 7,
      base_video_url TEXT,
      choice_a_label TEXT NOT NULL,
      choice_a_video_url TEXT,
      choice_b_label TEXT NOT NULL,
      choice_b_video_url TEXT,
      pause_at_sec INTEGER NOT NULL DEFAULT 12,
      fair_option TEXT NOT NULL DEFAULT 'A',
      parent_questions_json TEXT NOT NULL DEFAULT '[]',
      home_task_text TEXT NOT NULL DEFAULT '',
      cover_image TEXT,
      is_published INTEGER NOT NULL DEFAULT 1,
      sort_order INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS attempts (
      id TEXT PRIMARY KEY,
      child_id TEXT NOT NULL,
      episode_id TEXT NOT NULL,
      chosen_option TEXT NOT NULL,
      is_fair INTEGER NOT NULL,
      stars_earned INTEGER NOT NULL,
      created_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS game_scores (
      id TEXT PRIMARY KEY,
      child_id TEXT NOT NULL,
      game_key TEXT NOT NULL,
      score INTEGER NOT NULL,
      max_score INTEGER NOT NULL,
      created_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS share_links (
      id TEXT PRIMARY KEY,
      group_id TEXT NOT NULL,
      episode_id TEXT,
      token TEXT UNIQUE NOT NULL,
      expires_at TEXT NOT NULL,
      created_by TEXT,
      created_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS partner_requests (
      id TEXT PRIMARY KEY,
      org_name TEXT NOT NULL,
      contact_name TEXT NOT NULL,
      email TEXT NOT NULL,
      phone TEXT,
      org_type TEXT NOT NULL,
      message TEXT,
      status TEXT NOT NULL DEFAULT 'NEW',
      created_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS audit_log (
      id TEXT PRIMARY KEY,
      actor_id TEXT,
      actor_name TEXT,
      action TEXT NOT NULL,
      entity TEXT NOT NULL,
      entity_id TEXT,
      details TEXT,
      created_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS sessions (
      token TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      expires_at TEXT NOT NULL,
      created_at TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idx_attempts_child ON attempts(child_id);
    CREATE INDEX IF NOT EXISTS idx_attempts_episode ON attempts(episode_id);
    CREATE INDEX IF NOT EXISTS idx_children_group ON child_profiles(group_id);
  `)
}

export function all<T>(sql: string, ...params: (string | number | null)[]): T[] {
  const db = getDb()
  const rows = db.prepare(sql).all(...params) as Record<string, unknown>[]
  return rows.map((row) => ({ ...row })) as T[]
}

export function get<T>(sql: string, ...params: (string | number | null)[]): T | undefined {
  const db = getDb()
  const row = db.prepare(sql).get(...params) as Record<string, unknown> | undefined
  return row ? ({ ...row } as T) : undefined
}

export function run(sql: string, ...params: (string | number | null)[]) {
  const db = getDb()
  return db.prepare(sql).run(...params)
}

export function nowIso() {
  return new Date().toISOString()
}

export function newId() {
  return randomUUID()
}

export function logAudit(actor: { id: string; fullName: string } | null, action: string, entity: string, entityId: string | null, details?: string) {
  run(
    'INSERT INTO audit_log (id, actor_id, actor_name, action, entity, entity_id, details, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
    newId(),
    actor?.id ?? null,
    actor?.fullName ?? 'Tizim',
    action,
    entity,
    entityId,
    details ?? null,
    nowIso(),
  )
}

function seedBase(db: DatabaseSync) {
  const count = db.prepare('SELECT COUNT(*) AS c FROM profiles').get() as { c: number }
  if (count.c > 0) return

  const now = nowIso()
  const password = hashPassword('halol123')

  const kgId = newId()
  const groupId = newId()
  const adminId = newId()
  const teacherId = newId()
  const parentId = newId()
  const childUserId = newId()
  const childId = newId()

  db.prepare('INSERT INTO kindergartens (id, name, district, type, invite_code, created_at) VALUES (?, ?, ?, ?, ?, ?)').run(
    kgId,
    'Quyosh Nuri bog‘chasi',
    'Chilonzor tumani',
    'PUBLIC',
    'QUYOSH24',
    now,
  )
  db.prepare('INSERT INTO groups (id, kindergarten_id, name, teacher_id, created_at) VALUES (?, ?, ?, ?, ?)').run(
    groupId,
    kgId,
    'Quyosh guruhi',
    teacherId,
    now,
  )

  const users: [string, string, string, string, string][] = [
    [adminId, 'Dilnoza Karimova', 'admin@halolqadam.uz', 'ADMIN', 'admin'],
    [teacherId, 'Malika Tarbiyachi', 'tarbiyachi@halolqadam.uz', 'TEACHER', 'tarbiyachi'],
    [parentId, 'Jasur Ota-ona', 'ota-ona@halolqadam.uz', 'PARENT', 'ota-ona'],
    [childUserId, 'Aziz', 'bola@halolqadam.uz', 'CHILD', 'bola'],
  ]
  for (const [id, name, email, role] of users) {
    db.prepare('INSERT INTO profiles (id, full_name, email, phone, password_hash, created_at) VALUES (?, ?, ?, ?, ?, ?)').run(
      id,
      name,
      email,
      null,
      password,
      now,
    )
    db.prepare('INSERT INTO user_roles (user_id, role) VALUES (?, ?)').run(id, role)
  }

  db.prepare(
    'INSERT INTO child_profiles (id, parent_id, user_id, group_id, nickname, age, avatar_id, stars_count, screen_limit_min, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
  ).run(childId, parentId, childUserId, groupId, 'Aziz', 5, 'star', 0, 20, now)

  const episodes: [string, string, string, string, string, string, string, string, string, string][] = [
    [
      'Yo‘qolgan hamyon',
      'HONESTY',
      'Hamyonni egasiga qaytaraman',
      'Hamyonni olib qolaman',
      'A',
      JSON.stringify([
        'Bugun kimdir narsasini yo‘qotib qo‘ysa, biz nima qilamiz?',
        'Sizning oilangizda halollik qanday o‘rgatiladi?',
        'Aziz bugun qanday halol ish qildi?',
      ]),
      'Uyda oilangiz bilan “topilgan narsa” haqida kichik ertak o‘ylab toping va egasiga qaytarish kerakligini aytib bering.',
      '/images/ep-honesty.png',
      '1',
      '1',
    ],
    [
      'Adolatli bo‘lishish',
      'FAIRNESS',
      'O‘yinchоqni navbat bilan bo‘lishaman',
      'Hammasini o‘zimga olaman',
      'A',
      JSON.stringify([
        'Ikki bola bitta o‘yinchoqni xohlasa, qanday kelishamiz?',
        '“Adolatli” so‘zi siz uchun nimani anglatadi?',
        'Aziz bugun kim bilan nimani bo‘lishdi?',
      ]),
      'Uyda ikkita mevani teng bo‘lib bering: kim qanday qilib adolatli bo‘lishdi?',
      '/images/ep-fairness.png',
      '1',
      '2',
    ],
    [
      'Navbat kimniki?',
      'QUEUE',
      'Navbatda sabr bilan turaman',
      'Oldinga o‘tib ketaman',
      'A',
      JSON.stringify([
        'Navbatda turish nega muhim?',
        'Siz navbatda kutayotgan odamga qanday munosabatda bo‘lasiz?',
        'Aziz bugun navbatni qanday saqladi?',
      ]),
      'Uyda “navbat” o‘yinini o‘ynang: kim birinchi, kim keyin? Har bir qadamni birga ayting.',
      '/images/ep-queue.png',
      '1',
      '3',
    ],
  ]

  for (const [title, topic, aLabel, bLabel, fair, questions, task, cover, published, order] of episodes) {
    db.prepare(
      `INSERT INTO episodes (id, title, topic, age_min, age_max, base_video_url, choice_a_label, choice_a_video_url, choice_b_label, choice_b_video_url, pause_at_sec, fair_option, parent_questions_json, home_task_text, cover_image, is_published, sort_order, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    ).run(newId(), title, topic, 3, 7, null, aLabel, null, bLabel, null, 12, fair, questions, task, cover, Number(published), Number(order), now, now)
  }
}

export function getDb() {
  if (globalThis.__hqDb) return globalThis.__hqDb
  fs.mkdirSync(DATA_DIR, { recursive: true })
  fs.mkdirSync(UPLOAD_DIR, { recursive: true })
  const db = new DatabaseSync(DB_PATH)
  migrate(db)
  seedBase(db)
  globalThis.__hqDb = db
  return db
}
