const loginSection = document.getElementById('loginSection');
const dashboard = document.getElementById('dashboard');

const loginForm = document.getElementById('loginForm');
const uploadForm = document.getElementById('uploadForm');

const loginMessage = document.getElementById('loginMessage');
const uploadMessage = document.getElementById('uploadMessage');
const recordingsList = document.getElementById('recordingsList');

const loginButton = document.getElementById('loginButton');
const uploadButton = document.getElementById('uploadButton');

function showMessage(element, message, success = false) {
  element.textContent = message;
  element.style.color = success ? '#35eaff' : '#ff8585';
}

function showDashboard(isLoggedIn) {
  loginSection.hidden = isLoggedIn;
  dashboard.hidden = !isLoggedIn;
}

function getErrorMessage(error) {
  return error?.message || 'حدث خطأ غير معروف.';
}

// تسجيل الدخول
loginForm.addEventListener('submit', async (event) => {
  event.preventDefault();

  loginButton.disabled = true;
  loginButton.textContent = 'جاري تسجيل الدخول...';

  const email = document.getElementById('email').value.trim();
  const password = document.getElementById('password').value;

  try {
    const { error } = await db.auth.signInWithPassword({
      email,
      password
    });

    if (error) throw error;

    showMessage(loginMessage, 'تم تسجيل الدخول بنجاح', true);
    await loadRecordings();

  } catch (error) {
    showMessage(loginMessage, getErrorMessage(error));
  } finally {
    loginButton.disabled = false;
    loginButton.textContent = 'تسجيل الدخول';
  }
});

// تسجيل الخروج
document.getElementById('logoutButton').addEventListener('click', async () => {
  const { error } = await db.auth.signOut();

  if (error) {
    alert(getErrorMessage(error));
    return;
  }

  showDashboard(false);
  loginForm.reset();
});

// رفع تسجيل صوتي
uploadForm.addEventListener('submit', async (event) => {
  event.preventDefault();

  const title = document.getElementById('recordTitle').value.trim();
  const category = document.getElementById('recordCategory').value;
  const file = document.getElementById('audioFile').files[0];

  if (!title || !file) {
    showMessage(uploadMessage, 'اكتب العنوان واختر ملف MP3.');
    return;
  }

  if (!['rare', 'readings'].includes(category)) {
    showMessage(uploadMessage, 'القسم المختار غير صحيح.');
    return;
  }

  if (!file.name.toLowerCase().endsWith('.mp3')) {
    showMessage(uploadMessage, 'اختر ملفًا بامتداد MP3 فقط.');
    return;
  }

  if (file.size > 50 * 1024 * 1024) {
    showMessage(uploadMessage, 'حجم الملف أكبر من 50 ميجابايت.');
    return;
  }

  uploadButton.disabled = true;
  uploadButton.textContent = 'جاري رفع التسجيل...';

  const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
  const path = `${Date.now()}-${safeName}`;

  let uploaded = false;

  try {
    const { error: uploadError } = await db.storage
      .from('audio')
      .upload(path, file, {
        contentType: 'audio/mpeg',
        upsert: false
      });

    if (uploadError) throw uploadError;

    uploaded = true;

    const { error: insertError } = await db
      .from('recordings')
      .insert({
        title,
        category,
        audio_path: path,
        is_published: false
      });

    if (insertError) throw insertError;

    showMessage(
      uploadMessage,
      'تم رفع التسجيل وحفظه. التسجيل مخفي حتى تنشره.',
      true
    );

    uploadForm.reset();
    await loadRecordings();

  } catch (error) {
    showMessage(uploadMessage, getErrorMessage(error));

    // حذف الملف إذا فشل حفظ بياناته
    if (uploaded) {
      await db.storage.from('audio').remove([path]);
    }

  } finally {
    uploadButton.disabled = false;
    uploadButton.textContent = 'رفع التسجيل';
  }
});

