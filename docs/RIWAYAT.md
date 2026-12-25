# Riwayat: Warsh and Hafs

The app holds two complete, separate mushafs. Neither is derived from the other, and an index, page or verse number is only meaningful inside its own mushaf (`apps/mobile/src/lib/mushaf.ts`).

| | Hafs ‘an ‘Asim | Warsh ‘an Nafi‘ |
|---|---|---|
| Text | QuranEnc, compared with Tanzil | King Fahd Complex, `UthmanicWarsh` v2.1 (2022) |
| Verses | 6236 (Kufan count) | 6214 (later Madinan count) |
| Pages / juz / quarters / sajdas | 604 / 30 / 240 / 15 | 604 / 30 / 240 / 14 |
| Font | Amiri Quran | the Complex's Uthmanic Warsh v2.1 |
| Status | in use since the first version | **hidden from the public until approved** |

## How the Warsh text was checked

`content/warsh.py` rebuilds the files and stops at the first mismatch.

1. The package is pinned by SHA-256. It was downloaded from a **mirror** (`cdn.quran.ws`); the Complex's own address no longer serves it, so the two could not be compared.
2. The package contains the mushaf as a Word document carrying the Complex's digital signature. The signature is valid, dated 2022-09-07, and its certificate chains to a pinned DigiCert root. This is what ties the text to the Complex in spite of the mirror.
3. All 6214 verses of the data file equal the signed document, letter and mark.
4. Verse counts, 604 page starts and 30 juz starts equal those of a second source (`quran-meta`).
5. The table between the two counts (`fromHafs`) equals an independent letter alignment for 6235 of 6236 verses. The exception is the basmala of al-Fatihah: verse 1 in Hafs, unnumbered in this count.

Not verified: the signature inside the font file, and any human reading. **No qira'at specialist has reviewed the text, the numbering or the recitations.**

## Recitations

Labels come from the recordings, not from folder names. Speech recognition was run on verses where the riwayat differ, and the numbering was tested by comparing the length of the files with the verses.

| Folder (EveryAyah) | Reciter | Files | Numbering |
|---|---|---|---|
| `warsh/warsh_yassin_al_jazaery_64kbps` | Yassin Al-Jazaery | 6236 | Hafs count |
| `warsh/warsh_ibrahim_aldosary_128kbps` | Ibrahim Al-Dosary | 6236 | Hafs count |
| `warsh/warsh_Abdul_Basit_128kbps` | Abdul Basit | 6214 | Warsh count, except surahs 26 (one extra file at 210) and 67 (Hafs count) |

`clipsOf` in `reciters.ts` holds this mapping, so a verse shared by two files plays both and a file shared by two verses plays once. The 12 other reciters are Hafs. With no reciter for the riwaya in use, nothing plays and the app says so.

## Rules in the app

- **Default:** Warsh for DZ, MA, TN, LY, MR; Hafs elsewhere. The country is that of the chosen place, or the phone's region if none was chosen; never the network address. A choice made by hand always wins.
- Someone already reading is never moved: a card suggests the change, once per country.
- **Kept when switching:** bookmarks, favourites, logs, points and finished khatmas. The common key is the Hafs index; a place saved in Warsh also keeps its exact verse.
- **A running khatma** moves to the last page that is wholly covered by what was read: never ahead, at most one page behind. Going back restores the exact page.
- Tafsir and translations follow the Hafs count and are shown through the table. Adhkar verses and the quiz stay in Hafs and say so.

## Opening Warsh to the public

The text appears only if one of these holds:

1. A Super Admin approves it in the panel (Riwayat), with their password and the name, qualification and remarks of the specialist. The approval is bound to the SHA-256 of the text: a changed text needs a new one. It can be withdrawn.
2. The build is a review build (`EXPO_PUBLIC_RIWAYA_PREVIEW=1`, set for branches other than `main`). It is marked "review copy", and no store bundle is published from it.

Files to hand to the specialist: `apps/mobile/src/data/warsh.json`, `warsh-meta.json` (verses, pages, juz, quarters, sajdas, table), the three recitations above, and two known marks in the Hafs text: 52:37 and 2:72.
