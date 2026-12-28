"""App-Prüfung mit dem vorhandenen Device-Hub-Simulator und einem bestehenden XCTest-Runner."""
import datetime as dt
import json
import os
from pathlib import Path
import plistlib
import re
import signal
import socket
import subprocess as sp
import sys
import time
from urllib.request import urlopen

from household import ROOT, setup
from device_acceptance import source_stamp

BASE = ROOT / '.tmp/household-qa'
BUNDLE = 'com.goldjunge91.fam1'


def private(name):
    path = BASE / (name + '.json')
    if path.stat().st_mode & 0o077:
        raise RuntimeError('Private Konfiguration ist nicht geschützt')
    return json.loads(path.read_text())


def call(*args, limit=90):
    result = sp.run(args, text=True, capture_output=True, timeout=limit)
    if result.returncode:
        errors = result.stderr + result.stdout
        flags = [code for code in ('Error','runner','xctest','timeout','build','device not found',
                                    'EACCES','EPERM','ENOENT','session','permission','socket','simctl',
                                    'DAEMON','REQUIRED','denied','connect','unsupported')
                 if code.lower() in errors.lower()]
        raise RuntimeError('Geräteaktion fehlgeschlagen: ' + args[1] + ' ' + str(flags))
    return result.stdout.strip()


def record(label):
    print(dt.datetime.now(dt.timezone.utc).isoformat(timespec='seconds'), label, flush=True)


def watch_sender(symbols):
    """Ein Verweis auf das Systemprotokoll allein belegt keine eigene Methode."""
    methods = [line for line in symbols.splitlines()
               if re.search(r'FamWatchConnectivity\.\(?WatchSnapshotTransfer\b',line)]
    if any('.sessionWatchStateDidChange(' in line for line in methods):
        return 'Methode vorhanden. Übertragung am Paar separat prüfen.'
    if any('activationDidCompleteWith' in line for line in methods):
        return 'Installierter Sender ohne erkennbare Methode für den Installationswechsel.'
    return 'Sendermethoden im Paket nicht lesbar.'


def watch_pair():
    """Nur den vorhandenen Simulator und das eingebettete Swift-Modul lesen."""
    udid = private('simulator')['simulator']
    pairs = json.loads(call('xcrun','simctl','list','pairs','-j'))['pairs']
    pair, = [p for p in pairs.values() if p['phone']['udid']==udid
             and p['phone']['name']=='iPhone 12 mini'
             and p['watch']['name']=='Apple Watch Series 11 (46mm)']
    app = Path(call('xcrun','simctl','get_app_container',udid,BUNDLE,'app'))
    info = plistlib.loads((app/'Info.plist').read_bytes())
    binary = app / info['CFBundleExecutable']
    debug = binary.with_suffix('.debug.dylib')
    if debug.is_file():
        binary = debug
    names = call('xcrun','nm','-U',str(binary))
    selected = [s.split()[-1] for s in names.splitlines()
                if 'FamWatchConnectivity' in s and 'SnapshotTransfer' in s]
    demangled = call('xcrun','swift-demangle','--compact',*selected) if selected else ''
    return {'phone':pair['phone']['name'],'watch':pair['watch']['name'],
            'watch_state':pair['watch']['state'],'build':info['CFBundleVersion'],
            'binary_utc':dt.datetime.fromtimestamp(binary.stat().st_mtime,dt.timezone.utc).isoformat(),
            'status':watch_sender(demangled)}


