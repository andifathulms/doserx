import { useState, useCallback, useEffect, Suspense } from 'react'
import { MakerSignature } from './components/MakerSignature'
import { PanelSkeleton } from './components/PanelSkeleton'
import { loadHistory, loadCustomDrugs, HistoryEntry, CustomDrugPreset } from './lib/storage'
import { Link, Redirect, useLocation } from './lib/router'
import { resolveRoute } from './lib/route-match'
import { SkipLink, SiteHeader, BottomNav, RouteAnnouncer } from './components/SiteNav'
// Eager on the server so they prerender, lazy in the browser so a route only
// pays for itself. See pages/index.tsx.
import {
  LandingPage,
  CatalogPage,
  AboutPage,
  DrugPage,
  CalculatorPage,
  HistoryPage,
  ReviewPage,
  DaruratPage,
  ROUTE_CHUNKS,
} from './pages'
import { ROUTES, MODE_IDS } from './routes'
import { PatientProvider } from './lib/patient'
import { WORKSPACE_QUERY, useMediaQuery } from './lib/useMediaQuery'

function App() {
  const path = useLocation()
  // Desktop workspace: the drug list stays beside the open drug. Client-only
  // (false while prerendering), so a phone never renders a list it hides.
  const wide = useMediaQuery(WORKSPACE_QUERY)
  const match = resolveRoute(ROUTES, path)
  const routeId = match?.route.id ?? 'notfound'
  const mode = match?.params.mode

  // Start empty and load from storage after mount. Reading localStorage during
  // render would make the prerendered HTML disagree with the first client
  // render (the header badge, most visibly) and React would throw the whole
  // subtree away to recover.
  const [history, setHistory] = useState<HistoryEntry[]>([])
  const [customDrugs, setCustomDrugs] = useState<CustomDrugPreset[]>([])

  useEffect(() => {
    setHistory(loadHistory())
    setCustomDrugs(loadCustomDrugs())
  }, [])

  // Warm the split chunks once the page is idle, so switching tabs never waits
  // on a network round trip.
  useEffect(() => {
    // Warm the routes she is most likely to reach next, so navigation never
    // waits on a round trip. The service worker precaches them all anyway;
    // this only matters on a first visit.
    const warm = () => {
      for (const load of Object.values(ROUTE_CHUNKS)) void load()
    }
    const ric = window.requestIdleCallback
    if (typeof ric === 'function') {
      const id = ric(warm, { timeout: 3000 })
      return () => window.cancelIdleCallback?.(id)
    }
    const id = window.setTimeout(warm, 1500)
    return () => window.clearTimeout(id)
  }, [])

  const refreshHistory = useCallback(() => {
    setHistory(loadHistory())
  }, [])

  const refreshCustomDrugs = useCallback(() => {
    setCustomDrugs(loadCustomDrugs())
  }, [])

  // Picking a drug is the Obat list now; /hitung and the old /hitung/preset
  // (bookmarks, the previous PWA start_url) land there. The installed app
  // opens straight into /obat, never the landing page.
  if (routeId === 'calculator-index') return <Redirect to="/obat" />
  if (routeId === 'calculator' && (!mode || !MODE_IDS.includes(mode))) {
    return <Redirect to="/obat" />
  }

  const showCalculator = routeId === 'calculator'
  // Every screen that turns a weight into a number carries the patient bar.
  const showPatient =
    routeId === 'calculator' || routeId === 'catalog' || routeId === 'drug' || routeId === 'darurat'

  const landing = routeId === 'home' || routeId === 'home-en'

  return (
    <PatientProvider>
      {/* The landing is a front door, not a tool: it drops the task bar and
          rail and gets its own header. Everything else is the app shell. */}
      <div className={`shell${landing ? ' shell--landing' : ''}`}>
      <SkipLink />
      {/* The header sits OUTSIDE .app so its bar spans the viewport while its
          inner container lines up with the page content. Nested inside, it was
          constrained by .app's max-width AND padded again — putting the
          wordmark 20px further in than everything below it. */}
      <SiteHeader
        path={path}
        historyCount={history.length}
        showPatient={showPatient}
        landing={landing ? (routeId === 'home-en' ? 'en' : 'id') : undefined}
      />
      <RouteAnnouncer routeId={routeId} />

      <div className="app">

      <main
        className={`app-main${routeId === 'catalog' || routeId === 'drug' || routeId === 'home' || routeId === 'home-en' ? ' app-main--wide' : ''}`}
        id="main"
      >
        {(routeId === 'home' || routeId === 'home-en') && (
          <Suspense fallback={<PanelSkeleton />}>
            <LandingPage lang={routeId === 'home-en' ? 'en' : 'id'} />
          </Suspense>
        )}
        {(routeId === 'about' || routeId === 'about-en') && (
          <Suspense fallback={<PanelSkeleton />}>
            <AboutPage lang={routeId === 'about-en' ? 'en' : 'id'} />
          </Suspense>
        )}
        {(routeId === 'catalog' || routeId === 'drug') && (
          <div className={`workspace workspace--${routeId}`}>
            {(routeId === 'catalog' || wide) && (
              <div className="workspace__list">
                <Suspense fallback={<PanelSkeleton />}>
                  <CatalogPage
                    customDrugs={customDrugs}
                    pane={routeId === 'drug'}
                    activeId={routeId === 'drug' ? match!.params.id : undefined}
                  />
                </Suspense>
              </div>
            )}
            <div className="workspace__pane">
              {routeId === 'drug' ? (
                <Suspense fallback={<PanelSkeleton />}>
                  <DrugPage
                    id={match!.params.id}
                    customDrugs={customDrugs}
                    onHistoryUpdated={refreshHistory}
                    onCustomDrugsChanged={refreshCustomDrugs}
                  />
                </Suspense>
              ) : (
                <WorkspaceEmpty />
              )}
            </div>
          </div>
        )}
        {showCalculator && (
          <Suspense fallback={<PanelSkeleton />}>
            <CalculatorPage
              mode={mode!}
              customDrugs={customDrugs}
              onHistoryUpdated={refreshHistory}
              onCustomDrugsChanged={refreshCustomDrugs}
            />
          </Suspense>
        )}
        {routeId === 'history' && (
          <Suspense fallback={<PanelSkeleton />}>
            <HistoryPage entries={history} onUpdated={refreshHistory} />
          </Suspense>
        )}
        {routeId === 'darurat' && (
          <Suspense fallback={<PanelSkeleton />}>
            <DaruratPage />
          </Suspense>
        )}
        {routeId === 'review' && (
          <Suspense fallback={<PanelSkeleton />}>
            <ReviewPage />
          </Suspense>
        )}
        {routeId === 'notfound' && <NotFound />}
      </main>

      <footer className="app-footer">
        <div className="app-footer__bar">
          <p className="app-footer__legal">
            Nilai dosis preset adalah referensi umum dan tidak menggantikan penilaian klinis.
            Tidak ada data pasien yang dikirim ke server — semua perhitungan berjalan di perangkat ini.
          </p>
          <MakerSignature />
          {/* Which build you are looking at. Cheap, and it settles the
              "is this cached?" question without a round trip. */}
          <span className="build-stamp" title="Versi build">
            build {__BUILD_ID__}
          </span>
        </div>
      </footer>
      </div>

      {!landing && <BottomNav path={path} historyCount={history.length} />}
      </div>
    </PatientProvider>
  )
}

/** The desktop pane before a drug is chosen (hidden below 1100px). */
function WorkspaceEmpty() {
  return (
    <div className="workspace-empty" aria-hidden="true">
      <div className="workspace-empty__slab">
        <span className="workspace-empty__num">—</span>
        <span className="workspace-empty__unit">mg</span>
      </div>
      <p className="workspace-empty__title">Pilih obat dari daftar</p>
      <p className="workspace-empty__hint">
        Dosis, volume, sediaan dan cara hitungnya tampil di sini. Tekan <kbd>/</kbd> untuk mencari.
      </p>
    </div>
  )
}

function NotFound() {
  return (
    <div className="panel">
      <div className="empty-state">
        <p className="empty-state__msg">Halaman tidak ditemukan.</p>
        <p className="empty-state__hint">
          <Link to="/obat">Kembali ke daftar obat</Link>
        </p>
      </div>
    </div>
  )
}

export default App
