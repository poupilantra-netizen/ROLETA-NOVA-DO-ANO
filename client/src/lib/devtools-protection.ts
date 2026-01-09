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
  
  setInterval(consoleWarning, 3000);
  consoleWarning();
}
