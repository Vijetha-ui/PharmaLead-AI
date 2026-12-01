import type { Activity, ManagedLead } from './lead-management-data'
import type { Priority } from './mock-data'

export interface DuplicateCandidate {
  id?: string
  name: string
  organization: string
  email?: string
  phone?: string
}

export type DuplicateMatchKind = 'email' | 'phone' | 'name-org-exact' | 'name-org-fuzzy'

export interface DuplicateMatch {
  lead: ManagedLead
  reasons: string[]
  matchKinds: DuplicateMatchKind[]
  similarity: number
}

const HONORIFIC_TITLES = new Set([
  'dr',
  'doctor',
  'mr',
  'mrs',
  'ms',
  'miss',
  'mx',
  'prof',
  'professor',
  'rev',
  'sir',
  'madam',
])

const CREDENTIAL_SUFFIXES = new Set([
  'pharmd',
  'md',
  'phd',
  'rn',
  'mba',
  'do',
  'mbbs',
  'facp',
  'mph',
  'facc',
])

const ORG_ABBREVIATIONS: Array<[RegExp, string]> = [
  [/\bhosp\.?\b/g, 'hospital'],
  [/\bst\.?\b/g, 'saint'],
  [/\bctr\.?\b/g, 'center'],
  [/\bmed\.?\b/g, 'medical'],
  [/\buniv\.?\b/g, 'university'],
  [/\bdept\.?\b/g, 'department'],
  [/\binst\.?\b/g, 'institute'],
  [/\bmgmt\.?\b/g, 'management'],
  [/&/g, ' and '],
]

const GENERIC_ORG_WORDS = new Set([
  'hospital',
  'health',
  'healthcare',
  'system',
  'systems',
  'medical',
  'center',
  'clinic',
  'group',
  'institute',
  'network',
  'partners',
  'care',
  'regional',
  'community',
  'university',
  'integrated',
  'delivery',
  'specialty',
  'pharmacy',
  'rx',
  'and',
  'of',
  'the',
  'inc',
  'llc',
  'corp',
])

/**
 * Normalizes a contact name by lowercasing, removing punctuation,
 * stripping honorific titles (Dr., Mr., Ms., Prof., etc.) and credentials
 * (MD, PharmD, RN, MBA, PhD, etc.), and collapsing extra spaces.
 */
export function normalizeName(name?: string | null): string {
  if (!name) return ''

  // Collapse dotted credentials like "M.D.", "Ph.D.", "Pharm.D." before tokenizing
  const collapsed = name
    .toLowerCase()
    .replace(/\bm\.d\.?\b/g, 'md')
    .replace(/\bph\.d\.?\b/g, 'phd')
    .replace(/\bpharm\.d\.?\b/g, 'pharmd')
    .replace(/\bd\.o\.?\b/g, 'do')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()

  if (!collapsed) return ''

  const tokens = collapsed
    .split(' ')
    .filter((token) => token && !HONORIFIC_TITLES.has(token) && !CREDENTIAL_SUFFIXES.has(token))

  return tokens.join(' ').trim()
}

/**
 * Normalizes an organization name by lowercasing, expanding common
 * healthcare abbreviations (St. -> Saint, Hosp. -> Hospital, etc.),
 * stripping punctuation, and collapsing whitespace.
 */
export function normalizeOrganization(organization?: string | null): string {
  if (!organization) return ''

  let value = organization.toLowerCase()
  for (const [pattern, replacement] of ORG_ABBREVIATIONS) {
    value = value.replace(pattern, replacement)
  }

  return value
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

/**
 * Normalizes an email address for case-insensitive comparison.
 */
export function normalizeEmail(email?: string | null): string {
  return (email ?? '').trim().toLowerCase()
}

/**
 * Normalizes a phone number to digits, stripping formatting and a leading
 * US country code '1' on 11-digit numbers for consistent comparison.
 */
export function normalizePhone(phone?: string | null): string {
  const digits = (phone ?? '').replace(/\D/g, '')
  if (digits.length === 11 && digits.startsWith('1')) {
    return digits.slice(1)
  }
  return digits
}

function levenshteinDistance(a: string, b: string): number {
  if (a === b) return 0
  if (!a.length) return b.length
  if (!b.length) return a.length

  const prev = Array.from({ length: b.length + 1 }, (_, i) => i)
  const curr = new Array<number>(b.length + 1)

  for (let i = 1; i <= a.length; i++) {
    curr[0] = i
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1
      curr[j] = Math.min(curr[j - 1] + 1, prev[j] + 1, prev[j - 1] + cost)
    }
    for (let j = 0; j <= b.length; j++) {
      prev[j] = curr[j]
    }
  }

  return prev[b.length]
}

