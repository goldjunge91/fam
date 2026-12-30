"""Automatisierung ohne Netzwerk, Testkonten oder Gerät prüfen."""
from contextlib import redirect_stdout
import json
import datetime as dt
from io import StringIO
from pathlib import Path
from subprocess import CompletedProcess
from tempfile import TemporaryDirectory
import unittest
from unittest.mock import Mock, patch

from household import DOC, buyer_check, finish_report, live_check, verify_evidence, setup
from device_acceptance import acceptance, CASES, source_stamp
from simulator import Simulator, watch_sender
from buyer_restore import BuyerScreen, inspect_phone, restore
from buyer_checkout import checkout, eligible, main as checkout_main, new_purchase


class RestoreTests(unittest.TestCase):
    home = '@e1 [button] "Menü öffnen"\n@e2 [button] "Profil öffnen"'
    profile = 'buyer@example.invalid\n@e3 [button] "Plus & KI, Aktiv für den Haushalt, ›"'
    plus = 'Plus ist aktiv\n@e4 [button] "Käufe wiederherstellen"'
    alert = 'Scrappy Plus ist jetzt für deinen Haushalt aktiv!\n✓ Plus aktiv\n@e5 [button] "Fertig"'

    def run_flow(self, screens, cases, presses):
        snapshots = iter(screens)
        def phone(action, arg):
            if action == 'snapshot':
                return next(snapshots)
            self.assertEqual(action,'press')
            presses.append(arg)
        with redirect_stdout(StringIO()):
            restore(phone,'buyer@example.invalid',cases)

    def test_restore_does_not_prove_checkout(self):
        cases, presses = {}, []
        self.run_flow([self.home,self.profile,self.plus,self.alert,self.home,self.profile,
                       '@e6 [cell] "KI"',self.plus.replace('Plus','KI'),
                       self.alert.replace('Scrappy Plus','Scrappy AI').replace('✓ Plus','✓ KI')],cases,presses)
        self.assertEqual(presses,['@e2','@e3','@e4','@e5','@e2','@e3','@e6','@e4','@e5'])
        self.assertTrue(cases.keys().isdisjoint({'plus_checkout','ai_checkout'}))
        with TemporaryDirectory() as tmp:
            base=Path(tmp)
            run=base/'run'
            run.mkdir()
            issue='fam-x6w7o'
            proof=dict(issue=issue,platform='iphone',model='test',build='161',version='1.0',os='iOS',
                       utc=dt.datetime.now(dt.timezone.utc).isoformat(),source=source_stamp(issue),cases=cases)
            path=run/(issue+'.device.json')
            path.write_text(json.dumps(proof))
            self.assertFalse(acceptance(base)[issue].get('restore_passed'))
            cases['both_accounts']=True
            path.write_text(json.dumps(proof))
            row=acceptance(base)[issue]
            self.assertTrue(row['restore_passed'])
            self.assertIn('Build 161',row['reason'])
            self.assertFalse(row['passed'])

    def test_refuses_wrong_account_or_ambiguous_button(self):
        for screens in ([self.home,self.profile.replace('buyer','otherbuyer')],
                        [self.home,self.profile,self.plus+'\n'+self.plus],
                        [self.home,self.profile,self.plus+'\nJahresabo starten'],
                        [self.home,self.profile,self.plus+'\nJahresabo für 44,99 € starten'],
                        [self.home,self.profile,self.plus+'\nMonatsabo für 4,99 € starten']):
            presses=[]
            with self.assertRaises(RuntimeError):
                self.run_flow(screens,{},presses)
            self.assertNotIn('@e4',presses)

    def test_rejects_pending_activation(self):
        cases = {}
        with self.assertRaisesRegex(RuntimeError,'Freigabe|freigabe'):
            self.run_flow([self.home,self.profile,self.plus,'Haushaltsfreigabe noch nicht aktiv'],cases,[])
        self.assertEqual(cases,{})


