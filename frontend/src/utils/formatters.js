/**
 * Format a SOH value (0–1) as a percentage string.
 * @param {number} soh
 * @returns {string}
 */
export function formatSOH(soh) {
  return `${(soh * 100).toFixed(1)}%`
}

/**
 * Format RUL as "N cycles".
 * @param {number} rul
 * @returns {string}
 */
export function formatRUL(rul) {
  const rounded = Math.round(rul)
  return `${rounded} cycle${rounded !== 1 ? 's' : ''}`
}

/**
 * Format a small float to a reasonable precision.
 * @param {number} value
 * @param {number} decimals
 * @returns {string}
 */
export function formatMetric(value, decimals = 4) {
  if (value === null || value === undefined) return '—'
  return Number(value).toFixed(decimals)
}

/**
 * Format file size in human-readable form.
 * @param {number} bytes
 * @returns {string}
 */
export function formatFileSize(bytes) {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

/**
 * Return the CSS classes for a given health status.
 * @param {string} status - "Healthy" | "Watch" | "Near-EOL"
 * @returns {{ bg: string, text: string, dot: string }}
 */
export function statusColors(status) {
  switch (status) {
    case 'Healthy':
      return {
        bg: 'bg-[var(--color-status-healthy-bg)]',
        text: 'text-[var(--color-status-healthy)]',
        dot: 'bg-[var(--color-status-healthy)]',
        border: 'border-[var(--color-status-healthy)]',
      }
    case 'Watch':
      return {
        bg: 'bg-[var(--color-status-watch-bg)]',
        text: 'text-[var(--color-status-watch)]',
        dot: 'bg-[var(--color-status-watch)]',
        border: 'border-[var(--color-status-watch)]',
      }
    case 'Near-EOL':
      return {
        bg: 'bg-[var(--color-status-critical-bg)]',
        text: 'text-[var(--color-status-critical)]',
        dot: 'bg-[var(--color-status-critical)]',
        border: 'border-[var(--color-status-critical)]',
      }
    default:
      return {
        bg: 'bg-[var(--color-status-info-bg)]',
        text: 'text-[var(--color-status-info)]',
        dot: 'bg-[var(--color-status-info)]',
        border: 'border-[var(--color-status-info)]',
      }
  }
}
