# Flyby Files

Check which asteroids were observed before their closest approach to Earth. [Open Flyby Files](https://coolcode.ca/flybyfiles/).

<!-- coolcode:guide -->
Search for 2020 CD3 to compare two passes by the same temporary moon. Both happened before the Catalina Sky Survey discovered it in 2020. Sort by distance to find the closest encounters, or select “With discovery accounts” for independent evidence of when observers recognized each object.
<!-- /coolcode:guide -->

The question links use the loaded edition. The closest example follows the smallest nominal distance. The discovery examples require a reviewed account for that exact pass. Set `sameDayDiscovery` in `web/accounts.mjs` only when the linked account confirms discovery on the encounter date. The answer distinguishes discovery from the earliest measurement and links other encounters by the same object. Approximate height subtracts a spherical Earth radius of 6,371 km from the nominal centre distance.

## Data and interpretation

Every month we query the [JPL Close Approach Data API](https://ssd-api.jpl.nasa.gov/doc/cad.html) for nominal passes within 0.0002 au (about 29,920 km from Earth’s centre) from 1 January 2000 through the previous UTC calendar date, using those dates in JPL’s TDB calendar. We retain the original six featured passes, including wider examples, and count overlaps once. We match each encounter by designation and orbit solution ID with the [Small-Body Database](https://ssd-api.jpl.nasa.gov/doc/sbdb.html). Distances are centre-to-centre, converted at 149,597,870.7 km per au. The reported limits are 3σ encounter-distance estimates. Encounter times are TDB. The app compares calendar dates only. First observation is the earliest measurement used in today’s orbit solution, which may include pre-discovery observations. Discovery metadata can be absent. The distance graphic uses a rounded Earth radius of 6,371 km for scale. It shows radial distance only. The full comparison table includes a manually reviewed subset with discovery accounts from NASA, ESA, the Catalina Sky Survey or the Minor Planet Center circular index. A blank discovery date in JPL can coexist with a published discovery account. The sample cannot establish a detection rate. [JPL’s QG discovery account](https://www.jpl.nasa.gov/news/tiny-asteroid-buzzes-by-earth-the-closest-flyby-on-record/) supplies independent timing.

## Reproducing the edition

Run `python3 scripts/refresh.py` from the repository. The monthly GitHub Action checks the sources, validates the offline build and publishes changes. A failed retrieval leaves the previous release available. The retrieval date is separate from the observation period. Results are calculated locally in the browser from the bundled edition. Visitor selections are not uploaded.

Run `node --test tests/*.test.mjs`, `python3 -m unittest discover -s tests` and `python3 scripts/build.py`. Serve `dist/` to preview the standalone site. The Pages workflow also exercises the main interaction and responsive layout in Chromium.

<!-- schedule-reliability -->
## Schedule reliability

Public GitHub repositories can have scheduled workflows disabled after 60 days of inactivity. A separate weekly [schedule guard](.github/workflows/schedule-guard.yml) calls GitHub's enable-workflow API for an explicit list of refresh workflows and itself. It can restore workflows disabled for inactivity, preserves manually disabled workflows, and runs independently of collection failures.

This is an interim mitigation, not a scheduling guarantee: GitHub does not document active-workflow renewal as a permanent exemption, and scheduled runs can be delayed or dropped. A scheduler on our own Linux server is the planned independent trigger. The guard does not collect data, create dummy commits, or change source/check timestamps; successful collection and published data freshness still need monitoring.
<!-- /schedule-reliability -->
