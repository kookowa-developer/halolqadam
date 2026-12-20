export interface SitePage {
  path: string
  name: string
  description: string
  keywords: string[]
}

export const SITE_PAGES: SitePage[] = [
  {
    path: '/',
    name: 'Bosh sahifa',
    description: 'HalolQadam haqida umumiy ma’lumot, epizodlar va hamkorlar',
    keywords: ['bosh sahifa', 'uy', 'asosiy', 'halolqadam', 'haqida', 'platforma', 'nega'],
  },
  {
    path: '/play',
    name: 'Bola rejimi',
    description: 'Epizodlar ro‘yxati va mini o‘yinlar',
    keywords: ['bola', 'epizodlar', 'multfilm', 'video', 'tomosha', 'qahramon', 'o‘ynash'],
  },
  {
    path: '/play/game',
    name: 'Mini o‘yinlar',
    description: 'Adolatli yoki noadolat va navbatni tartibla o‘yinlari',
    keywords: ['mini o‘yin', 'o‘yin', 'adolatli', 'noadolat', 'navbat', 'savol', 'test'],
  },
  {
    path: '/ochiq-hisobot',
    name: 'Ochiq hisobot',
    description: 'Platforma statistikasi va shaffoflik hisoboti',
    keywords: ['hisobot', 'statistika', 'shaffoflik', 'grafik', 'natijalar', 'foiz'],
  },
  {
    path: '/hamkorlar',
    name: 'Hamkorlik sahifasi',
    description: 'Bog‘chalar va tashkilotlar uchun hamkorlik arizasi',
    keywords: ['hamkor', 'hamkorlik', 'ariza', 'bog‘cha', 'tashkilot', 'biznes'],
  },
  {
    path: '/demo',
    name: 'Taqdimot rejimi',
    description: 'Platformaning qisqa taqdimoti',
    keywords: ['taqdimot', 'demo', 'prezentatsiya', 'namoyish'],
  },
  {
    path: '/auth',
    name: 'Kirish va ro‘yxatdan o‘tish',
    description: 'Hisobingizga kiring yoki yangi hisob yarating',
    keywords: ['kirish', 'login', 'ro‘yxatdan o‘tish', 'parol', 'hisob', 'akkaunt'],
  },
  {
    path: '/parent',
    name: 'Ota-ona paneli',
    description: 'Farzandlar profili, yulduzchalar va ekran limiti',
    keywords: ['ota-ona', 'farzand', 'bola', 'limit', 'yulduzcha', 'profil'],
  },
  {
    path: '/teacher',
    name: 'Tarbiyachi paneli',
    description: 'Guruh, bog‘cha kodi va dars ssenariylari',
    keywords: ['tarbiyachi', 'guruh', 'kod', 'dars', 'bog‘cha', 'sinf'],
  },
  {
    path: '/admin',
    name: 'Admin panel',
    description: 'Epizodlar va videolarni boshqarish',
    keywords: ['admin', 'epizod qo‘shish', 'video', 'boshqaruv', 'audit'],
  },
]

export const ROUTE_ORDER = ['/', '/play', '/ochiq-hisobot', '/hamkorlar', '/demo']

export function pageName(pathname: string): string {
  if (pathname.startsWith('/share/')) return 'Ulashilgan sahifa'
  const exact = SITE_PAGES.find((page) => page.path === pathname)
  if (exact) return exact.name
  const partial = SITE_PAGES.find((page) => page.path !== '/' && pathname.startsWith(page.path))
  return partial ? partial.name : 'Sahifa'
}

export function nextRoute(pathname: string): string | null {
  const index = ROUTE_ORDER.indexOf(pathname)
  if (index === -1 || index === ROUTE_ORDER.length - 1) return null
  return ROUTE_ORDER[index + 1]
}

export interface VoiceHelpGroup {
  title: string
  items: { say: string; hint: string }[]
}

export const VOICE_HELP_GROUPS: VoiceHelpGroup[] = [
  {
    title: 'Navigatsiya',
    items: [
      { say: 'Bosh sahifaga qayt', hint: 'Bosh sahifa' },
      { say: 'Admin funksiyasiga kir', hint: 'Admin panel' },
      { say: 'Bola rejimini och', hint: 'Epizodlar ro‘yxati' },
      { say: 'Mini o‘yinni och', hint: 'O‘yinlar — darhol ovoz bilan' },
      { say: 'Adolatli o‘yinni boshla', hint: 'Adolatli yoki noadolat' },
      { say: 'Navbat o‘yinini boshla', hint: 'Navbatni tartibla' },
      { say: 'Ochiq hisobotni och', hint: 'Hisobot sahifasi' },
      { say: 'Hamkorlik sahifasini och', hint: 'Hamkorlik' },
      { say: 'Taqdimotni och', hint: 'Taqdimot rejimi' },
      { say: 'Profilimni och', hint: 'Shaxsiy panelingiz' },
      { say: 'Orqaga qayt', hint: 'Oldingi sahifa' },
      { say: 'Keyingi sahifaga o‘t', hint: 'Keyingi sahifa yoki bo‘lim' },
      { say: 'Menyuni och / Menyuni yop', hint: 'Navigatsiya menyusi' },
    ],
  },
  {
    title: 'Sahifa bilan ishlash',
    items: [
      { say: 'Qayerdaman?', hint: 'Joriy sahifa nomi' },
      { say: 'Bu sahifani o‘qib ber', hint: 'Sahifa matnini ovoz bilan o‘qish' },
      { say: 'Pastga tush / Yuqoriga chiq', hint: 'Sahifani aylantirish' },
      { say: 'Qidiruvni och', hint: 'Qidiruv oynasi' },
      { say: 'Qidiruvga adolat yoz', hint: 'Matn bo‘yicha qidirish' },
      { say: 'Tahrirlash', hint: 'Birinchi maydonga o‘tish' },
      { say: 'Keyingisiga o‘t', hint: 'Keyingi kiritish maydoni' },
      { say: 'Saqlash, Yuborish, Bekor qilish', hint: 'Tugmalarni nomi bilan chaqirish' },
    ],
  },
  {
    title: 'Ovoz va sozlamalar',
    items: [
      { say: 'Sozlamalarni och', hint: 'Ovoz sozlamalari paneli' },
      { say: 'Gapirishni to‘xtat', hint: 'Yordamchi ovozini to‘xtatish' },
      { say: 'Tezroq gapir / Sekinroq gapir', hint: 'Gapirish tezligi' },
      { say: 'Balandroq / Pastroq', hint: 'Ovoz balandligi' },
      { say: 'Ovozni o‘chir / Ovozni yoq', hint: 'Yordamchi ovozi' },
      { say: 'Nima qilishim mumkin?', hint: 'Barcha buyruqlar ro‘yxati' },
    ],
  },
  {
    title: 'Maxsus imkoniyatlar',
    items: [
      { say: 'Maxsus imkoniyatlarni yoq', hint: 'Ko‘zi ojizlar uchun rejim' },
      { say: 'Yuqori kontrastni yoq', hint: 'Kuchli kontrast' },
      { say: 'Shriftni kattalashtir', hint: 'Yozuvni kattaroq qilish' },
      { say: 'Chiqish', hint: 'Tizimdan chiqish (tasdiq bilan)' },
      { say: 'Ha / Yo‘q', hint: 'Tasdiqlash savoliga javob' },
    ],
  },
]

export interface SearchResult {
  id: string
  kind: 'page' | 'episode'
  title: string
  subtitle: string
  href: string
}
