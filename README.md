# VELOCITY — LaFerrari Road Mode

Interactive 3D automotive concept and portfolio by Tiru Venkatesh (@lockintiru). The current edition includes cinematic scroll chapters, cockpit controls, paint changes, road mode with simulated acceleration and turbo, chase-camera views, and a dedicated portfolio page. All speeds and the displayed concept price are illustrative.

## Run locally

The prebuilt site is in `dist/`. Serve it over HTTP:

```sh
python -m http.server 8080 -d dist
```

Open http://localhost:8080. Source changes: install Node.js dependencies with `npm install`, then `npm run build`. The model and simulation settings are in `dist/config.js`. Road mode is a cinematic simulation, not a real vehicle performance measurement.

## Attribution

Ferrari LaFerrari 3D model by [SC](https://sketchfab.com/3d-models/ferrari-laferrari-f75b682bb0de4a14b3b6c1f52862ca48), licensed [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Model compressed and adapted for the viewer, including materials and dashboard. Third-party notices for Three.js, fonts and HDRI are in `dist/`. Ferrari marks belong to their respective owners; this is an independent concept, not an official Ferrari website.
