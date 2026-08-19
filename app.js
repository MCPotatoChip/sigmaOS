const WindowManager = {
  highestZIndex: 10,
  pinnedApps: ['notes', 'calc', 'paint', 'terminal'],

  apps: {
    notes: {
      title: 'Notepad',
      icon: '📝',
      width: '380px',
      height: '240px',
      render: () => `<textarea class="notepad" placeholder="Type here... Auto-saved!">${localStorage.getItem('sigma_notes') || ''}</textarea>`
    },
    terminal: {
      title: 'Terminal',
      icon: '💻',
      width: '400px',
      height: '250px',
      render: () => `<div style="background:#000; color:#0f0; height:100%; padding:8px; font-family:monospace; font-size:12px;">SigmaOS XP [Version 1.0.5]<br/>Type commands or launch apps.<br/><br/>C:\\> Ready.</div>`
    },
    calc: {
      title: 'Calculator',
      icon: '🧮',
      width: '260px',
      height: '280px',
      render: () => `
        <div class="calc-grid">
          <input type="text" class="calc-display" id="calc-screen" value="0" readonly />
          <button class="calc-btn" onclick="Calculator.clear()">C</button>
          <button class="calc-btn" onclick="Calculator.press('/')">/</button>
          <button class="calc-btn" onclick="Calculator.press('*')">*</button>
          <button class="calc-btn" onclick="Calculator.press('-')">-</button>
          <button class="calc-btn" onclick="Calculator.press('7')">7</button>
          <button class="calc-btn" onclick="Calculator.press('8')">8</button>
          <button class="calc-btn" onclick="Calculator.press('9')">9</button>
          <button class="calc-btn" onclick="Calculator.press('+')">+</button>
          <button class="calc-btn" onclick="Calculator.press('4')">4</button>
          <button class="calc-btn" onclick="Calculator.press('5')">5</button>
          <button class="calc-btn" onclick="Calculator.press('6')">6</button>
          <button class="calc-btn" onclick="Calculator.eval()" style="grid-row: span 2; height:100%;">=</button>
          <button class="calc-btn" onclick="Calculator.press('1')">1</button>
          <button class="calc-btn" onclick="Calculator.press('2')">2</button>
          <button class="calc-btn" onclick="Calculator.press('3')">3</button>
          <button class="calc-btn" onclick="Calculator.press('0')" style="grid-column: span 2;">0</button>
          <button class="calc-btn" onclick="Calculator.press('.')">.</button>
        </div>`
    },
    paint: {
      title: 'Paint',
      icon: '🎨',
      fullScreen: true,
      noMaximize: true,
      render: () => `
        <div class="paint-container">
          <div class="paint-toolbar">
            <div class="color-swatch active" style="background:#000000" onclick="Paint.setColor('#000000', this)"></div>
            <div class="color-swatch" style="background:#ff0000" onclick="Paint.setColor('#ff0000', this)"></div>
            <div class="color-swatch" style="background:#0000ff" onclick="Paint.setColor('#0000ff', this)"></div>
            <div class="color-swatch" style="background:#008000" onclick="Paint.setColor('#008000', this)"></div>
            <div class="color-swatch" style="background:#ffff00" onclick="Paint.setColor('#ffff00', this)"></div>
            <button class="paint-btn" onclick="Paint.clear()">Clear</button>
          </div>
          <div class="paint-canvas-wrapper" id="paint-wrapper">
            <canvas class="paint-canvas" id="paint-canvas"></canvas>
          </div>
        </div>`
    }
  },

  init() {
    this.renderTaskbar();
    setInterval(() => {
      document.getElementById('clock').textContent = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    }, 1000);
  },

  openWindow(appId) {
    const app = this.apps[appId];
    if (!app) return;

    let win = document.getElementById(`window-${appId}`);
    
    if (win) {
      if (win.classList.contains('hidden')) {
        win.classList.remove('hidden');
      }
      this.focusWindow(win);
      this.renderTaskbar();
      return;
    }

    win = document.createElement('div');
    win.id = `window-${appId}`;
    win.className = 'window';
    
    if (app.fullScreen) {
      win.style.top = '0px';
      win.style.left = '0px';
      win.style.width = '100vw';
      win.style.height = 'calc(100vh - 35px)';
    } else {
      win.style.width = app.width;
      win.style.height = app.height;
      win.style.top = `${60 + document.querySelectorAll('.window').length * 20}px`;
      win.style.left = `${80 + document.querySelectorAll('.window').length * 20}px`;
    }

    win.style.zIndex = ++this.highestZIndex;

    const maxBtnHtml = app.noMaximize 
      ? `<button class="win-btn disabled" disabled>□</button>` 
      : `<button class="win-btn" onclick="WindowManager.maximizeWindow('${appId}')">□</button>`;

    win.innerHTML = `
      <div class="window-header">
        <span>${app.icon} ${app.title}</span>
        <div class="window-controls">
          <button class="win-btn" onclick="WindowManager.minimizeWindow('${appId}')">_</button>
          ${maxBtnHtml}
          <button class="win-btn close" onclick="WindowManager.closeWindow('${appId}')">✕</button>
        </div>
      </div>
      <div class="window-body">${app.render()}</div>
      ${app.noMaximize ? '' : '<div class="resizer"></div>'}
    `;

    win.addEventListener('mousedown', () => this.focusWindow(win));
    if (!app.fullScreen) {
      this.makeDraggable(win);
      this.makeResizable(win);
    }
    document.getElementById('desktop').appendChild(win);

    if (appId === 'paint') {
      setTimeout(() => Paint.init(), 50);
    }

    const notepad = win.querySelector('.notepad');
    if (notepad) {
      notepad.addEventListener('input', (e) => localStorage.setItem('sigma_notes', e.target.value));
    }

    this.renderTaskbar();
  },

  closeWindow(appId) {
    const win = document.getElementById(`window-${appId}`);
    if (win) win.remove();
    this.renderTaskbar();
  },

  minimizeWindow(appId) {
    const win = document.getElementById(`window-${appId}`);
    if (win) win.classList.add('hidden');
    this.renderTaskbar();
  },

  maximizeWindow(appId) {
    const app = this.apps[appId];
    if (app && app.noMaximize) return;

    const win = document.getElementById(`window-${appId}`);
    if (!win) return;

    if (win.dataset.isMaximized === 'true') {
      win.style.top = win.dataset.prevTop;
      win.style.left = win.dataset.prevLeft;
      win.style.width = win.dataset.prevWidth;
      win.style.height = win.dataset.prevHeight;
      win.dataset.isMaximized = 'false';
    } else {
      win.dataset.prevTop = win.style.top;
      win.dataset.prevLeft = win.style.left;
      win.dataset.prevWidth = win.style.width;
      win.dataset.prevHeight = win.style.height;

      win.style.top = '0px';
      win.style.left = '0px';
      win.style.width = '100vw';
      win.style.height = 'calc(100vh - 35px)';
      win.dataset.isMaximized = 'true';
    }
  },

  focusWindow(win) {
    win.style.zIndex = ++this.highestZIndex;
    this.renderTaskbar();
  },

  togglePin(appId, event) {
    event.stopPropagation();
    if (this.pinnedApps.includes(appId)) {
      this.pinnedApps = this.pinnedApps.filter(id => id !== appId);
    } else {
      this.pinnedApps.push(appId);
    }
    this.renderTaskbar();
  },

  renderTaskbar() {
    const container = document.getElementById('taskbar-apps');
    container.innerHTML = '';

    const activeWins = Array.from(document.querySelectorAll('.window')).map(w => w.id.replace('window-', ''));
    const allTaskbarApps = Array.from(new Set([...this.pinnedApps, ...activeWins]));

    allTaskbarApps.forEach(appId => {
      const app = this.apps[appId];
      if (!app) return;

      const win = document.getElementById(`window-${appId}`);
      const isOpen = !!win;
      const isMinimized = win ? win.classList.contains('hidden') : true;
      const isPinned = this.pinnedApps.includes(appId);

      const btn = document.createElement('div');
      btn.className = `taskbar-item ${isOpen && !isMinimized ? 'active' : ''} ${!isOpen ? 'pinned' : ''}`;
      
      btn.innerHTML = `
        <span>${app.icon} ${app.title}</span>
        <span onclick="WindowManager.togglePin('${appId}', event)" title="Toggle Pin">
          ${isPinned ? '📌' : '📍'}
        </span>
      `;

      btn.onclick = () => {
        if (!isOpen) {
          this.openWindow(appId);
        } else if (isMinimized) {
          win.classList.remove('hidden');
          this.focusWindow(win);
        } else {
          this.minimizeWindow(appId);
        }
      };

      container.appendChild(btn);
    });
  },

  toggleStartMenu() {
    document.getElementById('start-menu').classList.toggle('hidden');
  },

  makeDraggable(win) {
    const header = win.querySelector('.window-header');
    let isDragging = false, offsetX = 0, offsetY = 0;

    header.addEventListener('mousedown', (e) => {
      if (win.dataset.isMaximized === 'true') return;
      isDragging = true;
      win.classList.add('is-dragging');
      offsetX = e.clientX - win.offsetLeft;
      offsetY = e.clientY - win.offsetTop;
    });

    document.addEventListener('mousemove', (e) => {
      if (!isDragging) return;
      win.style.left = `${Math.max(0, e.clientX - offsetX)}px`;
      win.style.top = `${Math.max(0, e.clientY - offsetY)}px`;
    });

    document.addEventListener('mouseup', () => {
      isDragging = false;
      win.classList.remove('is-dragging');
    });
  },

  makeResizable(win) {
    const resizer = win.querySelector('.resizer');
    if (!resizer) return;
    let isResizing = false;

    resizer.addEventListener('mousedown', (e) => {
      if (win.dataset.isMaximized === 'true') return;
      e.stopPropagation();
      isResizing = true;
      win.classList.add('is-resizing');
    });

    document.addEventListener('mousemove', (e) => {
      if (!isResizing) return;
      const width = e.clientX - win.offsetLeft;
      const height = e.clientY - win.offsetTop;
      if (width > 280) win.style.width = `${width}px`;
      if (height > 200) win.style.height = `${height}px`;
    });

    document.addEventListener('mouseup', () => {
      isResizing = false;
      win.classList.remove('is-resizing');
    });
  }
};