class CheckoutTests(unittest.TestCase):
    def setUp(self):
        self.started='2026-12-26T12:00:00Z'
        self.inactive=dict(annualSandbox=True,annualActive=False,memberOwnPlan=False,
                           buyerActive=False,memberActive=False,activeUntil=None,householdUntil=None)
        self.active=dict(self.inactive,annualActive=True,buyerActive=True,memberActive=True,
                         activeUntil='2026-12-26T13:00:00Z',latestPurchase=self.started)

    def state(self, plan, **overrides):
        return dict(rolesVerified=True,utc='2026-12-26T12:00:10Z',plus=dict(plan,**overrides))

    def test_requires_inactive_apple_and_household(self):
        self.assertTrue(eligible(self.state(self.inactive),'plus'))
        for key in ('memberOwnPlan','annualActive','buyerActive','memberActive','annualSandbox'):
            self.assertFalse(eligible(self.state(self.inactive,**{key:not self.inactive[key]}),'plus'))
        for key in ('activeUntil','householdUntil'):
            self.assertFalse(eligible(self.state(self.inactive,**{key:self.active['activeUntil']}),'plus'))

    def test_rejects_old_purchase_member_purchase_or_live_store(self):
        self.assertTrue(new_purchase(self.state(self.active),'plus',self.started))
        for change in (dict(latestPurchase='2026-12-26T11:59:59Z'),dict(memberOwnPlan=True),
                       dict(annualSandbox=False),dict(annualActive=False),dict(memberActive=False),
                       dict(latestPurchase='2026-12-26T12:00:11Z')):
            self.assertFalse(new_purchase(self.state(self.active,**change),'plus',self.started))

    def test_only_press_expected_yearly_button_once(self):
        offer = 'Mehr für euren Haushalt\nKäufe wiederherstellen\n@e4 [button] "Jahresabo für 44,99 € starten"'
        for price, expected in [('74,99',[]),('44,99',['@e4'])]:
            screens=iter([RestoreTests.home,RestoreTests.profile,offer.replace('44,99',price),
                          'Haushaltsfreigabe noch nicht aktiv'])
            presses=[]
            def phone(action,arg):
                if action=='snapshot':
                    return next(screens)
                presses.append(arg)
            proof={'cases':{},'purchases':{}}
            with patch('buyer_checkout.live',return_value=self.state(self.inactive)), \
                 redirect_stdout(StringIO()), self.assertRaises(RuntimeError):
                checkout(BuyerScreen(phone,'buyer@example.invalid'),'plus',proof)
            self.assertEqual(presses,['@e2','@e3',*expected])
            self.assertEqual(proof['cases'],{})

    def test_requires_fresh_receipt_and_immediate_success_for_both_products(self):
        proof={'cases':{},'purchases':{}}
        for tier, heading, price in (('plus','Mehr für euren Haushalt','44,99'),('ai','Kochen mit KI','74,99')):
            screens=[RestoreTests.home,RestoreTests.profile]
            if tier=='ai':
                screens.append('@e6 [cell] "KI"')
            screens.append(heading+'\nKäufe wiederherstellen\n@e4 [button] "Jahresabo für '+price+'\u00a0€ starten"')
            screens.append(RestoreTests.alert if tier=='plus' else RestoreTests.alert.replace('Scrappy Plus','Scrappy AI').replace('✓ Plus','✓ KI'))
            presses=[]
            def phone(action,arg):
                if action=='snapshot':
                    return screens.pop(0)
                presses.append(arg)
            def live(selected):
                self.assertEqual(selected,tier)
                now=dt.datetime.now(dt.timezone.utc)
                if '@e4' in presses:
                    plan=dict(self.active,latestPurchase=now.isoformat(),activeUntil=(now+dt.timedelta(hours=1)).isoformat())
                else:
                    plan=self.inactive
                return {'rolesVerified':True,'utc':now.isoformat(),tier:plan}
            with patch('buyer_checkout.live',side_effect=live), redirect_stdout(StringIO()):
                checkout(BuyerScreen(phone,'buyer@example.invalid'),tier,proof)
            self.assertTrue(proof['cases'][tier+'_checkout'])
            self.assertTrue(proof['cases'][tier+'_active'])
            self.assertEqual(presses.count('@e4'),1)
            self.assertEqual(presses[-1],'@e5')

    def test_select_one_tariff_and_refuse_active_plan(self):
        for tier,other in [('plus','ai'),('ai','plus')]:
            with self.subTest(tier=tier), TemporaryDirectory() as tmp, \
                    patch('buyer_checkout.setup',return_value=Path(tmp)), \
                    patch('buyer_checkout.live') as live, patch('buyer_checkout.private') as private, \
                    patch('sys.argv',['buyer_checkout.py','--tier',tier]), redirect_stdout(StringIO()):
                live.return_value=dict(self.state(self.inactive),**{tier:self.inactive,other:self.active})
                self.assertEqual(checkout_main(),0)
                live.assert_called_once_with(tier)
                live.return_value[tier]=self.active
                with patch('sys.argv',['buyer_checkout.py','--tier',tier,'--start-sandbox']):
                    self.assertEqual(checkout_main(),2)
                private.assert_not_called()

    def test_purchase_needs_explicit_tariff(self):
        with patch('sys.argv',['buyer_checkout.py','--start-sandbox']), patch('sys.stderr',StringIO()), \
                patch('buyer_checkout.live') as live, self.assertRaises(SystemExit) as exc:
            checkout_main()
        self.assertEqual(exc.exception.code,2)
        live.assert_not_called()

    def test_release_162_requires_matching_version_and_commit(self):
        commit='cb0a6ee1bb0885a441f4dcef94dcb18abaddd0a1'
        phone={'version':'1.0','build':'162'}
        with TemporaryDirectory() as tmp, patch('buyer_restore.runpy.run_path',return_value={
                'inspect':Mock(return_value=phone)}), patch('buyer_restore.subprocess.run',return_value=CompletedProcess([],0)):
            self.assertEqual(inspect_phone({'udid':'test'},tmp,commit),phone)
            for version,build,sha in [('162','1.0',commit),('1.0','161',commit),('1.0','162','wrong')]:
                phone.update(version=version,build=build)
                with self.assertRaises(RuntimeError):
                    inspect_phone({'udid':'test'},tmp,sha)

    def test_member_checks_only_selected_tier(self):
        for tier in ('plus','ai'):
            device=Mock()
            with redirect_stdout(StringIO()):
                Simulator.plans(device,tier)
            device.open.assert_called_once_with('fam://settings/plus-and-ai?tier='+tier)
            device.wait.assert_called_once()

    def test_independent_receipts_and_failed_retry(self):
        with TemporaryDirectory() as tmp:
            base=Path(tmp)
            issue='fam-x6w7o'
            def receipt(name,tier,**changes):
                folder=base/name
                folder.mkdir()
                now=dt.datetime.now(dt.timezone.utc).isoformat()
                data=dict(issue=issue,platform='iphone',model='test',os='iOS',source=source_stamp(issue),
                          commit='cb0a6ee1bb0885a441f4dcef94dcb18abaddd0a1',version='1.0',build='162',
                          cases={tier+'_active':True,tier+'_checkout':True,'same_session':True},
                          tier=tier,utc=now,started=now,purchases={tier:now})
                data.update(changes)
                (folder/f'{issue}.{tier}.device.json').write_text(json.dumps(data))
                return acceptance(base)[issue]
            self.assertFalse(receipt('a','plus')['passed'])
            self.assertFalse(receipt('b','ai',build='161')['passed'])
            self.assertFalse(receipt('c','ai',purchases={'ai':'2020-01-01T00:00:00Z'})['passed'])
            self.assertTrue(receipt('d','ai')['passed'])
            run = base/'run'
            run.mkdir()
            report = dict(mode='verify',commit='test',checks=dict(evidence=True,live=True),
                          device=dict(model='test',version='1.0',build='162',status='USB'))
            verify_evidence(report)
            finish_report(run,report)
            self.assertEqual(report['buyer_check'],'BESTANDEN')
            self.assertEqual(report['corrected_device'],'BESTANDEN')
            self.assertFalse(report['passed'])  # Weitere Gerätefälle fehlen.
            row=receipt('e','plus',cases={})
            self.assertFalse(row['passed'])
            self.assertEqual(list(row['checkouts']),['ai'])
            finish_report(run,report)
            self.assertEqual(report['buyer_check'],row['reason'])
            document=(run/'report.md').read_text()
            self.assertIn('Version 1.0 · Build 162',document)
            self.assertIn('Plus · Kein vollständiger automatischer Nachweis',document)
            self.assertIn('KI · BESTANDEN',document)

