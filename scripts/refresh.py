"""Collect very close Earth passes plus the original featured encounters."""
from datetime import date, datetime, timezone, timedelta
from math import isfinite
import json
from time import sleep
from urllib.parse import urlencode
from source import fetch, store

CAD = 'https://ssd-api.jpl.nasa.gov/cad.api?'
SBDB = 'https://ssd-api.jpl.nasa.gov/sbdb.api?'
CASES = [('2020 QG','2020-08-15','2020-08-17'), ('2020 VT4','2020-11-12','2020-11-15'),
         ('2023 BU','2023-01-25','2023-01-28'), ('2004 FH','2004-03-17','2004-03-20'),
         ('2019 OK','2019-07-24','2019-07-27'), ('2024 MK','2024-06-28','2024-07-01')]
DISCOVERY_ACCOUNT = 'https://www.jpl.nasa.gov/news/tiny-asteroid-buzzes-by-earth-the-closest-flyby-on-record/'

LIMIT = 0.0002
START = '2000-01-01'
MIN_CLOSE = 75  # December 2026 returned 83. Flag a large loss of historical coverage.


def request(url):
    payload = json.loads(fetch(url))
    sleep(1)  # JPL asks clients to make only one request at a time.
    return payload


def encounters(payload):
    records = [dict(zip(payload['fields'], row, strict=True)) for row in payload['data']]
    if len(records) != int(payload['count']) or not records:
        raise ValueError('Incomplete JPL encounter response')
    return records


def parse_time(case):
    return datetime.strptime(case['cd'], '%Y-%b-%d %H:%M')


def join(case, body, cad_url, orbit_url):
    name = case['des']
    obj = body['object']
    orbit = body['orbit']
    if (obj['des'] != name or obj['neo'] is not True or obj['kind'] not in ('an','au')
            or not obj['spkid'] or str(obj['orbit_id']) != str(case['orbit_id'])):
        raise ValueError('Review designation or orbit match for '+name)
    date.fromisoformat(orbit['first_obs'])
    datetime.fromisoformat(orbit['soln_date'])
    low, dist, high, speed = (float(case[k]) for k in ('dist_min','dist','dist_max','v_rel'))
    if not (0 <= low <= dist <= high and isfinite(high) and 0 < speed and isfinite(speed)):
        raise ValueError('Invalid distance or speed for '+name)
    return dict(name=name, spkid=obj['spkid'], passTime=parse_time(case).isoformat(timespec='minutes'),
                distance=dist, low=low, high=high, speed=speed, timeUncertainty=case['t_sigma_f'],
                first=orbit['first_obs'], solution=orbit['soln_date'], orbitId=obj['orbit_id'],
                discovery=(body.get('discovery') or {}).get('date'), cad=cad_url, orbit=orbit_url)


def edition(end, get=request):
    query = CAD + urlencode({'date-min':START,'date-max':end+'T23:59:59','dist-max':LIMIT,'body':'Earth','kind':'a'})
    close = encounters(get(query))
    if len(close) < MIN_CLOSE:
        raise ValueError('Unexpected drop in JPL encounter coverage')
    selected = {}
    for name, start, stop in CASES:
        url = CAD + urlencode({'des':name,'date-min':start,'date-max':stop,'body':'Earth','dist-max':'0.02'})
        case, = encounters(get(url))
        if case['des'] != name:
            raise ValueError('Review featured designation '+name)
        selected[name, parse_time(case)] = case, url

    seen = set()
    for case in sorted(close, key=parse_time, reverse=True):
        when = parse_time(case)
        name = case['des']
        key = name, when
        if key in seen or not START <= when.date().isoformat() <= end or float(case['dist']) > LIMIT:
            raise ValueError('Duplicate or out-of-scope encounter for '+name)
        seen.add(key)
        if key in selected:
            if selected[key][0] != case:
                raise ValueError('JPL updated during collection, retry')
            continue
        # Link directly to this object's encounter window, even for repeat visitors.
        day = when.date()
        url = CAD + urlencode({'des':name,'date-min':day,'date-max':day+timedelta(days=1),
                               'body':'Earth','dist-max':LIMIT})
        selected[key] = case, url

    objects, rows = {}, []
    for (name, _), (case, url) in selected.items():
        orbit_url = SBDB + urlencode({'sstr':name,'discovery':'true'})
        if name not in objects:
            objects[name] = get(orbit_url)
        rows.append(join(case, objects[name], url, orbit_url))
    return dict(coverage=f'{len(rows)} Earth encounters · {len(objects)} asteroids · through {end}',
                count=len(rows), rows=rows, account=DISCOVERY_ACCOUNT, survey=query,
                surveyCount=len(close), limitAU=LIMIT, through=end)


def collect():
    end = (datetime.now(timezone.utc).date()-timedelta(days=1)).isoformat()
    store(edition(end))


if __name__ == '__main__':
    collect()
