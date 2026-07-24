# GoAnywhere

A mobile-first public-transport route-planning web app based on the supplied UI references.

## Run locally

```bash
npm install
npm start
```

Open `http://localhost:3000`.

The application works immediately in **demo mode**, including a fully detailed Sodepur → Mani Square route. Unknown Kolkata pairs receive a clearly approximate generated route so the full interaction can be tested.

## Make it genuinely dynamic for all points

The included server is ready to proxy an OpenTripPlanner instance:

```bash
OTP_URL=http://localhost:8080 npm start
```

Build the OTP graph using:

- OpenStreetMap data for walking/street connections.
- GTFS feeds for metro, suburban rail, buses, ferries, and other scheduled services.
- Curated route/frequency data for informal autos and shared vehicles where an official GTFS feed does not exist.
- Optional GTFS-Realtime feeds for delays, vehicle locations, and service alerts.

## Production work still required

1. Obtain or create accurate Kolkata GTFS datasets.
2. Add geocoding/autocomplete (Nominatim, Google Places, Mapbox, etc.).
3. Replace estimated fares with operator fare rules.
4. Add an admin/data-validation workflow for autos and informal routes.
5. Add authentication, analytics, accessibility testing, monitoring, and rate limiting.