class SenderTests(unittest.TestCase):
    def test_watch_protocol_is_not_the_sender(self):
        protocol = 'WatchConnectivity.WCSessionDelegate.sessionWatchStateDidChange(_:)'
        sender = 'FamWatchConnectivity.(WatchSnapshotTransfer in _AB12).'
        old = sender+'session(_: __C.WCSession, activationDidCompleteWith: ...)\n'+protocol
        self.assertIn('nicht lesbar',watch_sender(protocol))
        self.assertIn('ohne erkennbare Methode',watch_sender(old))
        current = old+'\n@objc '+sender+'sessionWatchStateDidChange(_: __C.WCSession)'
        self.assertIn('Methode vorhanden',watch_sender(current))

class EvidenceTests(unittest.TestCase):
    def test_passing_checks_and_usb_do_not_finish_device_acceptance(self):
        with TemporaryDirectory() as tmp:
            run = Path(tmp)/'run'
            run.mkdir()
            report={'mode':'verify','commit':'test','checks':{'device':True,'tests':True}}
            verify_evidence(report)
            finish_report(run, report)
            self.assertTrue(report['checks_passed'])
            self.assertFalse(report['passed'])
            self.assertFalse(any(c['passed'] for c in report['device_acceptance'].values()))

    def test_device_receipt_requires_complete_steps_and_matching_source(self):
        with TemporaryDirectory() as tmp:
            base=Path(tmp)
            run=base/'run'
            run.mkdir()
            issue='fam-17d5'
            path=run/(issue+'.device.json')
            proof={'issue':issue,'platform':'ios-simulator','model':'test','build':'1','version':'1.0',
                   'utc':dt.datetime.now(dt.timezone.utc).isoformat(),'os':'iOS','source':source_stamp(issue),
                   'cases':dict.fromkeys(CASES[issue][2],True)}
            path.write_text(json.dumps(proof))
            self.assertTrue(acceptance(base)[issue]['passed'])
            valid=proof['utc']
            proof['utc']='2999-01-01T00:00:00+00:00'
            path.write_text(json.dumps(proof))
            self.assertFalse(acceptance(base)[issue]['passed'])
            proof['utc']=valid
            proof['cases']['member_restored']=False
            path.write_text(json.dumps(proof))
            self.assertFalse(acceptance(base)[issue]['passed'])
            proof['cases']['member_restored']=True
            proof['source']='older'
            path.write_text(json.dumps(proof))
            self.assertFalse(acceptance(base)[issue]['passed'])

    def test_old_build_cannot_certify_the_new_buyer_dialog(self):
        with TemporaryDirectory() as tmp:
            base=Path(tmp)
            run=base/'run'
            run.mkdir()
            issue='fam-x6w7o'
            path=run/(issue+'.device.json')
            proof={'issue':issue,'platform':'iphone','model':'test','build':'155','version':'1.0',
                   'utc':'2026-12-26T05:42:00Z','os':'iOS','source':source_stamp(issue),
                   'cases':dict.fromkeys(CASES[issue][2],True)}
            path.write_text(json.dumps(proof))
            self.assertFalse(acceptance(base)[issue]['passed'])

    def test_expiry_never_removes_the_earlier_purchase_from_the_report(self):
        report = {
            'mode':'verify', 'commit':'test',
            'checks':{'evidence':True,'device':False},
            'results':{'device':['Ran all test suites within paths ...']},
            'live':{'plus':{'buyerActive':False,'memberActive':False}},
        }
        verify_evidence(report)
        with TemporaryDirectory() as tmp:
            run = Path(tmp)/'run'
            run.mkdir()
            finish_report(run, report)
            self.assertFalse(report['passed'])
            self.assertEqual((run.parent/'latest-verify.txt').read_text().strip(),'run')
            document=(run/'report.md').read_text()
            self.assertNotIn('Ran all test suites',document)
            self.assertIn('Plus | 04:31:47 | FEHLGESCHLAGEN | Inaktiv | Inaktiv',document)
            self.assertIn('KI | 04:40:12 | FEHLGESCHLAGEN | Ungeprüft | Ungeprüft',document)

    def test_build_number_never_proves_the_corrected_dialog(self):
        report={'checks':{'evidence':True,'live':True}}
        self.assertEqual(buyer_check(report),'GERÄT_NICHT_ERREICHBAR')
        for build in ('155','160'):
            report['device']={'build':build}
            self.assertEqual(buyer_check(report),'LOKALE_KORREKTUR_FEHLT_IM_PAKET')
        report['device']={'build':'161'}
        self.assertEqual(buyer_check(report),'KORREKTUR_UND_UPDATE_NACHWEISEN')
        report['checks']['live']=False
        self.assertEqual(buyer_check(report),'BELEGE_PRÜFEN')

    def test_confirmed_annual_purchases(self):
        report = {}
        verify_evidence(report)
        self.assertEqual(report['purchases_155'], {
            'fam_plus_yearly':'04:31:47', 'fam_ai_yearly':'04:40:12',
        })
        self.assertEqual(report['buyer_display_155'], {
            'fam_plus_yearly':'FEHLGESCHLAGEN', 'fam_ai_yearly':'FEHLGESCHLAGEN',
        })

    def test_missing_display_result_does_not_erase_a_purchase(self):
        report = {}
        with TemporaryDirectory() as tmp:
            sample = Path(tmp)/'proof.md'
            sample.write_text(DOC.read_text().replace('Haushaltsfreigabe noch nicht aktiv',''))
            with self.assertRaises(ValueError):
                verify_evidence(report,sample)
        self.assertEqual(len(report['purchases_155']),2)
        self.assertEqual(report['buyer_display_155'],{})

    def test_rejects_missing_or_inconsistent_evidence(self):
        text = DOC.read_text()
        with TemporaryDirectory() as tmp:
            sample = Path(tmp)/'proof.md'
            for altered in [
                text.replace('fam_plus_yearly','fam_plus_monthly'),
                text.replace('App Store, Sandbox.', 'App Store, Live.'),
                text.replace('2026-12-26','2026-12-25'),
                text.replace('1.0 (155)','1.0 (160)'),
                text.replace('4eec5144','8f348e26'),
                text.replace('| BESTANDEN |','| FEHLGESCHLAGEN |'),
                text+text.replace('04:31:47','04:32:00'),
            ]:
                sample.write_text(altered)
                with self.assertRaises(ValueError):
                    verify_evidence({},sample)

