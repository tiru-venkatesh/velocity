# VELOCITY · V–01

The prebuilt website is in dist. Serve that directory over HTTP with Python 3 using `python -m http.server 8080 -d dist` and open http://localhost:8080. For source changes use Node 22 or newer, run npm install, then npm run build. Run node test.mjs to check the sample GLB, OBJ/MTL parsing, centring, scale, surface assignments and merged-wheel handling.

## Swap the car

1. Copy the asset into dist/models. Keep texture paths and filename case intact. For OBJ include the MTL and textures.
2. Edit dist/config.js. Set model.file to models/car.glb or models/car.obj. For OBJ set model.mtl and, if needed, model.textures. Leave textures empty when paths in the MTL are relative to its own folder. Set the rotation in degrees to put the nose on +Z and roof on +Y. The normalized length is 4.7 units before model.scale. Set driverSide to 1 for left-hand drive or -1 for right-hand drive. Clear model.file to restore the stand-in.
3. Match the named nodes or material slots in model.parts. Use unique names for the driver glass, steering wheel and cluster. Wheel close-ups require individual wheel or tyre meshes. Leave unmatched parts independent. Do not assign a monolithic car mesh to a movable part. Set a mapping to [] to disable the corresponding match.
4. Open Model details for the match report. Inspect all chapters, especially the window path. Unknown topology cannot guarantee a clear camera corridor. Separate fused parts in the source asset where required. Changes to config.js do not require rebuilding.
5. Change paint and specs in the same file. The numbers are fictional concept values.

The dark proxy and fallback images are for layout evaluation. Browsers without WebGL 2 use rendered proxy views and crossfades. Replace those WebP files with matching views when delivering a new car for those devices. Full mode uses studio.exr, bright reflection panels, a soft floor contact mask, a mirrored render target and depth-based shading. Mobile and constrained devices omit the mirror and post pass. The instrument display texture on the proxy is generated at runtime. Imported clusters retain their artwork and fade up. Sound starts muted.

Three.js r160, Barlow Condensed, Manrope and the CC0 Blender studio HDRI by Greg Zaal are included with notices in dist. Draco and Basis Universal decoding files are from the Three.js examples distribution.

## Night edition
The default presentation with an empty model file is a concept gallery. Its generated photographic assets are in dist/look. Select 3D Studio on a WebGL 2 browser to control the actual proxy mesh. Specifying a real model file opens the live viewer by default. Regenerate the gallery views for the final car before using them as fallbacks. The gallery lighting toggle dims the artwork. The 3D toggle controls the headlight surfaces. The RPM gauge simulates revs, and its audio follows the sound toggle.
