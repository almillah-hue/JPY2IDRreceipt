/**
 * JPY2IDR Store Name Romanization Utility
 *
 * Converts the Japanese branch/location suffix of a store name (e.g. 船橋習志野台店)
 * into readable Romaji (e.g. Funabashi Narashinodai Branch) for elegant display,
 * while leaving the main brand part (or non-branch names) intact.
 */

const KANJI_PLACE_MAP: { [key: string]: string } = {
  // Common branch suffixes / indicators
  '支店': ' Branch',
  '店': ' Branch',
  '店舗': ' Store',
  '営業所': ' Office',
  '本店': ' Head Office',
  '丁目': '-chome',
  '号店': ' No. ',

  // Common station gates / exits / directions
  '駅前': 'Ekimae',
  '西口': 'Nishiguchi',
  '東口': 'Higashiguchi',
  '南口': 'Minamiguchi',
  '北口': 'Kitaguchi',
  '中央口': 'Chuoguchi',

  // Places & Kanji components
  '船橋習志野台': 'Funabashi Narashinodai',
  '船橋': 'Funabashi',
  '習志野台': 'Narashinodai',
  '習志野': 'Narashino',
  '恵比寿': 'Ebisu',
  '渋谷': 'Shibuya',
  '新宿': 'Shinjuku',
  '池袋': 'Ikebukuro',
  '東京': 'Tokyo',
  '秋葉原': 'Akihabara',
  '銀座': 'Ginza',
  '品川': 'Shinagawa',
  '六本木': 'Roppongi',
  '上野': 'Ueno',
  '浅草': 'Asakusa',
  '新橋': 'Shimbashi',
  '日本橋': 'Nihonbashi',
  '目黒': 'Meguro',
  '五反田': 'Gotanda',
  '大崎': 'Osaki',
  '大井町': 'Ooimachi',
  '蒲田': 'Kamata',
  '中目黒': 'Nakameguro',
  '自由が丘': 'Jiyugaoka',
  '二子玉川': 'Futakotamagawa',
  '三軒茶屋': 'Sangenjaya',
  '下北沢': 'Shimokitazawa',
  '吉祥寺': 'Kichijoji',
  '中野': 'Nakano',
  '高田馬場': 'Takadanobaba',
  '赤坂': 'Akasaka',
  '有楽町': 'Yurakucho',
  '大手町': 'Otemachi',
  '神田': 'Kanda',
  '御茶ノ水': 'Ochanomizu',
  '水道橋': 'Suidobashi',
  '飯田橋': 'Iidabashi',
  '市ヶ谷': 'Ichigaya',
  '四ツ谷': 'Yotsuya',
  '信濃町': 'Shinanomachi',
  '千駄ヶ谷': 'Sendagaya',
  '代々木': 'Yoyogi',
  '原宿': 'Harajuku',
  '大久保': 'Okubo',
  '新大久保': 'Shin-Okubo',
  '高円寺': 'Koenji',
  '阿佐ヶ谷': 'Asagaya',
  '荻窪': 'Ogikubo',
  '西荻窪': 'Nishi-Ogikubo',
  '三鷹': 'Mitaka',
  '武蔵境': 'Musashisakai',
  '東小金井': 'Higashi-Koganei',
  '武蔵小金井': 'Musashi-Koganei',
  '国分寺': 'Kokubunji',
  '西国分寺': 'Nishi-Kokubunji',
  '国立': 'Kunitachi',
  '立川': 'Tachikawa',
  '日野': 'Hino',
  '豊田': 'Toyoda',
  '八王子': 'Hachioji',
  '高尾': 'Takao',
  '調布': 'Chofu',
  '府中': 'Fuchu',
  '町田': 'Machida',
  '多摩': 'Tama',
  '川崎': 'Kawasaki',
  '横浜': 'Yokohama',
  '千葉': 'Chiba',
  '浦安': 'Urayasu',
  '市川': 'Ichikawa',
  '松戸': 'Matsudo',
  '柏': 'Kashiwa',
  '埼玉': 'Saitama',
  '大宮': 'Omiya',
  '浦和': 'Urawa',
  '川口': 'Kawaguchi',
  '所沢': 'Tokorozawa',
  '川越': 'Kawagoe',
  '梅田': 'Umeda',
  '難波': 'Namba',
  '心斎橋': 'Shinsaibashi',
  '天王寺': 'Tennoji',
  '京都': 'Kyoto',
  '神戸': 'Kobe',
  '名古屋': 'Nagoya',
  '栄': 'Sakae',
  '福岡': 'Fukuoka',
  '天神': 'Tenjin',
  '博多': 'Hakata',
  '札幌': 'Sapporo',
  '仙台': 'Sendai',
  '広島': 'Hiroshima',
  '金沢': 'Kanazawa',
  '那覇': 'Naha',

  // Common Kanji parts in places
  '北': 'Kita',
  '南': 'Minami',
  '東': 'Higashi',
  '西': 'Nishi',
  '中央': 'Chuo',
  '口': 'guchi',
  '前': 'mae',
  '駅': 'eki',
  '山': 'yama',
  '川': 'kawa',
  '野': 'no',
  '谷': 'tani',
  '岡': 'oka',
  '崎': 'saki',
  '島': 'shima',
  '田': 'da',
  '戸': 'to',
  '沢': 'zawa',
  '瀬': 'se',
  '石': 'ishi',
  '岩': 'iwa',
  '森': 'mori',
  '木': 'ki',
  '林': 'hayashi',
  '原': 'hara',
  '坂': 'saka',
  '関': 'seki',
  '津': 'tsu',
  '新': 'Shin-',
  '本': 'Hon',
  '大': 'O',
  '小': 'Ko',
  '中': 'Naka',
  '上': 'Kami',
  '下': 'Shimo',
  '三': 'Mi',
  '四': 'Yo',
  '五': 'Go',
  '六': 'Roku',
  '七': 'Nana',
  '八': 'Hachi',
  '九': 'Kyu',
  '十': 'Ju',
};

