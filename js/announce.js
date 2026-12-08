// Messages for screen readers. The two target elements are visually hidden
// (see .sr-only in style.css) but screen readers read out whatever text is put in them.
//
// announce(): polite — read when the screen reader is free (score, pause, sound on/off).
// alert():    urgent — read right away (game start and end, time warnings).

function speak(id, text) {
  const el = document.getElementById(id);
  el.textContent = "";
  // Clearing first, then setting after a short pause, makes screen readers
  // repeat a message even if it's the same text as last time.
  setTimeout(() => { el.textContent = text; }, 30);
}

export function announce(text) {
  speak("announcer", text);
}

export function alert(text) {
  speak("alerter", text);
}
