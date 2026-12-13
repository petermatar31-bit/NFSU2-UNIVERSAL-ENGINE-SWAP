// Free, offline-friendly startup intro for NEED FOR LEBANON,RACING WORLD.
// Uses the game's own Lebanon-themed loading artwork; no paid or expiring video URL.
const shell = document.querySelector(".game-shell");
if (shell) {
  const overlay = document.createElement("section");
  overlay.className = "game-intro";
  overlay.id = "game-intro";
  overlay.setAttribute("aria-label", "NEED FOR LEBANON,RACING WORLD intro");
  overlay.innerHTML = `
    <div class="game-intro__backdrop" role="img" aria-label="Night racing artwork"></div>
    <div class="game-intro__scanlines"></div>
    <div class="game-intro__shade"></div>
    <div class="game-intro__brand">NEED FOR <span>LEBANON,</span><b>RACING WORLD</b></div>
    <div class="game-intro__controls">
      <p class="game-intro__hint">A LEBANESE STREET-RACING STORY</p>
      <button class="game-intro__play" type="button">PRESS START</button>
      <button class="game-intro__skip" type="button">SKIP INTRO →</button>
    </div>`;
  shell.append(overlay);
  const playButton = overlay.querySelector(".game-intro__play");
  const skipButton = overlay.querySelector(".game-intro__skip");
  let closing = false;
  function closeIntro() {
    if (closing) return;
    closing = true;
    overlay.classList.add("is-closing");
    window.setTimeout(() => overlay.remove(), 550);
  }
  playButton.addEventListener("click", closeIntro);
  skipButton.addEventListener("click", closeIntro);
  // Replay from Alfred's Story screen.
  const replayButton = document.querySelector("#watch-intro");
  if (replayButton) {
    replayButton.addEventListener("click", event => {
      event.preventDefault();
      event.stopImmediatePropagation();
      closing = false;
      overlay.classList.remove("is-closing");
      if (!shell.contains(overlay)) shell.append(overlay);
    }, true);
  }
}
