export const formatTextAttr = (
  value: string | null | undefined,
  referenceParts?: readonly string[],
): string => {
  if (!referenceParts || referenceParts.length < 2) {
    const text = value ?? ""
    return /["&<>\\\r\n]/.test(text)
      ? `text={${JSON.stringify(text)}}`
      : `text="${text}"`
  }
  if (referenceParts.length === 2 && referenceParts.every((part) => !part)) {
    return "text={props.name}"
  }
  const expression = referenceParts
    .map((part) => JSON.stringify(part))
    .join(" + props.name + ")
  return `text={${expression}}`
}
