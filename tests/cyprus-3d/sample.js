// Data in the shape that the dashboard and Open Waters really have (seen on 26 December 2026), with made-up content
const iso = m => new Date(Date.now() - m * 60000).toISOString();
// Each is made anew when a page asks for it, so that "4 minutes old" is 4 minutes old in the last test of a long run as in the first
const now = (name, make) => Object.defineProperty(exports, name, {enumerable: true, get: make});
now('live', () => ({generated: iso(190), sources: [],
 weather: {credit: 'Department of Meteorology, Cyprus', stations: [
  {code: 'ATHALASSA', name: 'Athalassa', lat: 35.140957, lon: 33.396579, at: iso(35), t: 13.7, tmin: 6.2, tmax: 17.9, wind: 7.5, dir: 191, rh: 77, rain: .4, hpa: 998.1}, {code: 'TROODOS', name: 'Troodos', lat: 34.9244, lon: 32.8832, at: iso(300), t: 2.1, tmin: 1, tmax: 6, wind: 12, dir: 20, rh: 90, rain: 0, snow: 12},
  {code: 'LCLK', name: 'Larnaca Airport', lat: 34.873476, lon: 33.617338, at: iso(35)}]},
 air: {credit: 'Department of Labour Inspection, Cyprus', stations: [{name: 'Nicosia - Traffic Station', kind: 'Traffic', lat: 35.1519, lon: 33.3479, at: iso(65), pm10: 128.2, pm25: 13.62, no2: 18.26, o3: 55.36, so2: 2.15}, {name: 'Mari - Industrial Station', kind: 'Industrial', lat: 34.7402, lon: 33.3003, at: iso(65), no2: 8.08, o3: 62.9}]},
 cameras: [{kind: 'speed', name: 'Old list, camera', lat: 34.7, lon: 33.0}], roads: [{type: 'ROAD_CLOSED', sub: '', name: 'Old list, road', lat: 34.7, lon: 33.05, at: iso(200)}],
 flights: [
  {lat: 34.95, lon: 32.6, hex: 'aaaa01', callsign: 'TEST101', reg: 'T7-AAA', type: 'A20N', alt: 36975, spd: 477, trk: 122, mil: false, gnd: null, src: 'adsb.lol ADS-B', route: {orig: 'LIME', orig_iata: 'BGY', dest: 'OMSJ', dest_iata: 'SHJ'}},
  {lat: 34.72, lon: 32.49, hex: 'aaaa02', callsign: 'TEST102', alt: 0, spd: 9, trk: 290, mil: false, gnd: true, src: 'adsb.lol ADS-B'},
  {lat: 34.4, lon: 33.4, hex: 'aaaa03', callsign: 'RCHTEST', type: 'C17', alt: 21000, spd: 380, trk: 45, mil: true, gnd: null, src: 'adsb.lol ADS-B'},
  {lat: 31.0, lon: 34.9, hex: 'aaaa04', callsign: 'FARAWAY', alt: 9000, trk: 10, mil: false}],
 vessels: [{lat: 34.645, lon: 33.00833, mmsi: '210000001', name: 'OLD_TUG', sog: 0, cog: 148, hdg: 3, type: 'Tug', age_min: 793.5, src: 'Data Docked (terrestrial AIS)', flag: 'CYP'}],
 notams: [
  {src: 'FAA NMS', number: 'A0001/26', fir: 'LCCC', from: '2026-12-01T00:00:00Z', to: '2099-12-31T23:59:00Z', lower: '000', upper: '280', limits_text: 'SFC \u2013 FL280', qtext: 'danger area \u00b7 activated', cat: 'restriction', text: 'DANGER AREA <img src=x onerror=window.hacked=1> ACTIVATED', shapes: [{shape: 'circle', center: [34.0, 32.6], r_nm: 15}]},
  {src: 'FAA NMS', number: 'A0002/26', fir: 'LCCC', from: '2026-12-01T00:00:00Z', to: 'PERM', lower: '030', upper: '280', limits_text: 'FL030 \u2013 FL280', cat: 'exercise', text: 'EXERCISE', shapes: [{shape: 'polygon', ring: [[34.2, 33.6], [34.2, 34.2], [33.9, 34.2], [33.9, 33.6]]}]},
  {src: 'FAA NMS', number: 'A0003/26', fir: 'LCCC', from: '2020-01-01T00:00:00Z', to: '2021-01-01T00:00:00Z', lower: '000', upper: '100', cat: 'restriction', text: 'EXPIRED', shapes: [{shape: 'circle', center: [35, 33], r_nm: 5}]},
  {src: 'FAA NMS', number: 'A0004/26', fir: 'LCCC', from: '2026-01-01T00:00:00Z', to: 'PERM', lower: '000', upper: '999', cat: 'airspace', text: 'WHOLE FIR', shapes: [{shape: 'circle', center: [35, 33], r_nm: 999}]}],
 navtex: [{number: 'WARNING 1/26', station: 'Test Radio', text: 'FIRING', issued: '2026-12-25T00:00:00Z', valid_to: '2026-12-30T13:00:00Z', tags: ['firing'], geom: 'polygon', points: [[34.5, 33.9], [34.5, 34.2], [34.3, 34.2], [34.3, 33.9], [34.5, 33.9]]},
  {number: 'WARNING 2/26', station: 'Test Radio', text: 'CABLE', geom: 'line', points: [[34.6, 33.1], [34.0, 33.0], [33.5, 32.0]]}, {number: 'WARNING 3/26', station: 'Test Radio', text: 'BUOY', geom: 'point', points: [[35.45, 33.0]]}],
 gnss: {window_h: 1, updated: iso(300).replace('T', ' '), src: 'Wingbits', hexes: [{b: [[34.5395, 32.517], [34.3127, 32.3862], [34.1016, 32.5556], [34.117, 32.8549], [34.3433, 32.9862], [34.5547, 32.8177]], np: 4.1, samples: 10, aircraft: 4, sev: .8}, {b: [[33.5395, 32.517], [33.3127, 32.3862], [33.1016, 32.5556]], np: 9, samples: 10, aircraft: 9, sev: 0}]}}));
