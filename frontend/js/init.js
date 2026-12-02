
window.addEventListener(
  "hashchange",
  renderRouter,
)

initializeHeaderNav()

applyAccessibilitySettings(
  getAccessibilitySettings(),
)

renderRouter()