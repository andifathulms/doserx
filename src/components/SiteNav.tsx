import { useEffect, useRef, useState } from 'react'
import { SunIcon, MoonIcon } from '@radix-ui/react-icons'
import { Link, isActive } from '../lib/router'
import { NavIcon } from './NavIcons'
import { HISTORY_ITEM, NAV_ITEMS, NavItem, routeTitle } from '../routes'
import { Theme, loadTheme, saveTheme } from '../lib/storage'
import { PatientBar } from './PatientBar'
import { fmt } from '../lib/format'

/**
 * Site chrome for a multi-page app, by width:
 *   phone   (< 720px)  four task tabs in a bottom bar — the thumb-reachable
 *                      half of a phone held one-handed; history, About and
 *                      theme as icon buttons in the header.
 *   tablet             the same four tasks inline in the header.
 *   desktop (≥ 1100px) a left rail with the tasks, and Riwayat at its foot.
 * All of it renders from NAV_ITEMS / HISTORY_ITEM, so the three cannot drift.
 * The switch is pure CSS (index.css → App shell), so the prerendered HTML is
 * the same at every width.
 */

export function SkipLink() {
  return (
    <a className="skip-link" href="#main">
      Lompat ke konten utama
    </a>
  )
}

/**
 * Manual, persisted, never OS-following (see index.css's dark-mode comment
 * and DESIGN-REWORK.md §5) — a doctor who wants dark chooses dark, and the
 * choice sticks across visits.
 *
 * The two icons both render on server and client alike; only CSS ([data-theme]
 * rules in index.css) decides which one shows. That keeps the button's
 * children identical between the prerendered HTML and the first client
 * render, so only the aria attributes below can disagree — and only for the
 * instant before hydration reads the same doserx_theme key index.html's
 * inline script already applied to <html>. suppressHydrationWarning owns
 * that one known, harmless mismatch rather than silencing the whole subtree.
 */
export function ThemeToggle() {
  const [theme, setTheme] = useState<Theme>(() => loadTheme())

  function toggle() {
    const next: Theme = theme === 'dark' ? 'light' : 'dark'
    if (next === 'dark') document.documentElement.setAttribute('data-theme', 'dark')
    else document.documentElement.removeAttribute('data-theme')
    saveTheme(next)
    setTheme(next)
  }

  return (
    <button
      type="button"
      className="icon-btn theme-toggle"
      onClick={toggle}
      aria-pressed={theme === 'dark'}
      aria-label={theme === 'dark' ? 'Ganti ke tema terang' : 'Ganti ke tema gelap'}
      suppressHydrationWarning
    >
      <SunIcon
        className="theme-toggle__icon theme-toggle__icon--light"
        width="20"
        height="20"
        aria-hidden="true"
      />
      <MoonIcon
        className="theme-toggle__icon theme-toggle__icon--dark"
        width="20"
        height="20"
        aria-hidden="true"
      />
    </button>
  )
}

function itemActive(path: string, item: NavItem): boolean {
  return item.match.some((m) => isActive(path, m))
}

interface SiteHeaderProps {
  historyCount: number
  path: string
  /** Tool screens pin the patient bar under the header, inside the same
   *  sticky element, so the weight stays in reach while scrolling results. */
  showPatient?: boolean
  /** On the landing: its own links and a "open the calculator" button, in
   *  the page's language, instead of the app's task links. */
  landing?: 'id' | 'en'
}

const LANDING_NAV = {
  id: { how: 'Cara kerja', sources: 'Sumber', open: 'Buka kalkulator', short: 'Buka', about: '/tentang' },
  en: { how: 'How it works', sources: 'Sources', open: 'Open the calculator', short: 'Open', about: '/en/about' },
} as const

