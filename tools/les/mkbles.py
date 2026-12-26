# joins cube.json and tower.json -> src/shared/blockles.js
import json,os
o=json.load(open('cube.json')); 
if os.path.exists('tower.json'): o['tower']=json.load(open('tower.json'))
open(os.environ.get('OUT','blockles.js'),'w').write('''/* Our large-eddy simulations of a cube and of a tower in a turbulent wind, written by tools/les/cubeout.py and tools/les/towerout.py from
   runs of tools/les/les.c. Lengths in units of the height h of the cube or of the width b of the tower, x from the front wall.
   cube: n cells for the height, z0 in cells, stag = height of the stagnation point, wake = length of the backflow behind the cube, cd = force
   coefficient, iu = turbulence intensity at the roof, front, roofcp, back, side = mean pressure coefficients of the cells in the middle plane (side: at half
   the height), lines and top = mean streamlines [[x, y], ...] in the middle plane and at 0.2 h, rev and revt = zones of backflow
   tower: foot = areas of the ratio of speeds near the ground, one list for each step of levels; st = Strouhal number, spec and axis =
   spectra f S/Uh^2 of the side velocity beside and on the axis of the wake over n = f b/Uh, max and area of the ratio, cycles in the record */
const BLES = '''+json.dumps(o,separators=(',',':'))+''';
if (typeof module !== 'undefined') module.exports = BLES;
'''); print({k:len(json.dumps(v)) for k,v in o.items()})
