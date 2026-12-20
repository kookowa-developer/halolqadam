// Natural-language intent matching for the voice assistant.
// All patterns run on normalized text (Latin, lowercase, no apostrophes), so
// Cyrillic input is handled automatically via the transliteration in normalize.ts.

export type IntentName =
  | 'stop-speaking'
  | 'stop'
  | 'where'
  | 'help'
  | 'read-page'
  | 'a11y'
  | 'contrast'
  | 'font'
  | 'rate'
  | 'volume'
  | 'mute'
  | 'search-open'
  | 'search-query'
  | 'open-result'
  | 'profile'
  | 'settings'
  | 'mini-game'
  | 'navigate'
  | 'next-page'
  | 'prev-page'
  | 'back'
  | 'scroll'
  | 'menu'
  | 'login'
  | 'register'
  | 'logout'
  | 'edit'
  | 'next-field'
  | 'type'
  | 'clear-field'
  | 'affirm'
  | 'deny'

export interface IntentMatch {
  name: IntentName
  arg?: string
  field?: string
}

const NAV_ALIASES: { href: string; pattern: RegExp }[] = [
  { href: '/admin', pattern: /\badmin|boshqaruv panel/ },
  { href: '/play/game', pattern: /mini oyin|oyinlar(ga|ni| sahifasi| bolimi| royxati)?|^oyin( oynash|ga ot|ga kir|ni och)?$/ },
  { href: '/play', pattern: /bola rejimi|epizod(lar)?( sahifasi| bolimi| royxati)?|multfilm|tomosha qil|qahramonlar/ },
  { href: '/ochiq-hisobot', pattern: /ochiq hisobot|hisobot/ },
  { href: '/hamkorlar', pattern: /hamkorlik|hamkor(lar)?/ },
  { href: '/demo', pattern: /taqdimot|prezentatsiya|\bdemo\b/ },
  { href: '/parent', pattern: /ota ona|\bparent\b/ },
  { href: '/teacher', pattern: /tarbiyachi|oqituvchi|ustoz|\bteacher\b/ },
  { href: '/', pattern: /(bosh|asosiy|uy) sahifa|^uyga$|^uy$|^home$|glavnaya|^bosh sahifa$/ },
]

