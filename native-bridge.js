/* Native file open for the Capacitor apps. No-op in the browser PWA. */
(function () {
  'use strict';

  function native() {
    return !!(window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform());
  }

  function hideInstallChrome() {
    var btn = document.getElementById('btnHomeScreen');
    var tips = document.getElementById('homeTips');
    var note = document.getElementById('homeScreenNote');
    if (btn) btn.hidden = true;
    if (tips) tips.hidden = true;
    if (note) note.hidden = true;
  }

  function b64ToFile(name, b64, mime) {
    var bin = atob(b64);
    var bytes = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return new File([bytes], name, { type: mime || 'application/octet-stream' });
  }

  var busyImport = false;
  async function importPending() {
    if (!native() || busyImport) return;
    var plugin = window.Capacitor.Plugins && window.Capacitor.Plugins.GlencoeFiles;
    if (!plugin || !plugin.takePending) return;
    busyImport = true;
    try {
      var result = await plugin.takePending();
      var files = (result && result.files) || [];
      if (!files.length) return;
      var ready = files.map(function (f) { return b64ToFile(f.name, f.data, f.mime); });
      if (window.Library && Library.addFiles) await Library.addFiles(ready);
    } catch (e) {
      if (window.toast) toast('Could not open the shared file');
    } finally {
      busyImport = false;
    }
  }

  function boot() {
    if (!native()) return;
    document.documentElement.classList.add('native-app');
    hideInstallChrome();
    importPending();
    document.addEventListener('resume', importPending);
    window.addEventListener('focus', importPending);
    if (window.Capacitor.Plugins.App && window.Capacitor.Plugins.App.addListener) {
      window.Capacitor.Plugins.App.addListener('appStateChange', function (state) {
        if (state && state.isActive) importPending();
      });
      window.Capacitor.Plugins.App.addListener('appUrlOpen', function () { importPending(); });
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
