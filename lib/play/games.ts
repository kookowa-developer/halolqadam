export type GameKey = 'fair-sort' | 'queue-order'

export const MINI_GAME_SHORTCUT_EVENT = 'hq:mini-game-shortcut'

export const MINI_GAME_VOICE_PROMPT =
  'Tinglayapman. Qaysi o‘yinni o‘ynaymiz? «Adolatli yoki noadolat» yoki «Navbatni tartibla» deb ayting.'

export interface MiniGameLaunchDetail {
  game: GameKey | null
  voice: boolean
}

export function isGameKey(value: unknown): value is GameKey {
  return value === 'fair-sort' || value === 'queue-order'
}
