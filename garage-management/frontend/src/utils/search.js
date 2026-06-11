const DIACRITICS_REGEX = /[\u0300-\u036f]/g

export const normalizeForSearch = (value) => {
  if (value === null || value === undefined) return ''
  return String(value)
    .normalize('NFD')
    .replace(DIACRITICS_REGEX, '')
    .toLowerCase()
    .trim()
}

export const matchesSearch = (keyword, ...fields) => {
  const normalizedKeyword = normalizeForSearch(keyword)
  if (!normalizedKeyword) return true

  const haystack = normalizeForSearch(
    fields
      .flatMap((field) => Array.isArray(field) ? field : [field])
      .filter((field) => field !== null && field !== undefined)
      .join(' ')
  )

  return haystack.includes(normalizedKeyword)
}
