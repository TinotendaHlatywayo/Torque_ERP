export function nearSlide(index: number, active: number, length: number): boolean {
  if (length <= 1) {
    return true
  }
  const current = ((active % length) + length) % length
  return index === current || index === (current + 1) % length || index === (current - 1 + length) % length
}