// عرض التسجيلات
async function loadRecordings() {
  recordingsList.textContent = 'جاري تحميل التسجيلات...';

  const { data, error } = await db
    .from('recordings')
    .select('*')
    .order('created_at', { ascending: false });

  if (error) {
    recordingsList.textContent = 'تعذر تحميل التسجيلات: ' + error.message;
    return;
  }

  recordingsList.replaceChildren();

  if (!data || data.length === 0) {
    recordingsList.textContent = 'لا توجد تسجيلات حتى الآن.';
    return;
  }

  data.forEach((record) => {
    const card = document.createElement('div');
    card.style.cssText = `
      padding:16px;
      margin:12px 0;
      background:#070e22;
      border:1px solid rgba(53,234,255,.18);
      border-radius:14px;
    `;

    const title = document.createElement('h3');
    title.textContent = record.title;
    title.style.margin = '0 0 8px';

    const info = document.createElement('p');
    info.textContent =
      `القسم: ${record.category === 'rare' ? 'تسجيلات نادرة' : 'قراءات مختلفة'} | ` +
      `الحالة: ${record.is_published ? 'منشور' : 'مخفي'}`;

    const publishButton = document.createElement('button');
    publishButton.textContent = record.is_published ? 'إخفاء التسجيل' : 'نشر التسجيل';
    publishButton.dataset.action = 'publish';
    publishButton.dataset.id = record.id;
    publishButton.className = 'secondary-button';

    const editButton = document.createElement('button');
    editButton.textContent = 'تعديل العنوان والقسم';
    editButton.dataset.action = 'edit';
    editButton.dataset.id = record.id;
    editButton.className = 'secondary-button';

    const deleteButton = document.createElement('button');
    deleteButton.textContent = 'حذف التسجيل';
    deleteButton.dataset.action = 'delete';
    deleteButton.dataset.id = record.id;
    deleteButton.style.background = '#8b2635';
    deleteButton.style.color = 'white';

    card.append(title, info, publishButton, editButton, deleteButton);
    recordingsList.appendChild(card);
  });
}

// تنفيذ أزرار التسجيلات
recordingsList.addEventListener('click', async (event) => {
  const button = event.target.closest('button[data-action]');

  if (!button) return;

  const id = button.dataset.id;
  const action = button.dataset.action;

  button.disabled = true;

  try {
    const { data: record, error: findError } = await db
      .from('recordings')
      .select('*')
      .eq('id', id)
      .single();

    if (findError) throw findError;

    if (action === 'publish') {
      const { error } = await db
        .from('recordings')
        .update({ is_published: !record.is_published })
        .eq('id', id);

      if (error) throw error;
    }

    if (action === 'edit') {
      const newTitle = prompt('اكتب عنوان التسجيل الجديد:', record.title);

      if (newTitle === null) return;

      if (!newTitle.trim()) {
        alert('العنوان لا يمكن أن يكون فارغًا.');
        return;
      }

      const newCategory = prompt(
        'اكتب rare للتسجيلات النادرة أو readings للقراءات المختلفة:',
        record.category
      );

      if (newCategory === null) return;

      if (!['rare', 'readings'].includes(newCategory.trim())) {
        alert('القسم غير صحيح.');
        return;
      }

      const { error } = await db
        .from('recordings')
        .update({
          title: newTitle.trim(),
          category: newCategory.trim()
        })
        .eq('id', id);

      if (error) throw error;
    }

    if (action === 'delete') {
      const confirmed = confirm(
        'هل أنت متأكد من حذف هذا التسجيل؟ لا يمكن التراجع عن الحذف.'
      );

      if (!confirmed) return;

      // نحذف سجل قاعدة البيانات أولًا
      const { error: deleteError } = await db
        .from('recordings')
        .delete()
        .eq('id', id);

      if (deleteError) throw deleteError;

      // ثم نحذف ملف الصوت
      if (record.audio_path) {
        const { error: storageError } = await db.storage
          .from('audio')
          .remove([record.audio_path]);

        if (storageError) {
          alert('تم حذف بيانات التسجيل، لكن تعذر حذف ملف الصوت من التخزين.');
        }
      }
    }

    await loadRecordings();

  } catch (error) {
    alert(getErrorMessage(error));
  } finally {
    button.disabled = false;
  }
});

// زر تحديث القائمة
document.getElementById('refreshButton').addEventListener('click', loadRecordings);

// استعادة جلسة المدير عند فتح الصفحة
async function checkSession() {
  const { data, error } = await db.auth.getSession();

  if (error) {
    showMessage(loginMessage, getErrorMessage(error));
    return;
  }

  const loggedIn = Boolean(data.session);

  showDashboard(loggedIn);

  if (loggedIn) {
    await loadRecordings();
  }
}

checkSession();

// متابعة تسجيل الدخول والخروج
db.auth.onAuthStateChange((event, session) => {
  if (event === 'SIGNED_OUT') {
    showDashboard(false);
  }

  if (event === 'SIGNED_IN' && session) {
    showDashboard(true);
    loadRecordings();
  }
});
