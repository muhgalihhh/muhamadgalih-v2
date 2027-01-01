#!/bin/bash
# shrink the raw export and put it on the site: 4 MB → about 650 KB
set -e
cd "$(dirname "$0")"; G="npx --yes @gltf-transform/cli@4.5.1"
$G weld galih_raw.glb t1.glb
$G simplify t1.glb t2.glb --ratio 0.5 --error 0.0006
$G meshopt t2.glb ../../public/hero/galih.glb --level high --quantize-position 14 --quantize-normal 10 --quantize-color 8 --quantize-texcoord 12
rm t1.glb t2.glb; ls -la ../../public/hero/galih.glb
