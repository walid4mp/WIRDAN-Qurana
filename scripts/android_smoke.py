"""Drives the release APK on an emulator: first launch in Arabic, right-to-left layout, main screens, alarms, offline use, restart."""
import math, os, re, subprocess, sys, time, pathlib, xml.etree.ElementTree as ET
apk, out = sys.argv[1], pathlib.Path(sys.argv[2]); out.mkdir(exist_ok=True); PKG = 'com.wirdan.qurana'; n = 0; fails = []
def adb(*a, check=True): return subprocess.run(['adb', *a], capture_output=True, timeout=120, check=check).stdout
def sh(c, check=False): return adb('shell', c, check=check).decode(errors='replace')
def shot(name):
    global n; n += 1; (out / f'{n:02d}-{name}.png').write_bytes(adb('exec-out', 'screencap', '-p')); print('shot', name, flush=True)
def nodes(kind=None):
    # Screens with a running countdown are rarely idle, so a dump can fail; the old file must not be read again as if it were new.
    for _ in range(8):
        raw = sh('rm -f /sdcard/u.xml; uiautomator dump /sdcard/u.xml >/dev/null 2>&1; cat /sdcard/u.xml 2>/dev/null')
        m = re.search(r'text="Close app"[^>]*bounds="\[(\d+),(\d+)\]\[(\d+),(\d+)\]"', raw)
        if m and "isn't responding" in raw.replace('&apos;', "'").replace('’', "'") and 'WIRDAN' not in raw:
            x1, y1, x2, y2 = map(int, m.groups()); print('closing a system dialog', flush=True); sh(f'input tap {(x1 + x2) // 2} {(y1 + y2) // 2}'); time.sleep(2); continue
        try: return [(x.get('text') or '', x.get('content-desc') or '', tuple(map(int, re.findall(r'\d+', x.get('bounds'))))) for x in ET.fromstring(raw[raw.index('<?xml'):]).iter('node') if kind in (None, x.get('class'))]
        except (ValueError, ET.ParseError): time.sleep(0.37)
    return []
def find(t, wait=25, exact=False):
    end = time.time() + wait
    while time.time() < end:
        for text, desc, b in nodes():
            if (text == t or desc == t) if exact else (t in text or t in desc): return b
        time.sleep(1)
def need(t, wait=25, exact=False):
    b = find(t, wait, exact)
    if not b: shot('missing'); fails.append(f'not found: {t}'); print('NOT FOUND', t, [x[:2] for x in nodes() if x[0] or x[1]][:60], flush=True)
    return b
def tap(t, wait=25, exact=False):
    b = need(t, wait, exact)
    if b: sh(f'input tap {(b[0] + b[2]) // 2} {(b[1] + b[3]) // 2}'); time.sleep(1.5)
    return b
def go(path): sh(f"am start -W -a android.intent.action.VIEW -d 'wirdan://{path}' {PKG}"); time.sleep(3)
def check(ok, what): print('ok  ' if ok else 'FAIL', what, flush=True); fails.extend([] if ok else [what])
# Fresh emulators are busy for a while: hide "isn't responding" dialogs of other apps and wait until the load drops.
sh('settings put global hide_error_dialogs 1')
for _ in range(20):
    load = float(sh('cat /proc/loadavg').split()[0]); print('load', load, flush=True)
    if load < 6: break
    time.sleep(6)
