"""Bake OSM Overpass geometry into decimetres and compact gzip."""
import gzip
import json
import math
from pathlib import Path
import xml.etree.ElementTree as ET

DATA = Path(__file__).resolve().parents[1] / 'data'
LAT, LON = 40.4286, -86.9138
KX = 111320 * math.cos(math.radians(LAT))
KZ = 110574

def project(lat, lon):
    return [round((lon-LON)*KX*10), round((LAT-lat)*KZ*10)]

def simplify(points, tolerance):
    if len(points) <= 2:
        return points
    a, b = points[0], points[-1]
    dx, dy = b[0]-a[0], b[1]-a[1]
    length = dx*dx + dy*dy
    def distance(p):
        x, y = p[0]-a[0], p[1]-a[1]
        t = max(0, min(1, (x*dx+y*dy)/length)) if length else 0
        return (x-t*dx)**2+(y-t*dy)**2
    index = max(range(1,len(points)-1), key=lambda i: distance(points[i]))
    if distance(points[index]) <= tolerance**2:
        return [a,b]
    return simplify(points[:index+1],tolerance)[:-1]+simplify(points[index:],tolerance)

def ring_area(ring):
    return abs(sum(a[0]*b[1]-a[1]*b[0] for a,b in zip(ring, ring[1:]+ring[:1]))) / 200

def osm():
    file = DATA/'raw.osm.json'
    if file.exists():
        return json.loads(file.read_text())['elements']
    root = ET.parse(DATA/'raw.osm.xml').getroot()
    nodes = {e.attrib['id']: {'lat':float(e.attrib['lat']), 'lon':float(e.attrib['lon'])} for e in root.findall('node')}
    ways = {e.attrib['id']:[nodes[n.attrib['ref']] for n in e.findall('nd') if n.attrib['ref'] in nodes] for e in root.findall('way')}
    def tags(e):
        return {t.attrib['k']:t.attrib['v'] for t in e.findall('tag')}
    return ([dict(type='node',id=int(e.attrib['id']),tags=tags(e),**nodes[e.attrib['id']]) for e in root.findall('node')]
         + [dict(type='way',id=int(e.attrib['id']),tags=tags(e),geometry=ways[e.attrib['id']]) for e in root.findall('way')]
         + [dict(type='relation',id=int(e.attrib['id']),tags=tags(e),members=[
          dict(ref=int(m.attrib['ref']),role=m.attrib['role'],geometry=ways[m.attrib['ref']])
          for m in e.findall('member') if m.attrib['type']=='way' and m.attrib['ref'] in ways])
          for e in root.findall('relation')])

def stitch(members):
    pieces = [p[:] for p in members if len(p)>1]
    while pieces:
        path = pieces.pop()
        while path[0]!=path[-1]:
            match = next((i for i,p in enumerate(pieces) if path[-1] in (p[0],p[-1])),None)
            if match is None:
                break
            p=pieces.pop(match)
            path += (p if path[-1]==p[0] else p[::-1])[1:]
        if path[0]==path[-1]:
            yield path

def in_ring(point, ring):
    x,z=point
    return sum((a[1]>z)!=(b[1]>z) and x<(b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0] for a,b in zip(ring,ring[1:]+ring[:1]))%2

def number(text):
    try:
        n=float(text.split()[0])
        return n*.3048 if 'ft' in text else n
    except (ValueError, IndexError):
        return 0

def clip_ring(ring, bounds):
    """Clip closed polygon to the shared world bounds."""
    points = ring[:-1]
    for axis, edge, direction in ((0, bounds[0], 1), (1, bounds[1], 1),
                                  (0, bounds[2], -1), (1, bounds[3], -1)):
        clipped = []
        if not points:
            return []
        for a, b in zip(points[-1:] + points[:-1], points):
            a_in, b_in = (a[axis]-edge)*direction >= 0, (b[axis]-edge)*direction >= 0
            if a_in != b_in:
                u = (edge-a[axis])/(b[axis]-a[axis])
                clipped.append([round(a[i]+u*(b[i]-a[i])) for i in (0,1)])
            if b_in:
                clipped.append(b)
        points = clipped
    return points + points[:1]

def river_areas(bounds):
    file = DATA/'raw.wabash.xml'
    if not file.exists():
        return []
    root = ET.parse(file).getroot()
    nodes = {e.attrib['id']:project(float(e.attrib['lat']),float(e.attrib['lon'])) for e in root.findall('node')}
    ways = {e.attrib['id']:[nodes[n.attrib['ref']] for n in e.findall('nd')] for e in root.findall('way')}
    relation = next(e for e in root.findall('relation') if e.attrib['id']=='1603405')
    outer = [ways[m.attrib['ref']] for m in relation.findall('member') if m.attrib['role']=='outer']
    areas = []
    for shell in stitch(outer):
        clipped = clip_ring(shell, bounds)
        if len(clipped)>3:
            areas.append(['water',simplify(clipped,10)[:-1]])
    return areas

