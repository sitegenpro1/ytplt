/* js/app.js
   Simple, readable JavaScript.
   - Handles the playlist tool: extract playlist id, create video list, sequential simulated downloads
   - Adds a mobile nav toggle
   - Beginner-friendly and well commented
*/

/* DOM helpers */
const $ = sel => document.querySelector(sel);

/* NAV toggle for mobile */
const navToggle = $('#navToggle');
const mainNav = $('#mainNav');
if (navToggle && mainNav) {
  navToggle.addEventListener('click', () => {
    const expanded = navToggle.getAttribute('aria-expanded') === 'true';
    navToggle.setAttribute('aria-expanded', String(!expanded));
    mainNav.style.display = expanded ? 'none' : 'flex';
  });
}

/* Elements for the playlist tool (if present) */
const playlistUrlInput = $('#playlistUrl');
const startBtn = $('#startBtn');
const loader = $('#loader');
const loaderText = $('#loaderText');
const info = $('#info');
const playlistIdSpan = $('#playlistId');
const totalVideosSpan = $('#totalVideos');
const currentStatus = $('#currentStatus');
const progressWrap = $('#progressWrap');
const progressBar = $('#progressBar');
const videoListEl = $('#videoList');
const messagesEl = $('#messages');
const downloadLabel = $('#downloadLabel');

/* State */
let mockVideos = [];
let playlistId = '';
let totalVideos = 0;

/* Extract playlist ID from a URL (simple) */
function extractPlaylistId(url) {
  try {
    const u = new URL(url.trim());
    if (u.searchParams.get('list')) return u.searchParams.get('list');
    const parts = u.pathname.split('/');
    for (const p of parts) if (p && p.length >= 8) return p;
    return '';
  } catch (e) {
    return '';
  }
}

/* Create mock video list */
function generateMockVideos(count) {
  const arr = [];
  for (let i = 1; i <= count; i++) {
    arr.push({ id: 'vid_' + i, title: `Video ${i} — Sample Title`, status: 'pending' });
  }
  return arr;
}

/* Render video list */
function renderVideoList() {
  if (!videoListEl) return;
  videoListEl.innerHTML = '';
  mockVideos.forEach((v, idx) => {
    const li = document.createElement('li');
    const left = document.createElement('div');
    left.innerHTML = `<div class="video-title">${idx + 1}. ${v.title}</div><div class="video-meta">ID: ${v.id}</div>`;
    const badge = document.createElement('div');
    badge.className = 'badge ' + (v.status === 'pending' ? 'pending' : (v.status === 'downloading' ? 'downloading' : 'done'));
    badge.textContent = v.status === 'pending' ? 'Pending' : (v.status === 'downloading' ? 'Downloading' : 'Completed');
    li.appendChild(left);
    li.appendChild(badge);
    videoListEl.appendChild(li);
  });
}

/* Update progress visuals */
function updateProgress(currentIndex) {
  if (!progressBar) return;
  const percent = totalVideos ? Math.round((currentIndex / totalVideos) * 100) : 0;
  progressBar.style.width = percent + '%';
  if (downloadLabel) downloadLabel.textContent = `Downloading video ${currentIndex} of ${totalVideos}`;
  if (currentStatus) currentStatus.textContent = `Downloading (${currentIndex}/${totalVideos})`;
}

/* Show messages to user */
function showMessage(text, type = 'info') {
  if (!messagesEl) return;
  const el = document.createElement('div');
  el.textContent = text;
  el.style.padding = '10px';
  el.style.borderRadius = '8px';
  el.style.marginTop = '8px';
  el.style.background = type === 'error' ? '#fff1f2' : '#f1f5f9';
  el.style.color = type === 'error' ? '#9f1239' : '#0f172a';
  messagesEl.prepend(el);
}

/* Trigger a browser download of a small text file */
function attemptDownloadFile(filename, content) {
  return new Promise(resolve => {
    try {
      const blob = new Blob([content], { type: 'text/plain' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      a.click();
      setTimeout(() => {
        URL.revokeObjectURL(url);
        resolve(true);
      }, 700);
    } catch (e) {
      resolve(false);
    }
  });
}

/* Utility delay */
function delay(ms) { return new Promise(res => setTimeout(res, ms)); }

/* Sanitize filename */
function sanitizeFileName(name) {
  return name.replace(/[\\\/:*?"<>|]+/g, '').replace(/\s+/g, '_').slice(0, 120);
}

/* Sequential processing flow */
async function startSequentialDownloads() {
  if (!loader || !progressWrap) return;
  loader.classList.remove('hidden');
  loaderText.textContent = 'Starting...';
  progressWrap.classList.remove('hidden');
  if (messagesEl) messagesEl.innerHTML = '';

  let warned = false;

  for (let i = 0; i < mockVideos.length; i++) {
    const idx = i + 1;
    mockVideos[i].status = 'downloading';
    renderVideoList();
    updateProgress(idx);

    const filename = `${sanitizeFileName(mockVideos[i].title)}.txt`;
    const content = `File for "${mockVideos[i].title}" — created locally in your browser.`;
    await attemptDownloadFile(filename, content);

    await delay(1200);

    mockVideos[i].status = 'completed';
    renderVideoList();
    updateProgress(idx);

    if (!warned && i >= 1) {
      showMessage('If files are not appearing, your browser may have blocked automatic downloads. Please allow downloads for this site.', 'error');
      warned = true;
    }
  }

  progressBar.style.width = '100%';
  loaderText.textContent = 'Completed';
  if (currentStatus) currentStatus.textContent = 'Playlist completed';
  if (downloadLabel) downloadLabel.textContent = 'Playlist completed';
  showMessage('Playlist completed. Files were created locally in your browser.');
  loader.classList.add('hidden');
}

/* User clicks Start */
if (startBtn) {
  startBtn.addEventListener('click', async () => {
    const url = playlistUrlInput ? playlistUrlInput.value.trim() : '';
    if (!url) {
      showMessage('Please paste a YouTube playlist URL first.', 'error');
      return;
    }
    playlistId = extractPlaylistId(url);
    if (!playlistId) {
      showMessage('Could not extract a playlist ID from the URL. Please check the link and try again.', 'error');
      return;
    }

    if (playlistIdSpan) playlistIdSpan.textContent = playlistId;
    if (info) info.classList.remove('hidden');
    if (loader) { loader.classList.remove('hidden'); loaderText.textContent = 'Analyzing playlist...'; }
    if (messagesEl) messagesEl.innerHTML = '';
    if (videoListEl) videoListEl.innerHTML = '';
    if (progressBar) progressBar.style.width = '0%';
    if (progressWrap) progressWrap.classList.add('hidden');

    await delay(800);

    totalVideos = 12; // demo count
    mockVideos = generateMockVideos(totalVideos);
    if (totalVideosSpan) totalVideosSpan.textContent = totalVideos;
    renderVideoList();

    if (progressWrap) progressWrap.classList.remove('hidden');
    if (loader) loaderText.textContent = 'Ready';
    if (currentStatus) currentStatus.textContent = 'Ready';

    await delay(600);
    startSequentialDownloads();
  });
}

/* Prefill sample URL for convenience */
window.addEventListener('load', () => {
  if (playlistUrlInput) playlistUrlInput.value = 'https://www.youtube.com/playlist?list=PL_SAMPLE';
});