
import EasySeeSoProxy from '/seeso-minjs/easy-seeso.js'

// --- State & Config ---
const state = {
  mode: 'password', // 'password' | 'gaze'
  sdkInitialized: false,
  isTracking: false,
  licenseKey: '',
  userId: 'user-login-demo',
  calibrationData: null,
  
  // Gaze Unlock Pattern
  gridSize: 3, // 3x3
  dots: [], // {x, y, r, id, active}
  currentPath: [], // [id, id, ...]
  correctPath: [0, 4, 8], // Example: Top-Left -> Center -> Bottom-Right
  
  // Gaze
  gazeX: 0,
  gazeY: 0,
  gazeActive: false,
  dwellTime: 0,
  lastLookedAt: -1,
  dwellThreshold: 10 // ~150-300ms depending on FPS
}

// --- DOM Elements ---
const els = {
  tabs: document.querySelectorAll('.tab-btn'),
  contents: document.querySelectorAll('.tab-content'),
  gazeStatus: document.getElementById('gazeStatus'),
  canvas: document.getElementById('gazeCanvas'),
  overlay: document.getElementById('gazeOverlay'),
  retryBtn: document.getElementById('retryGazeBtn'),
  passwordForm: document.getElementById('passwordForm')
}

const ctx = els.canvas.getContext('2d')
let seeso = new EasySeeSoProxy()

// --- Initialization ---
async function init() {
  resizeCanvas()
  window.addEventListener('resize', resizeCanvas)
  setupTabs()
  setupForm()
  
  // Load Config
  // Priority: URL Param > Config File > LocalStorage
  const urlParams = new URLSearchParams(window.location.search)
  const urlKey = urlParams.get('license') || urlParams.get('key')
  
  if (urlKey) {
    state.licenseKey = urlKey
    // Optional: Save to localStorage for convenience
    localStorage.setItem('seeso-license', urlKey)
  } else {
    try {
      const r = await fetch('/config.json')
      if (r.ok) {
        const j = await r.json()
        if (j.licenseKey && j.licenseKey !== "YOUR_LICENSE_KEY") {
          state.licenseKey = j.licenseKey
        }
      }
    } catch (e) {
      console.warn('Config load failed', e)
    }
    
    if (!state.licenseKey) {
      const lsKey = localStorage.getItem('seeso-license')
      if (lsKey) state.licenseKey = lsKey
    }
  }

  // Pre-calculate dots positions
  calculateDots()
  
  // Start render loop
  requestAnimationFrame(render)
}

function setupTabs() {
  els.tabs.forEach(btn => {
    btn.addEventListener('click', () => {
      const tab = btn.dataset.tab
      switchTab(tab)
    })
  })
}

function setupForm() {
  els.passwordForm.addEventListener('submit', (e) => {
    e.preventDefault()
    alert('账号密码登录成功！(演示)')
  })
  
  els.retryBtn.addEventListener('click', () => {
    startGazeTracking()
  })
}

function switchTab(tabName) {
  state.mode = tabName
  
  // Update UI
  els.tabs.forEach(b => b.classList.toggle('active', b.dataset.tab === tabName))
  els.contents.forEach(c => c.classList.toggle('active', c.id === `${tabName}-tab`))
  
  if (tabName === 'gaze') {
    // Delay slightly to allow layout to settle
    setTimeout(() => {
      resizeCanvas()
      calculateDots()
      startGazeTracking()
    }, 100)
  } else {
    stopGazeTracking()
  }
}

// --- Gaze Logic ---

