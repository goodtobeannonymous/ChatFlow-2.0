const $ = (s) => document.querySelector(s);
const $$ = (s) => [...document.querySelectorAll(s)];
let archives = [];
let activeArchive = null;
let activeScreen = "archives";

const themes = ["liquid", "amoled", "pearl", "aurora", "forest"];
const dateRe = /^(\d{1,2}\/\d{1,2}\/\d{2,4}),?\s+(\d{1,2}:\d{2}(?::\d{2})?\s*[AP]M)\s+-\s+(.+?):\s?(.*)$/i;

function safe(value) {
  return String(value).replace(/[&<>"']/g, c => ({
    "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;"
  }[c]));
}
function normalizeName(name) {
  return name.replace(/\s*\([^)]*\)\s*/g, " ").replace(/\s+/g, " ").trim() || name.trim();
}
function parseDate(dateText, timeText) {
  const [a,b,c] = dateText.split("/").map(Number);
  const year = c < 100 ? 2000 + c : c;
  let month = a, day = b;
  if (a > 12) { day = a; month = b; }
  const match = timeText.trim().match(/^(\d{1,2}):(\d{2})(?::(\d{2}))?\s*(AM|PM)$/i);
  if (!match) return new Date(year, month - 1, day);
  let hour = Number(match[1]) % 12;
  if (match[4].toUpperCase() === "PM") hour += 12;
  return new Date(year, month - 1, day, hour, Number(match[2]), Number(match[3] || 0));
}
function parseChat(text) {
  const output = [];
  let last = null;
  for (const line of text.replace(/^\uFEFF/, "").split(/\r?\n/)) {
    const match = line.match(dateRe);
    if (match) {
      last = { date: parseDate(match[1], match[2]), raw: match[3].trim(), name: normalizeName(match[3].trim()), text: match[4] || "" };
      output.push(last);
    } else if (last) {
      last.text += (last.text ? "\n" : "") + line;
    }
  }
  return output.filter(m => m.date instanceof Date && !Number.isNaN(m.date.getTime()));
}
function formatDate(date) { return date.toLocaleDateString(undefined, {day:"numeric", month:"short", year:"numeric"}); }
function formatTime(date) { return date.toLocaleTimeString(undefined, {hour:"numeric", minute:"2-digit"}); }
function setScreen(name) {
  activeScreen = name;
  $$(".screen").forEach(screen => screen.classList.toggle("active", screen.id === name));
  $$(".dock-item").forEach(button => button.classList.toggle("active", button.dataset.screen === name));
  if (name === "insights") updateInsights();
}
function openArchiveDB() {
  return new Promise((resolve, reject) => {
    if (!("indexedDB" in window)) return reject(new Error("IndexedDB unavailable"));
    const request = indexedDB.open("ChatFlowAlpha1", 1);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains("archives")) db.createObjectStore("archives", { keyPath: "id" });
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}
async function saveArchive(archive) {
  const db = await openArchiveDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction("archives", "readwrite");
    tx.objectStore("archives").put({
      ...archive,
      messages: archive.messages.map(m => ({...m, date:m.date.toISOString()}))
    });
    tx.oncomplete = () => { db.close(); resolve(); };
    tx.onerror = () => { db.close(); reject(tx.error); };
  });
}
async function loadArchives() {
  try {
    const db = await openArchiveDB();
    archives = await new Promise((resolve, reject) => {
      const tx = db.transaction("archives", "readonly");
      const request = tx.objectStore("archives").getAll();
      request.onsuccess = () => resolve(request.result.map(a => ({...a, messages:a.messages.map(m => ({...m, date:new Date(m.date)}))})));
      request.onerror = () => reject(request.error);
    });
    db.close();
  } catch (_) { archives = []; }
  renderArchives();
  updateInsights();
}
function renderArchives() {
  $("#archiveCount").textContent = String(archives.length);
  if (!archives.length) {
    $("#archiveList").innerHTML = '<div class="empty-card"><div class="empty-icon">⌁</div><b>Your archive starts here</b><span>Import a chat export to see it appear in this space.</span></div>';
    return;
  }
  $("#archiveList").innerHTML = archives.map(a => {
    const last = a.messages[a.messages.length - 1];
    const people = [...new Set(a.messages.map(m => m.name))];
    return `<button class="archive-card" data-open="${safe(a.id)}"><span class="archive-avatar">${safe((a.name || "C").slice(0,1).toUpperCase())}</span><span class="archive-info"><b>${safe(a.name)}</b><small>${safe(last ? last.text.slice(0,70) : "No messages")} · ${a.messages.length.toLocaleString()} messages</small></span><span class="archive-arrow">›</span></button>`;
  }).join("");
  $$("[data-open]").forEach(button => button.addEventListener("click", () => openArchive(button.dataset.open)));
}
function openArchive(id) {
  activeArchive = archives.find(a => a.id === id);
  if (!activeArchive) return;
  $("#readerTitle").textContent = activeArchive.name;
  $("#readerSubtitle").textContent = `${activeArchive.messages.length.toLocaleString()} messages · stored locally`;
  $("#chatSearch").value = "";
  renderMessages(activeArchive.messages);
  setScreen("reader");
}
function renderMessages(messages) {
  const selected = messages.slice(-180);
  if (!selected.length) { $("#messages").innerHTML = '<div class="empty-card">No matching messages.</div>'; return; }
  $("#messages").innerHTML = selected.map((m, index) => {
    const previous = selected[index - 1];
    const date = formatDate(m.date);
    const separator = !previous || formatDate(previous.date) !== date ? `<div class="day-separator">${safe(date)}</div>` : "";
    return `${separator}<div class="message-row"><span class="message-name">${safe(m.name)}</span><div class="bubble">${safe(m.text)}</div><span class="message-time">${safe(formatTime(m.date))}</span></div>`;
  }).join("");
  $("#messages").scrollTop = $("#messages").scrollHeight;
}
function updateInsights() {
  const messages = activeArchive ? activeArchive.messages : archives.flatMap(a => a.messages);
  $("#totalMessages").textContent = messages.length.toLocaleString();
  $("#participantCount").textContent = new Set(messages.map(m => m.name)).size.toLocaleString();
}
function searchAll(query) {
  const q = query.trim().toLowerCase();
  if (!q) { $("#searchResults").textContent = "Type a word or phrase to search your archives."; return; }
  const hits = [];
  archives.forEach(a => a.messages.forEach(m => {
    if (m.text.toLowerCase().includes(q) || m.name.toLowerCase().includes(q)) hits.push({archive:a, message:m});
  }));
  $("#searchResults").innerHTML = hits.length ? hits.slice(0,60).map(hit => `<button class="archive-card search-hit" data-hit="${safe(hit.archive.id)}"><span class="archive-avatar">${safe(hit.message.name.slice(0,1).toUpperCase())}</span><span class="archive-info"><b>${safe(hit.archive.name)} · ${safe(hit.message.name)}</b><small>${safe(hit.message.text.slice(0,100))}</small></span></button>`).join("") : "No matching messages found.";
  $$("[data-hit]").forEach(button => button.addEventListener("click", () => openArchive(button.dataset.hit)));
}
$("#chatFile").addEventListener("change", async event => {
  const file = event.target.files && event.target.files[0];
  if (!file) return;
  $("#importStatus").textContent = `Reading ${file.name}…`;
  try {
    const text = await file.text();
    const messages = parseChat(text);
    if (!messages.length) {
      $("#importStatus").textContent = "No supported timestamped messages were found in this file.";
      return;
    }
    const archive = {id:`${Date.now()}-${Math.random().toString(16).slice(2)}`, name:file.name.replace(/\.txt$/i,""), importedAt:new Date().toISOString(), messages};
    archives.unshift(archive);
    try {
      await saveArchive(archive);
      $("#importStatus").textContent = `${messages.length.toLocaleString()} messages imported and saved on this device.`;
    } catch (_) {
      $("#importStatus").textContent = "Imported for this session, but local archive storage was unavailable.";
    }
    renderArchives();
    openArchive(archive.id);
  } catch (error) {
    $("#importStatus").textContent = "Could not read this file. Please try another text export.";
  }
  event.target.value = "";
});
$$(".dock-item").forEach(button => button.addEventListener("click", () => setScreen(button.dataset.screen)));
$("#quickAppearance").addEventListener("click", () => setScreen("appearance"));
$("#readerBack").addEventListener("click", () => setScreen("archives"));
$("#globalSearch").addEventListener("input", event => searchAll(event.target.value));
$("#chatSearch").addEventListener("input", event => {
  if (!activeArchive) return;
  const q = event.target.value.trim().toLowerCase();
  renderMessages(q ? activeArchive.messages.filter(m => m.text.toLowerCase().includes(q) || m.name.toLowerCase().includes(q)) : activeArchive.messages);
});
$$(".theme-choice").forEach(button => button.addEventListener("click", () => {
  const theme = button.dataset.theme;
  if (!themes.includes(theme)) return;
  document.body.dataset.theme = theme;
  localStorage.setItem("chatflow-alpha1-theme", theme);
  $$(".theme-choice").forEach(item => item.classList.toggle("selected", item === button));
}));
const savedTheme = localStorage.getItem("chatflow-alpha1-theme") || "liquid";
document.body.dataset.theme = themes.includes(savedTheme) ? savedTheme : "liquid";
$$(".theme-choice").forEach(button => button.classList.toggle("selected", button.dataset.theme === document.body.dataset.theme));
loadArchives();
updateInsights();
