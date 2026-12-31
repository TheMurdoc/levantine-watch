# Real answers for the tests of the daily layers (task M13)

Saved on 31 December 2026 between 20:03 and 20:07 in Cyprus (18:03 to 18:07 UTC), each from the address that the page asks, and trimmed to what a test needs.
`tests/cyprus-3d/test.js` reads them in "the daily layers read the real answers of 31 December 2026". No test asks a real source.

| File | From | Terms | Trimmed |
|---|---|---|---|
| `rainviewer-list.json` | `https://api.rainviewer.com/public/weather-maps.json` | RainViewer's free terms: personal and educational use, with a credit and a link (https://www.rainviewer.com/api.html). It is the list of pictures only; no radar picture is kept here | no |
| `emsc-events.json` | `https://www.seismicportal.eu/fdsnws/event/1/query?format=json&minlat=33.8&maxlat=36.2&minlon=31&maxlon=35.5&start=2026-12-01` | CC BY 4.0. Credit: EMSC-CSEM SeismicPortal, https://www.seismicportal.eu | 5 of 45 earthquakes: the three strongest and the two newest |
| `nextbike-gbfs.json`, `nextbike-station_information.json`, `nextbike-station_status.json` | `https://gbfs.nextbike.net/maps/gbfs/v2/nextbike_cy/gbfs.json` and the two addresses it names | CC0-1.0 | 5 of 323 stations |
| `gibs-snow-2026-12-28.png`, `-30.png`, `-31.png` | `https://gibs.earthdata.nasa.gov/wmts/epsg3857/best/VIIRS_NOAA20_NDSI_Snow_Cover/default/{day}/GoogleMapsCompatible_Level8/8/101/151.png` | Free and open. We acknowledge the use of imagery provided by services from NASA's Global Imagery Browse Services (GIBS), part of NASA's Earth Science Data and Information System (ESDIS) | no: one tile each, 3 to 6 kB |

The dams' real answer, trimmed, is `collector/tests/wdd_dams_sample.json`.
