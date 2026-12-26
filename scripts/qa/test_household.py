"""Automatisierung ohne Netzwerk, Testkonten oder Gerät prüfen."""
from contextlib import redirect_stdout
import json
import datetime as dt
from io import StringIO
from pathlib import Path
from subprocess import CompletedProcess
from tempfile import TemporaryDirectory
import unittest
from unittest.mock import Mock

from household import DOC, buyer_check, finish_report, live_check, verify_evidence, setup
from device_acceptance import acceptance, CASES, source_stamp
from simulator import watch_sender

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