class Simulator:
    def __init__(self):
        cfg = private('simulator')
        self.udid = cfg['simulator']
        runner = (ROOT / cfg['runner']).resolve()
        if not runner.is_relative_to(ROOT):
            raise RuntimeError('Runner liegt außerhalb des Projekts')
        launch = next((runner/'Build/Products').glob('*iphonesimulator*.xctestrun'))
        state = BASE/'device'
        for key in ['HOME','AGENT_DEVICE_HOME','AGENT_DEVICE_STATE_DIR','XDG_STATE_HOME',
                    'AGENT_DEVICE_SWIFT_CACHE_DIR','AGENT_DEVICE_LOG_DIR','EXPO_HOME']:
            folder = state/key
            folder.mkdir(mode=0o700,parents=True,exist_ok=True)
            os.environ[key] = str(folder)
        os.environ['AGENT_DEVICE_IOS_RUNNER_DERIVED_PATH'] = str(runner)
        self.args = ['--platform','ios','--udid',self.udid,'--session','household-qa',
                     '--state-dir',os.environ['AGENT_DEVICE_STATE_DIR'],
                     '--ios-xctestrun-file',str(launch),'--ios-xctest-derived-data-path',str(runner)]

    def check(self):
        devices = json.loads(call('xcrun','simctl','list','devices','available','-j'))['devices']
        version,device = next((v,d) for v,items in devices.items() for d in items
                              if d['udid']==self.udid and d['name']=='iPhone 12 mini')
        if device['state']!='Booted':
            raise RuntimeError('Device-Hub-Simulator ist nicht gestartet')
        app = Path(call('xcrun','simctl','get_app_container',self.udid,BUNDLE,'app'))
        info = plistlib.loads((app/'Info.plist').read_bytes())
        if not any('exp+fam' in x['CFBundleURLSchemes'] for x in info['CFBundleURLTypes']):
            raise RuntimeError('Kein Entwicklungsclient')
        record('iPhone 12 mini · '+version.split('.')[-1]+' · Scrappy '+
               info['CFBundleShortVersionString']+' ('+info['CFBundleVersion']+')')
        return {'model':device['name'],'os':version.split('.')[-1],'platform':'ios-simulator',
                'version':info['CFBundleShortVersionString'],'build':info['CFBundleVersion']}

    def open(self,route):
        call('xcrun','simctl','openurl',self.udid,route)
        time.sleep(1.3)

    def tree(self):
        return call('agent-device','snapshot','-i',*self.args)

    def wait(self,condition,timeout=25):
        start = time.monotonic()
        while True:
            tree = self.tree()
            if condition(tree):
                return tree
            if time.monotonic()-start>timeout:
                raise RuntimeError('Erwartete Ansicht fehlt')
            time.sleep(1)

    def modules(self,enabled):
        self.open('fam://settings/modules')
        pattern = r'(?m)^(@e\d+(?:~s\d+)?) \[button\] "Rezepte"(.*)$'
        tree = self.wait(lambda t: re.search(pattern,t))
        match = re.search(pattern,tree)
        previous = '[selected]' in match[2]
        for _ in range(3):
            if ('[selected]' in match[2])!=enabled:
                call('agent-device','press',match[1],*self.args)
                time.sleep(2)
            match=re.search(pattern,self.wait(lambda t: re.search(pattern,t)))
            if ('[selected]' in match[2])==enabled:
                time.sleep(1)
                match=re.search(pattern,self.wait(lambda t: re.search(pattern,t)))
                if ('[selected]' in match[2])==enabled:
                    return previous
        raise RuntimeError('Auswahl des Rezeptmoduls nicht bestätigt')

    def member(self):
        email=private('accounts')['member']['email'].lower()
        self.open('fam://settings/profile')
        tree=self.wait(lambda t: 'Profil & Account' in t or 'Willkommen' in t or 'Abmelden und Onboarding' in t)
        if 'Profil & Account' not in tree:
            self.open('fam://settings/profile')
        self.wait(lambda t: 'Profil & Account' in t and email in t.lower())
        record('Testmitglied verifiziert')

    def plans(self, selected=None):
        for tier,label in [('plus','Plus'),('ai','KI')]:
            if selected and tier != selected:
                continue
            self.open('fam://settings/plus-and-ai?tier='+tier)
            self.wait(lambda t: label+' ist aktiv' in t and 'Gilt für alle aktuellen Haushaltsmitglieder' in t,60)
            record(label+' aktiv im Haushalt')

    def recipe(self,timeout=25):
        self.open('fam://recipe/'+private('fixture')['recipe'])
        self.wait(lambda t: 'Bild von QA Sperrprobe 2612' in t,timeout)
        record('Testrezept geöffnet')

    def restored_recipe(self):
        # Die normale Synchronisierung läuft im (app)-Layout der Rezeptliste.
        self.open('fam://recipes')
        self.wait(lambda t: 'Rezept' in t and 'Dieses Rezept ist nicht mehr verfügbar' not in t)
        record('Rezeptliste nach Wiederaufnahme geöffnet')
        self.recipe(100)

    def observe_loss(self):
        self.wait(lambda t: 'Dieses Rezept ist nicht mehr verfügbar' in t and 'QA Sperrprobe' not in t,35)
        record('Rezept in laufender Sitzung ausgeblendet')


