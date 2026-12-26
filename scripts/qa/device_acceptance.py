"""Ordnet Gerätebelege dem geprüften Quellstand zu. Ein USB-Versionsabruf reicht nicht."""
import hashlib
import datetime as dt
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
CASES = {
    'fam-x6w7o': (
        'Käuferdialog auf korrigiertem iPhone',
        ['src/features/premium/'+name for name in (
            'household-entitlement-sync.ts','use-paywall.ts','plus-and-ai-screen.tsx',
            'premium-provider.tsx','revenuecat-entitlement-sync.ts')],
        {'plus_checkout','ai_checkout','plus_active','ai_active','same_session'},
    ),
    'fam-17d5': (
        'Sperre und Wiederaufnahme am geöffneten Rezept',
        ['src/features/recipes/data/download-household-image.ts',
         'src/features/recipes/data/household-recipe-images.ts',
         'src/lib/sync/household-access-cleanup.ts'],
        {'member_verified','recipe_visible','both_images_denied','recipe_hidden',
         'member_restored','recipe_restored','preferences_restored'},
    ),
    'fam-btp6r': (
        'Installationswechsel mit korrigiertem Watch-Sender',
        ['modules/fam-watch-connectivity/ios/FamWatchConnectivityModule.swift'],
        {'paired','installation_recognized','latest_received','without_republish'},
    ),
}


def source_stamp(issue):
    digest=hashlib.sha256()
    for source in CASES[issue][1]:
        digest.update((ROOT/source).read_bytes())
    return digest.hexdigest()


def acceptance(base):
    rows={}
    for issue,(description,_,required) in CASES.items():
        state={'case':description,'passed':False,'reason':'Kein passender Gerätebeleg'}
        rows[issue]=state
        candidates=sorted(base.glob('*/'+issue+'.device.json'),reverse=True)
        if not candidates:
            continue
        try:
            proof=json.loads(candidates[0].read_text())
            if proof['issue']!=issue or proof['source']!=source_stamp(issue):
                state['reason']='Abweichender Quellstand'
                continue
            if issue=='fam-x6w7o' and (proof['platform']!='iphone' or str(proof['build']) in ('155','160')):
                continue
            if issue=='fam-btp6r' and proof['platform']!='paired-watch':
                continue
            if issue=='fam-17d5' and proof['platform'] not in ('iphone','ios-simulator'):
                continue
            if not all(proof[k] for k in ('utc','model','os','version','build')):
                continue
            timestamp=dt.datetime.fromisoformat(proof['utc'])
            if timestamp.utcoffset()!=dt.timedelta(0) or timestamp>dt.datetime.now(dt.timezone.utc):
                state['reason']='Ungültige Prüfzeit'
                continue
            if not all(proof['cases'].get(k) is True for k in required):
                state['reason']='Letzter Gerätelauf unvollständig'
                if issue=='fam-x6w7o' and all(proof['cases'].get(k) is True for k in (
                    'plus_restore','ai_restore','plus_active','ai_active','same_session','both_accounts'
                )):
                    state.update(restore_passed=True,utc=proof['utc'],model=proof['model'],
                                 proof=str(candidates[0].relative_to(base)),
                                 reason='Wiederherstellung beider Tarife bestanden. Kaufabschluss auf diesem Stand offen.')
                continue
            state.update(passed=True,reason='BESTANDEN',utc=proof['utc'],model=proof['model'],
                         proof=str(candidates[0].relative_to(base)))
        except (OSError,ValueError,TypeError,KeyError,AttributeError):
            state['reason']='Gerätebeleg nicht lesbar'
    return rows
