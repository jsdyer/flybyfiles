import sys
from pathlib import Path
import unittest
from unittest.mock import patch

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / 'scripts'))
from refresh import encounters, join, edition


class RefreshTests(unittest.TestCase):
    def setUp(self):
        self.case = dict(des='Test', orbit_id='5', cd='2025-Oct-01 00:49',
                         dist_min='0.00005',dist='0.00008',dist_max='0.00009',v_rel='13',t_sigma_f='< 00:01')
        self.body = dict(object=dict(des='Test',kind='au',neo=True,spkid='123',orbit_id='5'),
                         orbit=dict(first_obs='2025-10-01',soln_date='2025-10-04 15:20:00'))

    def test_absent_discovery_is_not_inferred_from_observation(self):
        row = join(self.case,self.body,'cad','orbit')
        self.assertEqual(row['passTime'],'2025-10-01T00:49')
        self.assertIsNone(row['discovery'])

    def test_mismatched_orbit_or_invalid_range_blocks_edition(self):
        for patch in [dict(orbit_id='4'),dict(des='Other'),dict(dist_min='0.1'),dict(v_rel='nan')]:
            with self.assertRaises(ValueError):
                join(self.case | patch,self.body,'cad','orbit')

    def test_truncation_is_rejected(self):
        with self.assertRaises(ValueError):
            encounters(dict(count=2,fields=['des'],data=[['A']]))

    @patch('refresh.MIN_CLOSE', 2)
    @patch('refresh.CASES', [('Test','2025-09-30','2025-10-02')])
    def test_new_pass_joins_automatically_without_repeating_featured_pass_or_orbit_request(self):
        calls = []
        def get(url):
            calls.append(url)
            if 'sbdb.api' in url:
                return self.body
            rows = [self.case]
            if 'date-min=2000' in url:
                rows.append(self.case | dict(cd='2026-Nov-02 04:30'))
            return dict(count=len(rows),fields=list(self.case),data=[list(row.values()) for row in rows])
        result = edition('2026-12-04',get)
        self.assertEqual(result['count'],2)
        self.assertEqual(result['rows'][1]['passTime'],'2026-11-02T04:30')
        self.assertEqual(len(calls),3)
