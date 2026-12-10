const CITY_ALIASES = {
  bangalore: 'Bengaluru',
  gurgaon: 'Gurugram',
  delhi: 'New Delhi',
  'navi mumbai': 'Mumbai',
}

function toTitleCase(text) {
  return text.replace(/\w\S*/g, (word) => word[0].toUpperCase() + word.slice(1).toLowerCase())
}

export function normalizeCity(city) {
  const c = (city || '').trim()
  return CITY_ALIASES[c.toLowerCase()] || toTitleCase(c)
}

export function minYears(experience) {
  const e = (experience || '').toLowerCase()
  if (e.includes('fresher') || e.includes('intern')) {
    return 0
  }
  const nums = e.match(/\d+/g)
  if (!nums || nums.length === 0) {
    return null
  }
  return Math.min(...nums.map(Number))
}

export function isFresher(job) {
  const years = minYears(job.experience)
  return years !== null && years <= 1
}

export function dedupe(jobs) {
  const seen = new Set()
  const out = []
  for (const job of jobs) {
    const key = [
      (job.company || '').trim().toLowerCase(),
      (job.title || '').trim().toLowerCase(),
      (job.city || '').trim().toLowerCase(),
    ].join('|')
    if (!seen.has(key)) {
      seen.add(key)
      out.push(job)
    }
  }
  return out
}

export function cleanFeed(jobs) {
  return dedupe(jobs)
    .map((job) => ({ ...job, city: normalizeCity(job.city) }))
    .sort((a, b) => (b.posted_on || '').localeCompare(a.posted_on || ''))
}

export function fresherFeed(jobs) {
  return cleanFeed(jobs).filter(isFresher)
}

function matchesExperience(job, experienceFilter) {
  const exp = (job.experience || '').toLowerCase()
  switch (experienceFilter) {
    case 'all':
      return true
    case 'fresher_only':
      return isFresher(job)
    case 'fresher_0':
      return exp.includes('fresher')
    case 'internship':
      return exp.includes('intern')
    case '0_1':
      return exp.includes('0 to 1') || exp.includes('0-1')
    case '0_2':
      return exp.includes('0-2')
    case '1_3':
      return exp.includes('1-3')
    case '2_plus':
      return !isFresher(job)
    default:
      return isFresher(job)
  }
}

export function getLatestPostedDate(jobs) {
  let latest = ''
  for (const job of jobs) {
    if ((job.posted_on || '') > latest) {
      latest = job.posted_on
    }
  }
  return latest
}

export function filterJobs(
  jobs,
  {
    city = '',
    query = '',
    experience = 'fresher_only',
    postedDays = '',
    sortOrder = 'newest',
    latestDate = '',
  } = {},
) {
  const targetCity = city.trim() ? normalizeCity(city).toLowerCase() : ''
  const q = query.trim().toLowerCase()
  const days = postedDays ? Number(postedDays) : 0
  const referenceDate = latestDate ? new Date(`${latestDate}T00:00:00`) : null

  const filtered = jobs.filter((job) => {
    if (!matchesExperience(job, experience)) {
      return false
    }

    if (targetCity && job.city.toLowerCase() !== targetCity) {
      return false
    }

    if (days > 0 && referenceDate && job.posted_on) {
      const postedDate = new Date(`${job.posted_on}T00:00:00`)
      if (!Number.isNaN(postedDate.getTime())) {
        const diffDays = (referenceDate - postedDate) / (1000 * 60 * 60 * 24)
        if (diffDays > days) {
          return false
        }
      }
    }

    if (q) {
      const titleMatch = (job.title || '').toLowerCase().includes(q)
      const companyMatch = (job.company || '').toLowerCase().includes(q)
      return titleMatch || companyMatch
    }

    return true
  })

  return [...filtered].sort((a, b) =>
    sortOrder === 'oldest'
      ? (a.posted_on || '').localeCompare(b.posted_on || '')
      : (b.posted_on || '').localeCompare(a.posted_on || ''),
  )
}
