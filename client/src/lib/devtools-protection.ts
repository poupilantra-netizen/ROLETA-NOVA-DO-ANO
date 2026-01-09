let devToolsDetected = false;
let detectionSignals = 0;
const SIGNALS_THRESHOLD = 2;

function freezeApp() {
  if (devToolsDetected) return;
  devToolsDetected = true;
  
  document.body.innerHTML = `
    <div style="
      position: fixed;
      top: 0;
      left: 0;
      width: 100vw;
      height: 100vh;
      background: #000;
      color: #ff0000;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      font-family: monospace;
      font-size: 24px;
      z-index: 999999;
      user-select: none;
    ">
      <div style="font-size: 64px; margin-bottom: 20px;">⚠️</div>
      <div>ACESSO BLOQUEADO</div>
      <div style="font-size: 14px; margin-top: 10px; color: #666;">
        Ferramentas de desenvolvedor detectadas
      </div>
      <div style="font-size: 12px; margin-top: 20px; color: #444;">
        Feche o DevTools e recarregue a página
      </div>
    </div>
  `;
  
  document.body.style.overflow = 'hidden';
  
  setInterval(() => {
    debugger;
  }, 50);
  
  throw new Error('DevTools detected - Application frozen');
}

function registerSignal() {
  detectionSignals++;
  if (detectionSignals >= SIGNALS_THRESHOLD) {
    freezeApp();
  }
}

function detectViaConsoleLog() {
  const element = document.createElement('div');
  Object.defineProperty(element, 'id', {
    get: function() {
      registerSignal();
      return 'devtools-trap';
    }
  });
  
  setInterval(() => {
    console.log('%c', element);
    console.clear();
  }, 1000);
}

function detectViaToString() {
  const check = function() {};
  check.toString = function() {
    registerSignal();
    return '';
  };
  
  setInterval(() => {
    console.log(check);
    console.clear();
  }, 1000);
}

function detectViaDebuggerTiming() {
  setInterval(() => {
    const start = performance.now();
    debugger;
    const duration = performance.now() - start;
    
    if (duration > 100) {
      registerSignal();
    }
  }, 2000);
}

function detectViaDateTiming() {
  let lastTime = Date.now();
  
  setInterval(() => {
    const currentTime = Date.now();
    const elapsed = currentTime - lastTime;
    
    if (elapsed > 200) {
      registerSignal();
    }
    lastTime = Date.now();
  }, 50);
}

function blockKeyboard(e: KeyboardEvent) {
  if (
    e.key === 'F12' ||
    (e.ctrlKey && e.shiftKey && (e.key === 'I' || e.key === 'i')) ||
    (e.ctrlKey && e.shiftKey && (e.key === 'J' || e.key === 'j')) ||
    (e.ctrlKey && e.shiftKey && (e.key === 'C' || e.key === 'c')) ||
    (e.ctrlKey && (e.key === 'u' || e.key === 'U'))
  ) {
    e.preventDefault();
    e.stopPropagation();
    return false;
  }
}

function blockContextMenu(e: MouseEvent) {
  e.preventDefault();
  e.stopPropagation();
  return false;
}

function consoleWarning() {
  const warningStyle = 'color: red; font-size: 30px; font-weight: bold;';
  const textStyle = 'color: #333; font-size: 14px;';
  
  console.clear();
  console.log('%c⚠️ PARE!', warningStyle);
  console.log('%cEsta é uma funcionalidade do navegador destinada a desenvolvedores.', textStyle);
  console.log('%cSe alguém pediu para você colar algo aqui, é uma tentativa de golpe.', textStyle);
  console.log('%cFeche esta janela imediatamente.', textStyle);
}

export function initDevToolsProtection() {
  document.addEventListener('keydown', blockKeyboard, true);
  document.addEventListener('contextmenu', blockContextMenu, true);
  
  window.addEventListener('keydown', blockKeyboard, true);
  window.addEventListener('contextmenu', blockContextMenu, true);
  
  document.oncontextmenu = () => false;
  document.onkeydown = (e) => {
    if (e.key === 'F12' || (e.ctrlKey && e.shiftKey && e.key === 'I')) {
      e.preventDefault();
      return false;
    }
  };
  
  detectViaConsoleLog();
  detectViaToString();
  detectViaDebuggerTiming();
  
  setInterval(consoleWarning, 2000);
  consoleWarning();
}
