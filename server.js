const express = require('express');
const path = require('path');
const app = express();
const PORT = process.env.PORT || 3000;
const OTP_URL = process.env.OTP_URL || '';

app.use(express.static(path.join(__dirname, 'public')));

app.get('/api/plan', async (req, res) => {
  if (!OTP_URL) return res.status(503).json({ error: 'OTP_URL is not configured' });
  const { from, to } = req.query;
  if (!from || !to) return res.status(400).json({ error: 'from and to are required' });
  try {
    const url = new URL('/otp/routers/default/plan', OTP_URL);
    url.searchParams.set('fromPlace', from);
    url.searchParams.set('toPlace', to);
    url.searchParams.set('mode', 'TRANSIT,WALK');
    url.searchParams.set('numItineraries', '4');
    const response = await fetch(url);
    if (!response.ok) throw new Error(`OTP returned ${response.status}`);
    const data = await response.json();
    const routes = (data.plan?.itineraries || []).map((it, index) => ({
      label: index === 0 ? 'Fastest' : index === 1 ? 'Alternative' : 'Option',
      duration: Math.round(it.duration / 60),
      fare: estimateFare(it.legs),
      transfers: Math.max(0, it.legs.filter(x => x.transitLeg).length - 1),
      legs: it.legs.map(l => ({
        mode: normalizeMode(l.mode),
        title: `${l.routeShortName || l.mode} to ${l.to.name}`,
        minutes: Math.max(1, Math.round(l.duration / 60)),
        fare: estimateLegFare(l.mode),
        from: { name: l.from.name, lat: l.from.lat, lon: l.from.lon },
        to: { name: l.to.name, lat: l.to.lat, lon: l.to.lon }
      }))
    }));
    res.json({ routes });
  } catch (error) {
    res.status(502).json({ error: error.message });
  }
});
function normalizeMode(mode){return ({SUBWAY:'METRO',RAIL:'TRAIN',TRAM:'METRO',BUS:'BUS',WALK:'WALK'})[mode] || mode;}
function estimateLegFare(mode){return ({BUS:15,SUBWAY:20,RAIL:15,TRAM:10,WALK:0})[mode] ?? 15;}
function estimateFare(legs){return legs.reduce((sum,l)=>sum+estimateLegFare(l.mode),0);}
app.listen(PORT, () => console.log(`GoAnywhere running at http://localhost:${PORT}`));