export function SiteHeader({ historyCount, path, showPatient = false, landing }: SiteHeaderProps) {
  // Publish the sticky header's height as --header-h, so the desktop
  // workspace's list column can stick right under it whatever the patient
  // bar is showing (estimate note, age estimator).
  const ref = useRef<HTMLElement>(null)
  useEffect(() => {
    const el = ref.current
    if (!el || typeof ResizeObserver === 'undefined') return
    const set = () =>
      document.documentElement.style.setProperty('--header-h', `${el.offsetHeight}px`)
    set()
    const ro = new ResizeObserver(set)
    ro.observe(el)
    return () => ro.disconnect()
  }, [])
  const historyActive = itemActive(path, HISTORY_ITEM)
  const aboutActive = isActive(path, '/tentang')
  return (
    <header className="site-header" ref={ref}>
      <div className="site-header__inner">
        {/* The wordmark is a link, not the page heading — each page owns its
            own <h1>, which is what heading navigation depends on. */}
        <Link to="/" className="site-brand" aria-label="DoseRx — beranda">
          Dose<span>Rx</span>
        </Link>

        {landing ? (
          <>
            <nav className="site-nav site-nav--landing" aria-label={landing === 'id' ? 'Halaman ini' : 'This page'}>
              <a href="#cara-kerja" className="site-nav__link">{LANDING_NAV[landing].how}</a>
              <Link to={LANDING_NAV[landing].about} className="site-nav__link">{LANDING_NAV[landing].sources}</Link>
            </nav>
            <div className="site-header__actions">
              <ThemeToggle />
              <Link to="/obat" className="btn btn--primary site-header__cta">
                <span className="site-header__cta-full">{LANDING_NAV[landing].open}</span>
                <span className="site-header__cta-short" aria-hidden="true">
                  {LANDING_NAV[landing].short}
                </span>
              </Link>
            </div>
          </>
        ) : (
        <>
        <nav className="site-nav" aria-label="Navigasi utama">
          {NAV_ITEMS.map((item) => {
            const active = itemActive(path, item)
            return (
              <Link
                key={item.id}
                to={item.href}
                className={`site-nav__link${active ? ' site-nav__link--active' : ''}`}
                aria-current={active ? 'page' : undefined}
              >
                {item.label}
              </Link>
            )
          })}
        </nav>

        <div className="site-header__actions">
          <Link
            to={HISTORY_ITEM.href}
            className={`icon-btn icon-btn--history${historyActive ? ' icon-btn--active' : ''}`}
            aria-current={historyActive ? 'page' : undefined}
            aria-label={historyCount > 0 ? `Riwayat, ${fmt(historyCount)} tersimpan` : 'Riwayat'}
            title="Riwayat"
          >
            <NavIcon name="riwayat" size={22} />
            {historyCount > 0 && (
              <span className="icon-btn__count" aria-hidden="true">{fmt(historyCount)}</span>
            )}
          </Link>
          <Link
            to="/tentang"
            className={`icon-btn${aboutActive ? ' icon-btn--active' : ''}`}
            aria-current={aboutActive ? 'page' : undefined}
            aria-label="Cara kerja & sumber"
            title="Cara kerja & sumber"
          >
            <NavIcon name="info" size={22} />
          </Link>
          <ThemeToggle />
        </div>
        </>
        )}
      </div>
      {showPatient && <PatientBar />}
    </header>
  )
}

/**
 * The task bar. Bottom of the screen on phones, a fixed left rail on
 * desktop (where Riwayat joins it, at the foot); hidden in between, where
 * the header carries the same links.
 */
export function BottomNav({ path, historyCount }: { path: string; historyCount: number }) {
  const link = (item: NavItem, extra = '') => {
    const active = itemActive(path, item)
    return (
      <Link
        key={item.id}
        to={item.href}
        className={`bottom-nav__link${extra}${active ? ' bottom-nav__link--active' : ''}`}
        aria-current={active ? 'page' : undefined}
      >
        <span className="bottom-nav__icon">
          <NavIcon name={item.icon} />
          {item.id === 'history' && historyCount > 0 && (
            <span className="bottom-nav__count" aria-hidden="true">{fmt(historyCount)}</span>
          )}
        </span>
        <span className="bottom-nav__label">{item.label}</span>
      </Link>
    )
  }
  return (
    <nav className="bottom-nav" aria-label="Navigasi utama (tugas)">
      <Link to="/" className="bottom-nav__brand" aria-label="DoseRx — beranda">
        Rx
      </Link>
      {NAV_ITEMS.map((item) => link(item))}
      <span className="bottom-nav__spacer" aria-hidden="true" />
      {link(HISTORY_ITEM, ' bottom-nav__link--rail')}
    </nav>
  )
}

/**
 * A client-side route change is invisible to a screen reader: no page load, no
 * announcement, and focus stays wherever it was. This does what the browser
 * would have done — announces the new page and moves focus to its heading.
 *
 * Focus lands on the <h1> (tabIndex -1, so it is a destination but not a tab
 * stop) rather than on <main>, so the first thing announced is what the page
 * is. Skipped on first paint, where the browser's own load behaviour applies.
 */
export function RouteAnnouncer({ routeId }: { routeId: string }) {
  const first = useRef(true)
  const title = routeTitle(routeId)

  useEffect(() => {
    document.title = title
    if (first.current) {
      first.current = false
      return
    }
    const heading = document.querySelector<HTMLElement>('#main h1')
    heading?.focus()
  }, [title, routeId])

  return (
    <p className="sr-only" role="status">
      {first.current ? '' : title}
    </p>
  )
}