def run():
    reinstall = len(sys.argv)==4 and sys.argv[1]=='watch-install'
    selected = sys.argv[2] if sys.argv[1:] in (['plans','plus'],['plans','ai']) else None
    if not reinstall and not selected and sys.argv[1:] not in (['plans'],['observe'],['restored'],['access'],['watch-pair']):
        raise RuntimeError('Unbekannter Simulatorlauf')
    work = setup()
    if sys.argv[1]=='watch-pair':
        capture=json.dumps(watch_pair(),ensure_ascii=False)
        (work/'watch-pair.json').write_text(capture+'\n')
        print(capture)
        return
    device = Simulator()
    if sys.argv[1]=='observe':
        device.observe_loss()
        return
    info=device.check()
    evidence=work/'fam-17d5.device.json'
    cases={}
    receipt={**info,'issue':'fam-17d5','source':source_stamp('fam-17d5'),
             'utc':dt.datetime.now(dt.timezone.utc).isoformat(),'cases':cases}
    def save():
        temp=evidence.with_suffix('.tmp')
        temp.write_text(json.dumps(receipt,ensure_ascii=False,indent=2)+'\n')
        temp.replace(evidence)
    if sys.argv[1]=='access':
        save()
    with socket.socket() as sock:
        sock.setsockopt(socket.SOL_SOCKET,socket.SO_REUSEADDR,1)
        sock.bind(('127.0.0.1',8188))
    record('Starte eigenen Metro-Prozess')
    cache=BASE/'metro-cache'
    cache.mkdir(exist_ok=True,mode=0o700)
    with (work/'metro.log').open('w') as log:
        proc=sp.Popen(['node','scripts/qa/metro.mjs'],stdout=log,stderr=log,start_new_session=True,
                      env={**os.environ,'TEMP':str(cache),'TMP':str(cache),'TMPDIR':str(cache)})
    try:
        for _ in range(60):
            if proc.poll() is not None:
                raise RuntimeError('Metro beendet')
            try:
                with urlopen('http://127.0.0.1:8188/status',timeout=2) as response:
                    if b'packager-status:running' in response.read():
                        break
            except OSError:
                time.sleep(1)
        else:
            raise RuntimeError('Metro nicht bereit')
        call('agent-device','open',BUNDLE,*device.args)
        device.open('exp+fam://expo-development-client/?url=http%3A%2F%2F127.0.0.1%3A8188')
        for _ in range(320):
            if re.search(r'iOS Bundled .*src/index.ts',(work/'metro.log').read_text()):
                break
            time.sleep(1)
        else:
            raise RuntimeError('Kein aktuelles iOS-Paket von Metro')
        time.sleep(5)
        device.wait(lambda t:any(label in t for label in ('Menü öffnen','Profil öffnen','Einstellungen',
                    'Willkommen','Abmelden und Onboarding neu starten')),360)
        record('App bereit')
        device.member()
        if reinstall:
            from watch_install import verify_install
            verify_install(device,info,work,sys.argv[2],sys.argv[3],call,record)
            return
        device.plans(selected)
        if sys.argv[1]=='restored':
            previous=device.modules(True)
            try:
                device.restored_recipe()
            finally:
                if not previous:
                    device.modules(False)
        if sys.argv[1]=='access':
            cases['member_verified']=True
            save()
            previous=device.modules(True)
            try:
                device.recipe(60)
                cases['recipe_visible']=True
                save()
                live=json.loads(call('node','scripts/qa/household-live.mjs','sim-access',limit=180))
                images=live['images']
                if not images['invitationBlocked'] or not images['before']<images['denied']<images['restored']:
                    raise RuntimeError('Sperrprobe unvollständig')
                cases.update(both_images_denied=True,recipe_hidden=True,member_restored=True)
                receipt['images']=images
                save()
                record('Sperre und Wiederaufnahme bestätigt')
                device.plans()
                device.restored_recipe()
                cases['recipe_restored']=True
            finally:
                if not previous:
                    device.modules(False)
                    record('Modulauswahl wiederhergestellt')
                if receipt['source']!=source_stamp('fam-17d5'):
                    raise RuntimeError('Quellstand während der Prüfung geändert')
                cases['preferences_restored']=True
                save()
        device.open('fam://settings')
        record('Simulatorprüfung bestanden')
    finally:
        try:
            call('agent-device','close',*device.args)
        except RuntimeError as err:
            record(str(err))
        finally:
            if proc.poll() is None:
                os.killpg(proc.pid,signal.SIGTERM)
                proc.wait(timeout=15)


if __name__=='__main__':
    try:
        run()
    except Exception as e:
        record(str(e) if isinstance(e,RuntimeError) else type(e).__name__)
        sys.exit(1)
