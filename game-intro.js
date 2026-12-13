// Cinematic startup intro for NEED FOR LEBANON,RACING WORLD.
// The current HeyGen playback URL is signed and temporary; replace it with a
// permanently hosted /assets/game-intro.mp4 before its expiry date.
const INTRO_VIDEO_URL = "https://files2.heygen.ai/video/model_watermark/610d7a3e54784a61b423a7597f93d166-marked.mp4?Expires=1797811200&Signature=PEgh8N-KRGswzarkR5lkehymKiZVAYqxuWzNh6kuIPvJj-sl4SADD63Ffm2vNK~Cd3g~4RX8m6ihseepSAqUPsFfx41HLptMUA9b0wFtIRInInWOfX0181MCZisXX2hcyEypj8miI209XEJNaoTYzQS2E1NEO~BAjEgeUd0iAlZ4in0bsek~M7PYq~SjtPAcTHUopnSh649wDUJNzI18ZyPEWvqevZNgK4DyJ4zfRXujv0Euze7Ca7bXp2KSMjp0rVK21d0~JH1u-pHuh6IhZOqKdndv~8-Xi~-hHJEU2D3DSwIqJNYO9HzdVEB5LHF8FtPlWyEXz8uUcT9nlCKCcQ__&Key-Pair-Id=K3H8X2ML80PLF9";
const INTRO_POSTER = "https://files2.heygen.ai/video/model_thumbnail/610d7a3e54784a61b423a7597f93d166.webp";

const shell = document.querySelector(".game-shell");
if (shell) {
  const overlay = document.createElement("section");
  overlay.className = "game-intro";
  overlay.id = "game-intro";
  overlay.setAttribute("aria-label", "Game cinematic intro");
  overlay.innerHTML = `
    <video class="game-intro__video" playsinline preload="auto" poster="${INTRO_POSTER}">
      <source src="${INTRO_VIDEO_URL}" type="video/mp4">
    </video>
    <div class="game-intro__shade"></div>
    <div class="game-intro__brand">NEED FOR LEBANON <span>, RACING WORLD</span></div>
    <div class="game-intro__controls">
      <p class="game-intro__hint">A LEBANESE STREET-RACING STORY</p>
      <button class="game-intro__play" type="button">▶ PLAY INTRO</button>
      <button class="game-intro__skip" type="button">SKIP INTRO →</button>
      <p class="game-intro__error" role="status" aria-live="polite"></p>
    </div>`;
  shell.append(overlay);

  const video = overlay.querySelector("video");
  const playButton = overlay.querySelector(".game-intro__play");
  const skipButton = overlay.querySelector(".game-intro__skip");
  const error = overlay.querySelector(".game-intro__error");
  let finished = false;

  function closeIntro() {
    if (finished) return;
    finished = true;
    video.pause();
    overlay.classList.add("is-closing");
    window.setTimeout(() => overlay.remove(), 350);
  }

  async function playIntro() {
    error.textContent = "";
    playButton.disabled = true;
    try {
      await video.play(); // User gesture enables sound on mobile browsers.
      overlay.classList.add("is-playing");
      playButton.hidden = true;
      overlay.querySelector(".game-intro__controls").classList.add("is-minimal");
    } catch (err) {
      playButton.disabled = false;
      error.textContent = "The intro could not load. Check your connection or skip to the game.";
    }
  }

  playButton.addEventListener("click", playIntro);
  skipButton.addEventListener("click", closeIntro);
  video.addEventListener("ended", closeIntro);
  video.addEventListener("error", () => {
    playButton.disabled = false;
    error.textContent = "The intro video is unavailable right now. You can skip to the game.";
  });

  // The Story screen's existing intro button replays this cinematic.
  const replayButton = document.querySelector("#watch-intro");
  if (replayButton) {
    replayButton.addEventListener("click", event => {
      event.preventDefault();
      event.stopImmediatePropagation();
      finished = false;
      video.currentTime = 0;
      playButton.hidden = false;
      playButton.disabled = false;
      error.textContent = "";
      overlay.classList.remove("is-closing", "is-playing");
      overlay.querySelector(".game-intro__controls").classList.remove("is-minimal");
      if (!shell.contains(overlay)) shell.append(overlay);
      playIntro();
    }, true);
  }
}
