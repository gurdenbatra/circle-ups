export const CURRENCY_PATTERNS: RegExp[] = [
  /[₹]\s*[\d,]+(?:\.\d+)?(?:\s*(?:million|mn|crore|lakh|lakhs|bn|billion|thousand|k))?/gi,
  /\bINR\s*[\d,]+(?:\.\d+)?(?:\s*(?:million|mn|crore|lakh|bn|billion))?/gi,
  /\bRs\.?\s*[\d,]+(?:\.\d+)?(?:\s*(?:million|mn|crore|lakh|bn))?/gi,
]
export const PERCENTAGE_PATTERN = /[\d,]+(?:\.\d+)?\s*%/g
export const RATIO_PATTERN = /\b[\d,]+(?:\.\d+)?\s*x\b/gi
export const BARE_NUMBER_PATTERN = /\b\d{1,3}(?:,\d{3})+(?:\.\d+)?\b/g
export const YEAR_PATTERN = /^(19|20)\d{2}$/
export const EXCLUDE_KEYWORDS_PATTERN = /\b(exhibit|table|schedule|note|page)\b/i
export const DATE_PATTERN = /\b\d{1,2}[\/\-]\d{1,2}[\/\-]\d{2,4}\b/g
