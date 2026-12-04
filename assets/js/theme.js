const systemTheme = window.matchMedia('(prefers-color-scheme: dark)');
let preference = 'auto';

function effectiveTheme() {
  return preference === 'auto' ? (systemTheme.matches ? 'dark' : 'light') : preference;
}
function applyTheme() {
  const theme = effectiveTheme();
  document.documentElement.dataset.theme = theme;
  const toggle = document.getElementById('theme-toggle');
  if (toggle) {
    const label = theme === 'dark' ? '切换为浅色主题' : '切换为深色主题';
    toggle.setAttribute('aria-label', label);
    toggle.title = label;
  }
}
function transitionTheme() {
  if (effectiveTheme() === document.documentElement.dataset.theme) return;
  if (document.startViewTransition && CSS.supports('selector(:active-view-transition-type(theme))') &&
      !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    document.startViewTransition({types:['theme'],update:applyTheme});
  } else applyTheme();
}
applyTheme();
systemTheme.addEventListener('change',transitionTheme);
