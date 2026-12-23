const rareCount = document.getElementById('rareCount');
const readingsCount = document.getElementById('readingsCount');

const RIWAYAT = [
  'qaloon',
  'warsh',
  'bazzi',
  'qunbul',
  'douri',
  'sousi',
  'shuba',
  'hafs'
];

async function loadLibraryCounts() {
  try {
    const { data, error } = await db
      .from('recordings')
      .select('category')
      .eq('is_published', true);

    if (error) throw error;

    const recordings = data || [];

    const rareTotal = recordings.filter(
      record => record.category === 'rare'
    ).length;

    const readingsTotal = recordings.filter(
      record => RIWAYAT.includes(record.category)
    ).length;

    if (rareCount) {
      rareCount.textContent = `${rareTotal} تسجيل`;
    }

    if (readingsCount) {
      readingsCount.textContent = `${readingsTotal} تسجيل`;
    }

  } catch (error) {
    console.error('Library counts error:', error);

    if (rareCount) rareCount.textContent = 'تعذر التحميل';
    if (readingsCount) readingsCount.textContent = 'تعذر التحميل';
  }
}

loadLibraryCounts();
