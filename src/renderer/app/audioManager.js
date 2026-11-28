/**
 * Placeholder Audio Manager (struktur). Tidak memuat file audio default agar tetap offline-safe
 * dan tidak gagal jika aset belum ada. Dapat diperluas untuk memutar SFX/BGM via Web Audio/HTMLAudio.
 */
(function (global) {
  const state = {
    muted: false,
    volumeMusic: 0.6,
    volumeSfx: 0.8,
    enabled: false,
  };

  function init() {
    // Placeholder: in real impl, create AudioContext on user gesture.
    state.enabled = true;
    return state;
  }

  function setMuted(m) { state.muted = !!m; }
  function setVolumeMusic(v) { state.volumeMusic = Math.max(0, Math.min(1, Number(v) || 0)); }
  function setVolumeSfx(v) { state.volumeSfx = Math.max(0, Math.min(1, Number(v) || 0)); }

  function playSfx(_key) {
    if (state.muted || !state.enabled) return;
    // Placeholder: no-op until audio assets are wired.
  }
  function playMusic(_key) {
    if (state.muted || !state.enabled) return;
    // Placeholder: no-op until audio assets are wired.
  }
  function stopMusic() { /* placeholder */ }

  global.EdaAudio = {
    init,
    setMuted,
    setVolumeMusic,
    setVolumeSfx,
    playSfx,
    playMusic,
    stopMusic,
    getState: () => ({ ...state }),
  };
})(window);