const SYLLABLES: { [key: string]: string } = {
  // Hiragana
  'あ': 'a', 'い': 'i', 'う': 'u', 'え': 'e', 'お': 'o',
  'か': 'ka', 'き': 'ki', 'く': 'ku', 'け': 'ke', 'こ': 'ko',
  'さ': 'sa', 'し': 'shi', 'す': 'su', 'せ': 'se', 'そ': 'so',
  'た': 'ta', 'ち': 'chi', 'つ': 'tsu', 'て': 'te', 'と': 'to',
  'な': 'na', 'に': 'ni', 'ぬ': 'nu', 'ね': 'ne', 'の': 'no',
  'は': 'ha', 'ひ': 'hi', 'ふ': 'fu', 'へ': 'he', 'ほ': 'ho',
  'ま': 'ma', 'み': 'mi', 'む': 'mu', 'め': 'me', 'も': 'mo',
  'や': 'ya', 'ゆ': 'yu', 'よ': 'yo',
  'ら': 'ra', 'り': 'ri', 'る': 'ru', 'れ': 're', 'ろ': 'ro',
  'わ': 'wa', 'を': 'o', 'ん': 'n',
  'が': 'ga', 'ぎ': 'gi', 'ぐ': 'gu', 'げ': 'ge', 'ご': 'go',
  'ざ': 'za', 'じ': 'ji', 'ず': 'zu', 'ぜ': 'ze', 'ぞ': 'zo',
  'だ': 'da', 'ぢ': 'ji', 'づ': 'zu', 'で': 'de', 'ど': 'do',
  'ば': 'ba', 'び': 'bi', 'ぶ': 'bu', 'べ': 'be', 'ぼ': 'bo',
  'ぱ': 'pa', 'ぴ': 'pi', 'ぷ': 'pu', 'ぺ': 'pe', 'ぽ': 'po',
  
  // Katakana
  'ア': 'a', 'イ': 'i', 'ウ': 'u', 'エ': 'e', 'オ': 'o',
  'カ': 'ka', 'キ': 'ki', 'ク': 'ku', 'ケ': 'ke', 'コ': 'ko',
  'サ': 'sa', 'シ': 'shi', 'ス': 'su', 'セ': 'se', 'ソ': 'so',
  'タ': 'ta', 'チ': 'chi', 'ツ': 'tsu', 'テ': 'te', 'ト': 'to',
  'ナ': 'na', 'ニ': 'ni', 'ヌ': 'nu', 'ネ': 'ne', 'ノ': 'no',
  'ハ': 'ha', 'ヒ': 'hi', 'フ': 'fu', 'ヘ': 'he', 'ホ': 'ho',
  'マ': 'ma', 'ミ': 'mi', 'ム': 'mu', 'メ': 'me', 'モ': 'mo',
  'ヤ': 'ya', 'ユ': 'yu', 'ヨ': 'yo',
  'ラ': 'ra', 'リ': 'ri', 'ル': 'ru', 'レ': 're', 'ロ': 'ro',
  'ワ': 'wa', 'ヲ': 'o', 'ン': 'n',
  'ガ': 'ga', 'ギ': 'gi', 'グ': 'gu', 'ゲ': 'ge', 'ゴ': 'go',
  'ザ': 'za', 'ジ': 'ji', 'ズ': 'zu', 'ゼ': 'ze', 'ゾ': 'zo',
  'ダ': 'da', 'ヂ': 'ji', 'ヅ': 'zu', 'デ': 'de', 'ド': 'do',
  'バ': 'ba', 'ビ': 'bi', 'ブ': 'bu', 'ベ': 'be', 'ボ': 'bo',
  'パ': 'pa', 'ピ': 'pi', 'プ': 'pu', 'ペ': 'pe', 'ポ': 'po',

  // Small kana modifiers & common combinations
  'きゃ': 'kya', 'きゅ': 'kyu', 'きょ': 'kyo',
  'しゃ': 'sha', 'しゅ': 'shu', 'しょ': 'sho',
  'ちゃ': 'cha', 'ちゅ': 'chu', 'ちょ': 'cho',
  'にゃ': 'nya', 'にゅ': 'nyu', 'にょ': 'nyo',
  'ひゃ': 'hya', 'ひゅ': 'hyu', 'ひょ': 'hyo',
  'みゃ': 'mya', 'みゅ': 'myu', 'みょ': 'myo',
  'りゃ': 'rya', 'りゅ': 'ryu', 'りょ': 'ryo',
  'ぎゃ': 'gya', 'ぎゅ': 'gyu', 'ぎょ': 'gyo',
  'じゃ': 'ja', 'じゅ': 'ju', 'じょ': 'jo',
  'びゃ': 'bya', 'びゅ': 'byu', 'びょ': 'byo',
  'ぴゃ': 'pya', 'ぴゅ': 'pyu', 'ぴょ': 'pyo',
  'キャ': 'kya', 'キュ': 'kyu', 'キョ': 'kyo',
  'シャ': 'sha', 'シュ': 'shu', 'ショ': 'sho',
  'チャ': 'cha', 'チュ': 'chu', 'チョ': 'cho',
  'ニャ': 'nya', 'ニュ': 'nyu', 'ニョ': 'nyo',
  'ヒャ': 'hya', 'ヒュ': 'hyu', 'ヒョ': 'hyo',
  'ミャ': 'mya', 'ミュ': 'myu', 'ミョ': 'myo',
  'リャ': 'rya', 'リュ': 'ryu', 'リョ': 'ryo',
  'ギャ': 'gya', 'ギュ': 'gyu', 'ギョ': 'gyo',
  'ジャ': 'ja', 'ジュ': 'ju', 'ジョ': 'jo',
  'ビャ': 'bya', 'ビュ': 'byu', 'ビョ': 'byo',
  'ピャ': 'pya', 'ピュ': 'pyu', 'ピョ': 'pyo',
  
  'ゃ': 'ya', 'ゅ': 'yu', 'ょ': 'yo',
  'ャ': 'ya', 'ュ': 'yu', 'ョ': 'yo',
  'っ': 't', 'ッ': 't', 'ー': '',
};