const ship = (mmsi, lon, lat, p) => ({type: 'Feature', id: mmsi, geometry: {type: 'Point', coordinates: [lon, lat]}, properties: {mmsi, kind: 'vessel', source: 'aishub', station: 'aishub', seen: iso(4), ...p}});
now('ships', () => ({type: 'FeatureCollection', attribution: {aishub: 'Open Waters AIS (https://openwaters.io/ais/). AISHub (https://www.aishub.net)'}, features: [
  ship(212000001, 33.02, 34.64, {name: 'BIG CARGO', type: 70, sog: 11.4, cog: 200, heading: 202, length: 180, beam: 28, destination: 'LIMASSOL', flag: 'CY'}), ship(212000002, 33.644, 34.915, {name: 'SS SAILOR', type: 37, sog: .2, cog: 321, length: 13, beam: 4, flag: 'CY'}),
  ship(212000003, 33.95, 35.12, {name: 'MOORED TANKER', type: 80, sog: 0, cog: 10, heading: 11, length: 140, beam: 22})]}));
// Mapbox Standard is a "fragment" style with settings such as lightPreset; this is the smallest style of that kind
exports.style = {version: 8, name: 'stand-in', fragment: true, schema: {lightPreset: {type: 'string', default: 'day', values: ['dawn', 'day', 'dusk', 'night']}, densityPointOfInterestLabels: {type: 'number', default: 3}, show3dLandmarks: {type: 'boolean', default: true}},
  sources: {}, layers: [{id: 'land', type: 'background', paint: {'background-color': ['match', ['config', 'lightPreset'], 'night', '#1b2433', '#dfe7ea']}}, {id: 'bottom', type: 'slot'}, {id: 'middle', type: 'slot'}, {id: 'top', type: 'slot'}]};

/* The National Access Point's answers (DATEX II), seen on 26 December 2026, with made-up content */
const local = m => new Date(Date.now() - m * 60000 + 2 * 36e5).toISOString().slice(0, 19).replace('T', ' ');                     // the reports carry Cyprus time without a zone; the file names the zone
const spot = (lat, lon) => `<location:location><location:pointByCoordinates><location:pointCoordinates><common:latitude>${lat}</common:latitude><common:longitude>${lon}</common:longitude></location:pointCoordinates></location:pointByCoordinates></location:location>`;
const said = (text, lang = 'en') => `<common:value>${text}</common:value><common:lang>${lang}</common:lang>`;
const wrap = (root, body, base = 'http') => `<?xml version='1.0' encoding='UTF-8'?>\n<${root} xmlns="${base}://datex2.eu/schema/3/${root}" xmlns:common="${base}://datex2.eu/schema/3/common" xmlns:location="${base}://datex2.eu/schema/3/locationReferencing" xmlns:traffic="${base}://datex2.eu/schema/3/traffic">${body}</${root}>`;
const camera = (id, en, el, town, lat, lon) => `<trafficEquipment><common:versionedIdentifier><common:identifier>${id}</common:identifier></common:versionedIdentifier><equipmentType>trafficEnforcementCamera</equipmentType><equipmentName>${said(el, 'el')}</equipmentName><equipmentName>${said(en)}</equipmentName>
 <equipmentAddress><common:addressLineText>${said(town)}</common:addressLineText></equipmentAddress>${spot(lat, lon)}</trafficEquipment>`;
