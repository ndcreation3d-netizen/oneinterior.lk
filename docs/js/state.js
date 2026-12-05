export const state = {
  site: null,
  currentPath: '/',
  workFilter: 'All',
  inquiryDraftProject: '',
  studioPin: sessionStorage.getItem('one_interior_pin') || '',
  pinUnlocked: false,
  inquiries: [],
  manageTab: 'add',
  addTarget: 'work', // 'home' | 'work' | 'about' | 'contact'
  editingProjectId: null,
};

let navigateHandler = null;
let rerenderHandler = null;

export function registerRouterHooks({ onNavigate, onRerender }) {
  navigateHandler = onNavigate;
  rerenderHandler = onRerender;
}

export function navigateTo(path) {
  if (navigateHandler) {
    navigateHandler(path);
  }
}

export function triggerRerender() {
  if (rerenderHandler) {
    rerenderHandler();
  }
}

export function setStudioPin(pin) {
  state.studioPin = pin || '';
  if (pin) {
    sessionStorage.setItem('one_interior_pin', pin);
  } else {
    sessionStorage.removeItem('one_interior_pin');
  }
}
