// Pictures from straight above in the satellite look, with nothing of ours on top, to see the roof of a building before it is modelled.
//   node tests/cyprus-3d/above.js folder name=lat,lon [name=lat,lon ...] [zoom]
// The same rules as look.js: the page's own address, our files from this folder. A picture shows the map; nothing of it is kept in the repository.
const {openReal} = require('./page.js');
const [folder, ...rest] = process.argv.slice(2), zoom = +(rest.find(x => /^[\d.]+$/.test(x)) || 19.4), places = rest.filter(x => x.includes('=')).map(x => x.split('='));
(async () => {
  const {browser, page, log} = await openReal({size: {width: 900, height: 900}, view: `#${zoom}/${places[0][1].replace(',', '/')}/0/0`});
  await page.evaluate(() => look('satellite')); await page.waitForFunction(() => ready && map.getLayer('aircraft'), null, {timeout: 60000});
  const bare = () => page.evaluate(() => {
    for (const k of Object.keys(LAYERS)) LAYERS[k].on = false;
    for (const l of map.getStyle().layers) if (l.type !== 'raster' && l.type !== 'background' && l.type !== 'sky') { try { map.setLayoutProperty(l.id, 'visibility', 'none'); } catch (e) {} }
    for (const k of ['show3dObjects', 'showPlaceLabels', 'showPointOfInterestLabels', 'showRoadLabels', 'showTransitLabels', 'showRoadsAndTransit', 'showPedestrianRoads']) { try { map.setConfigProperty('basemap', k, false); } catch (e) {} }
    document.querySelectorAll('body > *').forEach(e => { if (!e.querySelector('canvas')) e.style.display = 'none'; });
  });
  for (const [name, at] of places) {
    const [lat, lon] = at.split(',').map(Number);
    await page.evaluate(([lon, lat, zoom]) => map.jumpTo({center: [lon, lat], zoom, bearing: 0, pitch: 0}), [lon, lat, zoom]); await bare();
    await page.waitForFunction(() => map.areTilesLoaded() && !map.isMoving(), null, {timeout: 90000}).catch(() => log.errors.push(name + ': not everything had loaded'));
    await page.waitForTimeout(2500); await bare(); await page.waitForTimeout(800);
    await page.screenshot({path: `${folder}/${name}.png`, timeout: 240000}); console.log(name);
  }
  await browser.close(); if (log.errors.length) console.log('errors: ' + [...new Set(log.errors)].slice(0, 5).join('\n        '));
})();
