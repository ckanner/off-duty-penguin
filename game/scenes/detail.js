// No in-game navigation. Handle a direct host mount and preserve native gestures.
export function detailArea(width, height, snapshot) {
  const safeArea = snapshot?.safeArea || {
    left: .12*width, right: .88*width, top: .15*height, bottom: .90*height
  }
  const edge = { left: width-44, right: width, top: 0, bottom: height }
  return { safeArea, avoidAreas: [...(snapshot?.avoidAreas || []), edge] }
}