export function stringSimilarity(a: string, b: string): number {
  if (!a || !b) return 0
  if (a === b) return 1
  const maxLen = Math.max(a.length, b.length)
  return 1 - levenshteinDistance(a, b) / maxLen
}

function tokenSortSimilarity(a: string, b: string): number {
  if (!a || !b) return 0
  const sa = a.split(' ').filter(Boolean).sort().join(' ')
  const sb = b.split(' ').filter(Boolean).sort().join(' ')
  return stringSimilarity(sa, sb)
}

function hasConflictingNumbers(a: string, b: string): boolean {
  const numsA = (a.match(/\d+/g) ?? []).sort().join(',')
  const numsB = (b.match(/\d+/g) ?? []).sort().join(',')
  return Boolean(numsA && numsB && numsA !== numsB)
}

function evaluateNameSimilarity(normA: string, normB: string): number {
  if (!normA || !normB) return 0
  if (normA === normB) return 1
  if (hasConflictingNumbers(normA, normB)) return 0

  const direct = stringSimilarity(normA, normB)
  const sorted = tokenSortSimilarity(normA, normB)
  if (sorted === 1) return 1

  const bestOverall = Math.max(direct, sorted)
  const tokensA = normA.split(' ').filter(Boolean)
  const tokensB = normB.split(' ').filter(Boolean)

  // Guard against matching two different doctors who share a surname
  // (e.g. "Elena Vasquez" vs "Carlos Vasquez", or "Mark Smith" vs "Mary Smith")
  if (tokensA.length >= 2 && tokensB.length >= 2) {
    const sortedA = [...tokensA].sort()
    const sortedB = [...tokensB].sort()

    // Check best alignment: positional vs sorted
    const positionalPairs =
      tokensA.length === tokensB.length
        ? tokensA.map((t, i) => stringSimilarity(t, tokensB[i]))
        : []
    const sortedPairs =
      sortedA.length === sortedB.length
        ? sortedA.map((t, i) => stringSimilarity(t, sortedB[i]))
        : []

    const pairs =
      positionalPairs.length &&
      Math.min(...positionalPairs) >= (sortedPairs.length ? Math.min(...sortedPairs) : 0)
        ? positionalPairs
        : sortedPairs

    if (pairs.length >= 2) {
      const firstSim = pairs[0]
      const minPair = Math.min(...pairs)
      const minLen = Math.min(tokensA[0].length, tokensB[0].length)
      const firstThreshold = minLen <= 4 ? 0.78 : 0.7

      if (firstSim < firstThreshold || minPair < 0.7) {
        return Math.min(bestOverall, 0.75)
      }
    }
  }

  return bestOverall
}

function evaluateOrganizationSimilarity(normA: string, normB: string): number {
  if (!normA || !normB) return 0
  if (normA === normB) return 1
  if (hasConflictingNumbers(normA, normB)) return 0

  const direct = stringSimilarity(normA, normB)
  const sorted = tokenSortSimilarity(normA, normB)
  const bestOverall = Math.max(direct, sorted)

  const tokensA = normA.split(' ').filter(Boolean)
  const tokensB = normB.split(' ').filter(Boolean)
  const distinctiveA = tokensA.filter((t) => !GENERIC_ORG_WORDS.has(t))
  const distinctiveB = tokensB.filter((t) => !GENERIC_ORG_WORDS.has(t))

  // Prevent false positives when two distinct hospitals only share generic words
  // (e.g. "Boston Medical Center" vs "Chicago Medical Center")
  if (distinctiveA.length > 0 && distinctiveB.length > 0) {
    const distinctiveStrA = distinctiveA.join(' ')
    const distinctiveStrB = distinctiveB.join(' ')
    const distinctiveSim = Math.max(
      stringSimilarity(distinctiveStrA, distinctiveStrB),
      tokenSortSimilarity(distinctiveStrA, distinctiveStrB),
    )

    if (distinctiveSim < 0.75) {
      return Math.min(bestOverall, 0.6)
    }

    // If distinctive names match strongly (e.g. "Lakeshore Cardiology" vs
    // "Lakeshore Cardiology Group"), boost slightly up to 0.85 when one contains the other
    if (
      distinctiveSim >= 0.85 &&
      (normA.includes(normB) || normB.includes(normA))
    ) {
      return Math.max(bestOverall, 0.85)
    }
  }

  return bestOverall
}