class LiveTests(unittest.TestCase):
    mismatch = CompletedProcess([],1,'Prüfschritt fehlgeschlagen · Rechte plus')
    success = CompletedProcess([],0,'{"rolesVerified":true}')

    def run_checks(self,mode,answers):
        report = {}
        pause=Mock()
        with redirect_stdout(StringIO()):
            passed = live_check(mode,report,Mock(),pause,Mock(side_effect=answers))
        return passed,report,pause

    def test_preserves_first_mismatch_on_convergence(self):
        passed,report,pause=self.run_checks('all',[self.mismatch,self.success])
        self.assertTrue(passed)
        self.assertEqual([x['ok'] for x in report['live_attempts']],[False,True])
        pause.assert_called_once_with(5)

    def test_fails_persistent_mismatch(self):
        passed,report,_=self.run_checks('live',[self.mismatch]*4)
        self.assertFalse(passed)
        self.assertEqual(len(report['live_attempts']),4)

    def test_never_repeats_a_mutation(self):
        for mode in ['access','recover']:
            passed,_,pause=self.run_checks(mode,[self.mismatch])
            self.assertFalse(passed)
            pause.assert_not_called()

    def test_suppresses_unknown_errors(self):
        passed,report,pause=self.run_checks('live',[CompletedProcess([],1,'sensitive')])
        self.assertFalse(passed)
        self.assertNotIn('sensitive',str(report))
        pause.assert_not_called()

if __name__=='__main__':
    setup()
    unittest.main()
