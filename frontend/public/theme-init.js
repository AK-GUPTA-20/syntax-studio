(function initSyntaxTheme() {
  try {
    var stored = window.localStorage.getItem('syntax_theme');
    var isDark = stored === 'dark';
    var root = document.documentElement;
    root.classList.toggle('dark', isDark);
    root.style.colorScheme = isDark ? 'dark' : 'light';
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) {
      meta.setAttribute('content', isDark ? '#0B0F14' : '#F8FAF9');
    }
  } catch (e) {
    // Ignore storage access restrictions
  }
})();