adb('install', '-r', apk); sh('settings put system time_12_24 24'); sh('cmd alarm set-timezone Africa/Algiers'); adb('logcat', '-c'); sh(f'monkey -p {PKG} -c android.intent.category.LAUNCHER 1'); time.sleep(8); shot('first-launch')
tap('العربية', 60, True); time.sleep(8); shot('arabic'); b = need('العربية', 40, True); width = int(re.search(r'(\d+)x', sh('wm size')).group(1)); check(bool(b) and b[2] > width * 0.7, 'Arabic text starts on the right after choosing Arabic')
tap('متابعة', exact=True); shot('city'); tap('الجزائر', exact=True); tap('تفعيل التنبيهات', exact=True); time.sleep(3); shot('permission')
if find('Allow', 10, True): tap('Allow', exact=True)
# Android 14 leaves exact alarms off, so the first launch must lead to the system switch and notice the change on return.
def allowed(): return 'allow' in sh(f'appops get {PKG} SCHEDULE_EXACT_ALARM')
print('exact alarms before:', sh(f'appops get {PKG} SCHEDULE_EXACT_ALARM').strip()); shot('exact-step'); tap('السماح بالمنبهات الدقيقة', 30, True); time.sleep(3); shot('exact-system-page'); tap('Allow setting alarms and reminders', 20); time.sleep(2); check(allowed(), 'the first launch leads to the exact alarm permission'); sh('input keyevent BACK'); time.sleep(6)
shot('home-ar'); go('more'); need('الختمة', 60, True); tabs = {t: find(t, 5, True) for t in ('الرئيسية', 'المزيد')}; check(all(tabs.values()) and tabs['الرئيسية'][0] > tabs['المزيد'][0], 'tab bar runs right to left')
time.sleep(6); alarms = sh('dumpsys alarm'); count = len(re.findall(rf'Alarm\{{.*{re.escape(PKG)}', alarms)); print('alarm entries', count); check(PKG in alarms and count > 5, 'prayer alerts are registered with Android'); (out / 'alarms.txt').write_text('\n'.join(l for l in alarms.splitlines() if PKG in l)[:20000]); (out / 'channels.txt').write_text(sh(f'dumpsys notification | grep -A3 "{PKG}"')[:20000])
# The prayer screen's countdown keeps uiautomator from reading it, so it is only photographed; its times are read on the timetable screen.
for path, text, name in [('quran', 'الفاتحة', 'quran-ar'), ('reader/2?a=255', 'البقرة', 'reader-ar'), ('adhkar/morning', 'الصباح', 'adhkar-ar'), ('prayer', None, 'prayer-ar'), ('ramadan', 'رمضان', 'ramadan-ar'), ('gallery', 'المعرض', 'gallery-ar'), ('card?a=262', 'حفظ', 'card-ar'), ('quiz', 'المسابقات', 'quiz-ar'), ('challenges', 'التحديات', 'challenges-ar'), ('weather', 'الطقس', 'weather-ar'), ('alarms', 'المنبه', 'alarms-ar'), ('notifications', 'التنبيهات', 'notifications-ar'), ('timetable', 'العشاء', 'timetable-ar'), ('settings', 'الإعدادات', 'settings-ar'), ('more', 'المزيد', 'more-ar')]: go(path); text and need(text, 15); shot(name)
# Branch builds open the Warsh mushaf in Algeria (review copy); builds of main stay on Hafs until the text is approved.
if os.environ.get('RIWAYA'):
    go('reader/1'); check(bool(need('الرواية الحالية: ' + os.environ['RIWAYA'], 20)), 'the mushaf names its riwaya'); shot('reader-fatihah-ar')
# The compass needs the phone's sensors, so only a device can show it working.
go('qibla')
if find('تشغيل البوصلة', 6): tap('تشغيل البوصلة'); time.sleep(3)
if find('While using the app', 8): tap('While using the app')
# The emulator lies still facing north, and the compass only reports a turn: rotate its sensors from north to the qibla.
def face(deg):
    a = math.radians(deg); adb('emu', 'sensor', 'set', 'acceleration', '0:0:9.81'); adb('emu', 'sensor', 'set', 'magnetic-field', f'{-22 * math.sin(a):.2f}:{22 * math.cos(a):.2f}:-42')
face(20); time.sleep(3); check(bool(find('استدر يميناً', 10)), 'the compass follows the sensors and says which way to turn')
(out / 'qibla').mkdir(exist_ok=True)
for k, deg in enumerate(range(20, 106, 3)):
    face(deg); time.sleep(0.5); (out / 'qibla' / f'{k:02d}.png').write_bytes(adb('exec-out', 'screencap', '-p'))
# The app uses true north, so the emulator's own place shifts the angle by its magnetic declination: turn back until the app says it is right.
for deg in range(108, 80, -3):
    face(deg); time.sleep(1)
    if find('أنت باتجاه القبلة', 2): break
