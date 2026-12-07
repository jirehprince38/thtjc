'use client'

import { useEffect, useState } from 'react'
import { ArrowLeft, ArrowUpRight, Calendar, Newspaper, Play, Sparkles } from 'lucide-react'
import {
  initialSettings,
  loadRemoteSettings,
  normalizeWebUrl,
  parseYouTubeEmbed,
  readSiteSettings,
  safeImageUrl,
  SETTINGS_EVENT,
  subscribeSettingsChannel,
  type NewsItem,
  type SiteSettings,
} from '@/lib/site-settings'

function isDirectVideoFile(url: string) {
  return /\.(mp4|webm|ogg|mov)(\?.*)?$/i.test(url)
}

function NewsMedia({ item, featured = false }: { item: NewsItem; featured?: boolean }) {
  const [imageError, setImageError] = useState(false)
  const hasImage = Boolean(item.image && safeImageUrl(item.image) && !imageError)
  const videoInput = item.videoUrl.trim()
  const yt = videoInput ? parseYouTubeEmbed(videoInput) : null
  const normalizedVideo = videoInput ? normalizeWebUrl(videoInput) : ''
  const isDirectVideo = normalizedVideo ? isDirectVideoFile(normalizedVideo) : false
  const hasExternalVideo = Boolean(normalizedVideo && !yt && !isDirectVideo && /^https?:\/\//i.test(normalizedVideo))

  if (!hasImage && !yt && !isDirectVideo && !hasExternalVideo) return null

  return (
    <div className="space-y-4">
      {yt && (
        <div className="overflow-hidden rounded-2xl border border-[#d9ddd7] bg-black shadow-sm">
          <div className="aspect-video w-full">
            <iframe
              src={yt.embedUrl}
              title={item.title || 'News video'}
              className="size-full border-0"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
              referrerPolicy="strict-origin-when-cross-origin"
              allowFullScreen
            />
          </div>
        </div>
      )}
      {!yt && isDirectVideo && (
        <div className="overflow-hidden rounded-2xl border border-[#d9ddd7] bg-black shadow-sm">
          <video controls playsInline className="aspect-video w-full object-cover" src={normalizedVideo} />
        </div>
      )}
      {hasImage && (
        <div className={`overflow-hidden rounded-2xl border border-[#d9ddd7] bg-[#eef2ec] ${featured ? 'aspect-[16/10]' : 'aspect-video'}`}>
          <img
            src={item.image}
            alt={item.title || 'Church news photo'}
            loading="lazy"
            onError={() => setImageError(true)}
            className="size-full object-cover transition-transform duration-500 group-hover:scale-[1.02]"
          />
        </div>
      )}
      {hasExternalVideo && (
        <a
          href={normalizedVideo}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-2 rounded-full border border-[#b9c6bb] bg-[#f7f5f0] px-4 py-2 text-xs font-semibold text-[#1c5b4d] hover:bg-[#eef2ec]"
        >
          <Play className="size-3.5 fill-current" /> Watch video <ArrowUpRight className="size-3.5" />
        </a>
      )}
    </div>
  )
}

export default function NewsPage() {
  const [settings, setSettings] = useState<SiteSettings>(initialSettings)

  useEffect(() => {
    const apply = (next?: SiteSettings) => setSettings(next ?? readSiteSettings())
    const onEvent = (event: Event) => {
      apply((event as CustomEvent<SiteSettings | undefined>).detail)
    }
    const syncRemote = () => {
      void loadRemoteSettings().then((remote) => setSettings(remote))
    }
    const onVisibility = () => {
      if (document.visibilityState === 'visible') syncRemote()
    }
    apply()
    syncRemote()
    const unsubscribeChannel = subscribeSettingsChannel((next) => apply(next))
    window.addEventListener(SETTINGS_EVENT, onEvent)
    window.addEventListener('focus', syncRemote)
    document.addEventListener('visibilitychange', onVisibility)
    return () => {
      unsubscribeChannel()
      window.removeEventListener(SETTINGS_EVENT, onEvent)
      window.removeEventListener('focus', syncRemote)
      document.removeEventListener('visibilitychange', onVisibility)
    }
  }, [])

  const visibleItems: NewsItem[] = settings.newsItems.filter((item) => item.visible !== false)
  const fallbackLegacy: NewsItem[] =
    visibleItems.length === 0 && (settings.announcementText.trim() || settings.announcementImage.trim())
      ? [
          {
            id: 'legacy-announcement',
            title: settings.announcementTitle || 'News & Announcement',
            description: settings.announcementText,
            category: 'Announcement',
            date: '',
            image: settings.announcementImage,
            videoUrl: '',
            linkUrl: '',
            linkLabel: '',
            visible: true,
          },
        ]
      : []

  const posts = visibleItems.length > 0 ? visibleItems : fallbackLegacy
  const [featured, ...rest] = posts

  return (
    <main className="min-h-screen bg-[#f7f5f0] text-[#202320]">
      <header className="sticky top-0 z-30 border-b border-[#d9ddd7] bg-[#f7f5f0]/95 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-5 py-5 lg:px-10">
          <a href="/" className="inline-flex items-center gap-2 text-sm font-semibold text-[#1c5b4d] hover:underline">
            <ArrowLeft className="size-4" /> Back to home
          </a>
          <div className="flex items-center gap-5 text-sm font-semibold">
            <a href="/prayer-calendar" className="text-[#59615b] hover:text-[#1c5b4d]">Prayer Calendar</a>
            <span className="text-xs font-semibold uppercase tracking-[0.2em] text-[#1c5b4d]">THTJC</span>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-7xl px-5 py-14 lg:px-10 lg:py-20">
        <section className="max-w-3xl">
          <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.25em] text-[#c49752]">
            <Newspaper className="size-4" /> Church News &amp; Updates
          </p>
          <h1 className="mt-4 font-serif text-4xl tracking-[-0.03em] text-[#202320] sm:text-5xl">
            Stories, announcements &amp; moments together
          </h1>
          <p className="mt-4 text-base leading-7 text-[#59615b]">
            Stay updated with upcoming gatherings, church announcements, photos, and videos from our family at THTJC.
          </p>
        </section>

        {posts.length === 0 ? (
          <div className="mt-12 rounded-3xl border border-dashed border-[#b9c6bb] bg-white p-12 text-center">
            <Sparkles className="mx-auto size-8 text-[#c49752]" />
            <h2 className="mt-4 font-serif text-2xl text-[#1c5b4d]">No news posted yet</h2>
            <p className="mt-2 text-sm text-[#59615b]">
              Announcements, photos, and videos will appear here as soon as they are published.
            </p>
            <a
              href="/"
              className="mt-6 inline-flex items-center gap-2 rounded-full bg-[#1c5b4d] px-6 py-3 text-sm font-semibold text-white hover:bg-[#153f36]"
            >
              <ArrowLeft className="size-4" /> Return home
            </a>
          </div>
        ) : (
          <div className="mt-12 space-y-10">
            {featured && (
              <article className="group overflow-hidden rounded-3xl border border-[#d9ddd7] bg-white p-6 shadow-sm transition-all duration-300 hover:border-[#1c5b4d]/40 hover:shadow-xl sm:p-8 lg:p-10">
                <div className={`grid gap-8 ${featured.image || featured.videoUrl ? 'lg:grid-cols-[1.15fr_1fr] lg:items-center' : ''}`}>
                  {(featured.image || featured.videoUrl) && <NewsMedia item={featured} featured />}
                  <div className="flex flex-col justify-between">
                    <div>
                      <div className="flex flex-wrap items-center gap-2.5 text-xs">
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-[#1c5b4d] px-3 py-1 font-semibold text-white">
                          <Sparkles className="size-3" /> Latest
                        </span>
                        {featured.category && (
                          <span className="rounded-full border border-[#1c5b4d]/20 bg-[#1c5b4d]/10 px-3 py-1 font-semibold text-[#1c5b4d]">
                            {featured.category}
                          </span>
                        )}
                        {featured.date && (
                          <span className="inline-flex items-center gap-1.5 text-[#59615b]">
                            <Calendar className="size-3.5 text-[#c49752]" /> {featured.date}
                          </span>
                        )}
                      </div>
                      <h2 className="mt-4 font-serif text-3xl leading-tight text-[#202320] sm:text-4xl">
                        {featured.title || 'Church Update'}
                      </h2>
                      {featured.description && (
                        <p className="mt-4 whitespace-pre-line text-base leading-7 text-[#59615b]">
                          {featured.description}
                        </p>
                      )}
                    </div>
                    {featured.linkUrl && /^https?:\/\//i.test(featured.linkUrl) && (
                      <div className="mt-6">
                        <a
                          href={featured.linkUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-2 rounded-full bg-[#1c5b4d] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#153f36]"
                        >
                          {featured.linkLabel || 'Read more'} <ArrowUpRight className="size-4" />
                        </a>
                      </div>
                    )}
                  </div>
                </div>
              </article>
            )}

            {rest.length > 0 && (
              <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                {rest.map((item) => (
                  <article
                    key={item.id}
                    className="group flex flex-col justify-between rounded-3xl border border-[#d9ddd7] bg-white p-6 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:border-[#1c5b4d]/40 hover:shadow-xl"
                  >
                    <div>
                      <NewsMedia item={item} />
                      <div className={`${item.image || item.videoUrl ? 'mt-5' : ''} flex flex-wrap items-center gap-2 text-xs`}>
                        {item.category && (
                          <span className="rounded-full bg-[#1c5b4d]/10 px-3 py-1 font-semibold text-[#1c5b4d]">
                            {item.category}
                          </span>
                        )}
                        {item.date && (
                          <span className="inline-flex items-center gap-1 text-[#59615b]">
                            <Calendar className="size-3.5 text-[#c49752]" /> {item.date}
                          </span>
                        )}
                      </div>
                      <h3 className="mt-3 font-serif text-2xl leading-snug text-[#202320]">
                        {item.title || 'Church Update'}
                      </h3>
                      {item.description && (
                        <p className="mt-3 whitespace-pre-line text-sm leading-6 text-[#59615b]">
                          {item.description}
                        </p>
                      )}
                    </div>
                    {item.linkUrl && /^https?:\/\//i.test(item.linkUrl) && (
                      <div className="mt-6 border-t border-[#eef2ec] pt-4">
                        <a
                          href={item.linkUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#1c5b4d] hover:underline"
                        >
                          {item.linkLabel || 'Learn more'} <ArrowUpRight className="size-4" />
                        </a>
                      </div>
                    )}
                  </article>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </main>
  )
      }
