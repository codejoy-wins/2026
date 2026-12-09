'use strict';
const byId = id => document.getElementById(id);
const audio = byId('music');
const hosts = [...document.querySelectorAll('[data-dj]')];
const remaining = { Vesper: [], Vector: [] };
const lastPick = {};
const volume = byId('volume');
const seek = byId('seek');
const play = byId('play');
const canvas = byId('spectrum');
const brush = canvas.getContext('2d');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
let host = 'Vesper', track = null, selection = 0, logged = false;
let context, analyser, gain, bins, frame;

function drawTrack(name) {
  const bag = remaining[name];
  if (!bag.length) {
    bag.push(...decks[name]);
    for (let i = bag.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [bag[i], bag[j]] = [bag[j], bag[i]];
    }
    if (bag.length > 1 && bag.at(-1) === lastPick[name]) {
      [bag[0], bag[bag.length - 1]] = [bag.at(-1), bag[0]];
    }
  }
  lastPick[name] = bag.pop();
  return lastPick[name];
}

function setVolume() {
  const level = Number(volume.value) / 100;
  volume.setAttribute('aria-valuetext', volume.value + ' percent');
  if (gain) gain.gain.setTargetAtTime(level, context.currentTime, .015);
  else audio.volume = level;
}

function enableSound() {
  const Engine = window.AudioContext || window.webkitAudioContext;
  if (!Engine) return;
  if (!context) {
    context = new Engine();
    analyser = context.createAnalyser();
    analyser.fftSize = 1024;
    analyser.smoothingTimeConstant = .8;
    bins = new Uint8Array(analyser.frequencyBinCount);
    gain = context.createGain();
    analyser.connect(gain);
    gain.connect(context.destination);
    context.createMediaElementSource(audio).connect(analyser);
    gain.gain.value = Number(volume.value) / 100;
    audio.volume = 1;
  }
  if (context.state !== 'running') context.resume().catch(() => {});
}

function visualize() {
  cancelAnimationFrame(frame);
  if (!brush || document.hidden) return;
  const w = canvas.clientWidth, h = canvas.clientHeight;
  const ratio = Math.min(window.devicePixelRatio || 1, 2);
  if (canvas.width !== Math.round(w * ratio) || canvas.height !== Math.round(h * ratio)) {
    canvas.width = Math.round(w * ratio);
    canvas.height = Math.round(h * ratio);
  }
  brush.setTransform(ratio, 0, 0, ratio, 0, 0);
  brush.clearRect(0, 0, w, h);
  const live = analyser && !audio.paused && !audio.ended && !reducedMotion.matches;
  if (live) analyser.getByteFrequencyData(bins);
  const bars = Math.max(2, Math.floor(w / 5));
  for (let i = 0; i < bars; i++) {
    const u = i / (bars - 1);
    const distance = Math.abs(2 * u - 1);
    const sample = live ? bins[Math.floor(2 * Math.pow(220, distance))] / 255 : 0;
    const height = 1.5 + sample * sample * (h - 2);
    brush.fillStyle = 'hsla(' + (285 + u * 285) + ',82%,73%,' + (live ? .9 : .4) + ')';
    brush.fillRect(i * w / bars, h - height, 2.5, height);
  }
  if (live) frame = requestAnimationFrame(visualize);
}

function message(text) {
  byId('message').textContent = text;
  byId('message').hidden = !text;
}

function showError() {
  byId('state').textContent = host + ' / Unavailable';
  message('This track could not be loaded. Press play to retry, or tap the DJ for another pick.');
  syncTransport();
}

function syncTransport() {
  const action = audio.paused || audio.ended || audio.error ? 'Play' : 'Pause';
  play.textContent = action === 'Play' ? '▶' : 'Ⅱ';
  play.setAttribute('aria-label', action + ' music');
  play.title = action + ' music';
  visualize();
}

async function startAudio() {
  const ticket = selection;
  try { enableSound(); } catch { /* Native playback remains available without analysis. */ }
  message('');
  if (audio.error) audio.load();
  try {
    await audio.play();
  } catch (err) {
    if (selection !== ticket || err.name === 'AbortError') return;
    if (err.name === 'NotAllowedError') {
      byId('state').textContent = host + ' / Ready';
      message('Press play to start this track.');
    } else showError();
  }
}
function pick(name) {
  host = name;
  track = drawTrack(name);
  selection++;
  logged = false;
  hosts.forEach(button => button.classList.toggle('active', button.dataset.dj === name));
  byId('title').textContent = track.fullsong;
  byId('artist').textContent = track.artist;
  byId('state').textContent = name + ' / Cueing';
  document.title = track.fullsong + ' · DJ ALI3N';
  const art = byId('art');
  art.hidden = true;
  art.removeAttribute('src');
  if (track.picture) art.src = '/static/img/' + encodeURIComponent(track.picture);
  audio.src = '/static/audio/' + encodeURIComponent(track.song) + '.mp3';
  updateTime();
  startAudio();
}
function formatTime(value) {
  return Math.floor(value / 60) + ':' + String(Math.floor(value % 60)).padStart(2, '0');
}
function updateTime() {
  const ready = Number.isFinite(audio.duration) && audio.duration > 0;
  seek.disabled = !ready;
  seek.value = ready ? 100 * audio.currentTime / audio.duration : 0;
  byId('elapsed').textContent = formatTime(audio.currentTime || 0);
  byId('duration').textContent = ready ? formatTime(audio.duration) : '–:––';
  seek.setAttribute('aria-valuetext', byId('elapsed').textContent);
}
hosts.forEach(button => {
  button.querySelector('.count').textContent = decks[button.dataset.dj].length + ' tracks';
  button.onclick = () => pick(button.dataset.dj);
});
play.onclick = () => {
  if (!track) pick(host);
  else if (audio.paused || audio.error) startAudio();
  else audio.pause();
};
byId('skip').onclick = () => pick(host);
byId('art').onload = () => { byId('art').hidden = false; };
byId('art').onerror = () => { byId('art').hidden = true; };
volume.oninput = setVolume;
seek.oninput = () => { if (Number.isFinite(audio.duration)) audio.currentTime = audio.duration * Number(seek.value) / 100; };
audio.onplaying = () => {
  message('');
  byId('state').textContent = host + ' / On air';
  if (!logged) {
    const history = byId('history');
    if (!history.dataset.started) { history.replaceChildren(); history.dataset.started = 'true'; }
    const row = document.createElement('li');
    row.textContent = host + ' · ' + track.fullsong + ' — ' + track.artist;
    history.prepend(row);
    logged = true;
  }
  syncTransport();
};
audio.onpause = () => {
  if (track && !audio.ended && !audio.error && audio.readyState) byId('state').textContent = host + ' / Paused';
  syncTransport();
};
audio.onended = () => pick(host);
audio.onerror = showError;
audio.ontimeupdate = audio.ondurationchange = updateTime;
document.addEventListener('visibilitychange', visualize);
reducedMotion.addEventListener('change', visualize);
window.addEventListener('resize', visualize);
setVolume();
visualize();
