let devToolsOpen = false;
let checkInterval: number | null = null;

const threshold = 160;

function detectDevTools() {
  const widthThreshold = window.outerWidth - window.innerWidth > threshold;
  const heightThreshold = window.outerHeight - window.innerHeight > threshold;
  
  if (widthThreshold || heightThreshold) {
    if (!devToolsOpen) {
      devToolsOpen = true;
      freezeApp();
    }
  }
}

function detectDebugger() {
  const start = performance.now();
  debugger;
  const end = performance.now();
  if (end - start > 100) {
    freezeApp();
  }
}

function freezeApp() {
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
  
  if (checkInterval) {
    clearInterval(checkInterval);
  }
  
  setInterval(() => {
    debugger;
  }, 50);
  
  throw new Error('DevTools detected - Application frozen');
}

function blockKeyboard(e: KeyboardEvent) {
  if (
    e.key === 'F12' ||
    (e.ctrlKey && e.shiftKey && e.key === 'I') ||
    (e.ctrlKey && e.shiftKey && e.key === 'J') ||
    (e.ctrlKey && e.shiftKey && e.key === 'C') ||
    (e.ctrlKey && e.key === 'u') ||
    (e.ctrlKey && e.key === 'U')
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
  if (import.meta.env.DEV) {
    console.log('[DevTools Protection] Desativado em desenvolvimento');
    return;
  }

  document.addEventListener('keydown', blockKeyboard, true);
  document.addEventListener('contextmenu', blockContextMenu, true);
  
  checkInterval = window.setInterval(detectDevTools, 1000);
  
  const img = new Image();
  Object.defineProperty(img, 'id', {
    get: function() {
      freezeApp();
    }
  });
  
  setInterval(() => {
    consoleWarning();
  }, 1000);
  
  consoleWarning();
  
  (function loop() {
    const before = new Date().getTime();
    debugger;
    const after = new Date().getTime();
    if (after - before > 100) {
      freezeApp();
    }
    setTimeout(loop, 1000);
  })();
}
