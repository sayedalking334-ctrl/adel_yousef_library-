const params = new URLSearchParams(location.search);
const category = params.get('type');

const settings = {
  rare: {
    title: 'التسجيلات النادرة',
    description: 'من الكنوز الصوتية النادرة للشيخ رحمه الله',
    symbol: '۞'
  },
  qaloon: {
    title: 'قالون عن نافع',
    description: 'تسجيلات الشيخ عادل يوسف برواية قالون عن نافع',
    symbol: '۞'
  },
  warsh: {
    title: 'ورش عن نافع',
    description: 'تسجيلات الشيخ عادل يوسف برواية ورش عن نافع',
    symbol: '۞'
  },
  bazzi: {
    title: 'البزي عن ابن كثير',
    description: 'تسجيلات الشيخ عادل يوسف برواية البزي عن ابن كثير',
    symbol: '۞'
  },
  qunbul: {
    title: 'قنبل عن ابن كثير',
    description: 'تسجيلات الشيخ عادل يوسف برواية قنبل عن ابن كثير',
    symbol: '۞'
  },
  douri: {
    title: 'الدوري عن أبي عمرو البصري',
    description: 'تسجيلات الشيخ عادل يوسف برواية الدوري عن أبي عمرو البصري',
    symbol: '۞'
  },
  sousi: {
    title: 'السوسي عن أبي عمرو البصري',
    description: 'تسجيلات الشيخ عادل يوسف برواية السوسي عن أبي عمرو البصري',
    symbol: '۞'
  },
  shuba: {
    title: 'شعبة عن عاصم',
    description: 'تسجيلات الشيخ عادل يوسف برواية شعبة عن عاصم',
    symbol: '۞'
  },
  hafs: {
    title: 'حفص عن عاصم',
    description: 'تسجيلات الشيخ عادل يوسف برواية حفص عن عاصم',
    symbol: '۞'
  },
  readings: {
    title: 'القراءات القديمة',
    description: 'تسجيلات محفوظة من القسم السابق',
    symbol: '✦'
  }
};

const config = settings[category];
const recordsList = document.getElementById('recordsList');
const recordsTotal = document.getElementById('recordsTotal');

let playlist = [];
let currentIndex = -1;

const audio = new Audio();
audio.preload = 'metadata';

const overlay = document.createElement('section');
overlay.className = 'saiko-player-overlay';
overlay.innerHTML = `
  <div class="saiko-player-top">
    <button class="saiko-close" aria-label="إغلاق">✕</button>
    <span>مكتبة الشيخ عادل يوسف</span>
    <span>۞</span>
  </div>
  <div class="saiko-player-content">
    <div class="saiko-cover">
      <img src="assets/sheikh-adel.jpg" alt="الشيخ عادل يوسف رحمه الله">
    </div>
    <div class="saiko-now-label">يُشغّل الآن</div>
    <h2 class="saiko-track-title">عنوان التسجيل</h2>
    <p class="saiko-track-subtitle">فضيلة الشيخ عادل يوسف رحمه الله</p>
    <div class="saiko-timeline">
      <input class="saiko-seek" type="range" min="0" max="100" value="0">
      <div class="saiko-times">
        <span class="saiko-current">00:00</span>
        <span class="saiko-duration">00:00</span>
      </div>
    </div>
    <div class="saiko-controls">
      <button class="saiko-prev" aria-label="السابق">⏮</button>
      <button class="saiko-main-play" aria-label="تشغيل">▶</button>
      <button class="saiko-next" aria-label="التالي">⏭</button>
    </div>
    <div class="saiko-volume-row">
      <span>🔈</span>
      <input class="saiko-volume" type="range" min="0" max="1" step="0.05" value="1">
      <span>🔊</span>
    </div>
    <a class="saiko-download" href="#" download>⬇ تحميل التسجيل MP3</a>
  </div>
  <div class="saiko-player-footer">اللهم اجعل هذا العمل خالصًا لوجهك الكريم</div>
`;

document.body.appendChild(overlay);

const $ = selector => overlay.querySelector(selector);

