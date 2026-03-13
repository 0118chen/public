const w = typeof window !== 'undefined' ? window : undefined
let loaded = false
let loading = null
function loadFromCDN() {
  if (loaded) return Promise.resolve()
  if (loading) return loading
  loading = new Promise((resolve, reject) => {
    if (!w) {
      reject(new Error('no window'))
      return
    }
    if (w.EasySeeSo) {
      loaded = true
      resolve()
      return
    }
    const s = document.createElement('script')
    s.src = 'https://cdn.seeso.io/seeso.js'
    s.async = true
    s.onload = () => {
      loaded = true
      resolve()
    }
    s.onerror = () => reject(new Error('seeso cdn load error'))
    document.head.appendChild(s)
  })
  return loading
}
function getGlobal() {
  return w && w.EasySeeSo ? w.EasySeeSo : undefined
}
async function getInstance(store) {
  if (!loaded) {
    await loadFromCDN()
  }
  if (!store.i) {
    const G = getGlobal()
    if (!G) throw new Error('seeso sdk not available')
    store.i = new G()
  }
  return store.i
}
class EasySeeSoProxy {
  constructor() {
    this._ = { i: null }
  }
  async init(...args) {
    const i = await getInstance(this._)
    return i.init(...args)
  }
  async startTracking(...args) {
    const i = await getInstance(this._)
    if (typeof i.startTracking === 'function') return i.startTracking(...args)
  }
  async stopTracking(...args) {
    const i = await getInstance(this._)
    if (typeof i.stopTracking === 'function') return i.stopTracking(...args)
  }
  async setCalibrationData(...args) {
    const i = await getInstance(this._)
    if (typeof i.setCalibrationData === 'function') return i.setCalibrationData(...args)
  }
  async setGazeCallback(...args) {
    const i = await getInstance(this._)
    if (typeof i.setGazeCallback === 'function') return i.setGazeCallback(...args)
  }
  async setGazeListener(...args) {
    const i = await getInstance(this._)
    if (typeof i.setGazeListener === 'function') return i.setGazeListener(...args)
  }
}
EasySeeSoProxy.openCalibrationPage = function (...args) {
  const run = () => {
    const G = getGlobal()
    if (G && typeof G.openCalibrationPage === 'function') {
      G.openCalibrationPage(...args)
    }
  }
  if (!loaded) {
    loadFromCDN().then(run)
    return
  }
  run()
}
export default EasySeeSoProxy
