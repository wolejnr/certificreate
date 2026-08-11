/** Whitespace-only counts as blank: a form field holding " " should be treated
 *  as unfilled, not as a value. */
export function isBlank(value: string): boolean {
  return value.trim().length === 0;
}
