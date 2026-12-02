'use strict';

const $ = selector => document.querySelector(selector);
const cases = {
  outcome_correction: {
    title: 'Restoring the correct action outcome',
    caption: 'The simulator succeeds, but the baseline predicts failure. ActRefiner restores an action-consistent successful outcome.',
    labels: ['OpenVLA · Cosmos 2.5 · A', 'OpenVLA · Cosmos 2.5 · B', 'SpatialVLA · Cosmos 2.5 · C'],
    files: ['openvla_cosmos25_case_a', 'openvla_cosmos25_case_b', 'spatialvla_cosmos25_case_c']
  },
  artifact_suppression: {
    title: 'Reducing unsupported visual artifacts',
    caption: 'The highlighted artifacts in the baseline are reduced in the corresponding ActRefiner predictions.',
    labels: ['OpenVLA · Cosmos 2.5 · A', 'OpenVLA · Cosmos 3 · B', 'SpatialVLA · Cosmos 2.5 · C'],
    files: ['openvla_cosmos25_case_a', 'openvla_cosmos3_case_b', 'spatialvla_cosmos25_case_c']
  },
  optimistic_bias: {
    title: 'Predicting failure when the policy fails',
    caption: 'The simulator fails, while the baseline predicts success. ActRefiner captures the failed outcome more faithfully.',
    labels: ['OpenVLA · Cosmos 2.5 · A', 'OpenVLA · Cosmos 3 · B', 'SpatialVLA · Cosmos 2.5 · C'],
    files: ['openvla_cosmos25_case_a', 'openvla_cosmos3_case_b', 'spatialvla_cosmos25_case_c']
  }
};
const worldCases = {
  towel: {
    title: 'Keeping the towel in view', model: 'Cosmos 3', episode: '003', file: 'cosmos3_towel_ep003',
    caption: 'ActRefiner preserves a recognizable towel through the motion, where the baseline collapses it into a small patch.'
  },
  fruit: {
    title: 'Preserving the fruit near the basket', model: 'Cosmos 3', episode: '016', file: 'cosmos3_fruit_ep016',
    caption: 'ActRefiner maintains a compact fruit shape near the basket, reducing the deformation seen in the baseline.'
  },
  pouring: {
    title: 'Maintaining both cups during pouring', model: 'Cosmos 3', episode: '041', file: 'cosmos3_pouring_ep041',
    caption: 'The baseline loses both cups. ActRefiner keeps the held cup and the tabletop cup visible through the selected frames.'
  },
  drawer: {
    title: 'A clearer gripper at the drawer', model: 'BWM', episode: '032', file: 'bwm_drawer_ep032',
    caption: 'ActRefiner produces a clearer gripper contour as the right arm approaches the drawer.'
  }
};
const reels = {
  widowx: { name: 'WidowX', speed: 1 },
  agibot: { name: 'AgiBot', speed: 0.2 },
  gr1: { name: 'GR1', speed: 0.2 }
};
const chapterLabels = ['Diverse action 1', 'Diverse action 2', 'Diverse action 3', 'Diverse action 4', 'X-axis · negative', 'X-axis · positive'];
const chapterDuration = 3.25;

// All tab groups use the same keyboard and ARIA behavior.
function tabGroup(selector, attribute, callback) {
  const tabs = [...document.querySelectorAll(`${selector} [role="tab"]`)];
  const activate = tab => {
    if (tab.getAttribute('aria-selected') === 'true') return;
    tabs.forEach(item => {
      item.setAttribute('aria-selected', String(item === tab));
      item.tabIndex = item === tab ? 0 : -1;
    });
    document.getElementById(tab.getAttribute('aria-controls')).setAttribute('aria-labelledby', tab.id);
    callback(tab.dataset[attribute]);
  };
  tabs.forEach((tab, index) => {
    tab.addEventListener('click', () => activate(tab));
    tab.addEventListener('keydown', event => {
      let next;
      if (event.key === 'ArrowRight') next = (index + 1) % tabs.length;
      if (event.key === 'ArrowLeft') next = (index + tabs.length - 1) % tabs.length;
      if (event.key === 'Home') next = 0;
      if (event.key === 'End') next = tabs.length - 1;
      if (next !== undefined) {
        event.preventDefault();
        tabs[next].focus();
        activate(tabs[next]);
      }
    });
  });
}

let caseType = 'outcome_correction';
function renderCase() {
  const data = cases[caseType];
  const index = Number($('#case-select').value);
  $('#case-title').textContent = data.title;
  $('#case-caption').textContent = data.caption;
  $('#case-image').src = `assets/cases/${caseType}/${data.files[index]}.png`;
  $('#case-image').alt = `${data.labels[index]}. ${data.caption} Rows: simulator, baseline, ActRefiner; four frames per row.`;
}
tabGroup('.case-tabs', 'case', key => {
  caseType = key;
  $('#case-select').replaceChildren(...cases[key].labels.map((label, index) => new Option(label, String(index))));
  renderCase();
});
$('#case-select').addEventListener('change', renderCase);
tabGroup('.world-tabs', 'world', key => {
  const data = worldCases[key];
  $('#world-title').textContent = data.title;
  $('#world-meta').textContent = `${data.model} · Episode ${data.episode}`;
  $('#world-caption').textContent = data.caption;
  $('#world-image').src = `assets/cases/worldoracle/${data.file}.png`;
  $('#world-image').alt = `${data.title}. Rows: real-world reference, ${data.model} baseline and ActRefiner; three successive frames per row.`;
});