/**
 * Finds potential duplicate leads among existingLeads.
 * Deliberately ignores lead score, priority, and status so leads with updated
 * scores or stages are still recognized as the same contact/account.
 */
export function findDuplicateLeads(
  candidate: DuplicateCandidate,
  existingLeads: ManagedLead[],
  excludeId?: string,
): DuplicateMatch[] {
  const candEmail = normalizeEmail(candidate.email)
  const candPhone = normalizePhone(candidate.phone)
  const candName = normalizeName(candidate.name)
  const candOrg = normalizeOrganization(candidate.organization)

  const matches: DuplicateMatch[] = []

  for (const existing of existingLeads) {
    if (excludeId && existing.id === excludeId) continue

    const reasons: string[] = []
    const matchKinds: DuplicateMatchKind[] = []
    let similarity = 0

    const existEmail = normalizeEmail(existing.email)
    if (candEmail && existEmail && candEmail === existEmail) {
      reasons.push('Matching email address')
      matchKinds.push('email')
      similarity = 1
    }

    const existPhone = normalizePhone(existing.phone)
    if (candPhone.length >= 7 && existPhone.length >= 7 && candPhone === existPhone) {
      reasons.push('Matching phone number')
      matchKinds.push('phone')
      similarity = 1
    }

    const existName = normalizeName(existing.name)
    const existOrg = normalizeOrganization(existing.organization)
    if (candName && existName && candOrg && existOrg) {
      const nameSim = evaluateNameSimilarity(candName, existName)
      const orgSim = evaluateOrganizationSimilarity(candOrg, existOrg)

      if (nameSim === 1 && orgSim === 1) {
        reasons.push('Matching normalized name & organization')
        matchKinds.push('name-org-exact')
        similarity = 1
      } else if (nameSim >= 0.82 && orgSim >= 0.75) {
        const combined = Number(((nameSim + orgSim) / 2).toFixed(2))
        reasons.push(
          `Similar name & organization (${Math.round(combined * 100)}% match)`,
        )
        matchKinds.push('name-org-fuzzy')
        similarity = Math.max(similarity, combined)
      }
    }

    if (reasons.length > 0) {
      matches.push({
        lead: existing,
        reasons,
        matchKinds,
        similarity,
      })
    }
  }

  return matches.sort((a, b) => b.similarity - a.similarity)
}

function pickMoreComplete(primaryValue: string, secondaryValue: string, placeholder?: string): {
  value: string
  alternate?: string
} {
  const p = primaryValue?.trim() ?? ''
  const s = secondaryValue?.trim() ?? ''
  const pIsPlaceholder = !p || (placeholder !== undefined && p.toLowerCase() === placeholder.toLowerCase())
  const sIsPlaceholder = !s || (placeholder !== undefined && s.toLowerCase() === placeholder.toLowerCase())

  if (pIsPlaceholder && !sIsPlaceholder) {
    return { value: s }
  }
  if (!pIsPlaceholder && sIsPlaceholder) {
    return { value: p }
  }
  if (!p && !s) {
    return { value: '' }
  }
  if (p.toLowerCase() === s.toLowerCase()) {
    // Prefer the version with richer formatting (e.g., title/punctuation or longer length)
    return { value: s.length > p.length ? s : p }
  }
  return { value: p, alternate: s }
}

/**
 * Merges a duplicate lead/submission into a primary existing lead without
 * silently discarding differing fields. Preserves the primary lead ID,
 * highest AI score (with matching priority), highest potential value,
 * most complete contact/org info, and full activity history.
 */
