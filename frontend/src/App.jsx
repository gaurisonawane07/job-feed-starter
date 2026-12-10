import { useEffect, useMemo, useState } from 'react'
import { cleanFeed, filterJobs, getLatestPostedDate } from './feed'

const PAGE_SIZE = 10

const EXPERIENCE_OPTIONS = [
  { value: 'fresher_only', label: 'Fresher Feed (0–1 yrs)' },
  { value: 'fresher_0', label: 'Fresher / 0 yrs' },
  { value: 'internship', label: 'Internship' },
  { value: '0_1', label: '0–1 years' },
  { value: '0_2', label: '0–2 years' },
  { value: '1_3', label: '1–3 years' },
  { value: '2_plus', label: 'Experienced (2+ yrs)' },
  { value: 'all', label: 'All experience levels' },
]

const POSTED_OPTIONS = [
  { value: '', label: 'Any time' },
  { value: '3', label: 'Last 3 days' },
  { value: '7', label: 'Last 7 days' },
  { value: '14', label: 'Last 14 days' },
  { value: '30', label: 'Last 30 days' },
]

const SORT_OPTIONS = [
  { value: 'newest', label: 'Newest first' },
  { value: 'oldest', label: 'Oldest first' },
]

function formatDate(dateStr) {
  if (!dateStr) return ''
  const date = new Date(`${dateStr}T00:00:00`)
  if (Number.isNaN(date.getTime())) return dateStr
  return date.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })
}

function getPageNumbers(currentPage, totalPages) {
  if (totalPages <= 5) {
    return Array.from({ length: totalPages }, (_, i) => i + 1)
  }

  const pages = [1]
  const start = Math.max(2, currentPage - 1)
  const end = Math.min(totalPages - 1, currentPage + 1)

  if (start > 2) pages.push('...')
  for (let p = start; p <= end; p += 1) {
    pages.push(p)
  }
  if (end < totalPages - 1) pages.push('...')
  pages.push(totalPages)

  return pages
}