const report = (type, subtype, street, minutes, lat, lon) => `<traffic:trafficElement><common:generalPublicComment>${Object.entries({type, subtype, street, report_time: local(minutes)}).filter(([, v]) => v).map(([k, v]) => `<common:comment><common:commentType>${k}</common:commentType>${said(v)}</common:comment>`).join('')}</common:generalPublicComment>${spot(lat, lon)}</traffic:trafficElement>`;
now('nap', () => ({
  'traffic_enforcement_cameras/': wrap('TrafficEquipmentPublication', camera(30, '11201 - Test Ave NB @ First St', '11201 \u2013 \u039b\u03b5\u03c9\u03c6\u03cc\u03c1\u03bf\u03c2 NB', 'Lefkosia', 35.134, 33.32992) + camera(31, '21323 \u2013 Sea Road EB &lt;b&gt;bold&lt;/b&gt;', '21323', 'Lemesos', 34.7101, 33.1202) + camera(32, 'Far away', 'x', 'Nowhere', 48.1, 11.5)),
  'its_sensors/CCTV/': wrap('MeasurementSiteTablePublication', `<measurementSiteTable><measurementSiteRecord><measurementSiteName>${said('A1 - Test Exit')}</measurementSiteName>${spot(34.834444, 33.387713)}</measurementSiteRecord></measurementSiteTable>`),
  'waze_alerts/': wrap('d2LogicalModel', `<p:publicationTime xmlns:p="https://datex2.eu/schema/3/publication">${local(0).replace(' ', 'T')}.198943+02:00</p:publicationTime>` + [report('JAM', 'JAM_HEAVY_TRAFFIC', 'Jam Street', 20, 35.17, 33.36), report('JAM', '', 'Old Jam Street', 300, 35.18, 33.36), report('ROAD_CLOSED', '', 'Closed Road', 600, 34.68, 33.04),
    report('ROAD_CLOSED', '', 'Long closed Road', 5000, 34.69, 33.04), report('HAZARD', 'HAZARD_ON_ROAD_POT_HOLE', 'Pot hole Street', 5, 34.9, 33.6), report('HAZARD', 'HAZARD_ON_SHOULDER_CAR_STOPPED', '', 5, 34.95, 33.5), report('ACCIDENT', '', 'Crash Avenue', 45, 34.92, 33.62), report('POLICE', '', 'Not shown', 5, 34.92, 33.63)].join(''), 'https')}));
exports.meteo = q => q.get('latitude').split(',').map((lat, i) => ({latitude: +lat, longitude: +q.get('longitude').split(',')[i], current: {time: Math.floor(Date.now() / 1000) - 600, interval: 900, temperature_2m: 10 + i / 10, relative_humidity_2m: 60, precipitation: 0, wind_speed_10m: 5, wind_direction_10m: 270}}));

/* Open-Meteo's hourly answers for 3d/forecast.js, in the shape seen on 30 December 2026, with made-up content. `clock` is the time the page believes it is, `values` may give
   another number for a variable: {precipitation: (hour, latitude, longitude) => mm}. The hours begin with the running one, as with `forecast_hours`. */
const CALM = {temperature_2m: k => 12 - k / 4, relative_humidity_2m: () => 60, precipitation: () => 0, cloud_cover: () => 20, wind_speed_10m: () => 12.4, wind_direction_10m: () => 315,
  wave_height: () => .8, wave_direction: () => 0, wave_period: () => 5.1, sea_surface_temperature: () => 18.3, pm10: () => 21.6, dust: () => 0};
exports.forecast = (q, clock, values = {}) => {
  const lat = q.get('latitude').split(',').map(Number), lon = q.get('longitude').split(',').map(Number), n = +q.get('forecast_hours'), first = Math.floor(clock / 36e5) * 3600;
  return lat.map((la, i) => ({latitude: la, longitude: lon[i], hourly: {time: Array.from({length: n}, (_, k) => first + k * 3600),
    ...Object.fromEntries(q.get('hourly').split(',').map(v => [v, Array.from({length: n}, (_, k) => (values[v] || CALM[v])(k, la, lon[i]))]))}}));
};
