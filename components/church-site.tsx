'use client'

import { useEffect, useState } from 'react'
import { ArrowRight, ArrowUpRight, CalendarDays, Clock3, HeartHandshake, MapPin, Menu, MessageCircle, Newspaper, Play, Sparkles, X } from 'lucide-react'
import { formatServiceTime, initialSettings, loadRemoteSettings, nextPrayerTime, parseYouTubeEmbed, readSiteSettings, safeImageUrl, SETTINGS_EVENT, subscribeSettingsChannel, type NewsItem, type SiteSettings } from '@/lib/site-settings'
import { sendPrayerMessage } from '@/lib/prayer-messages'

function safeWebLink(value: string, fallback = '#') {
  try {
    const url = new URL(value)
    return url.protocol === 'https:' || url.protocol === 'http:' ? url.toString() : fallback
  } catch { return fallback }
}

function SectionPhotos({ images, label, className = '' }: { images: [string, string]; label: string; className?: string }) {
  const [failedImages, setFailedImages] = useState<string[]>([])
  const visibleImages = images.filter((image) => image && !failedImages.includes(image)).slice(0, 2)
  if (!visibleImages.length) return null
  return (
    <div className={`mt-10 ${visibleImages.length === 1 ? 'max-w-3xl' : 'grid gap-6 sm:grid-cols-2'} ${className}`}>
      {visibleImages.map((image, index) => (
        <div key={`${label}-${index}`} className="group overflow-hidden rounded-2xl border border-church-line bg-church-soft shadow-sm">
          <img src={image} alt={`${label} photo ${index + 1}`} loading="lazy" onError={() => setFailedImages((previous) => [...previous, image])} className="aspect-video w-full object-cover transition-transform duration-500 group-hover:scale-[1.02]" />
        </div>
      ))}
    </div>
  )
}

function PrayerCountdown({ startsAt }: { startsAt: string }) {
  const [now, setNow] = useState<number | null>(null)
  useEffect(() => {
    setNow(Date.now())
    const timer = window.setInterval(() => setNow(Date.now()), 1000)
    return () => window.clearInterval(timer)
  }, [])
  if (!startsAt || now === null) return null
  const remaining = Math.max(0, Math.floor((nextPrayerTime(now) - now) / 1000))
  const days = Math.floor(remaining / 86400)
  const countdown = [days ? `${days}d` : '', `${String(Math.floor((remaining % 86400) / 3600)).padStart(2, '0')}h`, `${String(Math.floor((remaining % 3600) / 60)).padStart(2, '0')}m`, `${String(remaining % 60).padStart(2, '0')}s`].filter(Boolean).join(' ')
  return (
    <div className="inline-flex flex-col rounded-xl border border-church-line bg-church-surface px-4 py-3 shadow-xs">
      <span className="text-[11px] font-semibold uppercase tracking-wider text-church-muted">Online prayer</span>
      <span className="mt-1 text-xl font-semibold tabular-nums text-church-brand">{remaining === 0 ? 'Prayer time has arrived' : countdown}</span>
      <span className="mt-0.5 text-xs text-church-muted">{remaining === 0 ? 'Join us in prayer' : 'until we gather'}</span>
    </div>
  )
}

