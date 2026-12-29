'use client'

import { useEffect, useState } from 'react'
import { BookOpen, Flame, Search, Sparkles } from 'lucide-react'
import { initialSettings, loadRemoteSettings, readSiteSettings, SETTINGS_EVENT, subscribeSettingsChannel, type SiteSettings } from '@/lib/site-settings'

export default function PrayerCalendarPage() {
  const [settings, setSettings] = useState<SiteSettings>(initialSettings)
  const [selectedMonthId, setSelectedMonthId] = useState(
    initialSettings.prayerCalendar.months[initialSettings.prayerCalendar.months.length - 1]?.id || '',
  )
  const [query, setQuery] = useState('')

  useEffect(() => {
    const apply = (next?: SiteSettings) => setSettings(next ?? readSiteSettings())
    const onEvent = (event: Event) => {
      apply((event as CustomEvent<SiteSettings | undefined>).detail)
    }
    const syncRemote = () => {
      void loadRemoteSettings().then((remote) => setSettings(remote))
    }
    apply()
    syncRemote()
    const unsubscribe = subscribeSettingsChannel((next) => apply(next))
    window.addEventListener(SETTINGS_EVENT, onEvent)
    window.addEventListener('storage', () => apply())
    return () => {
      unsubscribe()
      window.removeEventListener(SETTINGS_EVENT, onEvent)
    }
  }, [])

  const calendar = settings.prayerCalendar
  const selectedMonth =
    calendar.months.find((month) => month.id === selectedMonthId) ||
    calendar.months[calendar.months.length - 1]
  const allEntries = selectedMonth?.entries || []
  const q = query.trim().toLowerCase()
  const entries = q
    ? allEntries.filter((e) =>
        [e.date, e.day, e.topic, e.scripture, e.preacher, e.openingPrayer, e.character]
          .some((field) => field.toLowerCase().includes(q)),
      )
    : allEntries

  return (
    <div className="min-h-screen bg-[#f7f5f0] text-[#202320] flex flex-col justify-between">
      <div>
        <header className="sticky top-0 z-30 border-b border-[#d9ddd7]/80 bg-[#f7f5f0]/90 backdrop-blur-md">
          <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-5 py-3.5 lg:px-10">
            <a href="/" className="flex items-center gap-3" aria-label="THTJC home">
              <span className="flex size-10 shrink-0 items-center justify-center overflow-hidden rounded-full border border-[#d9ddd7] bg-[#1c5b4d] text-white shadow-xs">
                {settings.logoUrl ? <img src={settings.logoUrl} alt="THTJC logo" className="size-full object-cover" /> : <span aria-hidden="true">✝</span>}
              </span>
              <span>
                <span className="block text-[10px] font-semibold uppercase tracking-widest text-[#1c5b4d]">THTJC</span>
                <span className="block font-serif text-base leading-tight">The Highest Tabernacle</span>
              </span>
            </a>
            <nav className="flex items-center gap-5 text-sm font-medium">
              <a href="/" className="text-[#59615b] hover:text-[#1c5b4d]">Home</a>
              <a href="/news" className="text-[#59615b] hover:text-[#1c5b4d]">News</a>
              <a href="/prayer-calendar" className="font-semibold text-[#1c5b4d]">Prayer Calendar</a>
            </nav>
          </div>
        </header>

        <main className="mx-auto max-w-7xl px-5 py-14 lg:px-10 lg:py-20">
          <section className="max-w-3xl">
            <p className="inline-flex items-center gap-2 rounded-full border border-[#d9ddd7] bg-white px-3.5 py-1 text-xs font-semibold uppercase tracking-wider text-[#c49752]">
              <Flame className="size-3.5" /> Prayer &amp; Fasting Calendar
            </p>
            <h1 className="mt-5 font-serif text-4xl tracking-tight text-[#202320] sm:text-5xl">
              {calendar.title}
            </h1>
            <div className="mt-7 flex flex-wrap gap-2" role="tablist" aria-label="Prayer calendar months">
              {calendar.months.map((month) => (
                <button
                  key={month.id}
                  type="button"
                  role="tab"
                  aria-selected={selectedMonth?.id === month.id}
                  onClick={() => setSelectedMonthId(month.id)}
                  className={
                    'rounded-full border px-4 py-2 text-sm font-semibold transition-colors ' +
                    (selectedMonth?.id === month.id
                      ? 'border-[#1c5b4d] bg-[#1c5b4d] text-white shadow-xs'
                      : 'border-[#d9ddd7] bg-white text-[#1c5b4d] hover:border-[#1c5b4d]/40 hover:bg-[#eef2ec]')
                  }
                >
                  {month.label}
                </button>
              ))}
            </div>
            {selectedMonth && (
              <>
                <div className="mt-8 flex flex-wrap items-center justify-between gap-4">
                  <h2 className="font-serif text-2xl font-bold text-[#1c5b4d]">{selectedMonth.label}</h2>
                  {allEntries.length > 0 && (
                    <label className="relative block w-full sm:w-64">
                      <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-[#829087]" />
                      <input
                        type="search"
                        value={query}
                        onChange={(e) => setQuery(e.target.value)}
                        placeholder="Search date, topic, preacher..."
                        className="h-10 w-full rounded-full border border-[#d9ddd7] bg-white pl-10 pr-4 text-xs outline-none focus:border-[#1c5b4d] focus:ring-2 focus:ring-[#1c5b4d]/15"
                      />
                    </label>
                  )}
                </div>
                {selectedMonth.theme && (
                  <div className="mt-4 inline-flex items-center gap-2 rounded-full border border-[#1c5b4d]/20 bg-[#1c5b4d]/10 px-4 py-1.5 text-xs font-semibold text-[#1c5b4d] sm:text-sm">
                    <Sparkles className="size-3.5 text-[#c49752]" /> Theme: &ldquo;{selectedMonth.theme}&rdquo;
                  </div>
                )}
                {(selectedMonth.verseText || selectedMonth.verseReference) && (
                  <blockquote className="mt-6 rounded-2xl border border-[#d9ddd7] border-l-4 border-l-[#c49752] bg-white p-6 italic leading-7 text-[#59615b] shadow-xs sm:text-lg">
                    {selectedMonth.verseText && <p>&ldquo;{selectedMonth.verseText}&rdquo;</p>}
                    {selectedMonth.verseReference && (
                      <footer className="mt-2 text-sm font-semibold not-italic text-[#1c5b4d]">— {selectedMonth.verseReference}</footer>
                    )}
                  </blockquote>
                )}
                {selectedMonth.introduction && (
                  <p className="mt-5 whitespace-pre-line leading-7 text-[#59615b]">{selectedMonth.introduction}</p>
                )}
              </>
            )}
          </section>

          {selectedMonth && entries.length > 0 ? (
            <div className="mt-12 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {entries.map((entry, index) => (
                <article key={entry.id} className="group flex flex-col justify-between rounded-3xl border border-[#d9ddd7] bg-white p-7 shadow-xs transition-all duration-300 hover:-translate-y-1 hover:border-[#1c5b4d]/40 hover:shadow-xl">
                  <div>
                    <div className="flex items-center justify-between border-b border-[#eef2ec] pb-4">
                      <div>
                        <span className="font-serif text-xl font-bold text-[#1c5b4d]">{entry.date}</span>
                        {entry.day && <span className="ml-2 text-xs font-semibold uppercase tracking-wider text-[#829087]">({entry.day})</span>}
                      </div>
                      <span className="rounded-full bg-[#1c5b4d]/10 px-3 py-1 text-xs font-semibold text-[#1c5b4d]">Day {index + 1}</span>
                    </div>

                    {(entry.preacher || entry.openingPrayer) && (
                      <div className="mt-4 space-y-1.5 text-xs text-[#59615b]">
                        {entry.preacher && <p><strong className="text-[#202320]">Preacher:</strong> {entry.preacher}</p>}
                        {entry.openingPrayer && <p><strong className="text-[#202320]">Opening Prayer:</strong> {entry.openingPrayer}</p>}
                      </div>
                    )}

                    {(entry.topic || entry.scripture || entry.character) && (
                      <div className="mt-5">
                        {entry.topic && <><p className="text-[11px] font-bold uppercase tracking-wider text-[#c49752]">Topic</p><h3 className="mt-0.5 font-serif text-lg font-bold text-[#202320]">{entry.topic}</h3></>}
                        {(entry.scripture || entry.character) && (
                          <div className="mt-2.5 flex flex-wrap items-center gap-2 text-xs">
                            {entry.scripture && <span className="inline-flex items-center gap-1.5 rounded-md bg-[#eef2ec] px-2.5 py-1 font-semibold text-[#1c5b4d]"><BookOpen className="size-3" /> {entry.scripture}</span>}
                            {entry.character && <span className="rounded-md border border-[#e5ebe5] bg-[#f7f5f0] px-2.5 py-1 text-[#59615b]">Character: <strong className="text-[#202320]">{entry.character}</strong></span>}
                          </div>
                        )}
                      </div>
                    )}

                    {entry.reflection && <p className="mt-4 whitespace-pre-line text-xs leading-relaxed text-[#59615b]">{entry.reflection}</p>}
                  </div>

                  {entry.prayerFocus && (
                    <div className="mt-6 rounded-2xl border border-[#cde0d7] bg-[#f0f7f3] p-4 text-xs text-[#1c5b4d]">
                      <p className="mb-1.5 flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#1c5b4d]">🙏 Prayer Focus</p>
                      <p className="whitespace-pre-line italic leading-relaxed text-[#202320]">{entry.prayerFocus}</p>
                    </div>
                  )}
                </article>
              ))}
            </div>
          ) : (
            <p className="mt-12 rounded-3xl border border-dashed border-[#b9c6bb] bg-white p-10 text-center text-sm text-[#59615b]">
              {q
                ? 'No calendar entries matched your search.'
                : selectedMonth
                  ? 'The prayer calendar for ' + selectedMonth.label + ' will be updated soon.'
                  : 'No prayer calendar months are available yet.'}
            </p>
          )}
        </main>
      </div>

      <footer className="border-t border-[#d9ddd7] bg-[#eef2ec]/60 px-5 py-8 text-sm text-[#59615b] lg:px-10">
        <div className="mx-auto flex max-w-7xl flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <p className="font-serif text-[#202320]">The Highest Tabernacle of Jesus Christ Ministry Int&apos;l</p>
          <div className="flex flex-wrap gap-5 text-xs font-medium">
            <a href="/" className="hover:text-[#1c5b4d]">Home</a>
            <a href="/news" className="hover:text-[#1c5b4d]">News</a>
            <span>© 2026 All Rights Reserved.</span>
          </div>
        </div>
      </footer>
    </div>
  )
}