// One native dialog for all original, uncropped research figures.
const dialog = $('#figure-dialog');
function openFigure(src, alt) {
  $('#dialog-image').src = src;
  $('#dialog-image').alt = alt;
  if (!dialog.open) dialog.showModal();
}
['case', 'world'].forEach(name => {
  $(`#${name}-zoom`).addEventListener('click', () => {
    const image = $(`#${name}-image`);
    openFigure(image.src, image.alt);
  });
});
document.querySelectorAll('.zoomable').forEach(button => {
  button.addEventListener('click', () => openFigure(button.dataset.image, button.dataset.alt));
});
dialog.addEventListener('click', event => {
  if (event.target !== dialog) return;
  const rect = dialog.getBoundingClientRect();
  if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) dialog.close();
});

// Each reel contains six source clips. Chapters follow the exact edit boundaries.
const video = $('#robot-video');
const chapterButtons = [...document.querySelectorAll('[data-chapter]')];
let robot = 'widowx';
let currentChapter = -1;
let videoVisible = false;
let autoStarted = false;
let pendingChapter = null;
let reelRequest = null;
let reelObjectURL = null;
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
function updateChapter(index) {
  if (index === currentChapter) return;
  currentChapter = index;
  chapterButtons.forEach((button, i) => {
    if (i === index) button.setAttribute('aria-current', 'true');
    else button.removeAttribute('aria-current');
  });
  $('#robot-caption').textContent = `${reels[robot].name} · ${chapterLabels[index]}`;
}
function playReel() {
  autoStarted = true;
  video.play().catch(() => { /* Native controls remain available if autoplay is restricted. */ });
}
function maybeStartReel() {
  if (videoVisible && video.readyState >= 2 && !autoStarted && !reducedMotion.matches && !document.hidden) playReel();
}
// A small, fully buffered Blob also supports seeking on static hosts without Range responses.
async function loadReel(key) {
  reelRequest?.abort();
  const request = new AbortController();
  reelRequest = request;
  video.removeAttribute('src');
  video.load();
  if (reelObjectURL) URL.revokeObjectURL(reelObjectURL);
  reelObjectURL = null;
  const source = `assets/reels/${key}-reel.mp4`;
  video.dataset.source = source;
  try {
    const response = await fetch(source, { signal: request.signal });
    if (!response.ok) throw new Error('Video request failed');
    const blob = await response.blob();
    if (request.signal.aborted) return;
    if (blob.type && !blob.type.startsWith('video/')) throw new Error('Unexpected video content');
    reelObjectURL = URL.createObjectURL(blob);
    video.src = reelObjectURL;
  } catch (error) {
    if (request.signal.aborted) return;
    video.src = source;
  }
  video.load();
}
function seekChapter(index) {
  if (video.readyState < 1) { pendingChapter = index; return; }
  pendingChapter = null;
  video.currentTime = index * chapterDuration;
  updateChapter(index);
  playReel();
}
chapterButtons.forEach(button => {
  const index = Number(button.dataset.chapter);
  button.setAttribute('aria-label', `Play clip ${index + 1}: ${chapterLabels[index]}`);
  button.addEventListener('click', () => seekChapter(index));
});
video.addEventListener('loadedmetadata', () => {
  if (pendingChapter !== null) seekChapter(pendingChapter);
});
video.addEventListener('canplay', maybeStartReel);
video.addEventListener('timeupdate', () => updateChapter(Math.min(5, Math.floor(video.currentTime / chapterDuration))));
video.addEventListener('error', () => { $('#video-error').hidden = false; });
video.addEventListener('play', () => { autoStarted = true; });
video.loop = true;
tabGroup('.robot-tabs', 'robot', key => {
  video.pause();
  robot = key;
  autoStarted = false;
  pendingChapter = null;
  currentChapter = -1;
  video.poster = `assets/reels/${key}-poster.jpg`;
  video.setAttribute('aria-label', `${reels[key].name} ActBench simulator montage${reels[key].speed === 1 ? '' : ', 0.2 times source speed'}`);
  $('#video-error').hidden = true;
  updateChapter(0);
  loadReel(key);
});
updateChapter(0);
loadReel(robot);
document.addEventListener('visibilitychange', () => { if (document.hidden) video.pause(); });

$('#copy-citation').addEventListener('click', async () => {
  const text = $('#citation-text').textContent;
  try {
    await navigator.clipboard.writeText(text);
    $('#copy-citation').textContent = 'Copied';
    $('#copy-status').textContent = 'BibTeX copied to clipboard.';
    setTimeout(() => { $('#copy-citation').textContent = 'Copy BibTeX'; }, 2000);
  } catch {
    const selection = window.getSelection();
    const range = document.createRange();
    range.selectNodeContents($('#citation-text'));
    selection.removeAllRanges();
    selection.addRange(range);
    $('#copy-status').textContent = 'BibTeX selected. Use your keyboard copy shortcut.';
    $('#copy-citation').textContent = 'Text selected';
  }
});

if ('IntersectionObserver' in window) {
  const videoObserver = new IntersectionObserver(entries => {
    videoVisible = entries[0].isIntersecting;
    if (videoVisible) maybeStartReel();
    else video.pause();
  }, { threshold: 0.25 });
  videoObserver.observe(video);
  const navLinks = [...document.querySelectorAll('nav a')];
  const sectionObserver = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      navLinks.forEach(link => {
        const active = link.hash === `#${entry.target.id}`;
        link.classList.toggle('active', active);
        if (active) link.setAttribute('aria-current', 'location');
        else link.removeAttribute('aria-current');
      });
    });
  }, { rootMargin: '-15% 0px -65% 0px' });
  navLinks.forEach(link => sectionObserver.observe(document.querySelector(link.hash)));
}
