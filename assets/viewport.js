const viewport = window.visualViewport
function fitReader() {
  if (!viewport || viewport.scale !== 1) return
  const style = document.documentElement.style
  style.setProperty(
    '--keyboard-gap',
    Math.max(0, window.innerHeight - viewport.height - viewport.offsetTop) +
      'px',
  )
}
if (viewport) {
  viewport.addEventListener('resize', fitReader)
  viewport.addEventListener('scroll', fitReader)
  fitReader()
}
