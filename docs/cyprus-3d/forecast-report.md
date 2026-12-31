# The next 24 hours on a slider: what was built, what was seen, and what is guessed (task M4)

31 December 2026. Tested in the test browser, which draws **without a graphics chip** (SwiftShader), and looked at on the real map in that same browser.
Nobody has seen it on a laptop's graphics chip or on a phone yet.

## What was built
- `3d/forecast.js` (25 kB, loaded with the page; it asks nothing until somebody presses "+24 h" among the places).
- One line above the places (two on a wide screen): play, a slider from "Now" to +24 h, the hour, "Now", close, and a line of text for the place in the middle of the
  map: `Forecast Fri 08:00: 13 °C · wind 4 kn (Beaufort 2) from south · no rain · cloud 59 % · PM10 8 µg/m³ · waves 0.2 m from north-west · near Kyrenia`.
- While the slider stands on an hour: the weather labels carry Open-Meteo's value and the words "forecast 08:00" in a sand-coloured frame, 30 labels at sea carry the
  height of the waves, the light is the sun's of that hour, rain falls where the middle of the map has more than 0.1 mm, PM10 from 50 µg/m³ is a warm haze, and the buses
  and cars follow the hour through `LAYERS.buses.now` and `LAYERS.cars.now`.
- "Now", the left end of the slider, a button of "Time of day", Escape and the close button bring back the readings, the chosen light, the rain of now and Mapbox's own sky.
- The page got five small hooks: `shown` (the hour that the map shows), `lightNow(at)`, `preset()` and `wet()` that respect it, and the weather layer, which shows
  `fc` under a value and wears another frame (`pill-forecast`) when a feature has it.

## Numbers
| | |
|---|---|
| A round | 3 requests: the weather places of the page (62 on 30 December 2026 and 63 on the 31st: the stations that the department lists that day and the 8 towns of the north), 30 points at sea, 16 towns for PM10: about 110 of Open-Meteo's calls |
| How often | when the slider is opened, then at most once in 30 minutes while it is open and the tab is in sight; also after a round that failed |
| A day with the slider open | at most 48 rounds, about 5,200 calls, against Open-Meteo's 10,000 a day and 5,000 an hour |
| Hours in an answer | 28, beginning with the running hour: good for three more hours if the next round fails |
| Play | 24 hours in 20 seconds: 0.83 s an hour. The labels go to the map at most once a second, so at least four of the 24 hours are left out on the labels while it plays; the line, the light, the rain and the haze change with every hour |
| Points at sea | 30, of our own choosing, 3 to 10 km off the coast. All had waves on 30 December 2026; the model's nearest cell is at most 12 km from its point |

## Seen on the real map, 31 December 2026
- The labels in two lines with their frame, on land and at sea, at zoom 10.5 over Nicosia and Kyrenia.
- The haze at 120 and at 320 µg/m³ by day and at 200 by night over Kyrenia, with values put into Open-Meteo's answer for the picture only. At the thickest the label in the
  middle of the map stays: the fog is never more than 85 % opaque, because Mapbox takes a label away where fog covers 90 %.
- Back at "Now" the sky is Mapbox's own again, and follows the time of day again. `map.setFog(null)` alone would leave the map without any sky: the page asks the map for its
  sky before the first haze (`map.getFog()`), keeps it in memory and hands it back. Nothing of it is in a file.
- Rain of 3 mm over Nicosia: Mapbox's rain shows.
- In this browser a label needs 3 to 6 seconds to come back after each change, because it draws a picture in a good part of a second. So what play looks like there says
  nothing about a real computer.

## Guessed, and easy to change at the top of the file
- Where the haze begins and ends (50 and 300 µg/m³ of PM10), its colours, and how fast it thickens (to the power of 0.6, so that 120 µg/m³ already shows).
- Three strengths of rain: under 1 mm, under 4 mm, and more.
- "Near the coast" is within 15 km of a point at sea; a weather place counts within 30 km of the middle of the map, a town with PM10 within 45 km.

## Not done
- Clouds are in the line and on the card, not in the sky.
- The forecast of PM10 is in the line only; the air quality layer keeps its measured values, and its row says how old they are.
- No arrow for the direction of the waves on the map: the card and the line say it.
- An answer is not kept over a reload of the page: a visitor who reloads and opens the slider again asks again.

## Review, 31 December 2026
- Reduced motion suppresses rain at "Now" too. When neither a fresh station nor a current model is available, the old reading is no longer drawn as a model.
- Empty or expired replies count as failures. If the last weather answer has no usable hours left, play stops and the clock returns to the present.
- The search results name the forecast hour. A label fading out cannot open a different place at its old index. Without a wind direction there is no forecast arrow.
- The map credits include CAMS ENSEMBLE and marine providers; see the links in `sources.yaml`.
