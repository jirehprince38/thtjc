'use client'

import { useEffect, useState } from 'react'
import { ArrowLeft, HeartHandshake, Trash2 } from 'lucide-react'
import { deleteAllPrayerMessages, deletePrayerMessage, listPrayerMessages, type PrayerMessage } from '@/lib/prayer-messages'

export default function PrayerMessagePage() {
  const [messages, setMessages] = useState<PrayerMessage[] | null>(null)
  const [error, setError] = useState('')
  const [deleting, setDeleting] = useState(false)

  async function load() {
    try {
      setMessages(await listPrayerMessages())
      setError('')
    } catch {
      setError('Could not load prayer messages. Please refresh the page.')
    }
  }

  async function handleDeleteAll() {
    if (!window.confirm('Are you sure you want to delete all prayer requests? This cannot be undone.')) {
      return
    }
    setDeleting(true)
    try {
      await deleteAllPrayerMessages()
      await load()
    } catch {
      setError('Could not delete prayer requests. Please try again.')
    } finally {
      setDeleting(false)
    }
  }

  async function handleDeleteOne(id: string) {
    setDeleting(true)
    try {
      await deletePrayerMessage(id)
      await load()
    } catch {
      setError('Could not delete this prayer request. Please try again.')
    } finally {
      setDeleting(false)
    }
  }

  useEffect(() => {
    load()
    const timer = window.setInterval(load, 30_000)
    return () => window.clearInterval(timer)
  }, [])

  return (
    <main className="min-h-screen bg-[#f7f5f0] text-[#202320]">
      <header className="sticky top-0 z-30 border-b border-[#d9ddd7] bg-[#f7f5f0]/95 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-5 py-5 lg:px-10">
          <a href="/" className="inline-flex items-center gap-2 text-sm font-semibold text-[#1c5b4d] hover:underline">
            <ArrowLeft className="size-4" /> Back to home
          </a>
          <div className="flex items-center gap-5 text-sm font-semibold">
            <a href="/news" className="text-[#59615b] hover:text-[#1c5b4d]">News</a>
            <a href="/prayer-calendar" className="text-[#59615b] hover:text-[#1c5b4d]">Prayer Calendar</a>
            <span className="text-xs font-semibold uppercase tracking-[0.2em] text-[#1c5b4d]">THTJC</span>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-3xl px-5 py-14 lg:py-16">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.25em] text-[#c49752]">
              <HeartHandshake className="size-4" /> Prayer wall
            </p>
            <h1 className="mt-3 font-serif text-4xl leading-tight sm:text-5xl">Prayer requests</h1>
          </div>
          {messages && messages.length > 0 && (
            <button
              type="button"
              onClick={handleDeleteAll}
              disabled={deleting}
              className="inline-flex items-center gap-2 rounded-full border border-red-200 bg-white px-4 py-2 text-xs font-semibold text-red-700 shadow-xs hover:bg-red-50 disabled:opacity-50"
            >
              <Trash2 className="size-3.5" /> Delete all
            </button>
          )}
        </div>

        <p className="mt-4 leading-7 text-[#59615b]">
          We are praying with you. Here are the requests shared with our church family.
        </p>

        <div className="mt-10 space-y-4">
          {error && <p className="rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">{error}</p>}
          {messages === null && !error && <p className="text-sm text-[#59615b]">Loading prayer requests…</p>}
          {messages?.length === 0 && (
            <div className="rounded-3xl border border-dashed border-[#b9c6bb] bg-white p-10 text-center text-sm text-[#59615b]">
              No prayer requests yet. Share yours from the home page anytime.
            </div>
          )}
          {messages?.map((item) => (
            <article key={item.id} className="relative rounded-3xl border border-[#d9ddd7] bg-white p-6 shadow-xs transition-shadow hover:shadow-md">
              <button
                type="button"
                onClick={() => handleDeleteOne(item.id)}
                disabled={deleting}
                className="absolute right-5 top-5 rounded-full p-2 text-[#829087] hover:bg-red-50 hover:text-red-700 disabled:opacity-50"
                aria-label={`Delete prayer request from ${item.name}`}
              >
                <Trash2 className="size-4" />
              </button>
              <p className="whitespace-pre-wrap pr-10 leading-7 text-[#202320]">{item.message}</p>
              <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[#eef2ec] pt-3 text-xs">
                <span className="font-semibold text-[#1c5b4d]">— {item.name}</span>
                <span className="text-[#59615b]">
                  {new Date(item.created_at).toLocaleString('en-PH', { timeZone: 'Asia/Manila', dateStyle: 'medium', timeStyle: 'short' })}
                </span>
              </div>
            </article>
          ))}
        </div>
      </div>
    </main>
  )
}