function LatestNewsSection({ items }: { items: NewsItem[] }) {
  if (!items.length) return null
  const preview = items.slice(0, 3)
  return (
    <section className="border-b border-church-line bg-church-paper">
      <div className="mx-auto max-w-7xl px-5 py-14 lg:px-10 lg:py-16">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-church-gold">
              <Sparkles className="size-3.5" /> Latest Updates
            </p>
            <h2 className="mt-2 font-serif text-3xl sm:text-4xl">Church News &amp; Announcements</h2>
          </div>
          <a href="/news" className="inline-flex items-center gap-2 rounded-full border border-church-line bg-church-surface px-4 py-2 text-sm font-semibold text-church-brand hover:bg-church-soft">
            View all news <ArrowRight className="size-4" />
          </a>
        </div>
        <div className={`mt-8 grid gap-6 ${preview.length === 1 ? 'max-w-2xl' : preview.length === 2 ? 'md:grid-cols-2' : 'md:grid-cols-3'}`}>
          {preview.map((item) => (
            <a key={item.id} href="/news" className="group flex flex-col justify-between overflow-hidden rounded-2xl border border-church-line bg-church-surface shadow-sm transition-all duration-300 hover:-translate-y-0.5 hover:border-church-brand/40 hover:shadow-md">
              <div>
                {item.image && safeImageUrl(item.image) && (
                  <div className="aspect-video w-full overflow-hidden bg-church-soft">
                    <img src={item.image} alt={item.title || 'Church news'} loading="lazy" className="size-full object-cover transition-transform duration-500 group-hover:scale-[1.03]" />
                  </div>
                )}
                <div className="p-6">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    {item.category && <span className="rounded-full bg-church-soft px-2.5 py-0.5 font-semibold text-church-brand">{item.category}</span>}
                    {item.date && <span className="text-church-muted">{item.date}</span>}
                  </div>
                  <h3 className="mt-3 font-serif text-xl leading-snug text-church-ink group-hover:text-church-brand">{item.title || 'Church Update'}</h3>
                  {item.description && <p className="mt-2 line-clamp-3 text-sm leading-6 text-church-muted">{item.description}</p>}
                </div>
              </div>
              <div className="px-6 pb-5 pt-1 text-xs font-semibold text-church-brand inline-flex items-center gap-1">
                Read story <ArrowUpRight className="size-3.5" />
              </div>
            </a>
          ))}
        </div>
      </div>
    </section>
  )
}

const primaryLink = 'inline-flex min-h-12 items-center justify-center gap-2.5 rounded-xl bg-church-brand px-6 py-3 text-sm font-semibold text-church-on-brand transition-colors hover:bg-church-brand-deep'
const secondaryLink = 'inline-flex min-h-12 items-center justify-center gap-2 rounded-xl border border-church-line bg-church-surface px-5 py-3 text-sm font-semibold text-church-brand shadow-xs hover:bg-church-soft'
const navigationLink = 'py-2 text-sm font-medium text-church-muted transition-colors hover:text-church-brand'

