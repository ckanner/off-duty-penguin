// Local edition. The private project uses the template's helper at this path.
export function pointerToCanvasUV(e, canvas) {
  const rect = canvas.getBoundingClientRect()
  if (!(rect.width > 0 && rect.height > 0)) return null
  return { x: (e.clientX - rect.left)/rect.width, y: (e.clientY - rect.top)/rect.height }
}