function formatTime(seconds) {
  if (!Number.isFinite(seconds)) return '00:00';
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${String(m).padStart(2,'0')}:${String(s).padStart(2,'0')}`;
}

function showTrack(index, autoplay = true) {
  if (index < 0 || index >= playlist.length) return;

  currentIndex = index;
  const track = playlist[index];

  audio.pause();
  audio.src = track.url;
  audio.load();

  $('.saiko-track-title').textContent = track.title;
  $('.saiko-seek').value = 0;
  $('.saiko-current').textContent = '00:00';
  $('.saiko-duration').textContent = '00:00';
  $('.saiko-download').href = track.url;
  $('.saiko-download').setAttribute('download', `${track.title}.mp3`);

  overlay.classList.add('active');

  if (autoplay) {
    audio.play().catch(error => console.error('Playback error:', error));
  }
}

function renderRecords() {
  recordsList.replaceChildren();

  playlist.forEach((track, index) => {
    const card = document.createElement('article');
    card.className = 'pro-record-card saiko-track-card';

    const number = document.createElement('div');
    number.className = 'record-number';
    number.textContent = String(index + 1).padStart(2, '0');

    const title = document.createElement('h3');
    title.className = 'pro-record-title';
    title.textContent = track.title;

    const subtitle = document.createElement('p');
    subtitle.className = 'pro-record-subtitle';
    subtitle.textContent = 'فضيلة الشيخ عادل يوسف رحمه الله';

    const listen = document.createElement('button');
    listen.className = 'saiko-listen-button';
    listen.textContent = '▶ استمع الآن';
    listen.type = 'button';
    listen.addEventListener('click', () => showTrack(index));

    const download = document.createElement('a');
    download.className = 'download-button';
    download.textContent = '⬇ تحميل التسجيل MP3';
    download.href = track.url;
    download.setAttribute('download', `${track.title}.mp3`);

    card.append(number, title, subtitle, listen, download);
    recordsList.appendChild(card);
  });
}

$('.saiko-main-play').addEventListener('click', () => {
  if (audio.paused) {
    audio.play().catch(console.error);
  } else {
    audio.pause();
  }
});

$('.saiko-prev').addEventListener('click', () => {
  if (currentIndex > 0) showTrack(currentIndex - 1);
});

$('.saiko-next').addEventListener('click', () => {
  if (currentIndex < playlist.length - 1) showTrack(currentIndex + 1);
});

$('.saiko-close').addEventListener('click', () => {
  audio.pause();
  overlay.classList.remove('active');
});

$('.saiko-seek').addEventListener('input', event => {
  if (Number.isFinite(audio.duration) && audio.duration > 0) {
    audio.currentTime = Number(event.target.value) / 100 * audio.duration;
  }
});

$('.saiko-volume').addEventListener('input', event => {
  audio.volume = Number(event.target.value);
});

audio.addEventListener('play', () => {
  $('.saiko-main-play').textContent = 'Ⅱ';
});

audio.addEventListener('pause', () => {
  $('.saiko-main-play').textContent = '▶';
});

audio.addEventListener('loadedmetadata', () => {
  $('.saiko-duration').textContent = formatTime(audio.duration);
});

audio.addEventListener('timeupdate', () => {
  $('.saiko-current').textContent = formatTime(audio.currentTime);
  if (audio.duration > 0) {
    $('.saiko-seek').value = audio.currentTime / audio.duration * 100;
  }
});

audio.addEventListener('ended', () => {
  if (currentIndex < playlist.length - 1) {
    showTrack(currentIndex + 1);
  } else {
    $('.saiko-main-play').textContent = '▶';
  }
});

async function loadRecords() {
  if (!config) {
    recordsList.textContent = 'القسم المطلوب غير موجود.';
    return;
  }

  document.title = `${config.title} | مكتبة الشيخ عادل يوسف`;
  document.getElementById('pageTitle').textContent = config.title;
  document.getElementById('pageDescription').textContent = config.description;
  document.getElementById('pageSymbol').textContent = config.symbol;

  recordsList.textContent = 'جاري تحميل التسجيلات...';

  try {
    const { data, error } = await db
      .from('recordings')
      .select('id, title, category, audio_path, created_at')
      .eq('category', category)
      .eq('is_published', true)
      .order('created_at', { ascending: false });

    if (error) throw error;

    if (!data || !data.length) {
      recordsTotal.textContent = '0 تسجيل';
      recordsList.textContent = 'لا توجد تسجيلات منشورة في هذا القسم حتى الآن.';
      return;
    }

    playlist = [];

    for (const record of data) {
      const { data: file, error: urlError } = await db.storage
        .from('audio')
        .createSignedUrl(record.audio_path, 3600);

      if (urlError || !file?.signedUrl) {
        console.error('Audio URL error:', urlError);
        continue;
      }

      playlist.push({
        title: record.title,
        url: file.signedUrl
      });
    }

    recordsTotal.textContent = `${playlist.length} تسجيل`;

    if (!playlist.length) {
      recordsList.textContent = 'تعذر تجهيز ملفات الصوت حاليًا.';
      return;
    }

    renderRecords();

  } catch (error) {
    console.error('Loading error:', error);
    recordsList.textContent = 'تعذر تحميل التسجيلات. حاول تحديث الصفحة.';
  }
}

loadRecords();
