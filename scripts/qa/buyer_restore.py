"""Nur bestehende Apple-Sandbox-Abos im angemeldeten Käuferprofil wiederherstellen."""
import datetime as dt
import json
import os
from pathlib import Path
import re
import runpy
import subprocess
import sys
import tempfile
import time

from device_acceptance import CASES, source_stamp
from household import ROOT, setup
from simulator import call, private, record


def inspect_phone(config, run, commit):
    inspect = runpy.run_path(str(ROOT/'scripts/qa/household-device.py'))['inspect']
    with tempfile.TemporaryDirectory(dir=run) as folder:
        device = inspect(Path(folder), config['udid'])
    if (device.get('version'), device.get('build')) != ('1.0', '161'):
        raise RuntimeError('TestFlight 1.0 (161) fehlt')
    if not commit.startswith('dae8d4ca') or call('git','rev-parse','dae8d4ca') != commit:
        raise RuntimeError('Commit passt nicht zum geprüften TestFlight-Paket')
    if subprocess.run(['git','diff','--quiet',commit,'--',*CASES['fam-x6w7o'][1]]).returncode:
        raise RuntimeError('Geprüfte Quellen weichen vom Paket ab')
    return device


def phone_session(config, run):
    for key in ('state-dir','ios-xctestrun-file','ios-xctest-derived-data-path'):
        path = Path(config[key]).resolve(strict=True)
        if not path.is_relative_to(ROOT):
            raise RuntimeError('Runner außerhalb des Projekts')
    for key in ('AGENT_DEVICE_HOME','XDG_STATE_HOME','AGENT_DEVICE_SWIFT_CACHE_DIR','AGENT_DEVICE_LOG_DIR'):
        os.environ[key] = str(run/key)
    os.environ['AGENT_DEVICE_STATE_DIR'] = config['state-dir']
    os.environ['AGENT_DEVICE_IOS_RUNNER_DERIVED_PATH'] = config['ios-xctest-derived-data-path']
    flags = ['--platform','ios']
    for key in ('udid','session','state-dir','ios-xctestrun-file','ios-xctest-derived-data-path'):
        if not config[key]:
            raise RuntimeError('Gerätekonfiguration unvollständig')
        flags.extend(['--'+key,config[key]])
    def phone(*args):
        return call('agent-device',*args,*flags,limit=115)
    return phone


def check_rights():
    live = json.loads(call('node','scripts/qa/household-live.mjs','live',limit=180))
    if not live['rolesVerified'] or not all(
        live[tier][key] is True for tier in ('plus','ai')
        for key in ('buyerActive','memberActive','annualSandbox')
    ):
        raise RuntimeError('Aktive Testrechte fehlen')


class BuyerScreen:
    def __init__(self, phone, email):
        self.phone = phone
        self.email = email

    def wait(self, *labels):
        end = time.monotonic()+22
        while True:
            tree = self.phone('snapshot','-i')
            if 'Haushaltsfreigabe noch nicht aktiv' in tree or 'Erneut versuchen' in tree:
                raise RuntimeError('Haushaltsfreigabe fehlt im Dialog')
            if all(label in tree for label in labels):
                return tree
            if time.monotonic() >= end:
                raise RuntimeError('Erwartete Ansicht fehlt')
            time.sleep(1)

    def press(self, tree, label):
        refs = re.findall(r'(?m)^\s*(@e\d+) '+label+r'(?:\s*$)',tree)
        if len(refs) != 1:
            raise RuntimeError('Schaltfläche fehlt oder ist nicht eindeutig')
        self.phone('press',refs[0])

    def open_tier(self, tier, *, require_active=False):
        home = self.wait('[button] "Menü öffnen"','[button] "Profil öffnen"')
        self.press(home,r'\[button\] "Profil öffnen"')
        profile = self.wait('Plus & KI,')
        if not self.email or self.email.casefold() not in {x.casefold() for x in re.findall(r'[\w.+-]+@[\w.-]+',profile)}:
            raise RuntimeError('Testkäufer nicht bestätigt')
        if require_active and 'Plus & KI, Aktiv für den Haushalt, ›' not in profile:
            raise RuntimeError('Aktive Freigabe im Profil fehlt')
        self.press(profile,r'\[button\] "Plus & KI, [^"\n]+, ›"')
        if tier == 'ai':
            self.press(self.wait('[cell] "KI"'),r'\[cell\] "KI"')


def restore(phone, email, cases):
    screen = BuyerScreen(phone, email)

    for tier, name, product in [('plus','Plus','Plus'), ('ai','KI','AI')]:
        screen.open_tier(tier, require_active=True)
        plans = screen.wait(name+' ist aktiv','Käufe wiederherstellen')
        success = 'Scrappy '+product+' ist jetzt für deinen Haushalt aktiv!'
        if success in plans or re.search(r'(?:Jahres|Monats)abo (?:für [^\n"]+ )?starten',plans):
            raise RuntimeError('Unerwarteter Ausgangszustand')
        screen.press(plans,r'\[button\] "Käufe wiederherstellen"')
        result = screen.wait(success,'✓ '+name+' aktiv','[button] "Fertig"')
        cases[tier+'_restore'] = cases[tier+'_active'] = True
        record(name+' nach Wiederherstellung im selben Dialog aktiv')
        screen.press(result,r'\[button\] "Fertig"')
    cases['same_session'] = True


def main():
    run = setup()
    config = private('phone')
    commit = call('git','rev-parse','HEAD')
    device = inspect_phone(config,run,commit)
    check_rights()
    phone = phone_session(config,run)
    proof = dict(issue='fam-x6w7o',platform='iphone',model=device['model'],os='iOS '+device['ios'],
                 build=device['build'],version=device['version'],commit=commit,source=source_stamp('fam-x6w7o'),
                 utc=dt.datetime.now(dt.timezone.utc).isoformat(timespec='seconds'),cases={})
    path = run/'fam-x6w7o.device.json'
    record(str(path.relative_to(ROOT)))
    try:
        restore(phone,private('accounts')['buyer']['email'],proof['cases'])
        check_rights()
        proof['cases']['both_accounts'] = True
    finally:
        path.write_text(json.dumps(proof,indent=2)+'\n')
    record('Beide Konten bestätigt. Kein Kauf gestartet.')


if __name__ == '__main__':
    try:
        main()
    except RuntimeError as error:
        sys.exit(str(error))
    except (OSError,ValueError,TypeError,KeyError,subprocess.SubprocessError) as error:
        sys.exit('Prüfung abgebrochen · '+type(error).__name__)