async function startGazeTracking() {
  if (!state.licenseKey) {
    els.gazeStatus.textContent = '错误: 未找到 License Key。'
    els.gazeStatus.style.color = '#ef4444'
    els.overlay.innerHTML = `
      <p style="color: #ef4444; max-width: 200px;">
        未配置 License Key。<br>
        请在 config.json 中配置，<br>
        或者在网址后添加 ?license=YOUR_KEY
      </p>
    `
    els.overlay.classList.remove('hidden')
    return
  }

  if (state.isTracking) return

  els.gazeStatus.textContent = '正在初始化...'
  els.overlay.classList.remove('hidden')
  els.retryBtn.style.display = 'none'

  try {
    await new Promise((resolve, reject) => {
      seeso.init(
        state.licenseKey,
        () => { // onInitSuccess
          resolve()
        },
        () => { // onInitFail
          reject(new Error('SDK Init Failed'))
        },
        state.userId
      )
    })
    
    // Setup Callback
    seeso.setGazeCallback((gaze) => {
      if (gaze && typeof gaze.x === 'number' && typeof gaze.y === 'number') {
        onGaze(gaze.x, gaze.y)
      }
    })
    
    // Start Tracking
    seeso.startTracking()
    state.isTracking = true
    state.sdkInitialized = true
    
    els.gazeStatus.textContent = '请注视屏幕解锁'
    els.gazeStatus.style.color = '#10b981'
    els.overlay.classList.add('hidden')
    
  } catch (e) {
    console.error(e)
    els.gazeStatus.textContent = '初始化失败，请检查相机权限'
    els.gazeStatus.style.color = '#ef4444'
    els.retryBtn.style.display = 'block'
  }
}

function stopGazeTracking() {
  if (state.isTracking) {
    seeso.stopTracking()
    state.isTracking = false
  }
  resetPattern()
}

function onGaze(screenX, screenY) {
  // Convert screen coordinates to canvas coordinates
  const rect = els.canvas.getBoundingClientRect()
  const x = screenX - rect.left
  const y = screenY - rect.top
  
  state.gazeX = x
  state.gazeY = y
  state.gazeActive = true
  
  // Hit Test
  checkHit(x, y)
}

function calculateDots() {
  const w = els.canvas.width
  const h = els.canvas.height
  const padding = 40
  const availableW = w - padding * 2
  const availableH = h - padding * 2
  
  state.dots = []
  
  for (let i = 0; i < 9; i++) {
    const row = Math.floor(i / 3)
    const col = i % 3
    
    // Grid positions
    const x = padding + (col * (availableW / 2))
    const y = padding + (row * (availableH / 2))
    
    state.dots.push({
      id: i,
      x,
      y,
      r: 20, // Radius
      active: false
    })
  }
}

function resizeCanvas() {
  const container = document.querySelector('.canvas-container')
  if (container) {
    const rect = container.getBoundingClientRect()
    // Handle High DPI
    const dpr = window.devicePixelRatio || 1
    els.canvas.width = rect.width
    els.canvas.height = rect.height
    // Re-calc dots on resize
    calculateDots()
  }
}

function checkHit(x, y) {
  // Simple distance check
  // Add a bit of "magnetism" or larger hit area than visual radius
  const hitRadius = 50 
  let found = false
  
  for (const dot of state.dots) {
    const dx = x - dot.x
    const dy = y - dot.y
    const dist = Math.sqrt(dx*dx + dy*dy)
    
    if (dist < hitRadius) {
      found = true
      
      if (state.lastLookedAt === dot.id) {
        state.dwellTime++
      } else {
        state.lastLookedAt = dot.id
        state.dwellTime = 1
      }
      
      // Dwell Threshold Check
      if (state.dwellTime >= state.dwellThreshold) {
        addDotToPath(dot.id)
      }
      break
    }
  }
  
  if (!found) {
    state.lastLookedAt = -1
    state.dwellTime = 0
  }
}

function addDotToPath(id) {
  const lastId = state.currentPath[state.currentPath.length - 1]
  
  // Prevent duplicate consecutive entries
  if (lastId !== id) {
    // If we want to prevent re-selecting ANY already selected dot (classic pattern unlock style):
    if (state.currentPath.includes(id)) return
    
    state.currentPath.push(id)
    state.dots[id].active = true
    
    validatePath()
  }
}

function resetPattern() {
  state.currentPath = []
  state.dots.forEach(d => d.active = false)
  state.lastLookedAt = -1
  state.dwellTime = 0
}

