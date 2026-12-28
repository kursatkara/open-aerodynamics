# town.json -> src/shared/town.js
import json,os
o=json.load(open('town.json')); w=o['wake']; k=min(range(len(w['x'])),key=lambda i:abs(w['x'][i]-100))
o['text']=f"In the streets this ratio is on average {o['mean']:.2f}; {100*o['low']:.0f}% of their area has less than 0.4. The highest values, up to {o['max']:.1f}, stand at the front corners of the first row, which meets the free wind. In front of the tower the air sinks: at 36\u00a0m its mean speed downward is {abs(o['down']):.2f} of the wind at the height of the roof, and at the foot the wind blows backward. But the two streets beside the tower are not windier than the others in this row: {o['beside']:.2f} against {o['others']:.2f}. This difference is too small to be trusted, and we made no run without the tower."
o['side']=f"One wind direction and a short average: we do not trust differences below about 0.1. A cup anemometer averages the speed with its gusts. With our variances (Gaussian) the mean becomes {o['gmean']:.2f}, and {100*o['glow']:.0f}% lie below 0.4."
open(os.environ.get('OUT','town.js'),'w').write('''/* Our large-eddy simulation of one tall building in a small town, written by tools/les/cityout.py and tools/les/mktown.py from a run of
   tools/les/les.c. Lengths of the map in widths of a block (25 m), blocks = [x, y, height in m], map = areas of the speed 6 m above the ground
   over that of the open wind, one list for each step 0, 0.1, 0.2, 0.4, 0.7, 1, 1.3; wake = speed at 40 m behind the last block, over
   the open wind, behind the tower and averaged over the rows without it; mean, low, max = mean of the ratio in the streets, share below 0.4, maximum of the
   map; gmean, glow = the same with gusts; beside, others = streets beside the tower and in the rest of its row; down, back = wind in front of it;
   text and side = what the page says about the map */
const TOWN = '''+json.dumps(o,separators=(',',':'))+''';
if (typeof module !== 'undefined') module.exports = TOWN;
''')
