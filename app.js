const licenseInput = document.getElementById('license')
const userIdInput = document.getElementById('userId')
const redirectUrlInput = document.getElementById('redirectUrl')
const pointsInput = document.getElementById('points')
const initBtn = document.getElementById('initBtn')
const startBtn = document.getElementById('startBtn')
const stopBtn = document.getElementById('stopBtn')
const calibBtn = document.getElementById('calibBtn')
const statusEl = document.getElementById('status')
const canvas = document.getElementById('output')
const ctx = canvas.getContext('2d')

function setStatus(t, ok = true) {
  statusEl.style.color = ok ? '#0a0' : '#c00'
  statusEl.textContent = t
}

function resize() {
  canvas.width = window.innerWidth - 32
  const controlsH = document.querySelector('.controls').offsetHeight + 48
  canvas.height = Math.max(200, window.innerHeight - controlsH)
}
window.addEventListener('resize', resize)
resize()

;(async () => {
  try {
    const r = await fetch('/config.json', { cache: 'no-store' })
    if (r.ok) {
      const j = await r.json()
      if (j && typeof j.licenseKey === 'string' && j.licenseKey) {
        licenseInput.value = j.licenseKey
      }
    }
  } catch {}
})()

redirectUrlInput.value = window.location.origin + '/'
let EasySeeSoRef = null
let seeso = null
let sdkLoaded = false

async function loadSDK() {
  try {
    const mod = await import('/seeso-minjs/easy-seeso.js')
    EasySeeSoRef = mod.default
    sdkLoaded = true
    return true
  } catch (e) {
    setStatus('未找到SDK文件，请将 seeso-minjs 放入 public 目录', false)
    return false
  }
}

function parseCalibrationData() {
  const href = window.location.href
  const qIndex = href.indexOf('?')
  if (qIndex < 0) return undefined
  const qs = decodeURI(href.slice(qIndex + 1))
  const key = 'calibrationData='
  const i = qs.indexOf(key)
  if (i < 0) return undefined
  return qs.slice(i + key.length)
}

function drawPoint(x, y) {
  ctx.clearRect(0, 0, canvas.width, canvas.height)
  ctx.fillStyle = '#ff0000'
  ctx.beginPath()
  ctx.arc(x, y, 10, 0, Math.PI * 2, true)
  ctx.fill()
}

function bindGaze() {
  const handler = g => {
    if (!g) return
    if (typeof g.x === 'number' && typeof g.y === 'number') {
      drawPoint(g.x, g.y)
    }
  }
  if (typeof seeso?.setGazeCallback === 'function') {
    seeso.setGazeCallback(handler)
  } else if (typeof seeso?.setGazeListener === 'function') {
    seeso.setGazeListener(handler)
  } else {
    seeso.onGaze = handler
  }
}

async function ensureInit() {
  if (!sdkLoaded) {
    const ok = await loadSDK()
    if (!ok) return false
  }
  const key = licenseInput.value.trim()
  const uid = userIdInput.value.trim() || 'user-001'
  if (!key) {
    setStatus('请填写 License Key', false)
    return false
  }
  if (!seeso) {
    seeso = new EasySeeSoRef()
  }
  return new Promise(resolve => {
    const afterInitialized = () => {
      bindGaze()
      const c = parseCalibrationData()
      if (c && typeof seeso?.setCalibrationData === 'function') {
        seeso.setCalibrationData(c)
      }
      setStatus('SDK 初始化成功')
      resolve(true)
    }
    const afterFailed = () => {
      setStatus('SDK 初始化失败', false)
      resolve(false)
    }
    seeso.init(key, afterInitialized, afterFailed, uid)
  })
}

initBtn.addEventListener('click', async () => {
  await ensureInit()
})

startBtn.addEventListener('click', async () => {
  const ok = await ensureInit()
  if (!ok) return
  if (typeof seeso?.startTracking === 'function') {
    seeso.startTracking()
  }
  setStatus('开始跟踪')
})

stopBtn.addEventListener('click', () => {
  if (typeof seeso?.stopTracking === 'function') {
    seeso.stopTracking()
  }
  setStatus('已停止')
})

calibBtn.addEventListener('click', async () => {
  const ok = await ensureInit()
  if (!ok) return
  const key = licenseInput.value.trim()
  const uid = userIdInput.value.trim() || 'user-001'
  const redirectUrl = redirectUrlInput.value.trim() || (window.location.origin + '/')
  const points = Math.max(3, Math.min(9, parseInt(pointsInput.value, 10) || 5))
  if (typeof EasySeeSoRef?.openCalibrationPage === 'function') {
    EasySeeSoRef.openCalibrationPage(key, uid, redirectUrl, points)
  } else {
    setStatus('未找到 openCalibrationPage，检查 SDK 版本', false)
  }
})
