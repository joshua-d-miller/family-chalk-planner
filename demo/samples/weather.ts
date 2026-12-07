/*
===============================================================================
 Family Chalk Planner | Demo | samples/weather.ts
===============================================================================
 Version:   1.5.0
 Author:    Joshua D. Miller, Claude
 Created:   2026-12-07
 Updated:   2026-12-07

 Purpose:
     The weather (Open-Meteo's answer, as server/extras.ts asks it): a
     mild, partly cloudy day, the same every visit.
===============================================================================
 CHANGELOG
===============================================================================
 Version   Date         Author    Description
 -------   ----------   -------   --------------------------------------------
 1.5.0     2026-12-07   joshua    New file.
                        claude
===============================================================================
*/

import express from '../express.ts';

export function weather() {
  const app = express();
  app.get('/v1/forecast', (req, res) => {
    const f = req.query.temperature_unit === 'fahrenheit';
    const t = (c: number) => (f ? c * 1.8 + 32 : c);
    res.json({
      current: { temperature_2m: t(6), weather_code: 2 },
      daily: {
        weather_code: [2, 61],
        temperature_2m_max: [t(8), t(7)],
        temperature_2m_min: [t(1), t(3)],
        precipitation_probability_max: [10, 70]
      }
    });
  });
  return app;
}
