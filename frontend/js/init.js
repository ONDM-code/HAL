
window.addEventListener(
  "hashchange",
  renderRouter,
)

applyAccessibilitySettings(
  getAccessibilitySettings(),
)

renderRouter()