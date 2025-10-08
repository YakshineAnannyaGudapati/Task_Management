type ToastType = 'success' | 'error' | 'warning' | 'info';
type ToastOptions = { duration?: number; type?: ToastType };

function ensureContainer() {
  const containerId = 'app-toast-container';
  let container = document.getElementById(containerId);
  if (!container) {
    container = document.createElement('div');
    container.id = containerId;
    container.style.position = 'fixed';
    container.style.right = '16px';
    container.style.top = '16px';
    container.style.zIndex = '9999';
    container.style.display = 'flex';
    container.style.flexDirection = 'column';
    container.style.alignItems = 'flex-end';
    document.body.appendChild(container);
  }
  return container;
}

function styleForType(type: ToastType) {
  switch (type) {
    case 'success':
      return { background: '#16A34A', color: 'white' };
    case 'error':
      return { background: '#DC2626', color: 'white' };
    case 'warning':
      return { background: '#F59E0B', color: 'black' };
    default:
      return { background: 'rgba(0,0,0,0.8)', color: 'white' };
  }
}

export function toast(message: string, opts: ToastOptions = {}) {
  const duration = opts.duration ?? 3000;
  const type = opts.type ?? 'info';
  const container = ensureContainer();

  const el = document.createElement('div');
  el.textContent = message;
  const s = styleForType(type);
  el.style.background = s.background;
  el.style.color = s.color;
  el.style.padding = '8px 12px';
  el.style.marginTop = '8px';
  el.style.borderRadius = '6px';
  el.style.fontSize = '13px';
  el.style.boxShadow = '0 4px 12px rgba(0,0,0,0.12)';
  el.style.opacity = '0';
  el.style.transition = 'opacity 150ms ease, transform 150ms ease';
  el.style.transform = 'translateY(-6px)';
  el.style.pointerEvents = 'auto';

  container.appendChild(el);

  requestAnimationFrame(() => {
    el.style.opacity = '1';
    el.style.transform = 'translateY(0)';
  });

  setTimeout(() => {
    el.style.opacity = '0';
    el.style.transform = 'translateY(-6px)';
    setTimeout(() => el.remove(), 200);
  }, duration);
}

export const toastSuccess = (msg: string, duration?: number) => toast(msg, { type: 'success', duration });
export const toastError = (msg: string, duration?: number) => toast(msg, { type: 'error', duration });
export const toastWarn = (msg: string, duration?: number) => toast(msg, { type: 'warning', duration });
export const toastInfo = (msg: string, duration?: number) => toast(msg, { type: 'info', duration });

export default { toast, toastSuccess, toastError, toastWarn, toastInfo };