export function ChurchSite() {
  const [settings, setSettings] = useState<SiteSettings>(initialSettings)
  const [remoteReady, setRemoteReady] = useState(false)
  const [mobileNavOpen, setMobileNavOpen] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [submitNotice, setSubmitNotice] = useState('')
  useEffect(() => {
    let active = true
    const applySettings = (next?: SiteSettings) => {
      if (!active) return
      setSettings(next ?? readSiteSettings())
    }
    const handleEvent = (event: Event) => {
      applySettings((event as CustomEvent<SiteSettings | undefined>).detail)
    }
    const syncRemote = () => {
      void loadRemoteSettings().then((remote) => {
        if (!active) return
        setSettings(remote)
        setRemoteReady(true)
      })
    }
    const handleVisibility = () => {
      if (document.visibilityState === 'visible') syncRemote()
    }
    applySettings()
    const fallbackTimer = window.setTimeout(() => {
      if (active) setRemoteReady(true)
    }, 1500)
    syncRemote()
    const pollTimer = window.setInterval(() => {
      if (document.visibilityState === 'visible') syncRemote()
    }, 30_000)
    const unsubscribeChannel = subscribeSettingsChannel((next) => applySettings(next))
    window.addEventListener(SETTINGS_EVENT, handleEvent)
    window.addEventListener('storage', () => applySettings())
    window.addEventListener('focus', syncRemote)
    document.addEventListener('visibilitychange', handleVisibility)
    return () => {
      active = false
      window.clearTimeout(fallbackTimer)
      window.clearInterval(pollTimer)
      unsubscribeChannel()
      window.removeEventListener(SETTINGS_EVENT, handleEvent)
      window.removeEventListener('focus', syncRemote)
      document.removeEventListener('visibilitychange', handleVisibility)
    }
  }, [])
  const prayerHref = safeWebLink(settings.prayerLink)
  const prayerRecordingHref = safeWebLink(settings.prayerRecordingLink)
  const facebookHref = safeWebLink(settings.facebookPage)
  const youtubeEmbed = parseYouTubeEmbed(settings.youtubeLiveUrl)
  const visibleNews = settings.newsItems.filter((item) => item.visible !== false)
  return (
    <div className="church-site min-h-screen bg-church-paper text-church-ink">
      <header className="sticky top-0 z-40 border-b border-church-line/80 bg-church-paper/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-5 py-3.5 lg:px-10">
          <a href="#top" className="flex items-center gap-3" aria-label="THTJC home">
            <span className="flex size-11 shrink-0 items-center justify-center overflow-hidden rounded-full border border-church-line bg-church-brand text-church-on-brand shadow-xs">
              {settings.logoUrl ? <img src={settings.logoUrl} alt="THTJC logo" className="size-full object-cover" /> : <span className="text-lg" aria-hidden="true">✝</span>}
            </span>
            <span><span className="block text-[11px] font-semibold uppercase tracking-widest text-church-brand">THTJC</span><span className="block font-serif text-lg leading-tight">The Highest Tabernacle</span></span>
          </a>
          <nav className="hidden items-center gap-7 md:flex" aria-label="Main navigation">
            <a className={navigationLink} href="#welcome">Welcome</a>
            <a className={navigationLink} href="/news">News</a>
            <a className={navigationLink} href="/prayer-calendar">Prayer Calendar</a>
            <a className={navigationLink} href="/prayer-wall">Prayer Wall</a>
            <a className={navigationLink} href="#services">Services</a>
            <a className={navigationLink} href="#contact">Contact</a>
          </nav>
          <button className="flex size-11 shrink-0 items-center justify-center rounded-xl border border-church-line bg-church-surface text-church-brand md:hidden" aria-label={mobileNavOpen ? 'Close menu' : 'Open menu'} aria-expanded={mobileNavOpen} aria-controls="church-mobile-nav" onClick={() => setMobileNavOpen((open) => !open)}>{mobileNavOpen ? <X className="size-5" /> : <Menu className="size-5" />}</button>
        </div>
        {mobileNavOpen && <nav id="church-mobile-nav" className="border-t border-church-line bg-church-paper px-5 py-3 md:hidden" aria-label="Mobile navigation"><div className="flex flex-col gap-1"><a className={navigationLink} href="#welcome" onClick={() => setMobileNavOpen(false)}>Welcome</a><a className={navigationLink} href="/news" onClick={() => setMobileNavOpen(false)}>News</a><a className={navigationLink} href="/prayer-calendar" onClick={() => setMobileNavOpen(false)}>Prayer Calendar</a><a className={navigationLink} href="/prayer-wall" onClick={() => setMobileNavOpen(false)}>Prayer Wall</a><a className={navigationLink} href="#services" onClick={() => setMobileNavOpen(false)}>Services</a><a className={navigationLink} href="#contact" onClick={() => setMobileNavOpen(false)}>Contact</a></div></nav>}
      </header>
      <main id="top">
        <section className="border-b border-church-line">
          <div className="mx-auto max-w-7xl px-5 pb-10 pt-10 lg:px-10 lg:pb-14 lg:pt-14">
            <p className="inline-flex items-center gap-2 rounded-full border border-church-line bg-church-soft px-3.5 py-1 text-xs font-semibold uppercase tracking-wider text-church-brand">Loving God, loving people</p>
            <h1 className="mt-5 max-w-4xl font-serif text-4xl leading-[1.08] tracking-normal sm:text-5xl lg:text-6xl">The Highest Tabernacle<br /><span className="text-church-brand">of Jesus Christ</span></h1>
            <p className="mt-5 max-w-2xl text-base leading-7 text-church-muted sm:text-lg">Welcome to The Highest Tabernacle of Jesus Christ Ministry Int&apos;l. Come as you are, grow in grace, and find a community that walks with you.</p>
            <div className="mt-7 flex flex-wrap items-center gap-3">
              {!remoteReady ? (
                <span aria-busy="true" className={`${primaryLink} opacity-80 cursor-wait`}>Checking prayer link…</span>
              ) : settings.prayerOpen ? (
                <a href={prayerHref} target="_blank" rel="noreferrer" className={primaryLink}>{settings.prayerTitle}<ArrowUpRight className="size-4" /></a>
              ) : (
                <div className="inline-flex min-h-12 items-center gap-2 rounded-xl border border-church-line bg-church-surface px-5 py-3 text-sm text-church-muted"><Clock3 className="size-4 text-church-brand" />Come back at {settings.returnTime}</div>
              )}
              {settings.prayerRecordingLink && prayerRecordingHref !== '#' && <a href={prayerRecordingHref} target="_blank" rel="noreferrer" className={settings.prayerOpen ? secondaryLink : primaryLink}><Play className="size-4 fill-current" />Watch the prayer recording<ArrowUpRight className="size-4" /></a>}
              <a href="/news" className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl border-2 border-church-brand/80 bg-church-surface px-5 py-3 text-sm font-semibold text-church-brand shadow-xs transition-colors hover:bg-church-soft focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-church-brand focus-visible:ring-offset-2"><Newspaper className="size-4" />News<ArrowUpRight className="size-4" /></a>
            </div>
            {youtubeEmbed && (
              <div className="mt-8 max-w-3xl overflow-hidden rounded-2xl border border-church-line bg-church-surface shadow-md">
                <div className="flex items-center justify-between border-b border-church-line bg-church-soft px-4 py-2.5">
                  <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-church-brand">
                    <span className="inline-block size-2 rounded-full bg-red-600 animate-pulse" aria-hidden="true" />
                    YouTube Live
                  </div>
                  <a href={youtubeEmbed.watchUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-xs font-semibold text-church-brand hover:underline">
                    Watch on YouTube <ArrowUpRight className="size-3.5" />
                  </a>
                </div>
                <div className="aspect-video w-full bg-black">
                  <iframe
                    src={youtubeEmbed.embedUrl}
                    title="THTJC YouTube Live"
                    className="size-full border-0"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                    referrerPolicy="strict-origin-when-cross-origin"
                    allowFullScreen
                  />
                </div>
              </div>
            )}
            {settings.prayerDescription && <p className="mt-5 max-w-2xl text-sm leading-6 text-church-muted">{settings.prayerDescription}</p>}
            {(settings.prayerLeaderName || settings.prayerStartsAt) && (
              <div className="mt-5 flex flex-wrap items-center gap-5">
                <PrayerCountdown startsAt={settings.prayerStartsAt} />
                {settings.prayerLeaderName && (
                  <div className="inline-flex flex-col rounded-xl border border-church-line bg-church-surface px-4 py-3 shadow-xs">
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-church-muted">Prayer leader</span>
                    <span className="mt-1 text-base font-semibold text-church-brand">{settings.prayerLeaderName}</span>
                  </div>
                )}
              </div>
            )}
          </div>
          <div className="church-announcement border-t border-church-line bg-church-soft/70"><div className="mx-auto max-w-7xl px-5 py-8 lg:px-10">
            <div className="mx-auto max-w-4xl overflow-hidden rounded-2xl border border-church-line bg-church-surface p-2 sm:p-3 shadow-sm">
              <img src={settings.sectionImages.hero[0] || 'https://user42297.na.imgto.link/public/20261008/736a9af8009c0fb5a557476f-online-prayer-church-announcement.avif?__imgto_raw=1'} alt="THTJC Church Pampanga — online prayer gathering" className="mx-auto max-h-80 w-full rounded-xl object-contain" fetchPriority="high" />
            </div>
            {settings.sectionImages.hero[1] && <SectionPhotos images={['', settings.sectionImages.hero[1]]} label="Home" />}
          </div></div>
        </section>
        <LatestNewsSection items={visibleNews} />
        <section id="welcome" className="mx-auto max-w-7xl px-5 py-16 lg:px-10 lg:py-20">
          <div className="grid gap-10 lg:grid-cols-[0.75fr_1.25fr]">
            <div><p className="text-xs font-semibold uppercase tracking-widest text-church-gold">A warm welcome</p><h2 className="mt-4 max-w-sm font-serif text-4xl leading-tight sm:text-5xl">Faith grows better together.</h2></div>
            <div className="max-w-2xl text-lg leading-8 text-church-muted"><p>Whether you&apos;re new to the area, looking for a spiritual home, or simply seeking a deeper connection with God, there&apos;s a place here for you.</p><p className="mt-6">Our vision is to win souls for Christ and make disciples — one life, one family, and one faithful step at a time.</p><div className="mt-8 inline-flex items-center gap-3 rounded-full border border-church-line bg-church-soft px-4 py-2 text-sm font-semibold text-church-brand"><HeartHandshake className="size-4 shrink-0" />A community rooted in love and grace</div><SectionPhotos images={settings.sectionImages.welcome} label="Welcome" /></div>
          </div>
        </section>
        <section id="services" className="border-y border-church-line bg-church-soft"><div className="mx-auto max-w-7xl px-5 py-16 lg:px-10 lg:py-20">
          <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-end"><div><p className="text-xs font-semibold uppercase tracking-widest text-church-brand">Make room for worship</p><h2 className="mt-3 font-serif text-4xl sm:text-5xl">Join us this week.</h2></div><p className="max-w-sm text-sm leading-6 text-church-muted">Meet us in person at Purok 1, Baliti, City of San Fernando, Pampanga.</p></div>
          <div className="mt-10 grid gap-5 md:grid-cols-3">{settings.services.filter((service) => service.visible).map((service) => <div key={service.id} className="rounded-2xl border border-church-line border-t-4 border-t-church-brand bg-church-surface p-7 shadow-sm transition-all duration-300 hover:-translate-y-0.5 hover:shadow-md"><div className="mb-7 flex items-center justify-between gap-4"><span className="flex size-10 items-center justify-center rounded-xl bg-church-soft text-church-brand"><CalendarDays className="size-5 shrink-0" /></span><span className="rounded-full bg-church-soft px-3 py-1 text-xs font-semibold text-church-muted">{service.detail}</span></div><p className="text-sm font-semibold text-church-muted">{service.label}</p><p className="mt-2 font-serif text-4xl text-church-ink">{formatServiceTime(service.time)}</p></div>)}</div>
          <SectionPhotos images={settings.sectionImages.services} label="Services" />
        </div></section>
        <section id="contact" className="mx-auto grid max-w-7xl gap-12 px-5 py-16 lg:grid-cols-[1.05fr_0.95fr] lg:px-10 lg:py-20">
          <div><p className="text-xs font-semibold uppercase tracking-widest text-church-gold">We&apos;d love to hear from you</p><h2 className="mt-4 max-w-lg font-serif text-4xl leading-tight sm:text-5xl">Share your prayer request</h2><p className="mt-4 max-w-lg leading-7 text-church-muted">Send your name and prayer request below. It will be posted on our <a href="/prayer-wall" className="font-semibold text-church-brand underline underline-offset-4 hover:text-church-brand-deep">Prayer Wall</a> so we can pray for you.</p>
            {submitNotice && <p role="status" className="mt-5 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-church-line bg-church-soft px-4 py-3 text-sm font-medium text-church-brand"><span>{submitNotice}</span><a href="/prayer-wall" className="inline-flex items-center gap-1 font-semibold underline underline-offset-4">View Prayer Wall <ArrowRight className="size-3.5" /></a></p>}
            <form className="mt-7 max-w-lg space-y-4 rounded-2xl border border-church-line bg-church-surface p-6 shadow-sm sm:p-7" onSubmit={async (event) => {
              event.preventDefault()
              const form = event.currentTarget
              const data = new FormData(form)
              setSubmitting(true)
              try { await sendPrayerMessage(String(data.get('name') || ''), String(data.get('message') || '')); form.reset(); setSubmitNotice('You submitted your prayer request.') } catch { setSubmitNotice('Could not send your prayer request. Please try again.') } finally { setSubmitting(false) }
            }}>
              <div><label className="block text-sm font-semibold" htmlFor="prayer-name">Your name</label><input id="prayer-name" name="name" autoComplete="name" required maxLength={120} placeholder="Your name" className="mt-2 h-12 w-full rounded-xl border border-church-line bg-church-paper px-4 text-sm outline-none focus:border-church-brand focus:ring-2 focus:ring-church-brand/15" /></div>
              <div><label className="block text-sm font-semibold" htmlFor="prayer-message">Your prayer request</label><textarea id="prayer-message" name="message" required minLength={3} maxLength={3000} placeholder="Write your prayer request..." className="mt-2 min-h-32 w-full rounded-xl border border-church-line bg-church-paper px-4 py-3 text-sm outline-none focus:border-church-brand focus:ring-2 focus:ring-church-brand/15" /></div>
              <button disabled={submitting} className={`${primaryLink} w-full sm:w-auto disabled:opacity-60`}><MessageCircle className="size-4" />{submitting ? 'Sending…' : 'Send prayer request'}</button>
            </form><SectionPhotos images={settings.sectionImages.contact} label="Contact" />
          </div>
          <div className="flex flex-col justify-between rounded-2xl border border-church-line bg-church-soft/70 p-8 sm:p-10">
            <div>
              <span className="inline-flex size-12 items-center justify-center rounded-2xl bg-church-surface text-church-brand shadow-xs"><MessageCircle className="size-6" /></span>
              <p className="mt-7 font-serif text-3xl leading-tight">&quot;You are welcome here.&quot;</p>
              <p className="mt-4 max-w-sm text-sm leading-6 text-church-muted">No matter where you are in your journey, there is room for you in this family.</p>
              <p className="mt-7 flex items-start gap-3 text-sm leading-6 text-church-muted"><MapPin className="mt-1 size-4 shrink-0 text-church-brand" />Purok 1, Baliti, City of San Fernando, Pampanga</p>
            </div>
            <div className="mt-8 flex flex-wrap gap-3 border-t border-church-line pt-6">
              <a href="/prayer-wall" className="inline-flex items-center gap-2 rounded-xl border border-church-line bg-church-surface px-4 py-2.5 text-sm font-semibold text-church-brand hover:bg-church-paper">Prayer Wall <ArrowUpRight className="size-4" /></a>
              <a href="/prayer-calendar" className="inline-flex items-center gap-2 rounded-xl border border-church-line bg-church-surface px-4 py-2.5 text-sm font-semibold text-church-brand hover:bg-church-paper">Prayer Calendar <ArrowUpRight className="size-4" /></a>
            </div>
          </div>
        </section>
      </main>
      <footer className="border-t border-church-line px-5 py-10 lg:px-10">
        <div className="mx-auto flex max-w-7xl flex-col justify-between gap-6 text-sm text-church-muted sm:flex-row sm:items-center">
          <div>
            <p className="font-semibold text-church-ink">The Highest Tabernacle of Jesus Christ Ministry Int&apos;l</p>
            <p className="mt-1 text-xs">Purok 1, Baliti, City of San Fernando, Pampanga · © 2026 All Rights Reserved.</p>
          </div>
          <div className="flex flex-wrap items-center gap-5">
            <a href="/news" className="font-medium hover:text-church-brand">News</a>
            <a href="/prayer-calendar" className="font-medium hover:text-church-brand">Prayer Calendar</a>
            <a href="/prayer-wall" className="font-medium hover:text-church-brand">Prayer Wall</a>
            {settings.gmailContact.trim() && <a href={`mailto:${settings.gmailContact.trim()}`} className="font-semibold text-church-brand hover:underline">{settings.gmailContact.trim()}</a>}
            {settings.facebookPage && facebookHref !== '#' && <a href={facebookHref} target="_blank" rel="noreferrer" className="font-semibold text-church-brand hover:underline">Facebook page</a>}
          </div>
        </div>
      </footer>
    </div>
  )
}
export default ChurchSite
