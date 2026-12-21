const rareList = document.getElementById("rareList");
const readingsList = document.getElementById("readingsList");
const searchInput = document.getElementById("searchInput");

let records = [];

function showMessage(container, message) {
  if (!container) return;
  container.replaceChildren();
  const element = document.createElement("div");
  element.className = "empty-message";
  element.textContent = message;
  container.appendChild(element);
}

function createRecordCard(record) {
  const card = document.createElement("div");
  card.className = "record-card";

  const title = document.createElement("h3");
  title.textContent = record.title;
  card.appendChild(title);

  if (!record.audioUrl) {
    const message = document.createElement("p");
    message.className = "empty-message";
    message.textContent = "التسجيل غير متاح حاليًا";
    card.appendChild(message);
    return card;
  }

  const audio = document.createElement("audio");
  audio.controls = true;
  audio.preload = "none";
  audio.src = record.audioUrl;
  audio.className = "record-audio";
  card.appendChild(audio);

  if (record.downloadUrl) {
    const download = document.createElement("a");
    download.href = record.downloadUrl;
    download.className = "download-button";
    download.textContent = "⬇ تحميل التسجيل MP3";
    download.setAttribute("download", "");
    download.rel = "noopener";
    card.appendChild(download);
  }

  return card;
}

function renderList(container, category, searchValue = "") {
  if (!container) return;
  container.replaceChildren();

  const filtered = records.filter(record =>
    record.category === category &&
    record.title.toLowerCase().includes(searchValue.toLowerCase())
  );

  if (!filtered.length) {
    showMessage(container, "ستُضاف التسجيلات قريبًا بإذن الله");
    return;
  }

  filtered.forEach(record =>
    container.appendChild(createRecordCard(record))
  );
}

function renderAll() {
  const searchValue = searchInput?.value.trim() || "";
  renderList(rareList, "rare", searchValue);
  renderList(readingsList, "readings", searchValue);
}

async function loadRecordings() {
  showMessage(rareList, "جاري تحميل التسجيلات...");
  showMessage(readingsList, "جاري تحميل التسجيلات...");

  try {
    const { data, error } = await db
      .from("recordings")
      .select("id, title, category, audio_path, is_published, created_at")
      .eq("is_published", true)
      .order("created_at", { ascending: false });

    if (error) throw error;

    records = await Promise.all((data || []).map(async record => {
      if (!record.audio_path) {
        return { ...record, audioUrl: null, downloadUrl: null };
      }

      const { data: playback, error: playbackError } = await db.storage
        .from("audio")
        .createSignedUrl(record.audio_path, 3600);

      const { data: download, error: downloadError } = await db.storage
        .from("audio")
        .createSignedUrl(record.audio_path, 3600, {
          download: `${record.title}.mp3`
        });

      if (playbackError) console.error("Playback URL error:", playbackError);
      if (downloadError) console.error("Download URL error:", downloadError);

      return {
        ...record,
        audioUrl: playback?.signedUrl || null,
        downloadUrl: download?.signedUrl || null
      };
    }));

    renderAll();
  } catch (error) {
    console.error("Library loading error:", error);
    showMessage(rareList, "تعذر تحميل التسجيلات. حاول تحديث الصفحة.");
    showMessage(readingsList, "تعذر تحميل التسجيلات. حاول تحديث الصفحة.");
  }
}

if (searchInput) {
  searchInput.addEventListener("input", renderAll);
}

loadRecordings();
