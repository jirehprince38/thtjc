import ChurchSite from '@/components/church-site'
import PrayerReminder from '@/components/prayer-reminder'
import './church-home.css'
import './prayer-reminder.css'

export default function Page() {
  return <><section className="border-b border-church-line bg-church-soft px-5 py-5 text-center"><p className="text-sm font-semibold text-church-brand">Join our online prayer here</p><a href="https://meet.google.com/cei-upno-baz" target="_blank" rel="noreferrer" className="mt-3 inline-flex min-h-11 items-center justify-center rounded-md bg-church-brand px-5 py-3 text-sm font-semibold text-church-on-brand transition-colors hover:opacity-90">Join Our online prayer</a></section><ChurchSite /><PrayerReminder /></>
}