export function mergeLeadRecords(
  primary: ManagedLead,
  incoming: ManagedLead,
  mergeContextLabel = 'Merged duplicate lead record',
): ManagedLead {
  const notes: string[] = []

  const nameChoice = pickMoreComplete(primary.name, incoming.name)
  if (nameChoice.alternate) notes.push(`Alt name: ${nameChoice.alternate}`)

  const titleChoice = pickMoreComplete(primary.title, incoming.title, 'Contact')
  if (titleChoice.alternate) notes.push(`Alt title: ${titleChoice.alternate}`)

  const orgChoice = pickMoreComplete(primary.organization, incoming.organization)
  if (orgChoice.alternate) notes.push(`Alt organization: ${orgChoice.alternate}`)

  const emailChoice = pickMoreComplete(primary.email, incoming.email)
  if (emailChoice.alternate) notes.push(`Alt email: ${emailChoice.alternate}`)

  const phoneChoice = pickMoreComplete(primary.phone, incoming.phone)
  if (phoneChoice.alternate) notes.push(`Alt phone: ${phoneChoice.alternate}`)

  const productChoice = pickMoreComplete(primary.productInterest, incoming.productInterest)
  if (productChoice.alternate) notes.push(`Also interested in: ${productChoice.alternate}`)

  const locationChoice = pickMoreComplete(primary.location, incoming.location)
  if (locationChoice.alternate) notes.push(`Alt location: ${locationChoice.alternate}`)

  const sourceChoice = pickMoreComplete(primary.source, incoming.source)
  if (sourceChoice.alternate) notes.push(`Additional source: ${sourceChoice.alternate}`)

  const highestScore = Math.max(primary.aiScore, incoming.aiScore)
  const highestPriority: Priority =
    incoming.aiScore > primary.aiScore ? incoming.priority : primary.priority
  const highestValue = Math.max(primary.potentialValue, incoming.potentialValue)

  if (incoming.aiScore !== primary.aiScore) {
    notes.push(`Scores compared: ${primary.aiScore} vs ${incoming.aiScore} (kept ${highestScore})`)
  }
  if (incoming.status && incoming.status !== primary.status) {
    notes.push(`Duplicate status was ${incoming.status} (retained ${primary.status})`)
  }

  const mergeEntry: Activity = {
    id: `${primary.id}-merge-${Date.now()}`,
    type: 'ai',
    title: mergeContextLabel,
    detail:
      notes.length > 0
        ? `Retained primary record ${primary.id}. Preserved details: ${notes.join(' · ')}.`
        : `Consolidated matching lead details into primary record ${primary.id}.`,
    time: 'Just now',
    actor: 'PharmaLead AI',
  }

  const seenActivityKeys = new Set<string>()
  const seenActivityIds = new Set<string>()
  const mergedActivities: Activity[] = []
  for (const item of [mergeEntry, ...primary.activities, ...incoming.activities]) {
    const key = `${item.type}|${item.title}|${item.detail}`
    if (seenActivityKeys.has(key)) continue
    seenActivityKeys.add(key)

    let uniqueId = item.id
    if (seenActivityIds.has(uniqueId)) {
      let suffix = 1
      while (seenActivityIds.has(`${item.id}-merged-${suffix}`)) {
        suffix += 1
      }
      uniqueId = `${item.id}-merged-${suffix}`
    }
    seenActivityIds.add(uniqueId)
    mergedActivities.push(uniqueId === item.id ? item : { ...item, id: uniqueId })
  }

  return {
    ...primary,
    id: primary.id,
    name: nameChoice.value,
    title: titleChoice.value || 'Contact',
    organization: orgChoice.value,
    email: emailChoice.value,
    phone: phoneChoice.value,
    organizationType: primary.organizationType || incoming.organizationType,
    productInterest: productChoice.value,
    location: locationChoice.value,
    territory: primary.territory || incoming.territory,
    source: primary.source || incoming.source,
    aiScore: highestScore,
    priority: highestPriority,
    status: primary.status,
    potentialValue: highestValue,
    owner: primary.owner ?? incoming.owner ?? null,
    lastActivity: 'Just now',
    createdAt: primary.createdAt,
    activities: mergedActivities,
  }
}
