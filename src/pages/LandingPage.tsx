import { useEffect } from 'react'
import { InfoCircledIcon } from '@radix-ui/react-icons'
import { Link } from '../lib/router'
import { WorkedExample } from '../components/WorkedExample'
import { DosePositionBand } from '../components/DosePositionBand'
import { LANDING, LANG_PATHS, Lang } from '../content/landing'
import { DEMO_DRUG } from '../data/landing-facts'
import { calculate } from '../lib/calculate'
import { fmt } from '../lib/format'

/**
 * / and /en — the front door for someone who has never seen this before.
 *
 * The doctor never has to pass through here: the installed PWA opens straight
 * into /obat, and the header keeps the calculator one tap away. That is what
 * makes it safe to put a landing page in front of a bedside tool.
 *
 * The page does the product's core action above the fold (the live demo is
 * the real engine), puts the disclaimer directly under it rather than in the
 * footer, then answers in order: how do I use it, can I trust the number,
 * why this and not a generic calculator, who checked it, will it work on the
 * ward. No testimonials or logos — none exist, and none are invented.
 *
 * Language is a route, not component state — so a shared link carries the
 * language it was read in, and each version has a URL that can be canonical.
 */
const SAMPLE_KG = 14


export function LandingPage({ lang }: { lang: Lang }) {
  const t = LANDING[lang]
  const other: Lang = lang === 'id' ? 'en' : 'id'
  const aboutPath = lang === 'en' ? '/en/about' : '/tentang'

  // The document language has to follow the content, or a screen reader reads
  // English copy with an Indonesian voice (and vice versa).
  useEffect(() => {
    document.documentElement.lang = lang
    return () => {
      document.documentElement.lang = 'id'
    }
  }, [lang])

  // The "show the working" section uses a real calculation, not a mock-up.
  const sample = calculate({
    weight: SAMPLE_KG,
    dosePerKg: DEMO_DRUG.dosePerKg,
    freq: DEMO_DRUG.freq,
    maxDay: DEMO_DRUG.maxDay,
    maxSingle: DEMO_DRUG.maxSingle,
    concentration: DEMO_DRUG.concentration,
  })

  const lastStep = sample.valid ? sample.steps.length - 1 : -1
  const trailRowClass = (stepIndex: number) =>
    stepIndex === lastStep ? 'lp-trail__row is-result' : 'lp-trail__row'

  return (
    <div className="lp">
      <section className="lp-hero">
        <div className="lp-hero__text">
          <div className="lp-hero__top">
            <p className="lp-eyebrow">{t.eyebrow}</p>
            <Link to={LANG_PATHS[other]} className="lang-toggle" hrefLang={other} lang={other}>
              {other === 'en' ? 'English' : 'Bahasa Indonesia'}
            </Link>
          </div>
          <h1 className="lp-title" tabIndex={-1}>{t.title}</h1>
          <p className="lp-lede">{t.lede}</p>
          <div className="lp-cta">
            <Link to="/obat" className="btn btn--primary">
              {t.ctaPrimary}
              <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" className="lp-arrow">
                <path d="M5 12h14M13 6l6 6-6 6" />
              </svg>
            </Link>
            <a href="#cara-kerja" className="btn btn--secondary">
              {t.ctaSecondary}
            </a>
          </div>
          <ul className="lp-proof" aria-label={lang === 'id' ? 'Ringkasan' : 'At a glance'}>
            {t.proof.map((p) => (
              <li key={p}>{p}</li>
            ))}
          </ul>
        </div>

        {/* The product, running — not a screenshot of it. */}
        <div className="lp-hero__demo">
          <WorkedExample lang={lang} />
        </div>
      </section>

      {/* The disclaimer is part of the pitch, directly under it — the PRD
          makes it a hard requirement and honesty makes it a feature. */}
      <p className="lp-disclaimer" role="note">
        <InfoCircledIcon className="lp-disclaimer__icon" aria-hidden="true" />
        <span>{t.disclaimer}</span>
      </p>

      <section className="lp-section" id="cara-kerja" aria-labelledby="lp-steps">
        <h2 className="lp-section__title" id="lp-steps">{t.stepsTitle}</h2>
        <ol className="lp-steps">
          {t.steps.map((s, i) => (
            <li key={s.title} className="lp-step">
              <span className="lp-step__num" aria-hidden="true">{fmt(i + 1)}</span>
              <h3 className="lp-step__title">{s.title}</h3>
              <p className="lp-step__body">{s.body}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="lp-section" aria-labelledby="lp-working">
        <h2 className="lp-section__title" id="lp-working">{t.workingTitle}</h2>
        <p className="lp-section__lede">{t.workingLede}</p>
        <div className="lp-working">
          <div className="lp-working__demo">
            <p className="lp-working__caption">
              {DEMO_DRUG.name} · {fmt(SAMPLE_KG)} kg · {DEMO_DRUG.source}
            </p>
            {sample.valid && (
              <ol className="lp-trail">
                {sample.steps.map((s, stepIndex) => (
                  <li key={`${s.kind}-${stepIndex}`} className={trailRowClass(stepIndex)}>
                    <span className="lp-trail__what">{s.expression}</span>
                    <span className="lp-trail__calc">{s.result}</span>
                  </li>
                ))}
              </ol>
            )}
            {sample.valid && (
              <DosePositionBand
                dosePerKgPerDay={DEMO_DRUG.dosePerKg}
                rangeMin={DEMO_DRUG.dosePerKgMin}
                rangeMax={DEMO_DRUG.dosePerKgMax}
                maxDailyCap={DEMO_DRUG.maxDay}
                capFromWeightKg={sample.capFromWeightKg}
                weightKg={SAMPLE_KG}
              />
            )}
          </div>
          <ul className="lp-notes">
            {t.workingNotes.map((n) => (
              <li key={n.title} className="lp-note">
                <h3 className="lp-note__title">{n.title}</h3>
                <p className="lp-note__body">{n.body}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="lp-section" aria-labelledby="lp-local">
        <h2 className="lp-section__title" id="lp-local">{t.localTitle}</h2>
        <p className="lp-section__lede">{t.localLede}</p>
        <ul className="lp-panels">
          {t.local.map((p) => (
            <li key={p.title} className="lp-panel">
              <h3 className="lp-panel__title">{p.title}</h3>
              <p className="lp-panel__body">{p.body}</p>
              <p className="lp-panel__example">{p.example}</p>
            </li>
          ))}
        </ul>
      </section>

      <section className="lp-section lp-review" aria-labelledby="lp-review">
        <div className="lp-review__text">
          <h2 className="lp-section__title" id="lp-review">{t.reviewTitle}</h2>
          <p className="lp-section__lede">{t.reviewBody}</p>
          <Link to={aboutPath} className="btn btn--ghost lp-review__link">
            {t.nav.sources}
          </Link>
        </div>
        <ul className="lp-facts">
          {t.facts.map((f) => (
            <li key={f.label}>
              <Link to={f.href ?? '/obat'} className="lp-fact">
                <span className="lp-fact__value">{f.value}</span>
                <span className="lp-fact__label">{f.label}</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section className="lp-section" aria-labelledby="lp-anywhere">
        <h2 className="lp-section__title" id="lp-anywhere">{t.anywhereTitle}</h2>
        <ul className="lp-anywhere">
          {t.anywhere.map((a) => (
            <li key={a.title}>
              <h3 className="lp-note__title">{a.title}</h3>
              <p className="lp-note__body">{a.body}</p>
            </li>
          ))}
        </ul>
      </section>

      <section className="lp-close">
        <h2 className="lp-close__title">{t.closingTitle}</h2>
        <p className="lp-close__body">{t.closingBody}</p>
        <Link to="/obat" className="btn btn--primary">
          {t.closingCta}
        </Link>
      </section>
    </div>
  )
}
