let devToolsDetected = false;
let detectionCount = 0;
const DETECTION_THRESHOLD = 5;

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
}

function detectViaConsoleGetter() {
  const element = document.createElement('div');
  let accessed = false;
  
  Object.defineProperty(element, 'id', {
    get: function() {
      if (!accessed) {
        accessed = true;
        detectionCount++;
        if (detectionCount >= DETECTION_THRESHOLD) {
          freezeApp();
        }
      }
      return 'detector';
    }
  });
  
  setInterval(() => {
    accessed = false;
    console.log('%c', element);
    console.clear();
  }, 2000);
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
  
  detectViaConsoleGetter();
  
  setInterval(consoleWarning, 3000);
  consoleWarning();
}