def pack():
    buildings, roads, areas, places, trees, lamps, entrances, traffic = [], [], [], [], [], [], [], []
    def points(geometry):
        return [project(p['lat'],p['lon']) for p in geometry if p]
    elements=osm()
    members={m['ref'] for e in elements if e['type']=='relation' and e['tags'].get('building') for m in e.get('members',[]) if 'ref' in m}
    for e in elements:
        t=e.get('tags',{})
        name=t.get('name','')
        kind=t.get('building','')
        if e['type']=='node':
            p=project(e['lat'],e['lon'])
            if t.get('natural')=='tree': trees.append(p)
            if t.get('highway')=='street_lamp': lamps.append(p)
            control=t.get('highway')
            if control in ('stop','traffic_signals'):
                direction=t.get('stop:direction' if control=='stop' else 'traffic_signals:direction',t.get('direction',''))
                traffic.append([control,*p,direction,t.get('stop')=='all'])
            if t.get('entrance') in ('yes','main','secondary') and t.get('access') not in ('private','no'):
                entrances.append([*p,t['entrance']=='main'])
        elif e['type']=='relation':
            if not kind: continue
            outer=list(stitch([points(m['geometry']) for m in e.get('members',[]) if m.get('geometry') and m['role'] in ('outer','')]))
            inner=list(stitch([points(m['geometry']) for m in e.get('members',[]) if m.get('geometry') and m['role']=='inner']))
            if not outer: continue
            p=outer[0]
        else:
            p=points(e.get('geometry',[]))
            if len(p)<2: continue
            outer=[p] if p[0]==p[-1] else []
            inner=[]
        if name and (e['type']=='node' or t.get('shop') or t.get('amenity') or kind):
            centers=[p] if e['type']=='node' else p[:-1] if p[0]==p[-1] else p
            places.append([name,*[round(sum(q[i] for q in centers)/len(centers)) for i in (0,1)],t.get('shop') or t.get('amenity') or kind or t.get('highway','place'), bool(t.get('shop'))])
        if e['type']=='node': continue
        if kind and kind not in ('roof','construction') and not (e['type']=='way' and e['id'] in members):
            for shell in outer:
                ring=simplify(shell,5)[:-1]
                area=ring_area(ring)
                if len(ring)<3 or area<12: continue
                height=number(t.get('height','')) or (number(t.get('building:levels',''))*3.6+1.5 if number(t.get('building:levels','')) else 7 if kind in ('house','detached') else min(19,9+math.sqrt(area)/6))
                holes=[simplify(h,5)[:-1] for h in inner if in_ring(h[0],ring) and ring_area(h)>20]
                buildings.append([e['id'],name,kind,max(2,round(height,1)),ring,holes,t.get('roof:shape','')])
        highway=t.get('highway')
        if highway and highway not in ('construction','proposed','abandoned','razed','platform'):
            width=number(t.get('width','')) or {'motorway':14,'trunk':12,'primary':10,'secondary':9,'tertiary':8,'residential':6,'service':4,'pedestrian':5,'living_street':5,'cycleway':2.7,'footway':2.1,'steps':2.1,'path':1.6}.get(highway,3)
            road = [highway,name,round(min(width,28),1),p]
            walk = not (t.get('foot') in ('no','private') or (t.get('access') in ('no','private') and t.get('foot') not in ('yes','designated','permissive')))
            ow_tag = t.get('oneway','')
            oneway = 1 if ow_tag in ('yes','1') or (not ow_tag and (highway.endswith('_link') or t.get('junction')=='roundabout')) else (-1 if ow_tag=='-1' else 0)
            lanes = int(number(t.get('lanes','').split(';')[0])) if t.get('lanes') else 0
            if oneway or lanes:
                road.extend([walk, oneway, lanes])
            elif not walk:
                road.append(False)
            roads.append(road)
        cover=t.get('natural') or t.get('leisure') or t.get('landuse') or t.get('amenity')
        if cover in ('grass','grassland','wood','forest','water','wetland','park','pitch','garden','meadow','recreation_ground','parking') and outer:
            ring=simplify(p,10)[:-1]
            if len(ring)>2: areas.append([cover,ring])
    bounds=[*project(40.438,-86.930),*project(40.4165,-86.895)]
    areas.extend(river_areas(bounds))
    traffic=[row for row in traffic if bounds[0]<=row[1]<=bounds[2] and bounds[1]<=row[2]<=bounds[3]]
    result=dict(bounds=bounds,buildings=buildings,roads=roads,areas=areas,places=places,trees=trees,lamps=lamps,entrances=entrances,traffic=traffic)
    raw=json.dumps(result,separators=(',',':')).encode()
    (DATA/'world.json.gz').write_bytes(gzip.compress(raw,mtime=0))
    assert json.loads(gzip.decompress((DATA/'world.json.gz').read_bytes()))==result
    print({key:len(values) for key,values in result.items()})
    for place in places:
        if any(s in place[0].lower() for s in ('cactus','target','mackey','harry','shreve','phi delta theta','bell tower','memorial union','engineering fountain')):
            print(place)

if __name__=='__main__':
    pack()