check(bool(find('أنت باتجاه القبلة', 3)), 'facing the qibla is recognised'); shot('qibla-ar')
# A khatma is started for real, and tafsir and a quiz question are opened, so the store pictures show them in use.
go('khatma'); tap('ابدأ ختمة', 30, True); time.sleep(2); tap('ابدأ الختمة', 20, True); time.sleep(3); check(bool(need('ورد اليوم', 20)), 'a khatma can be started'); shot('khatma-ar')
go('quiz-play?mode=daily'); time.sleep(3); shot('quiz-play-ar')
go('reader/2?a=255'); time.sleep(3); size = sh('wm size'); w, h = map(int, re.search(r'(\d+)x(\d+)', size).groups()); sh(f'input tap {w // 2} {h // 2}'); time.sleep(3)
if find('تفسير', 6): tap('تفسير'); time.sleep(3)
check(bool(find('لا يستحق الألوهية', 8)), 'touching a verse opens its tafsir'); shot('tafsir-ar'); sh('input keyevent BACK')
# Legal section, About, and the account's whole life on the device: made on the live server, then deleted from inside the app.
go('settings'); sh(f'input swipe {w // 2} {h * 4 // 5} {w // 2} {h // 10} 300'); time.sleep(1); sh(f'input swipe {w // 2} {h * 4 // 5} {w // 2} {h // 10} 300'); time.sleep(2); check(all(find(t, 5) for t in ('سياسة الخصوصية', 'شروط الاستخدام', 'حذف الحساب والبيانات', 'التواصل والدعم', 'إصدار التطبيق')), 'the legal section is in the settings'); shot('legal-ar')
tap('سياسة الخصوصية', exact=True); time.sleep(8); front = sh('dumpsys activity activities | grep -E "topResumedActivity|mResumedActivity"'); print(front.strip()); check(PKG not in front or 'CustomTab' in front, 'the privacy policy opens in the browser'); shot('policy-browser'); sh('am force-stop com.android.chrome'); time.sleep(2)
go('about'); check(bool(need('حول التطبيق', 15)), 'the About screen opens'); shot('about-ar')
def write(label, value):
    # The visible label carries the same words as the field, so only a text field is accepted; what was typed is read back.
    for _ in range(3):
        box = None; end = time.time() + 15
        while not box and time.time() < end: box = next((b for t, d, b in nodes('android.widget.EditText') if d == label), None)
        if not box: break
        sh(f'input tap {(box[0] + box[2]) // 2} {(box[1] + box[3]) // 2}'); time.sleep(1.5); sh('input keyevent 123; input keyevent ' + '67 ' * 60); sh(f"input text '{value}'"); time.sleep(1)
        got = next((t for t, d, b in nodes('android.widget.EditText') if d == label), '')
        if 'mInputShown=true' in sh('dumpsys input_method'): sh('input keyevent 4'); time.sleep(1)  # Back closes the keyboard only
        if len(got) == len(value) or (label == 'كلمة المرور' and not got): return  # a password may be hidden from the dump; the next step proves it
        print('field', label, 'holds', len(got), 'characters', flush=True)
    fails.append(f'could not type into {label}'); print('FAIL could not type into', label, flush=True)
def tap_last(t):
    # The control comes after a title or heading that says the same.
    if need(t, 20, True): b = [b for x, d, b in nodes() if t in (x, d)][-1]; sh(f'input tap {(b[0] + b[2]) // 2} {(b[1] + b[3]) // 2}'); time.sleep(2)
mail = f'emulator-{int(time.time())}@example.com'; pw = 'Emulator2026test'
go('account'); tap('حساب جديد', 20, True); write('الاسم', 'Emulator'); write('البريد الإلكتروني', mail); write('كلمة المرور', pw); tap('إنشاء الحساب', 20, True)
if find(mail, 100):
    shot('account-ar'); go('privacy'); tap_last('حذف الحساب'); shot('delete-warning-ar'); tap_last('فهمت، وأريد حذف حسابي'); tap('متابعة', 15, True); write('كلمة المرور', pw); shot('delete-verify-ar'); tap('حذف حسابي نهائياً', 15, True)
    check(bool(need('حُذف حسابك', 90)), 'the account is deleted from inside the app'); shot('delete-done-ar')
    import json, urllib.request, urllib.error
    try: urllib.request.urlopen(urllib.request.Request('https://wirdan-api-ba2g.onrender.com/v1/auth/login', json.dumps({'email': mail, 'password': pw}).encode(), {'Content-Type': 'application/json'}), timeout=90); gone = False
    except urllib.error.HTTPError as e: gone = e.code == 401
    check(gone, 'the server no longer knows the deleted account')
