import type { CadModelUrl } from "./converter-types"

export function getModelUrlWithFormatHint({
  format,
  url,
}: CadModelUrl): string {
  const normalizedFormat = format.toLowerCase()
  const pathWithoutQuery = url.split(/[?#]/u)[0] ?? ""
  if (pathWithoutQuery.toLowerCase().endsWith(`.${normalizedFormat}`)) {
    return url
  }
  const hashIndex = url.indexOf("#")
  if (hashIndex === -1) {
    return `${url}#ext=${format}`
  }
  const fragment = url.slice(hashIndex + 1)
  if (!fragment) {
    return `${url}ext=${format}`
  }
  const hasExtParam = fragment
    .split("&")
    .some((part) => part.toLowerCase().startsWith("ext="))
  if (hasExtParam) return url
  return `${url}&ext=${format}`
}