function validatePath() {
  // Check if current path matches prefix of correct path
  const currentLen = state.currentPath.length
  const isMatchSoFar = state.currentPath.every((val, idx) => val === state.correctPath[idx])
  
  if (!isMatchSoFar) {
    // Wrong path immediately
    flashError()
    return
  }
  
  if (currentLen === state.correctPath.length) {
    // Full match!
    unlockSuccess()
  }
}

function flashError() {
  els.canvas.style.borderColor = '#ef4444'
  els.gazeStatus.textContent = '解锁失败，请重试'
  els.gazeStatus.style.color = '#ef4444'
  
  setTimeout(() => {
    resetPattern()
    els.canvas.style.borderColor = 'rgba(255, 255, 255, 0.1)'
    els.gazeStatus.textContent = '请注视屏幕解锁'
    els.gazeStatus.style.color = '#10b981'
  }, 1000)
}

function unlockSuccess() {
  els.gazeStatus.textContent = '解锁成功！'
  els.gazeStatus.style.color = '#10b981'
  els.canvas.style.borderColor = '#10b981'
  stopGazeTracking()
  
  setTimeout(() => {
    alert('解锁成功！欢迎回来。')
    resetPattern()
    els.canvas.style.borderColor = 'rgba(255, 255, 255, 0.1)'
  }, 500)
}


// --- Rendering ---
function render() {
  ctx.clearRect(0, 0, els.canvas.width, els.canvas.height)
  
  if (state.mode === 'gaze') {
    // 1. Draw Connecting Lines
    if (state.currentPath.length > 1) {
      ctx.beginPath()
      ctx.strokeStyle = '#6c5ce7' // Primary color
      ctx.lineWidth = 4
      ctx.lineCap = 'round'
      ctx.lineJoin = 'round'
      
      const startDot = state.dots[state.currentPath[0]]
      ctx.moveTo(startDot.x, startDot.y)
      
      for (let i = 1; i < state.currentPath.length; i++) {
        const dot = state.dots[state.currentPath[i]]
        ctx.lineTo(dot.x, dot.y)
      }
      
      // Draw line to current gaze if active
      // (Optional: can make it look like dragging)
      
      ctx.stroke()
    }
    
    // 2. Draw Dots
    for (const dot of state.dots) {
      ctx.beginPath()
      ctx.arc(dot.x, dot.y, dot.r, 0, Math.PI * 2)
      
      if (dot.active) {
        ctx.fillStyle = '#6c5ce7'
        ctx.shadowBlur = 15
        ctx.shadowColor = '#6c5ce7'
      } else {
        ctx.fillStyle = 'rgba(255, 255, 255, 0.1)'
        ctx.shadowBlur = 0
      }
      
      ctx.fill()
      
      // Inner dot
      ctx.beginPath()
      ctx.arc(dot.x, dot.y, 6, 0, Math.PI * 2)
      ctx.fillStyle = dot.active ? '#fff' : 'rgba(255, 255, 255, 0.3)'
      ctx.fill()
      
      // Dwell Feedback
      if (state.lastLookedAt === dot.id && state.dwellTime > 0 && !dot.active) {
        const progress = Math.min(state.dwellTime / state.dwellThreshold, 1)
        ctx.beginPath()
        ctx.arc(dot.x, dot.y, dot.r + 8, -Math.PI/2, -Math.PI/2 + (Math.PI * 2 * progress))
        ctx.lineWidth = 3
        ctx.strokeStyle = 'rgba(108, 92, 231, 0.8)'
        ctx.stroke()
      }
      
      // Reset shadow
      ctx.shadowBlur = 0
    }
    
    // 3. Draw Gaze Cursor (Debugging/Feedback)
    if (state.gazeActive) {
      ctx.beginPath()
      ctx.arc(state.gazeX, state.gazeY, 10, 0, Math.PI * 2)
      ctx.fillStyle = 'rgba(255, 99, 71, 0.6)' // Semi-transparent red
      ctx.fill()
      
      // Reset active flag (it will be set again if onGaze fires)
      // Actually we don't reset it here to avoid flickering if gaze rate is low
      // But we might want to fade it out if no updates
    }
  }
  
  requestAnimationFrame(render)
}

// Start
init()