else: shot('account-missing'); check(False, 'an account can be made on the device')
go('card?a=262'); tap('حفظ', exact=True); time.sleep(4); shot('card-saved'); check('WIRDAN' in sh('ls -R /sdcard/Pictures /sdcard/DCIM').upper() or bool(re.search(r'\.(png|jpg)', sh('ls -R /sdcard/Pictures /sdcard/DCIM'))), 'designed card is saved to the photo library')
sh('cmd connectivity airplane-mode enable'); sh(f'am force-stop {PKG}'); time.sleep(1); sh(f'monkey -p {PKG} -c android.intent.category.LAUNCHER 1'); time.sleep(12); shot('offline-home'); go('more'); check(bool(need('الختمة', 40, True)), 'opens offline after a restart, still in Arabic'); shot('offline-restart'); go('reader/36'); need('يس', 15); shot('offline-reader'); sh('cmd connectivity airplane-mode disable')
# Alerts must appear with the app's process gone. The clock is moved to just before the first alarm Android holds for the app.
def shown(): return set(re.findall(rf'NotificationRecord\([^:]*: (pkg={re.escape(PKG)} .*?tag=\S+)', sh('dumpsys notification --noredact')))
def alert(name, limit):
    sh(f'monkey -p {PKG} -c android.intent.category.LAUNCHER 1'); time.sleep(20)
    now = int(sh('date +%s')); d = sh('dumpsys alarm'); at = sorted(int(x) // 1000 for x in re.findall(rf'origWhen (\d{{13}}) .*{re.escape(PKG)}', d) if int(x) // 1000 > now + 40)
    (out / f'alarms-{name}.txt').write_text('\n'.join(l for l in d.splitlines() if PKG in l or 'exact' in l.lower())[:20000]); print(name, 'alarms held', len(at), flush=True)
    if not at: fails.append(f'{name}: no alarm'); return
    sh('input keyevent HOME'); time.sleep(3); sh(f'kill -9 $(pidof {PKG})'); time.sleep(2); print(name, 'process after kill:', repr(sh(f'pidof {PKG}').strip()), flush=True)
    before = shown(); sh(f'date @{at[0] - 20}'); set_to = int(sh('date +%s')); check(abs(set_to - at[0] + 20) < 15, f'{name}: clock moved'); sh('am broadcast -a android.intent.action.TIME_SET')
    end = time.time() + limit; hit = None
    while time.time() < end and not hit:
        hit = shown() - before; time.sleep(2)
    # The alert itself must call the adhan, app closed: the system's player for the alarm stream has to be running, and still be after half a minute.
    if hit:
        note = sh('dumpsys notification --noredact'); check(bool(re.search(r'alarm-adhan[^\n]*raw/adhan|raw/adhan', note)), f'{name}: the alert carries the adhan recording')
        def ringing(): return [l.strip() for l in sh('dumpsys audio').splitlines() if 'USAGE_ALARM' in l and 'state:started' in l]
        first = ringing(); time.sleep(30); later = ringing(); print(name, 'adhan player:', first, later, flush=True); (out / 'adhan-playing.txt').write_text('\n'.join(first + ['-- 30 s later'] + later)); check(bool(first) and bool(later), f'{name}: the adhan is called while the app is closed, and goes on')
    print(name, hit, 'seconds after the due time:', int(sh('date +%s')) - at[0], flush=True); sh('cmd statusbar expand-notifications'); time.sleep(2); shot(name); check(bool(hit), f'{name}: alert shown while the app is closed')
    sh(f'kill -9 $(pidof {PKG})'); time.sleep(1); tap('حان وقت صلاة', 20); time.sleep(15); shot(name + '-opened'); check(bool(need('أذكار بعد الصلاة', 40)), f'{name}: touching the alert opens the adhan screen'); sh('cmd statusbar collapse')
adb('root', check=False); time.sleep(4); adb('wait-for-device'); sh('settings put global auto_time 0'); sh('cmd connectivity airplane-mode disable')
alert('alert-while-closed', 70)
# Without the permission Android delays alerts (more than 220 s in one run), so the app must say so and offer the switch.
# The system switch stores its choice for the uid, so the denial must be set there too. Android then ends the app's process.
sh(f'appops set --uid {PKG} SCHEDULE_EXACT_ALARM deny'); sh(f'appops set {PKG} SCHEDULE_EXACT_ALARM deny'); time.sleep(3); state = sh(f'appops get {PKG} SCHEDULE_EXACT_ALARM').strip(); print('exact alarms now:', state); check('allow' not in state, 'the exact alarm permission was taken away')
sh(f'monkey -p {PKG} -c android.intent.category.LAUNCHER 1'); time.sleep(15); shot('exact-missing-home'); go('alarms'); check(bool(need('السماح بالمنبهات الدقيقة', 40, True)), 'a missing exact alarm permission is pointed out'); shot('exact-missing')
sh('cmd statusbar collapse'); log = adb('logcat', '-d').decode(errors='replace'); (out / 'logcat.txt').write_text('\n'.join(l for l in log.splitlines() if re.search(r'ReactNativeJS|AndroidRuntime|FATAL|ExpoModules|wirdan|expo-notif|NotificationService|AlarmManager', l))[-200000:]); check(f'Process: {PKG}' not in log, 'no crash in the log'); check('ReactNativeJS: Error' not in log, 'no JavaScript error in the log')
print('\nFAILED:\n' + '\n'.join(fails) if fails else '\nAll emulator checks passed'); sys.exit(bool(fails))