export default function App() {
  const [jobs, setJobs] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [selectedCity, setSelectedCity] = useState('')
  const [searchQuery, setSearchQuery] = useState('')
  const [experience, setExperience] = useState('fresher_only')
  const [postedDays, setPostedDays] = useState('')
  const [sortOrder, setSortOrder] = useState('newest')
  const [currentPage, setCurrentPage] = useState(1)

  useEffect(() => {
    let active = true
    const dataUrl = `${import.meta.env.BASE_URL}data/jobs.json`

    fetch(dataUrl)
      .then((res) => {
        if (!res.ok) {
          throw new Error(`Failed to load jobs (${res.status})`)
        }
        return res.json()
      })
      .then((raw) => {
        if (active) {
          setJobs(cleanFeed(raw))
          setLoading(false)
        }
      })
      .catch((err) => {
        if (active) {
          setError(err.message || 'Could not load job listings.')
          setLoading(false)
        }
      })

    return () => {
      active = false
    }
  }, [])

  const latestDate = useMemo(() => getLatestPostedDate(jobs), [jobs])

  const cities = useMemo(
    () => Array.from(new Set(jobs.map((job) => job.city))).sort((a, b) => a.localeCompare(b)),
    [jobs],
  )

  const filteredJobs = useMemo(
    () =>
      filterJobs(jobs, {
        city: selectedCity,
        query: searchQuery,
        experience,
        postedDays,
        sortOrder,
        latestDate,
      }),
    [jobs, selectedCity, searchQuery, experience, postedDays, sortOrder, latestDate],
  )

  const totalPages = Math.max(1, Math.ceil(filteredJobs.length / PAGE_SIZE))
  const safePage = Math.min(currentPage, totalPages)
  const startIndex = (safePage - 1) * PAGE_SIZE
  const paginatedJobs = useMemo(
    () => filteredJobs.slice(startIndex, startIndex + PAGE_SIZE),
    [filteredJobs, startIndex],
  )
  const pageNumbers = useMemo(() => getPageNumbers(safePage, totalPages), [safePage, totalPages])

  const hasFilters = Boolean(
    selectedCity || searchQuery.trim() || experience !== 'fresher_only' || postedDays || sortOrder !== 'newest',
  )

  const activeFilterPills = [
    searchQuery.trim()
      ? { key: 'query', label: `Search: "${searchQuery.trim()}"`, clear: () => handleSearchChange('') }
      : null,
    selectedCity
      ? { key: 'city', label: `Location: ${selectedCity}`, clear: () => handleCityChange('') }
      : null,
    experience !== 'fresher_only'
      ? {
          key: 'experience',
          label: `Exp: ${EXPERIENCE_OPTIONS.find((o) => o.value === experience)?.label}`,
          clear: () => handleExperienceChange('fresher_only'),
        }
      : null,
    postedDays
      ? {
          key: 'posted',
          label: `Posted: ${POSTED_OPTIONS.find((o) => o.value === postedDays)?.label}`,
          clear: () => handlePostedChange(''),
        }
      : null,
    sortOrder !== 'newest'
      ? {
          key: 'sort',
          label: 'Sort: Oldest first',
          clear: () => handleSortChange('newest'),
        }
      : null,
  ].filter(Boolean)

  function handleSearchChange(value) {
    setSearchQuery(value)
    setCurrentPage(1)
  }

  function handleCityChange(city) {
    setSelectedCity(city)
    setCurrentPage(1)
  }

  function handleExperienceChange(value) {
    setExperience(value)
    setCurrentPage(1)
  }

  function handlePostedChange(value) {
    setPostedDays(value)
    setCurrentPage(1)
  }

  function handleSortChange(value) {
    setSortOrder(value)
    setCurrentPage(1)
  }

  function clearFilters() {
    setSelectedCity('')
    setSearchQuery('')
    setExperience('fresher_only')
    setPostedDays('')
    setSortOrder('newest')
    setCurrentPage(1)
  }

  function goToPage(page) {
    const nextPage = Math.max(1, Math.min(page, totalPages))
    setCurrentPage(nextPage)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  return (
    <div className="min-h-svh bg-slate-50 text-slate-900 antialiased">
      <div className="mx-auto w-full max-w-3xl px-3.5 pt-4 pb-12 sm:px-5 sm:pt-7 sm:pb-16">
        <header className="mb-4">
          <span className="mb-2 inline-block rounded-full bg-blue-50 px-2.5 py-1 text-xs font-semibold text-blue-600">
            0–1 yrs &amp; Internships
          </span>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            Fresher Job Feed
          </h1>
          <p className="mt-1 text-sm text-slate-600 sm:text-base">
            Filter entry-level roles by location, experience, and date posted.
          </p>
        </header>

        <section
          aria-label="Filter jobs"
          className="mb-4 rounded-2xl border border-slate-200 bg-white p-3.5 shadow-xs sm:p-4"
        >
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="flex flex-col gap-1.5 sm:col-span-2">
              <label htmlFor="role-search" className="text-xs font-semibold text-slate-800 sm:text-sm">
                Search role or company
              </label>
              <input
                id="role-search"
                type="search"
                placeholder="e.g. analyst, developer, intern, Acme Labs..."
                value={searchQuery}
                onChange={(e) => handleSearchChange(e.target.value)}
                className="min-h-11 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-base text-slate-900 outline-none transition focus:border-blue-600 focus:ring-3 focus:ring-blue-600/15"
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label htmlFor="city-filter" className="text-xs font-semibold text-slate-800 sm:text-sm">
                Location
              </label>
              <select
                id="city-filter"
                value={selectedCity}
                onChange={(e) => handleCityChange(e.target.value)}
                className="min-h-11 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-base text-slate-900 outline-none transition focus:border-blue-600 focus:ring-3 focus:ring-blue-600/15"
              >
                <option value="">All locations ({cities.length})</option>
                {cities.map((city) => (
                  <option key={city} value={city}>
                    {city}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="experience-filter"
                className="text-xs font-semibold text-slate-800 sm:text-sm"
              >
                Experience
              </label>
              <select
                id="experience-filter"
                value={experience}
                onChange={(e) => handleExperienceChange(e.target.value)}
                className="min-h-11 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-base text-slate-900 outline-none transition focus:border-blue-600 focus:ring-3 focus:ring-blue-600/15"
              >
                {EXPERIENCE_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex flex-col gap-1.5">
              <label htmlFor="posted-filter" className="text-xs font-semibold text-slate-800 sm:text-sm">
                Posted on
              </label>
              <select
                id="posted-filter"
                value={postedDays}
                onChange={(e) => handlePostedChange(e.target.value)}
                className="min-h-11 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-base text-slate-900 outline-none transition focus:border-blue-600 focus:ring-3 focus:ring-blue-600/15"
              >
                {POSTED_OPTIONS.map((opt) => (
                  <option key={opt.value || 'any'} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex flex-col gap-1.5">
              <label htmlFor="sort-order" className="text-xs font-semibold text-slate-800 sm:text-sm">
                Sort by
              </label>
              <select
                id="sort-order"
                value={sortOrder}
                onChange={(e) => handleSortChange(e.target.value)}
                className="min-h-11 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-base text-slate-900 outline-none transition focus:border-blue-600 focus:ring-3 focus:ring-blue-600/15"
              >
                {SORT_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {cities.length > 0 && (
            <div
              role="group"
              aria-label="Quick location filter"
              className="mt-3 flex gap-2 overflow-x-auto pb-1"
            >
              <button
                type="button"
                onClick={() => handleCityChange('')}
                className={`shrink-0 cursor-pointer rounded-full border px-3 py-1.5 text-xs font-medium transition sm:text-sm ${
                  selectedCity === ''
                    ? 'border-blue-600 bg-blue-600 text-white'
                    : 'border-slate-200 bg-slate-100 text-slate-600 hover:bg-slate-200/70'
                }`}
              >
                All locations
              </button>
              {cities.map((city) => (
                <button
                  key={city}
                  type="button"
                  onClick={() => handleCityChange(selectedCity === city ? '' : city)}
                  className={`shrink-0 cursor-pointer rounded-full border px-3 py-1.5 text-xs font-medium transition sm:text-sm ${
                    selectedCity === city
                      ? 'border-blue-600 bg-blue-600 text-white'
                      : 'border-slate-200 bg-slate-100 text-slate-600 hover:bg-slate-200/70'
                  }`}
                >
                  {city}
                </button>
              ))}
            </div>
          )}

          {activeFilterPills.length > 0 && (
            <div className="mt-2.5 flex flex-wrap gap-1.5">
              {activeFilterPills.map((pill) => (
                <button
                  key={pill.key}
                  type="button"
                  onClick={pill.clear}
                  className="inline-flex cursor-pointer items-center gap-1 rounded-full bg-blue-50 px-2.5 py-1 text-xs font-medium text-blue-700 transition hover:bg-blue-100"
                >
                  <span>{pill.label}</span>
                  <span aria-hidden="true">×</span>
                </button>
              ))}
            </div>
          )}

          <div className="mt-2.5 flex items-center justify-between gap-3 border-t border-slate-200 pt-2.5 text-xs text-slate-600 sm:text-sm">
            <span>
              {loading
                ? 'Loading roles...'
                : filteredJobs.length === 0
                  ? 'Showing 0 matching roles'
                  : `Showing ${startIndex + 1}–${startIndex + paginatedJobs.length} of ${filteredJobs.length} matching roles`}
            </span>
            {hasFilters && (
              <button
                type="button"
                onClick={clearFilters}
                className="cursor-pointer px-1.5 py-1 font-semibold text-blue-600 hover:text-blue-700"
              >
                Clear all
              </button>
            )}
          </div>
        </section>

        <main aria-live="polite" className="flex flex-col gap-3">
          {error && (
            <div
              role="alert"
              className="rounded-2xl border border-red-200 bg-red-50 px-4 py-6 text-center text-sm text-red-700"
            >
              <p>{error}</p>
            </div>
          )}

          {!loading && !error && filteredJobs.length === 0 && (
            <div className="rounded-2xl border border-slate-200 bg-white px-4 py-8 text-center text-sm text-slate-600 shadow-xs">
              <p className="mb-3">No jobs match your current filters.</p>
              <button
                type="button"
                onClick={clearFilters}
                className="min-h-11 cursor-pointer rounded-xl bg-blue-600 px-4 text-sm font-semibold text-white transition hover:bg-blue-700"
              >
                Reset filters
              </button>
            </div>
          )}

          {!loading &&
            !error &&
            paginatedJobs.map((job) => (
              <article
                key={job.id}
                className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:flex-row sm:items-center sm:justify-between sm:gap-4"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-start justify-between gap-2.5">
                    <h2 className="text-base font-semibold leading-snug text-slate-900">
                      {job.title}
                    </h2>
                    <span className="shrink-0 pt-0.5 text-xs text-slate-500">
                      {formatDate(job.posted_on)}
                    </span>
                  </div>
                  <p className="mt-1 mb-2.5 text-sm font-medium text-slate-600">{job.company}</p>
                  <div className="flex flex-wrap gap-2">
                    <span className="inline-flex items-center rounded-full bg-blue-50 px-2.5 py-1 text-xs font-semibold text-blue-600">
                      {job.city}
                    </span>
                    <span className="inline-flex items-center rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700">
                      {job.experience}
                    </span>
                  </div>
                </div>

                <a
                  href={job.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-11 shrink-0 items-center justify-center rounded-xl bg-blue-600 px-4 text-sm font-semibold text-white transition hover:bg-blue-700"
                >
                  Apply ↗
                </a>
              </article>
            ))}

          {!loading && !error && totalPages > 1 && (
            <nav
              aria-label="Job feed pagination"
              className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-slate-200 bg-white p-3 shadow-xs"
            >
              <button
                type="button"
                onClick={() => goToPage(safePage - 1)}
                disabled={safePage === 1}
                className="min-h-11 cursor-pointer rounded-xl border border-slate-200 px-3.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-45"
              >
                ← Prev
              </button>

              <div className="flex items-center gap-1">
                {pageNumbers.map((item, idx) =>
                  item === '...' ? (
                    <span key={`ellipsis-${idx}`} className="px-2 text-sm text-slate-400">
                      …
                    </span>
                  ) : (
                    <button
                      key={item}
                      type="button"
                      onClick={() => goToPage(item)}
                      aria-current={item === safePage ? 'page' : undefined}
                      className={`min-h-10 min-w-10 cursor-pointer rounded-xl px-2.5 text-sm font-semibold transition ${
                        item === safePage
                          ? 'bg-blue-600 text-white'
                          : 'text-slate-700 hover:bg-slate-100'
                      }`}
                    >
                      {item}
                    </button>
                  ),
                )}
              </div>

              <button
                type="button"
                onClick={() => goToPage(safePage + 1)}
                disabled={safePage === totalPages}
                className="min-h-11 cursor-pointer rounded-xl border border-slate-200 px-3.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-45"
              >
                Next →
              </button>
            </nav>
          )}
        </main>
      </div>
    </div>
  )
}
