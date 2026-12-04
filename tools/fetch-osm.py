"""Fetch small OSM map tiles in parallel and merge their element tables."""
from concurrent.futures import ThreadPoolExecutor
from urllib.request import Request, urlopen
from pathlib import Path
import time
import xml.etree.ElementTree as ET

data = Path(__file__).resolve().parents[1]/'data'
west, south, east, north = -86.93,40.4165,-86.895,40.438
def tile(pair):
    x,y=pair
    box=','.join(f'{v:.6f}' for v in (west+(east-west)*x/5,south+(north-south)*y/3,west+(east-west)*(x+1)/5,south+(north-south)*(y+1)/3))
    path=data/f'raw.tile-{x}-{y}.xml'
    if not path.exists():
        req=Request('https://api.openstreetmap.org/api/0.6/map?bbox='+box,headers={'User-Agent':'PurdueAfterRain offline campus map bake'})
        for attempt in range(3):
            try:
                with urlopen(req,timeout=35) as response:
                    content=response.read()
                ET.fromstring(content)
                path.write_bytes(content)
                break
            except Exception:
                if attempt==2: raise
                time.sleep(2**attempt)
    print(path.name,flush=True)
    return ET.parse(path).getroot()

with ThreadPoolExecutor(max_workers=5) as pool:
    merged={}
    for root in pool.map(tile,[(x,y) for x in range(5) for y in range(3)]):
        merged.update(((e.tag,e.attrib['id']),e) for e in root if 'id' in e.attrib)
root=ET.Element('osm')
root.extend(merged.values())
ET.ElementTree(root).write(data/'raw.osm.xml',encoding='utf-8')
