'use client'

import { useEffect, useState } from 'react'
import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  Check,
  Download,
  ImagePlus,
  Newspaper,
  Printer,
  Plus,
  Save,
  Trash2,
  X,
} from 'lucide-react'
import {
  initialSettings,
  loadRemoteSettings,
  normalizeWebUrl,
  parseYouTubeEmbed,
  readSiteSettings,
  safeImageUrl,
  saveSiteSettings,
  type ContentSection,
  type EditableService,
  type ImagePair,
  type NewsItem,
  type SiteSettings,
} from '@/lib/site-settings'

const inputClass =
  'mt-2 h-11 w-full rounded-xl border border-[#cbd3cb] bg-white px-4 text-sm outline-none focus:border-[#1c5b4d] focus:ring-2 focus:ring-[#1c5b4d]/15'

const imageSections: { id: ContentSection; label: string }[] = [
  { id: 'hero', label: 'Home / hero text' },
  { id: 'welcome', label: 'Welcome text' },
  { id: 'services', label: 'Services text' },
  { id: 'contact', label: 'Contact text' },
]

const MAX_IMAGE_BYTES = 10_000 * 1024

function readImageFile(file: File) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result || ''))
    reader.onerror = () => reject(new Error('Could not read that image.'))
    reader.readAsDataURL(file)
  })
}

function ImageEditor({
  title,
  value,
  onUrlChange,
  onFile,
}: {
  title: string
  value: string
  onUrlChange: (value: string) => void
  onFile: (file: File) => void
}) {
  const invalidUrl = Boolean(value) && !safeImageUrl(value)
  return (
    <div className="rounded-xl border border-[#d9ddd7] bg-white p-4">
      <label className="block text-sm font-semibold">{title}</label>
      <input
        type="url"
        value={value.startsWith('data:') ? '' : value}
        onChange={(event) => onUrlChange(event.target.value)}
        placeholder="https://example.com/image.jpg"
        aria-invalid={invalidUrl}
        className={inputClass}
      />
      {invalidUrl && (
        <p className="mt-2 text-xs text-red-700">Use an http or https image URL, or upload an image file.</p>
      )}
      <label className="mt-3 inline-flex cursor-pointer items-center gap-2 rounded-full border border-[#b9c6bb] px-4 py-2 text-sm font-semibold text-[#1c5b4d] hover:bg-[#eef2ec]">
        <ImagePlus className="size-4" />
        Upload image
        <input
          type="file"
          accept="image/png,image/jpeg,image/gif,image/webp"
          className="sr-only"
          onChange={(event) => {
            const file = event.target.files?.[0]
            if (file) onFile(file)
            event.currentTarget.value = ''
          }}
        />
      </label>
      {value && (
        <div className="mt-3 flex items-center gap-3">
          <img src={value} alt="" className="size-14 rounded-lg object-cover" />
          <button type="button" onClick={() => onUrlChange('')} className="text-sm font-medium text-red-700 underline">
            Remove image
          </button>
        </div>
      )}
    </div>
  )
}

