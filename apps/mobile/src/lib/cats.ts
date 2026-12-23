/** Quiz topics: [id, icon, ar, fr, en]. Kept free of data imports so the admin panel can share it. */
export const QUIZ_CATS = [
  ['quran', 'book-open-page-variant', 'القرآن الكريم', 'Le Coran', 'The Quran'], ['prophets', 'account-star', 'الأنبياء والرسل', 'Prophètes', 'Prophets'],
  ['seerah', 'map-marker-path', 'السيرة النبوية', 'Sira', 'Seerah'], ['sahaba', 'account-group', 'الصحابة', 'Compagnons', 'Companions'],
  ['fiqh', 'scale-balance', 'الفقه والعبادات', 'Fiqh et adorations', 'Fiqh & worship'], ['aqeedah', 'shield-star', 'العقيدة', 'Croyance', 'Creed'],
  ['hadith', 'format-quote-close', 'الحديث الشريف', 'Hadith', 'Hadith'], ['history', 'castle', 'التاريخ الإسلامي', 'Histoire', 'Islamic history'],
  ['ramadan', 'moon-waning-crescent', 'رمضان والصيام', 'Ramadan et jeûne', 'Ramadan & fasting'], ['general', 'lightbulb-on', 'معلومات عامة', 'Culture générale', 'General'],
] as const;