/* Paint Engine */
const Paint = {
  canvas: null,
  ctx: null,
  isDrawing: false,
  currentColor: '#000000',

  init() {
    const wrapper = document.getElementById('paint-wrapper');
    this.canvas = document.getElementById('paint-canvas');
    if (!wrapper || !this.canvas) return;

    this.canvas.width = wrapper.clientWidth;
    this.canvas.height = wrapper.clientHeight;

    this.ctx = this.canvas.getContext('2d');
    this.ctx.lineWidth = 3;
    this.ctx.lineCap = 'round';
    this.ctx.strokeStyle = this.currentColor;

    this.canvas.onmousedown = (e) => {
      this.isDrawing = true;
      this.ctx.beginPath();
      const rect = this.canvas.getBoundingClientRect();
      this.ctx.moveTo(e.clientX - rect.left, e.clientY - rect.top);
    };

    this.canvas.onmousemove = (e) => {
      if (!this.isDrawing) return;
      const rect = this.canvas.getBoundingClientRect();
      this.ctx.lineTo(e.clientX - rect.left, e.clientY - rect.top);
      this.ctx.stroke();
    };

    this.canvas.onmouseup = () => { this.isDrawing = false; };
    this.canvas.onmouseleave = () => { this.isDrawing = false; };
  },

  setColor(color, el) {
    this.currentColor = color;
    if (this.ctx) this.ctx.strokeStyle = color;
    document.querySelectorAll('.color-swatch').forEach(s => s.classList.remove('active'));
    if (el) el.classList.add('active');
  },

  clear() {
    if (this.ctx && this.canvas) {
      this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    }
  }
};

/* Calculator Engine */
const Calculator = {
  press(val) {
    const screen = document.getElementById('calc-screen');
    if (screen.value === '0') screen.value = val;
    else screen.value += val;
  },
  clear() {
    document.getElementById('calc-screen').value = '0';
  },
  eval() {
    const screen = document.getElementById('calc-screen');
    try {
      screen.value = Function(`'use strict'; return (${screen.value})`)();
    } catch {
      screen.value = 'Error';
    }
  }
};

WindowManager.init();