export default function AdminPanel() {
  const [settings, setSettings] = useState<SiteSettings>(initialSettings)
  const [ready, setReady] = useState(false)
  const [notice, setNotice] = useState('')
  const [selectedPrayerMonthId, setSelectedPrayerMonthId] = useState(
    initialSettings.prayerCalendar.months[initialSettings.prayerCalendar.months.length - 1]?.id || '',
  )
  const selectedPrayerMonth =
    settings.prayerCalendar.months.find((month) => month.id === selectedPrayerMonthId) ||
    settings.prayerCalendar.months[settings.prayerCalendar.months.length - 1]

  useEffect(() => {
    setSettings(readSiteSettings())
    loadRemoteSettings().then((remote) => {
      setSettings(remote)
      setReady(true)
    })
  }, [])

  function update(patch: Partial<SiteSettings>) {
    setSettings((current) => ({ ...current, ...patch }))
    setNotice('')
  }

  function updateImages(section: ContentSection, index: number, value: string) {
    setSettings((current) => {
      const pair = [...current.sectionImages[section]] as ImagePair
      pair[index] = value
      return { ...current, sectionImages: { ...current.sectionImages, [section]: pair } }
    })
    setNotice('')
  }

  async function setUploadedImage(onValue: (value: string) => void, file: File) {
    if (!['image/png', 'image/jpeg', 'image/gif', 'image/webp'].includes(file.type)) {
      setNotice('Choose a PNG, JPEG, GIF, or WebP image.')
      return
    }
    if (file.size > MAX_IMAGE_BYTES) {
      const sizeInKb = Math.round(file.size / 1024)
      setNotice(`This image is ${sizeInKb} KB. Please use 10,000 KB or smaller.`)
      return
    }
    try {
      onValue(await readImageFile(file))
      setNotice('Image ready. Press Save to publish it for everyone.')
    } catch {
      setNotice('The image could not be read. Try another file.')
    }
  }

  function updateService(index: number, patch: Partial<EditableService>) {
    update({
      services: settings.services.map((service, serviceIndex) =>
        serviceIndex === index ? { ...service, ...patch } : service,
      ),
    })
  }

  async function save() {
    const images = [
      settings.logoUrl,
      ...Object.values(settings.sectionImages).flat(),
      ...settings.newsItems.map((item) => item.image),
    ]
    if (images.some((image) => !safeImageUrl(image))) {
      setNotice('Image links must start with http:// or https://.')
      return
    }
    try {
      setNotice('Saving...')
      const saved = await saveSiteSettings({
        ...settings,
        prayerLink: normalizeWebUrl(settings.prayerLink) || initialSettings.prayerLink,
      })
      setSettings(saved)
      setNotice('Saved! Everyone will now see these changes.')
    } catch {
      setNotice('Could not save. Remove an image or use a smaller file, then try again.')
    }
  }

  function downloadSettings() {
    const blob = new Blob([JSON.stringify(settings, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = 'thtjc-site-settings.json'
    link.click()
    URL.revokeObjectURL(url)
  }

  function addNewsItem() {
    const today = new Date().toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })
    const item: NewsItem = {
      id: `news-${Date.now()}`,
      title: '',
      description: '',
      category: 'Announcement',
      date: today,
      image: '',
      videoUrl: '',
      linkUrl: '',
      linkLabel: '',
      visible: true,
    }
    update({ newsItems: [item, ...settings.newsItems] })
  }

  function updateNewsItem(index: number, patch: Partial<NewsItem>) {
    update({
      newsItems: settings.newsItems.map((item, itemIndex) =>
        itemIndex === index ? { ...item, ...patch } : item,
      ),
    })
  }

  function moveNewsItem(index: number, direction: -1 | 1) {
    const target = index + direction
    if (target < 0 || target >= settings.newsItems.length) return
    const next = [...settings.newsItems]
    const [moved] = next.splice(index, 1)
    next.splice(target, 0, moved)
    update({ newsItems: next })
  }

  function removeNewsItem(index: number) {
    update({ newsItems: settings.newsItems.filter((_, itemIndex) => itemIndex !== index) })
  }

  function updatePrayerCalendar(patch: Partial<SiteSettings['prayerCalendar']>) {
    update({ prayerCalendar: { ...settings.prayerCalendar, ...patch } })
  }

  function updatePrayerCalendarMonth(monthId: string, patch: Partial<SiteSettings['prayerCalendar']['months'][number]>) {
    const months = settings.prayerCalendar.months.map((month) =>
      month.id === monthId ? { ...month, ...patch } : month,
    )
    const editedMonth = months.find((month) => month.id === monthId)
    updatePrayerCalendar({
      months,
      entries: months.flatMap((month) => month.entries),
      theme: editedMonth?.theme ?? settings.prayerCalendar.theme,
      verseText: editedMonth?.verseText ?? settings.prayerCalendar.verseText,
      verseReference: editedMonth?.verseReference ?? settings.prayerCalendar.verseReference,
    })
  }

  function updatePrayerCalendarEntry(monthId: string, index: number, patch: Partial<SiteSettings['prayerCalendar']['entries'][number]>) {
    const month = settings.prayerCalendar.months.find((item) => item.id === monthId)
    if (!month) return
    updatePrayerCalendarMonth(monthId, {
      entries: month.entries.map((entry, entryIndex) =>
        entryIndex === index ? { ...entry, ...patch } : entry,
      ),
    })
  }

  function addPrayerCalendarEntry() {
    if (!selectedPrayerMonth) return
    updatePrayerCalendarMonth(selectedPrayerMonth.id, {
      entries: [
        ...selectedPrayerMonth.entries,
        {
          id: "calendar-day-" + selectedPrayerMonth.id + "-" + Date.now(), date: '', day: '', preacher: '', openingPrayer: '',
          topic: '', scripture: '', character: '', reflection: '', prayerFocus: '',
        },
      ],
    })
  }

  function removePrayerCalendarEntry(monthId: string, index: number) {
    const month = settings.prayerCalendar.months.find((item) => item.id === monthId)
    if (!month) return
    updatePrayerCalendarMonth(monthId, {
      entries: month.entries.filter((_, entryIndex) => entryIndex !== index),
    })
  }

  function addService() {
    update({
      services: [
        ...settings.services,
        { id: `service-${Date.now()}`, label: 'New service', time: '18:00', detail: 'Add a schedule', visible: true },
      ],
    })
  }

  function removeService(index: number) {
    update({ services: settings.services.filter((_, itemIndex) => itemIndex !== index) })
  }

  const youtubeLivePreview = parseYouTubeEmbed(settings.youtubeLiveUrl)

  return (
    <main className="min-h-screen bg-[#f7f5f0] text-[#202320]">
      <div className="mx-auto max-w-4xl px-5 py-8 sm:py-12">
        <header className="flex flex-wrap items-center justify-between gap-4 border-b border-[#d9ddd7] pb-6">
          <div>
            <a href="/" className="inline-flex items-center gap-2 text-sm font-semibold text-[#1c5b4d]">
              <ArrowLeft className="size-4" /> Public website
            </a>
            <p className="mt-5 flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.2em] text-[#1c5b4d]">
              <ImagePlus className="size-4" /> Site admin
            </p>
            <h1 className="mt-2 font-serif text-4xl tracking-tight">Edit your church page</h1>
          </div>
          <div className="flex flex-wrap gap-2 print:hidden">
            <button type="button" onClick={() => window.print()} className="inline-flex items-center gap-2 rounded-full border border-[#b9c6bb] px-4 py-2.5 text-sm font-semibold text-[#1c5b4d]">
              <Printer className="size-4" /> Download admin page
            </button>
            <button type="button" onClick={downloadSettings} className="inline-flex items-center gap-2 rounded-full border border-[#b9c6bb] px-4 py-2.5 text-sm font-semibold text-[#1c5b4d]">
              <Download className="size-4" /> Export settings
            </button>
          </div>
        </header>

        <aside className="mt-6 rounded-xl border border-[#e1c98f] bg-[#fff8e8] p-4 text-sm leading-6 text-[#58491f]">
          This admin page is not password-protected. Saved settings are shared online and visible to all visitors.
        </aside>

        <nav aria-label="Admin sections" className="mt-5 flex flex-wrap gap-2 print:hidden">
          <a href="#online-prayer" className="rounded-full border border-[#b9c6bb] bg-white px-4 py-2 text-xs font-semibold text-[#1c5b4d] hover:bg-[#eef2ec]">Online Prayer &amp; YouTube Live</a>
          <a href="#news-updates" className="rounded-full border border-[#b9c6bb] bg-white px-4 py-2 text-xs font-semibold text-[#1c5b4d] hover:bg-[#eef2ec]">News &amp; Updates</a>
          <a href="#logo-pictures" className="rounded-full border border-[#b9c6bb] bg-white px-4 py-2 text-xs font-semibold text-[#1c5b4d] hover:bg-[#eef2ec]">Logo &amp; Pictures</a>
          <a href="#prayer-calendar" className="rounded-full border border-[#b9c6bb] bg-white px-4 py-2 text-xs font-semibold text-[#1c5b4d] hover:bg-[#eef2ec]">Prayer Calendar</a>
          <a href="#services" className="rounded-full border border-[#b9c6bb] bg-white px-4 py-2 text-xs font-semibold text-[#1c5b4d] hover:bg-[#eef2ec]">Service Schedule</a>
          <a href="#other-links" className="rounded-full border border-[#b9c6bb] bg-white px-4 py-2 text-xs font-semibold text-[#1c5b4d] hover:bg-[#eef2ec]">Other Links</a>
        </nav>

        <div className="mt-8 space-y-8">
          <section id="online-prayer" className="rounded-2xl border border-[#d9ddd7] bg-white p-5 sm:p-7">
            <h2 className="font-serif text-2xl">Online prayer &amp; YouTube Live</h2>
            <div className="mt-5 grid gap-5 sm:grid-cols-2">
              <label className="flex items-center justify-between rounded-xl border border-[#d9ddd7] p-4">
                <span>
                  <span className="block text-sm font-semibold">Prayer link is live</span>
                  <span className="mt-1 block text-xs text-[#59615b]">Show the join button</span>
                </span>
                <input type="checkbox" checked={settings.prayerOpen} onChange={(event) => update({ prayerOpen: event.target.checked })} className="size-5 accent-[#1c5b4d]" />
              </label>

              <label className="flex items-center justify-between rounded-xl border border-[#d9ddd7] p-4">
                <span>
                  <span className="block text-sm font-semibold">Show countdown</span>
                  <span className="mt-1 block text-xs text-[#59615b]">Every night at 9:00 PM (Philippine time)</span>
                </span>
                <input type="checkbox" checked={Boolean(settings.prayerStartsAt)} onChange={(event) => update({ prayerStartsAt: event.target.checked ? 'daily' : '' })} className="size-5 accent-[#1c5b4d]" />
              </label>

              <label>
                <span className="text-sm font-semibold">Prayer leader</span>
                <input value={settings.prayerLeaderName} onChange={(event) => update({ prayerLeaderName: event.target.value })} className={inputClass} placeholder="Name of assigned leader" />
              </label>

              <label>
                <span className="text-sm font-semibold">Prayer button text</span>
                <input value={settings.prayerTitle} onChange={(event) => update({ prayerTitle: event.target.value })} className={inputClass} />
              </label>

              <label>
                <span className="text-sm font-semibold">Prayer description</span>
                <textarea value={settings.prayerDescription} onChange={(event) => update({ prayerDescription: event.target.value })} className="mt-2 min-h-24 w-full rounded-xl border border-[#cbd3cb] bg-white px-4 py-3 text-sm outline-none focus:border-[#1c5b4d] focus:ring-2 focus:ring-[#1c5b4d]/15" />
              </label>

              <label>
                <span className="text-sm font-semibold">Online prayer link (Google Meet)</span>
                <input type="url" value={settings.prayerLink} onChange={(event) => update({ prayerLink: event.target.value })} placeholder="https://meet.google.com/..." className={inputClass} />
              </label>

              <div className="sm:col-span-2 rounded-xl border border-[#1c5b4d]/25 bg-[#f7f5f0]/80 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label htmlFor="youtube-live-input" className="text-sm font-semibold text-[#1c5b4d]">YouTube Live link or Video ID</label>
                  {settings.youtubeLiveUrl && (
                    <button type="button" onClick={() => update({ youtubeLiveUrl: '' })} className="inline-flex items-center gap-1 text-xs font-semibold text-red-700 hover:underline">
                      <X className="size-3.5" /> Clear live
                    </button>
                  )}
                </div>
                <input
                  id="youtube-live-input"
                  value={settings.youtubeLiveUrl}
                  onChange={(event) => update({ youtubeLiveUrl: event.target.value })}
                  placeholder="https://youtube.com/live/... or 11-character Video ID"
                  className={inputClass}
                />
                {!settings.youtubeLiveUrl.trim() ? (
                  <p className="mt-2 text-xs text-[#59615b]">Leave empty to hide the YouTube Live embed on the homepage.</p>
                ) : youtubeLivePreview ? (
                  <p className="mt-2 text-xs font-medium text-[#1c5b4d]">Live embed active — will show above &ldquo;{settings.prayerDescription || 'Prayer description'}&rdquo; after saving.</p>
                ) : (
                  <p className="mt-2 text-xs font-medium text-red-700">Enter a valid YouTube link (youtube.com/live/..., watch?v=..., youtu.be/...) or 11-character Video ID.</p>
                )}
              </div>

              <label>
                <span className="text-sm font-semibold">Prayer recording link</span>
                <input type="url" value={settings.prayerRecordingLink} onChange={(event) => update({ prayerRecordingLink: event.target.value })} placeholder="https://drive.google.com/..." className={inputClass} />
              </label>

              <label>
                <span className="text-sm font-semibold">Return time when offline</span>
                <input value={settings.returnTime} onChange={(event) => update({ returnTime: event.target.value })} className={inputClass} />
              </label>
            </div>
          </section>

          <section id="news-updates" className="rounded-2xl border border-[#d9ddd7] bg-white p-5 sm:p-7">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <h2 className="flex items-center gap-2 font-serif text-2xl"><Newspaper className="size-5 text-[#1c5b4d]" /> News &amp; Updates</h2>
                <p className="mt-1 text-sm text-[#59615b]">Post church news with title, description, picture, video, or link for the News page.</p>
              </div>
              <button type="button" onClick={addNewsItem} className="inline-flex items-center gap-2 rounded-full border border-[#b9c6bb] px-4 py-2 text-sm font-semibold text-[#1c5b4d] hover:bg-[#eef2ec]">
                <Plus className="size-4" /> Add news post
              </button>
            </div>

            <div className="mt-5 space-y-5">
              {settings.newsItems.length === 0 ? (
                <p className="rounded-xl border border-dashed border-[#b9c6bb] p-5 text-sm text-[#59615b]">No news posts yet. Click &ldquo;Add news post&rdquo; to publish an announcement, photo, or video.</p>
              ) : (
                settings.newsItems.map((item, index) => (
                  <article key={item.id} className="rounded-xl border border-[#d9ddd7] p-4 sm:p-5">
                    <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                      <h3 className="font-semibold text-[#1c5b4d]">Post {index + 1}{item.title ? ` — ${item.title}` : ''}</h3>
                      <div className="flex items-center gap-1">
                        <button type="button" onClick={() => moveNewsItem(index, -1)} disabled={index === 0} aria-label="Move post up" className="rounded-full p-2 text-[#59615b] hover:bg-[#eef2ec] disabled:opacity-30"><ArrowUp className="size-4" /></button>
                        <button type="button" onClick={() => moveNewsItem(index, 1)} disabled={index === settings.newsItems.length - 1} aria-label="Move post down" className="rounded-full p-2 text-[#59615b] hover:bg-[#eef2ec] disabled:opacity-30"><ArrowDown className="size-4" /></button>
                        <button type="button" onClick={() => removeNewsItem(index)} aria-label={`Remove ${item.title || `news post ${index + 1}`}`} className="rounded-full p-2 text-red-700 hover:bg-red-50"><Trash2 className="size-4" /></button>
                      </div>
                    </div>

                    <div className="grid gap-4 sm:grid-cols-2">
                      <label className="sm:col-span-2">
                        <span className="text-xs font-semibold text-[#59615b]">Title</span>
                        <input value={item.title} onChange={(event) => updateNewsItem(index, { title: event.target.value })} placeholder="Sunday Fellowship & Baptism" className={inputClass} />
                      </label>
                      <label>
                        <span className="text-xs font-semibold text-[#59615b]">Category / Tag</span>
                        <input value={item.category} onChange={(event) => updateNewsItem(index, { category: event.target.value })} placeholder="Announcement, Event, Testimony..." className={inputClass} />
                      </label>
                      <label>
                        <span className="text-xs font-semibold text-[#59615b]">Date</span>
                        <input value={item.date} onChange={(event) => updateNewsItem(index, { date: event.target.value })} placeholder="December 7, 2026" className={inputClass} />
                      </label>
                      <label className="sm:col-span-2">
                        <span className="text-xs font-semibold text-[#59615b]">Description</span>
                        <textarea value={item.description} onChange={(event) => updateNewsItem(index, { description: event.target.value })} placeholder="Share the details here..." className="mt-2 min-h-28 w-full rounded-xl border border-[#cbd3cb] bg-white px-4 py-3 text-sm outline-none focus:border-[#1c5b4d] focus:ring-2 focus:ring-[#1c5b4d]/15" />
                      </label>
                      <div className="sm:col-span-2">
                        <ImageEditor title="Picture" value={item.image} onUrlChange={(value) => updateNewsItem(index, { image: value })} onFile={(file) => void setUploadedImage((value) => updateNewsItem(index, { image: value }), file)} />
                      </div>
                      <label className="sm:col-span-2">
                        <span className="text-xs font-semibold text-[#59615b]">Video link or YouTube ID (optional)</span>
                        <input value={item.videoUrl} onChange={(event) => updateNewsItem(index, { videoUrl: event.target.value })} placeholder="https://youtube.com/watch?v=..., MP4 URL, or Facebook video URL" className={inputClass} />
                      </label>
                      <label>
                        <span className="text-xs font-semibold text-[#59615b]">Extra link URL (optional)</span>
                        <input type="url" value={item.linkUrl} onChange={(event) => updateNewsItem(index, { linkUrl: event.target.value })} placeholder="https://..." className={inputClass} />
                      </label>
                      <label>
                        <span className="text-xs font-semibold text-[#59615b]">Extra button label (optional)</span>
                        <input value={item.linkLabel} onChange={(event) => updateNewsItem(index, { linkLabel: event.target.value })} placeholder="Register here / Read more" className={inputClass} />
                      </label>
                    </div>

                    <label className="mt-4 inline-flex items-center gap-2 text-sm font-medium">
                      <input type="checkbox" checked={item.visible} onChange={(event) => updateNewsItem(index, { visible: event.target.checked })} className="size-4 accent-[#1c5b4d]" />
                      Show this post on the News page
                    </label>
                  </article>
                ))
              )}
            </div>
          </section>

          <section id="logo-pictures" className="rounded-2xl border border-[#d9ddd7] bg-white p-5 sm:p-7">
            <h2 className="font-serif text-2xl">Logo</h2>
            <p className="mt-1 text-sm text-[#59615b]">Use an image URL or upload an image (10,000 KB max).</p>
            <div className="mt-5">
              <ImageEditor
                title="Church logo"
                value={settings.logoUrl}
                onUrlChange={(value) => update({ logoUrl: value })}
                onFile={(file) => void setUploadedImage((value) => update({ logoUrl: value }), file)}
              />
            </div>
          </section>

          <section className="rounded-2xl border border-[#d9ddd7] bg-white p-5 sm:p-7">
            <h2 className="font-serif text-2xl">Two pictures for each text section</h2>
            <p className="mt-1 text-sm text-[#59615b]">Add a web image URL or upload a small image for each slot.</p>
            <div className="mt-5 space-y-6">
              {imageSections.map((section) => (
                <div key={section.id}>
                  <h3 className="mb-3 text-sm font-semibold">{section.label}</h3>
                  <div className="grid gap-3 sm:grid-cols-2">
                    {settings.sectionImages[section.id].map((value, index) => (
                      <ImageEditor
                        key={`${section.id}-${index}`}
                        title={`Picture ${index + 1}`}
                        value={value}
                        onUrlChange={(next) => updateImages(section.id, index, next)}
                        onFile={(file) => void setUploadedImage((next) => updateImages(section.id, index, next), file)}
                      />
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </section>

          <section id="prayer-calendar" className="rounded-2xl border border-[#d9ddd7] bg-white p-5 sm:p-7">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <h2 className="font-serif text-2xl">THTJC Prayer Calendar</h2>
                <p className="mt-1 text-sm text-[#59615b]">Manage each month separately. Each month keeps its own theme, Scripture, and prayer days.</p>
              </div>
              <button type="button" onClick={addPrayerCalendarEntry} disabled={!selectedPrayerMonth} className="inline-flex items-center gap-2 rounded-full border border-[#b9c6bb] px-4 py-2 text-sm font-semibold text-[#1c5b4d] disabled:opacity-50">
                <Plus className="size-4" /> Add day to month
              </button>
            </div>

            <label className="mt-5 block">
              <span className="text-sm font-semibold">Calendar title</span>
              <input value={settings.prayerCalendar.title} onChange={(event) => updatePrayerCalendar({ title: event.target.value })} className={inputClass} />
            </label>

            <div className="mt-5 flex flex-wrap gap-2" role="tablist" aria-label="Prayer calendar months">
              {settings.prayerCalendar.months.map((month) => (
                <button key={month.id} type="button" role="tab" aria-selected={selectedPrayerMonth?.id === month.id} onClick={() => setSelectedPrayerMonthId(month.id)} className={"rounded-full border px-4 py-2 text-sm font-semibold transition-colors " + (selectedPrayerMonth?.id === month.id ? "border-[#1c5b4d] bg-[#1c5b4d] text-white" : "border-[#b9c6bb] text-[#1c5b4d] hover:bg-[#eef2ec]")}>
                  {month.label} <span className="ml-1 text-xs opacity-80">({month.entries.length})</span>
                </button>
              ))}
            </div>

            {selectedPrayerMonth ? (
              <div className="mt-6">
                <h3 className="font-serif text-xl font-bold text-[#1c5b4d]">{selectedPrayerMonth.label}</h3>
                <div className="mt-4 grid gap-4 sm:grid-cols-2">
                  <label className="sm:col-span-2"><span className="text-sm font-semibold">Theme</span><input value={selectedPrayerMonth.theme} onChange={(event) => updatePrayerCalendarMonth(selectedPrayerMonth.id, { theme: event.target.value })} className={inputClass} /></label>
                  <label className="sm:col-span-2"><span className="text-sm font-semibold">Month introduction</span><textarea value={selectedPrayerMonth.introduction} onChange={(event) => updatePrayerCalendarMonth(selectedPrayerMonth.id, { introduction: event.target.value })} className="mt-2 min-h-24 w-full rounded-xl border border-[#cbd3cb] bg-white px-4 py-3 text-sm outline-none focus:border-[#1c5b4d] focus:ring-2 focus:ring-[#1c5b4d]/15" /></label>
                  <label><span className="text-sm font-semibold">Verse reference</span><input value={selectedPrayerMonth.verseReference} onChange={(event) => updatePrayerCalendarMonth(selectedPrayerMonth.id, { verseReference: event.target.value })} className={inputClass} /></label>
                  <label className="sm:col-span-2"><span className="text-sm font-semibold">Verse text</span><textarea value={selectedPrayerMonth.verseText} onChange={(event) => updatePrayerCalendarMonth(selectedPrayerMonth.id, { verseText: event.target.value })} className="mt-2 min-h-24 w-full rounded-xl border border-[#cbd3cb] bg-white px-4 py-3 text-sm outline-none focus:border-[#1c5b4d] focus:ring-2 focus:ring-[#1c5b4d]/15" /></label>
                </div>
                <div className="mt-8 space-y-4">
                  {selectedPrayerMonth.entries.map((entry, index) => (
                    <article key={entry.id} className="rounded-xl border border-[#d9ddd7] p-4 sm:p-5">
                      <div className="mb-4 flex items-center justify-between gap-3">
                        <h4 className="font-semibold text-[#1c5b4d]">Day {index + 1}{entry.date ? ' — ' + entry.date : ''}</h4>
                        <button type="button" onClick={() => removePrayerCalendarEntry(selectedPrayerMonth.id, index)} aria-label={"Remove calendar day " + (entry.date || index + 1)} className="rounded-full p-2 text-red-700 hover:bg-red-50"><Trash2 className="size-4" /></button>
                      </div>
                      <div className="grid gap-3 sm:grid-cols-2">
                        <label><span className="text-xs font-semibold text-[#59615b]">Date</span><input value={entry.date} onChange={(event) => updatePrayerCalendarEntry(selectedPrayerMonth.id, index, { date: event.target.value })} className={inputClass} placeholder="November 2" /></label>
                        <label><span className="text-xs font-semibold text-[#59615b]">Day of week</span><input value={entry.day} onChange={(event) => updatePrayerCalendarEntry(selectedPrayerMonth.id, index, { day: event.target.value })} className={inputClass} placeholder="Monday" /></label>
                        <label><span className="text-xs font-semibold text-[#59615b]">Preacher</span><input value={entry.preacher} onChange={(event) => updatePrayerCalendarEntry(selectedPrayerMonth.id, index, { preacher: event.target.value })} className={inputClass} /></label>
                        <label><span className="text-xs font-semibold text-[#59615b]">Opening prayer</span><input value={entry.openingPrayer} onChange={(event) => updatePrayerCalendarEntry(selectedPrayerMonth.id, index, { openingPrayer: event.target.value })} className={inputClass} /></label>
                        <label><span className="text-xs font-semibold text-[#59615b]">Topic</span><input value={entry.topic} onChange={(event) => updatePrayerCalendarEntry(selectedPrayerMonth.id, index, { topic: event.target.value })} className={inputClass} /></label>
                        <label><span className="text-xs font-semibold text-[#59615b]">Scripture</span><input value={entry.scripture} onChange={(event) => updatePrayerCalendarEntry(selectedPrayerMonth.id, index, { scripture: event.target.value })} className={inputClass} /></label>
                        <label className="sm:col-span-2"><span className="text-xs font-semibold text-[#59615b]">Bible character</span><input value={entry.character} onChange={(event) => updatePrayerCalendarEntry(selectedPrayerMonth.id, index, { character: event.target.value })} className={inputClass} /></label>
                        <label><span className="text-xs font-semibold text-[#59615b]">Reflection</span><textarea value={entry.reflection} onChange={(event) => updatePrayerCalendarEntry(selectedPrayerMonth.id, index, { reflection: event.target.value })} className="mt-2 min-h-28 w-full rounded-xl border border-[#cbd3cb] bg-white px-4 py-3 text-sm outline-none focus:border-[#1c5b4d] focus:ring-2 focus:ring-[#1c5b4d]/15" /></label>
                        <label><span className="text-xs font-semibold text-[#59615b]">Prayer focus</span><textarea value={entry.prayerFocus} onChange={(event) => updatePrayerCalendarEntry(selectedPrayerMonth.id, index, { prayerFocus: event.target.value })} className="mt-2 min-h-28 w-full rounded-xl border border-[#cbd3cb] bg-white px-4 py-3 text-sm outline-none focus:border-[#1c5b4d] focus:ring-2 focus:ring-[#1c5b4d]/15" /></label>
                      </div>
                    </article>
                  ))}
                  {selectedPrayerMonth.entries.length === 0 && (
                    <p className="rounded-xl border border-dashed border-[#b9c6bb] p-5 text-sm text-[#59615b]">No prayer days for this month yet. Use Add day to create the first one.</p>
                  )}
                </div>
              </div>
            ) : (
              <p className="mt-6 rounded-xl border border-dashed border-[#b9c6bb] p-5 text-sm text-[#59615b]">No calendar months yet.</p>
            )}
          </section>

          <section id="services" className="rounded-2xl border border-[#d9ddd7] bg-white p-5 sm:p-7">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <h2 className="font-serif text-2xl">Service schedule</h2>
                <p className="mt-1 text-sm text-[#59615b]">Edit names, times, details, and visibility.</p>
              </div>
              <button type="button" onClick={addService} className="inline-flex items-center gap-2 rounded-full border border-[#b9c6bb] px-4 py-2 text-sm font-semibold text-[#1c5b4d]"><Plus className="size-4" /> Add service</button>
            </div>
            <div className="mt-5 space-y-3">
              {settings.services.map((service, index) => (
                <div key={service.id} className="rounded-xl border border-[#d9ddd7] p-4">
                  <div className="grid gap-3 sm:grid-cols-[1fr_150px_1fr_auto] sm:items-end">
                    <label><span className="text-xs font-semibold text-[#59615b]">Service name</span><input value={service.label} onChange={(event) => updateService(index, { label: event.target.value })} className={inputClass} /></label>
                    <label><span className="text-xs font-semibold text-[#59615b]">Time</span><input type="time" value={service.time} onChange={(event) => updateService(index, { time: event.target.value })} className={inputClass} /></label>
                    <label><span className="text-xs font-semibold text-[#59615b]">Day / details</span><input value={service.detail} onChange={(event) => updateService(index, { detail: event.target.value })} className={inputClass} /></label>
                    <button type="button" onClick={() => removeService(index)} aria-label={`Remove ${service.label}`} className="mb-1 rounded-full p-2 text-red-700 hover:bg-red-50"><Trash2 className="size-4" /></button>
                  </div>
                  <label className="mt-4 inline-flex items-center gap-2 text-sm font-medium">
                    <input type="checkbox" checked={service.visible} onChange={(event) => updateService(index, { visible: event.target.checked })} className="size-4 accent-[#1c5b4d]" />
                    Show this service on the public page
                  </label>
                </div>
              ))}
            </div>
          </section>

          <section id="other-links" className="rounded-2xl border border-[#d9ddd7] bg-white p-5 sm:p-7">
            <h2 className="font-serif text-2xl">Other links</h2>
            <label className="mt-5 block">
              <span className="text-sm font-semibold">Gmail contact (shown at the bottom of the page)</span>
              <input type="email" value={settings.gmailContact} onChange={(event) => update({ gmailContact: event.target.value })} placeholder="yourname@gmail.com" className={inputClass} />
            </label>
            <label className="mt-5 block">
              <span className="text-sm font-semibold">Facebook page URL</span>
              <input type="url" value={settings.facebookPage} onChange={(event) => update({ facebookPage: event.target.value })} placeholder="https://facebook.com/your-page" className={inputClass} />
            </label>
          </section>
        </div>

        <footer className="sticky bottom-0 mt-8 flex flex-wrap items-center justify-between gap-3 border-t border-[#d9ddd7] bg-[#f7f5f0]/95 py-4 backdrop-blur print:hidden">
          <p aria-live="polite" className="flex items-center gap-2 text-sm text-[#59615b]">
            {notice.startsWith('Saved') && <Check className="size-4 text-[#1c5b4d]" />}
            {ready ? notice || 'Changes are not saved until you press Save.' : 'Loading saved settings…'}
          </p>
          <button type="button" onClick={save} disabled={!ready} className="inline-flex items-center gap-2 rounded-full bg-[#1c5b4d] px-6 py-3 text-sm font-semibold text-white hover:bg-[#153f36] disabled:opacity-50">
            <Save className="size-4" /> Save changes
          </button>
        </footer>
      </div>

      {Object.values(settings.sectionImages).flat().some((value) => value && !safeImageUrl(value)) && (
        <span className="sr-only">Use http or https image URLs.</span>
      )}
    </main>
  )
}