export function getDisplayStoreName(storeName: string): string {
  if (!storeName) return "";

  // 1. Is there a branch suffix we can target?
  const branchSuffixes = ['支店', '店', '店舗', '営業所', '本店'];
  let suffixUsed = '';
  let foundSuffixIndex = -1;

  for (const suffix of branchSuffixes) {
    foundSuffixIndex = storeName.indexOf(suffix);
    if (foundSuffixIndex !== -1) {
      suffixUsed = suffix;
      break;
    }
  }

  // If no branch suffix found, check if it contains "branch" or similar already
  if (foundSuffixIndex === -1) {
    return storeName;
  }

  // We have a branch suffix. Let's separate the branch part.
  let brandPart = '';
  let branchPartRaw = '';

  const spaceIndex = storeName.lastIndexOf(' ', foundSuffixIndex);
  const ideographicSpaceIndex = storeName.lastIndexOf('　', foundSuffixIndex);
  const lastSpaceIndex = Math.max(spaceIndex, ideographicSpaceIndex);

  if (lastSpaceIndex !== -1) {
    brandPart = storeName.substring(0, lastSpaceIndex).trim();
    branchPartRaw = storeName.substring(lastSpaceIndex + 1, foundSuffixIndex).trim();
  } else {
    // No space. Let's check if there's any Japanese characters starting partway, 
    // or if the string starts with known brands.
    const knownBrands = [
      'マックスバリュ', 'セブン-イレブン', 'ライフ', 'Big-A', 'イオン', 'ユニクロ', 
      'ファミリーマート', 'ローソン', 'ミニストップ', 'デイリーヤマザキ', 'マツモトキヨシ', 
      'ウエルシア', 'サンドラッグ', 'スギ薬局', 'ココカラファイン', 'ドン・キホーテ', 
      '業務スーパー', 'サミット', '成城石井', 'いなげや', 'マルエツ', 'イトーヨーカドー', 
      'ダイエー', 'ヨークマート', 'オーケー', 'オオゼキ', '西友'
    ];

    let brandFound = false;
    for (const brand of knownBrands) {
      if (storeName.startsWith(brand)) {
        brandPart = brand;
        branchPartRaw = storeName.substring(brand.length, foundSuffixIndex).trim();
        brandFound = true;
        break;
      }
    }

    if (!brandFound) {
      branchPartRaw = storeName.substring(0, foundSuffixIndex).trim();
    }
  }

  if (!branchPartRaw) {
    return storeName;
  }

  // 2. Romanize the branchPartRaw
  let romanizedBranch = '';
  
  if (KANJI_PLACE_MAP[branchPartRaw]) {
    romanizedBranch = KANJI_PLACE_MAP[branchPartRaw];
  } else {
    let temp = branchPartRaw;
    
    // Convert 1丁目, 2丁目... to 1-chome, 2-chome...
    temp = temp.replace(/(\d+)丁目/g, '$1-chome');
    temp = temp.replace(/([一二三四五六七八九十]+)丁目/g, (match, p1) => {
      const kanjiNums: { [key: string]: string } = {
        '一': '1', '二': '2', '三': '3', '四': '4', '五': '5',
        '六': '6', '七': '7', '八': '8', '九': '9', '十': '10'
      };
      return `${kanjiNums[p1] || p1}-chome`;
    });

    // Replace largest matched Kanji place names first
    const sortedKeys = Object.keys(KANJI_PLACE_MAP).sort((a, b) => b.length - a.length);
    for (const key of sortedKeys) {
      if (key !== '店' && key !== '支店' && key !== '店舗' && key !== '営業所' && key !== '本店' && key !== '丁目') {
        if (temp.includes(key)) {
          temp = temp.split(key).join(KANJI_PLACE_MAP[key]);
        }
      }
    }

    // Convert any remaining Hiragana/Katakana characters
    let finalChars = '';
    let i = 0;
    while (i < temp.length) {
      const char2 = temp.substring(i, i + 2);
      const char1 = temp.charAt(i);

      if (SYLLABLES[char2] !== undefined) {
        finalChars += SYLLABLES[char2];
        i += 2;
      } else if (SYLLABLES[char1] !== undefined) {
        finalChars += SYLLABLES[char1];
        i += 1;
      } else {
        finalChars += char1;
        i += 1;
      }
    }

    // Ensure first letter of each word in finalChars is capitalized
    romanizedBranch = finalChars
      .replace(/([a-zA-Z]+)/g, (match) => match.charAt(0).toUpperCase() + match.slice(1))
      .trim();
  }

  // Format suffix
  let suffixDisplay = ' Branch';
  if (suffixUsed === '支店') suffixDisplay = ' Branch';
  if (suffixUsed === '店舗') suffixDisplay = ' Store';
  if (suffixUsed === '営業所') suffixDisplay = ' Office';
  if (suffixUsed === '本店') suffixDisplay = ' Head Office';

  if (romanizedBranch) {
    romanizedBranch = romanizedBranch
      .replace(/(\d+)/g, ' $1')
      .replace(/\s+/g, ' ')
      .trim();

    const displayBranch = romanizedBranch + suffixDisplay;
    if (brandPart) {
      return `${brandPart} ${displayBranch}`;
    } else {
      return displayBranch;
    }
  }

  return storeName;
}
