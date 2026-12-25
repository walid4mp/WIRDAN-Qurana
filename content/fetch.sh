#!/usr/bin/env bash
# Downloads the content source packages (npm + one public git repository) into <dir>.
set -euo pipefail
D="${1:?usage: fetch.sh <dir>}"; mkdir -p "$D"; cd "$D"
get(){ mkdir -p "$2"; npm pack "$1" --pack-destination "$2" --silent >/dev/null; tar xzf "$2"/*.tgz -C "$2"; }
get quran-json@3.1.2 quran-json; get quran@0.0.9 quran
get @muslimjs/ar.muyassar@1.0.0 ar.muyassar; get @kmaslesa/quran-metadata@1.0.24 kmaslesa
get hadith@1.3.0 hadith; get islam.js@1.3.0 islam.js
mkdir -p islam_assets && unzip -qo islam.js/package/assets.zip -d islam_assets
[ -d adhkar-db ] || git clone -q --depth 1 https://github.com/Seen-Arabic/morning-and-evening-adhkar-db adhkar-db
# Warsh: the King Fahd Complex release, from a mirror. warsh.py trusts only its fingerprint and the Complex's signature.
get quran-meta@7.1.0 quran-meta; get @quran.ws/qiraat-ayah-map@0.1.0 qiraat-ayah-map
[ -f UthmanicWarsh_v2-1.zip ] || curl -fsSLo UthmanicWarsh_v2-1.zip https://cdn.quran.ws/KFGQPC/resources/quran-dev/uthmanic-warsh/UthmanicWarsh_v2-1.zip
