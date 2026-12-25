# Religious content: sources and checks

No verse, hadith or tafsir was written or completed by AI. `content/build.py` takes texts from published datasets, verifies them and writes the sealed files with SHA-256 fingerprints; a test compares the fingerprints on every push.

| Content | Source | Automatic check |
|---|---|---|
| Quran, Uthmani, Warsh | King Fahd Complex v2.1, see [RIWAYAT.md](RIWAYAT.md) | 6214 verses identical to the digitally signed document; hidden until approved |
| Quran, Uthmani, Hafs | QuranEnc text through `quran-json` | 6236 verses compared letter by letter with a second source (Tanzil text) |
| Pages, juz, hizb | Madani mushaf index | 604 pages, 30 juz and 240 quarters agree across sources |
| Translations (fr, en), tafsir | Names and details in the app: More → Sources | Verse count and non-empty verses |
| Adhkar and duas (151) | Hisn al-Muslim datasets, with reference and grade | Every entry has text, reference, grade and count |
| Hadith | Published collections | Text extracted from the dataset, never retyped |
| Quiz (125) | Written for this app, each with a source | Bukhari, Muslim and Quran citations compared with the cited text |

## Not yet done

- **No scholar has reviewed the app.** Before a public launch have a qualified person review at least the quiz wording and explanations, the adhkar grades, and questions whose source is a sirah or fiqh book: those citations are not machine-verified.
- Adhkar and hadith have no trusted French translation in the datasets used, so French shows the English one.
- Licences: recheck each source's terms for commercial use before adding ads or paid features. Recitations and the optional adhans are streamed from EveryAyah, Hisn al-Muslim and AlAdhan, not redistributed; ask them before heavy use.
- The built-in adhan (`assets/sounds/adhan.mp3`, opening takbirs in `takbir.wav`) is [Beautiful adhan.ogg](https://commons.wikimedia.org/wiki/File:Beautiful_adhan.ogg) by Adam-synagda, uploaded as own work under CC0. Its fifteen phrases were checked for order and completeness with speech recognition only. It has no «الصلاة خير من النوم», so Fajr uses the general adhan until a Fajr recording with a clear licence is supplied.

Rebuild: `content/fetch.sh <dir>`, then `python3 content/build.py <dir>` and `python3 -I content/warsh.py <dir>`. The build stops on any mismatch.
