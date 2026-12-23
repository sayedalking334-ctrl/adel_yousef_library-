const loginSection = document.getElementById('loginSection');
const dashboard = document.getElementById('dashboard');

const loginForm = document.getElementById('loginForm');
const signupForm = document.getElementById('signupForm');
const uploadForm = document.getElementById('uploadForm');

const loginMessage = document.getElementById('loginMessage');
const signupMessage = document.getElementById('signupMessage');
const uploadMessage = document.getElementById('uploadMessage');
const recordingsList = document.getElementById('recordingsList');

const loginButton = document.getElementById('loginButton');
const signupButton = document.getElementById('signupButton');
const uploadButton = document.getElementById('uploadButton');

let currentUser = null;
let currentRole = null;

const CATEGORY_LABELS = {
  rare: 'تسجيلات نادرة',
  qaloon: 'قالون عن نافع',
  warsh: 'ورش عن نافع',
  bazzi: 'البزي عن ابن كثير',
  qunbul: 'قنبل عن ابن كثير',
  douri: 'الدوري عن أبي عمرو البصري',
  sousi: 'السوسي عن أبي عمرو البصري',
  shuba: 'شعبة عن عاصم',
  hafs: 'حفص عن عاصم',
  readings: 'قراءات قديمة'
};

const VALID_CATEGORIES = Object.keys(CATEGORY_LABELS);

function showMessage(element, message, success = false) {
  if (!element) return;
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

function isAdmin() {
  return currentRole === 'admin';
}

function canManage(record) {
  return isAdmin() || record.created_by === currentUser?.id;
}

// تحميل بيانات الحساب وتحديد الصلاحية من قاعدة البيانات
async function initializeUser() {
  const { data: userData, error: userError } = await db.auth.getUser();

  if (userError || !userData.user) {
    throw userError || new Error('تعذر التحقق من الحساب.');
  }

  currentUser = userData.user;

  const { data: profile, error: profileError } = await db
    .from('profiles')
    .select('role')
    .eq('id', currentUser.id)
    .single();

  if (profileError) {
    throw new Error('تعذر قراءة صلاحيات الحساب: ' + profileError.message);
  }

  if (!['admin', 'contributor'].includes(profile.role)) {
    throw new Error('نوع الحساب غير معروف.');
  }

  currentRole = profile.role;

  let roleInfo = document.getElementById('roleInfo');

  if (!roleInfo) {
    roleInfo = document.createElement('p');
    roleInfo.id = 'roleInfo';
    roleInfo.style.cssText = 'color:#35eaff;margin:10px 0;font-weight:bold;';
    dashboard.querySelector('.dashboard-heading')?.appendChild(roleInfo);
  }

  roleInfo.textContent = isAdmin()
    ? 'الصلاحية: المدير'
    : 'الصلاحية: مساهم';

  showDashboard(true);
  await loadRecordings();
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

    await initializeUser();
    showMessage(loginMessage, 'تم تسجيل الدخول بنجاح.', true);

  } catch (error) {
    currentUser = null;
    currentRole = null;
    showDashboard(false);
    showMessage(loginMessage, getErrorMessage(error));

  } finally {
    loginButton.disabled = false;
    loginButton.textContent = 'تسجيل الدخول';
  }
});

// إنشاء حساب مساهم جديد
signupForm.addEventListener('submit', async (event) => {
  event.preventDefault();

  signupButton.disabled = true;
  signupButton.textContent = 'جاري إنشاء الحساب...';

  const email = document.getElementById('signupEmail').value.trim();
  const password = document.getElementById('signupPassword').value;

  try {
    const { data, error } = await db.auth.signUp({
      email,
      password
    });

    if (error) throw error;

    if (data.session) {
      await initializeUser();
      showMessage(signupMessage, 'تم إنشاء الحساب بنجاح. يمكنك البدء الآن.', true);
    } else {
      showMessage(
        signupMessage,
        'تم إرسال طلب إنشاء الحساب. راجع بريدك الإلكتروني إذا طُلب منك تأكيده.',
        true
      );
    }

    signupForm.reset();

  } catch (error) {
    showMessage(signupMessage, getErrorMessage(error));

  } finally {
    signupButton.disabled = false;
    signupButton.textContent = 'إنشاء حساب مساهم';
  }
});

// تسجيل الخروج
document.getElementById('logoutButton').addEventListener('click', async () => {
  const { error } = await db.auth.signOut();

  if (error) {
    alert(getErrorMessage(error));
    return;
  }

  currentUser = null;
  currentRole = null;
  showDashboard(false);
  loginForm.reset();
});

// رفع تسجيل صوتي
uploadForm.addEventListener('submit', async (event) => {
  event.preventDefault();

  if (!currentUser || !currentRole) {
    showMessage(uploadMessage, 'سجّل الدخول أولًا.');
    return;
  }

  const title = document.getElementById('recordTitle').value.trim();
  const category = document.getElementById('recordCategory').value;
  const file = document.getElementById('audioFile').files[0];

  if (!title || !file) {
    showMessage(uploadMessage, 'اكتب العنوان واختر ملف MP3.');
    return;
  }

  if (!VALID_CATEGORIES.includes(category)) {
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
  const path = `${currentUser.id}/${Date.now()}-${safeName}`;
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
        created_by: currentUser.id,
        is_published: currentRole === 'contributor'
      });

    if (insertError) throw insertError;

    showMessage(
      uploadMessage,
      currentRole === 'admin'
        ? 'تم رفع التسجيل. التسجيل مخفي حتى تنشره.'
        : 'تم رفع التسجيل ونشره بنجاح.',
      true
    );

    uploadForm.reset();
    await loadRecordings();

  } catch (error) {
    showMessage(uploadMessage, getErrorMessage(error));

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
      `القسم: ${CATEGORY_LABELS[record.category] || record.category} | ` +
      `الحالة: ${record.is_published ? 'منشور' : 'مخفي'}`;

    card.append(title, info);

    if (canManage(record)) {
      const publishButton = document.createElement('button');
      publishButton.textContent = record.is_published
        ? 'إخفاء التسجيل'
        : 'نشر التسجيل';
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

      card.append(publishButton, editButton, deleteButton);
    } else {
      const ownerInfo = document.createElement('small');
      ownerInfo.textContent = 'تسجيل منشور لمساهم آخر';
      ownerInfo.style.color = '#9aa8c7';
      card.appendChild(ownerInfo);
    }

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

    if (!canManage(record)) {
      throw new Error('ليس لديك صلاحية لإدارة هذا التسجيل.');
    }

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
        'اكتب رمز القسم: rare أو qaloon أو warsh أو bazzi أو qunbul أو douri أو sousi أو shuba أو hafs:',
        record.category
      );

      if (newCategory === null) return;

      if (!VALID_CATEGORIES.includes(newCategory.trim())) {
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

      const { error: deleteError } = await db
        .from('recordings')
        .delete()
        .eq('id', id);

      if (deleteError) throw deleteError;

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

// استعادة الجلسة عند فتح الصفحة
async function checkSession() {
  const { data, error } = await db.auth.getSession();

  if (error) {
    showMessage(loginMessage, getErrorMessage(error));
    return;
  }

  if (data.session) {
    try {
      await initializeUser();
    } catch (error) {
      showDashboard(false);
      showMessage(loginMessage, getErrorMessage(error));
    }
  } else {
    showDashboard(false);
  }
}

checkSession();

// متابعة تسجيل الخروج
db.auth.onAuthStateChange((event) => {
  if (event === 'SIGNED_OUT') {
    currentUser = null;
    currentRole = null;
    showDashboard(false);
  }
});