export function matchIntent(spoken: string): IntentMatch | null {
  if (!spoken) return null
  const s = spoken

  if (/gapirishni toxtat|nutqni toxtat|ovozni toxtat|stop speaking|ovozni toxtatish/.test(s)) {
    return { name: 'stop-speaking' }
  }
  if (/^(toxta|toxtang|toxtating|jim bol|jim|bas|bas bol|stop|shut up|тихо|хватит)$/.test(s) || /\b(toxta|toxtating)\b/.test(s)) {
    return { name: 'stop' }
  }
  if (/qayerdaman|qayerda men|men qayerda|qaysi sahifada|qayerdasiz|where am i|gde ya/.test(s)) {
    return { name: 'where' }
  }
  if (
    /^(yordam|yordam ber|help|команды)$/.test(s) ||
    /nima qilishim mumkin|nimalar qil|qanday buyruq|buyruqlar|komandalar|nima qila olasan|what can i do|\byordam\b/.test(s)
  ) {
    return { name: 'help' }
  }
  if (
    /(sahifani|sahifa|matnni|buni|hamma narsani) (oqib ber|oqi|oqib berin|oqib berish)/.test(s) ||
    /^(oqib ber|oqi|oqing)$/.test(s) ||
    /read (the )?page|prochitay/.test(s)
  ) {
    return { name: 'read-page' }
  }

  // Accessibility & appearance
  if (/maxsus imkoniyat|imkoniyatlar rejimi|kozi ojiz|accessibility|inklyuziv/.test(s)) {
    return { name: 'a11y', arg: /(ochir|bekor|chiqar|off|uz)/.test(s) ? 'off' : 'on' }
  }
  if (/kontrast/.test(s)) {
    return { name: 'contrast', arg: /(ochir|kamaytir|bekor|off)/.test(s) ? 'off' : 'on' }
  }
  if (/(shrift|yozuv|matn olchami|harf)/.test(s) && /(katta|kattalash|oshir|kattaroq|up)/.test(s)) {
    return { name: 'font', arg: 'up' }
  }
  if (/(shrift|yozuv|matn olchami|harf)/.test(s) && /(kichik|kamaytir|kichray|down)/.test(s)) {
    return { name: 'font', arg: 'down' }
  }

  // Speech controls
  if (/(sekinroq gapir|sekin gapir|sekinlashtir|sekinlashtiring|slower)/.test(s)) return { name: 'rate', arg: 'down' }
  if (/(tezroq gapir|tezroq|tez gapir|tezlashtir|faster)/.test(s)) return { name: 'rate', arg: 'up' }
  if (/(balandroq|baland qil|ovozni oshir|qattiroq|louder)/.test(s)) return { name: 'volume', arg: 'up' }
  if (/(pastroq|past qil|ovozni kamaytir|jimroq|quieter)/.test(s)) return { name: 'volume', arg: 'down' }
  if (/^(ovozni ochir|ovozni ochirib tashla|yordamchi ovozini ochir|ovozsiz rejim|jim rejim|mute)$/.test(s)) {
    return { name: 'mute', arg: 'on' }
  }
  if (/^(ovozni yoq|ovozni qaytar|yordamchi ovozini yoq|unmute)$/.test(s)) return { name: 'mute', arg: 'off' }

  // Search
  if (/^qidiruvni och|^qidiruvni ko?rsat|^qidiruv och$|^qidiruv$|^search$/.test(s)) return { name: 'search-open' }
  {
    const field = s.match(/^(.+?) (?:maydoniga|katagiga|joyiga) (.+?)(?: deb)? (?:yoz|yozing|kiriting|kirit)$/)
    if (field) return { name: 'type', field: field[1], arg: field[2] }
    const typed = s.match(/^(?:yoz|yozing|kirit|kiriting|ter|tering) (.+)$/)
    if (typed) return { name: 'type', arg: typed[1] }
  }
  {
    const q1 = s.match(/^qidiruvga (.+?)(?: yoz| yozing| kirit)?$/)
    if (q1 && !/^(och|oching)$/.test(q1[1])) return { name: 'search-query', arg: q1[1] }
    const q2 = s.match(/^qidiruv(?:dan)? (.+)$/)
    if (q2 && !/^(och|oching)$/.test(q2[1])) return { name: 'search-query', arg: q2[1] }
    const q3 = s.match(/^qidir (.+)$/)
    if (q3) return { name: 'search-query', arg: q3[1] }
    const q4 = s.match(/^izla (.+)$/)
    if (q4) return { name: 'search-query', arg: q4[1] }
    const q5 = s.match(/^(.+?) (?:ni )?(?:qidir|top)$/)
    if (q5) return { name: 'search-query', arg: q5[1] }
  }
  if (/^(birinchi(ni)? (och|tanla|natija)|birinchi natijani och|open first result)$/.test(s) || /^birinchi natija/.test(s)) {
    return { name: 'open-result' }
  }

  if (/^(profil(im)?ni? (och|korsat)|profilim|mening profilim|shaxsiy kabinet|^profil$|profilga kir)/.test(s) || /profilimni/.test(s)) {
    return { name: 'profile' }
  }
  if (/sozlamalar|settings|parametr/.test(s)) return { name: 'settings' }

  // Auth
  if (/chiqish|chiqib ket|logout|tizimdan chiq|выйти|sign out/.test(s)) return { name: 'logout' }
  if (/royxatdan ot|register|sign up|hisob yarat|yangi hisob/.test(s)) return { name: 'register' }
  if (/^(kirish|kir|tizimga kir|tizimga kirish|login|sign in)$/.test(s) || /tizimga kir/.test(s)) return { name: 'login' }

  // Mini-game voice shortcut
  if (/adolatli yoki noadolat|adolatli (?:oyin|oynash|oynaymiz|oynang)|halollik oyini|halollik oyinini/.test(s)) {
    return { name: 'mini-game', arg: 'fair-sort' }
  }
  if (/navbat(?:ni)? (?:togri )?(?:tartibla|oyini|oyin|oynash|oynaymiz)|navbat oyinini/.test(s)) {
    return { name: 'mini-game', arg: 'queue-order' }
  }
  if (
    /(?:mini )?oyin(?:lar)?(?:ni)? (?:och|oching|boshla|boshlaymiz|oyna|oynash|oynaymiz)|^oyinlarga ot$|^oyin(?: oynash| oynaymiz| och)?$|^oynaymiz$/.test(
      s,
    )
  ) {
    return { name: 'mini-game' }
  }

  // Navigation
  for (const alias of NAV_ALIASES) {
    if (alias.pattern.test(s)) return { name: 'navigate', arg: alias.href }
  }
  if (/(keyingi|next) (sahifa|bolim|page|section)/.test(s)) return { name: 'next-page' }
  if (/oldingi (sahifa|bolim|page)/.test(s)) return { name: 'prev-page' }
  if (/orqaga|ortga|^qayt$|qaytish|назад|^back$|go back/.test(s)) return { name: 'back' }

  // Scrolling
  if (/eng pastga|sahifa oxiriga|oxiriga tush|scroll to bottom/.test(s)) return { name: 'scroll', arg: 'bottom' }
  if (/eng yuqoriga|eng tepaga|sahifa boshiga|boshiga chiq|scroll to top/.test(s)) return { name: 'scroll', arg: 'top' }
  if (/pastga|scroll down|вниз|пастга/.test(s)) return { name: 'scroll', arg: 'down' }
  if (/yuqoriga|tepaga|scroll up|вверх|юқорига/.test(s)) return { name: 'scroll', arg: 'up' }

  if (/menyu|menu/.test(s)) return { name: 'menu', arg: /(yop|yashir|bekor|close)/.test(s) ? 'close' : 'open' }

  // Forms
  if (/keyingi (maydon|katak|input)|keyingisiga ot|keyingi maydonga|next field/.test(s)) return { name: 'next-field' }
  if (/^tahrirl(a|ash|ang|ashni boshlash)?$|^tahrir /.test(s)) return { name: 'edit' }
  if (/^(tozala|maydonni tozala|katakni tozala|clear)$/.test(s)) return { name: 'clear-field' }

  // Generic yes / no (for the site's own confirmation dialogs)
  if (/^(ha|xa|ha mayli|tasdiqla|tasdiqlash|tasdiqlayman|mayli|boldi|ok|okey|yes|да|jalat)$/.test(s)) {
    return { name: 'affirm' }
  }
  if (/^(yoq|yoq mayli|yoq bekor|yoq tasdiqlamayman|no|нет)$/.test(s) || /^yoq /.test(s)) {
    return { name: 'deny' }
  }
  if (/^(bekor qil|bekor qilish|bekor)$/.test(s)) return { name: 'deny' }

  return null
}
