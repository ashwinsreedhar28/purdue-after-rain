#!/usr/bin/env python3
"""
Bake a compact GIS + Multi-Sensor Satellite Landcover Grid (data/landcover.bin.gz)
for Purdue After Rain.

Combines:
  1. USGS NAIP Summer 4-Band RGB+NIR (NDVI separates real summer grass/trees from hardscape)
  2. Tippecanoe Spring 2025 2-7cm/px Leaf-Off RGB (2025 currency + concrete vs asphalt vs brick + under-canopy urban concrete)
  3. Purdue Official ArcGIS Surface_Parking_Lots (asphalt parking lots missing from OSM)
  4. OSM vector protection masks (pitch, water, wood, forest, wetland, meadow, golf fairways, Eng Mall terraces)

Binary format (gzipped):
  Little-endian header: uint16 width, uint16 height (4 bytes)
  Body: width * height uint8 class IDs (row-major, row 0 = world.bounds north Z_MIN, col 0 = west X_MIN)
    0 = Grass / Turf / Protected Green Space
    1 = Concrete (plazas, building aprons, urban setbacks, wide sidewalks)
    2 = Asphalt (parking lots, alleys, loading courts, driveways, service yards)
    3 = Campus Paver / Brick Courtyard (core campus architectural plazas & aprons)
"""
import argparse
import gzip
import io
import json
import math
import struct
import time
import urllib.parse
import urllib.request
from pathlib import Path

import matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage

ROOT = Path('/Users/ashwinsreedhar/purdue-after-rain')
SCRATCH = Path('/Users/ashwinsreedhar/.gemini/antigravity/brain/b8dc4989-1c02-4e80-85a1-230bddc48361/scratch')
WORLD_GZ = ROOT / 'data' / 'world.json.gz'

# Exact projection from tools/bake.py
LAT, LON = 40.4286, -86.9138
KX = 111320.0 * math.cos(math.radians(LAT))
KZ = 110574.0

def x_to_lon(x): return LON + x / KX
def z_to_lat(z): return LAT - z / KZ
def lon_to_x(lon): return (lon - LON) * KX
def lat_to_z(lat): return (LAT - lat) * KZ

def fetch_cached(url, path, timeout=60):
    if path.exists():
        return path.read_bytes()
    print(f'Fetching {path.name}...')
    for attempt in range(4):
        try:
            with urllib.request.urlopen(url, timeout=timeout) as r:
                data = r.read()
            path.write_bytes(data)
            return data
        except Exception as e:
            if attempt == 3:
                raise
            print(f'  retry {attempt+1} after {e}')
            time.sleep(2 * (attempt + 1))

def fetch_tipp_crop(cx, cz, half_m=115, px=460):
    lon_min, lon_max = x_to_lon(cx - half_m), x_to_lon(cx + half_m)
    lat_min, lat_max = z_to_lat(cz + half_m), z_to_lat(cz - half_m)
    url = 'https://maps.tippecanoe.in.gov/image/rest/services/Aerial2025_TrueCertifiedWGS84/MapServer/export?' + urllib.parse.urlencode({
        'bbox': f'{lon_min:.7f},{lat_min:.7f},{lon_max:.7f},{lat_max:.7f}',
        'bboxSR': 4326, 'imageSR': 4326, 'size': f'{px},{px}', 'format': 'png24', 'f': 'image',
    })
    for attempt in range(3):
        try:
            with urllib.request.urlopen(url, timeout=30) as r:
                return np.array(Image.open(io.BytesIO(r.read())))
        except Exception:
            if attempt == 2:
                raise
            time.sleep(2)

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--out', default=str(SCRATCH / 'landcover.bin.gz'))
    ap.add_argument('--cache-dir', default=str(SCRATCH / 'full_cache'))
    ap.add_argument('--qa', action='store_true', default=True)
    args = ap.parse_args()

    cache_dir = Path(args.cache_dir)
    cache_dir.mkdir(parents=True, exist_ok=True)

    with gzip.open(WORLD_GZ, 'rt') as f:
        world = json.load(f)

    # Exact world.bounds in meters (world.json.gz stores decimeters)
    X_MIN, Z_MIN, X_MAX, Z_MAX = [v / 10.0 for v in world['bounds']]
    SX, SZ = X_MAX - X_MIN, Z_MAX - Z_MIN
    # Target 2.0 m/px -> 1484 x 1189 (~7 MB GPU RGBA, ~90-130 KB gzipped, fits mobile <= 2048!)
    RES = 2.0
    W = int(round(SX / RES))
    H = int(round(SZ / RES))
    print(f'World bounds (m): [{X_MIN:.1f}, {Z_MIN:.1f}, {X_MAX:.1f}, {Z_MAX:.1f}] ({SX:.1f}m x {SZ:.1f}m)')
    print(f'Landcover grid: {W} x {H} ({SX/W:.3f}m x {SZ/H:.3f}m per pixel)')

    wx = lambda x: (x - X_MIN) * (W / SX)
    wz = lambda z: (z - Z_MIN) * (H / SZ)

    lon_min, lon_max = x_to_lon(X_MIN), x_to_lon(X_MAX)
    lat_min, lat_max = z_to_lat(Z_MAX), z_to_lat(Z_MIN)
    bbox_str = f'{lon_min:.7f},{lat_min:.7f},{lon_max:.7f},{lat_max:.7f}'

    naip_base = 'https://imagery.nationalmap.gov/arcgis/rest/services/USGSNAIPImagery/ImageServer/exportImage?'
    naip_rgb = np.array(Image.open(io.BytesIO(fetch_cached(
        naip_base + urllib.parse.urlencode({
            'bbox': bbox_str, 'bboxSR': 4326, 'imageSR': 4326, 'size': f'{W},{H}',
            'format': 'png24', 'bandIds': '0,1,2', 'f': 'image',
        }), cache_dir / f'naip_rgb_{W}x{H}.png'))))
    naip_nir_rg = np.array(Image.open(io.BytesIO(fetch_cached(
        naip_base + urllib.parse.urlencode({
            'bbox': bbox_str, 'bboxSR': 4326, 'imageSR': 4326, 'size': f'{W},{H}',
            'format': 'png24', 'bandIds': '3,0,1', 'f': 'image',
        }), cache_dir / f'naip_nir_{W}x{H}.png'))))
    tipp_rgb = np.array(Image.open(io.BytesIO(fetch_cached(
        'https://maps.tippecanoe.in.gov/image/rest/services/Aerial2025_TrueCertifiedWGS84/MapServer/export?' + urllib.parse.urlencode({
            'bbox': bbox_str, 'bboxSR': 4326, 'imageSR': 4326, 'size': f'{W},{H}',
            'format': 'png24', 'f': 'image',
        }), cache_dir / f'tipp2025_rgb_{W}x{H}.png'))))

    lots_geojson = json.loads(fetch_cached(
        'https://services1.arcgis.com/mLNdQKiKsj5Z5YMN/arcgis/rest/services/Surface_Parking_Lots/FeatureServer/0/query?' + urllib.parse.urlencode({
            'where': '1=1',
            'geometry': f'{lon_min:.6f},{lat_min:.6f},{lon_max:.6f},{lat_max:.6f}',
            'geometryType': 'esriGeometryEnvelope',
            'inSR': 4326, 'outSR': 4326, 'outFields': '*',
            'f': 'geojson',
        }), cache_dir / 'purdue_lots_full_v2.geojson').decode('utf-8'))

    # ---- Spectral Features ----
    nR = naip_rgb[:, :, 0].astype(np.float32)
    nG = naip_rgb[:, :, 1].astype(np.float32)
    nB = naip_rgb[:, :, 2].astype(np.float32)
    nNIR = naip_nir_rg[:, :, 0].astype(np.float32)
    ndvi = (nNIR - nR) / np.maximum(nNIR + nR, 1.0)
    n_lum = 0.299 * nR + 0.587 * nG + 0.114 * nB

    tR = tipp_rgb[:, :, 0].astype(np.float32)
    tG = tipp_rgb[:, :, 1].astype(np.float32)
    tB = tipp_rgb[:, :, 2].astype(np.float32)
    t_lum = 0.299 * tR + 0.587 * tG + 0.114 * tB
    t_exg = (2.0 * tG - tR - tB) / np.maximum(tR + tG + tB, 1.0)
    t_sat = (np.maximum(np.maximum(tR, tG), tB) - np.minimum(np.minimum(tR, tG), tB)) / np.maximum(np.maximum(np.maximum(tR, tG), tB), 1.0)

    # ---- Vector Protection & Context Masks ----
    im_protect = Image.new('L', (W, H), 0)
    im_bldg = Image.new('L', (W, H), 0)
    im_campus_bldg = Image.new('L', (W, H), 0)
    im_osm_parking = Image.new('L', (W, H), 0)
    im_purdue_lots = Image.new('L', (W, H), 0)
    im_water = Image.new('L', (W, H), 0)

    d_prot = ImageDraw.Draw(im_protect)
    d_bldg = ImageDraw.Draw(im_bldg)
    d_cbldg = ImageDraw.Draw(im_campus_bldg)
    d_opark = ImageDraw.Draw(im_osm_parking)
    d_plots = ImageDraw.Draw(im_purdue_lots)
    d_water = ImageDraw.Draw(im_water)

    m_pts = lambda raw: [(p[0] / 10.0, p[1] / 10.0) for p in raw]

    for b in world['buildings']:
        bid, bname, btype, bh, ring = b[:5]
        pts = m_pts(ring)
        px_pts = [(wx(x), wz(z)) for x, z in pts]
        if len(px_pts) < 3:
            continue
        d_bldg.polygon(px_pts, fill=255)
        if btype in ('university', 'college', 'academic', 'commercial', 'retail', 'school', 'civic', 'public', 'office', 'hotel', 'apartments', 'dormitory', 'parking') or (bname and not btype in ('house', 'detached', 'garage')):
            d_cbldg.polygon(px_pts, fill=255)

    # Protect intentional green spaces, sports fields, woods, water, and Engineering Mall raised grass terraces
    for atype, ring in world['areas']:
        pts = m_pts(ring)
        px_pts = [(wx(x), wz(z)) for x, z in pts]
        if len(px_pts) < 3:
            continue
        if atype == 'parking':
            d_opark.polygon(px_pts, fill=255)
        elif atype == 'water':
            d_water.polygon(px_pts, fill=255)
            d_prot.polygon(px_pts, fill=255)
        elif atype in ('pitch', 'wood', 'forest', 'wetland', 'meadow', 'recreation_ground'):
            d_prot.polygon(px_pts, fill=255)
        elif atype == 'grass':
            # Protect Engineering Mall raised terraces & Memorial Mall / Clapping Circle / Slayter iconic lawns
            cx = sum(p[0] for p in pts) / len(pts)
            cz = sum(p[1] for p in pts) / len(pts)
            if (-85 < cx < 85 and -160 < cz < 65) or (-140 < cx < 20 and 320 < cz < 480) or (-850 < cx < -700 and -470 < cz < -310):
                d_prot.polygon(px_pts, fill=255)

    # Explicit landmark green/special-feature protection zones:
    # - Slayter Hill bowl, Birck Golf Complex fairways (NW), Sinninger Pond, Ross-Ade turf, Rankin Track, WLHS Track,
    #   Hull Band Field, IM Fields, PMU sunken terraces, Hicks pit, VOSS/McGinley Discovery Park lawns
    # (These either have custom meshes or are iconic green lawns!)
    prot_rects = [
        (-860, -470, -700, -310),   # Slayter Hill lawn bowl
        (-1372, -1039, -620, -490), # Birck Boilermaker Golf Complex fairways (NW)
        (-335, -755, -180, -585),   # Ross-Ade Stadium bowl
        (-795, -295, -708, -110),   # Dave Rankin Track
        (65, -715, 295, -605),      # WLHS Gordon Straley Track & Field
        (-955, 25, -820, 140),      # Hull Band Field & CoRec courts
        (-1120, -230, -830, -30),   # Black & Gold / IM grass fields
        (-68, 135, -20, 185),       # Sinninger Pond
        (170, 438, 260, 463),       # PMU sunken terraces (handled by union-terraces.js)
        (22, 467, 122, 490),        # Hicks sunken pit (handled by earthworks.js)
        (-820, 700, -700, 830),     # Discovery Park VOSS Model lawn
    ]
    for x0, z0, x1, z1 in prot_rects:
        d_prot.rectangle([wx(x0), wz(z0), wx(x1), wz(z1)], fill=255)

    # Purdue Official Surface_Parking_Lots raster — ONLY keep polygons verified impervious on BOTH
    # Summer NAIP (NDVI < 0.085) AND Spring 2025 RGB (t_exg < 0.035) so removed/historic grassed-over
    # lots like ELLT Lot 5 (now Hail Purdue Wall lawn) and RSC3 (IM grass) are automatically rejected!
    sat_lot_ok = (ndvi < 0.085) & (n_lum >= 58) & (t_exg < 0.035)
    kept_lots, rejected_lots = 0, 0
    for feat in lots_geojson.get('features', []):
        geom = feat.get('geometry') or {}
        coords = geom.get('coordinates') or []
        polys = [coords] if geom.get('type') == 'Polygon' else coords if geom.get('type') == 'MultiPolygon' else []
        for poly in polys:
            if poly:
                outer = [(wx(lon_to_x(pt[0])), wz(lat_to_z(pt[1]))) for pt in poly[0]]
                if len(outer) >= 3:
                    im_c = Image.new('L', (W, H), 0)
                    ImageDraw.Draw(im_c).polygon(outer, fill=255)
                    mc = np.array(im_c) > 0
                    if mc.sum() >= 8 and (mc & sat_lot_ok).sum() / mc.sum() >= 0.60:
                        d_plots.polygon(outer, fill=255)
                        kept_lots += 1
                    else:
                        rejected_lots += 1
    print(f'Purdue ArcGIS lots verified vs 2025/NAIP imagery: kept={kept_lots}, rejected_stale_or_grass={rejected_lots}')

    m_prot = np.array(im_protect) > 0
    m_bldg = np.array(im_bldg) > 0
    m_cbldg = np.array(im_campus_bldg) > 0
    m_opark = np.array(im_osm_parking) > 0
    m_plots = np.array(im_purdue_lots) > 0
    m_water = np.array(im_water) > 0

    # Coordinate grids in meters for spatial context rules
    xs_m = X_MIN + (np.arange(W) + 0.5) * (SX / W)
    zs_m = Z_MIN + (np.arange(H) + 0.5) * (SZ / H)
    XX, ZZ = np.meshgrid(xs_m, zs_m)

    # Distance to campus/commercial buildings (in pixels; 1 px = 2.0 m)
    dist_cbldg_px = ndimage.distance_transform_edt(~m_cbldg)
    dist_bldg_px = ndimage.distance_transform_edt(~m_bldg)

    # Core Urban, Academic, Dorms, Athletics, Discovery Park & Wabash Landing Commercial zones
    in_chauncey = (XX >= 280) & (XX <= 740) & (ZZ >= 310) & (ZZ <= 660)
    in_wabash_landing = (XX >= 740) & (XX <= 1340) & (ZZ >= 340) & (ZZ <= 820)
    in_core_campus = (XX >= -480) & (XX <= 350) & (ZZ >= -620) & (ZZ <= 760)
    in_campus_outer = (
        ((XX >= -1150) & (XX <= -450) & (ZZ >= -350) & (ZZ <= 960)) |  # Dorms, CoRec, Discovery Park
        ((XX >= -500) & (XX <= 250) & (ZZ >= -780) & (ZZ <= -350)) |   # Athletics / Ross-Ade / Mackey
        ((XX >= -500) & (XX <= 350) & (ZZ >= 520) & (ZZ <= 980))       # South Campus / Ag / Krannert / Young
    )
    in_paver_core = (
        ((XX >= -210) & (XX <= 290) & (ZZ >= 60) & (ZZ <= 520)) |  # Bell Tower, WALC, Centennial, Memorial, PMU, Stewart, Founders
        ((XX >= -290) & (XX <= -90) & (ZZ >= -560) & (ZZ <= -330)) # Mackey / Lambert concourses
    )
    in_high_priority = in_chauncey | in_wabash_landing | in_core_campus | in_campus_outer
    sat_water_like = (nNIR < 75) & (nB > nR) & (ndvi < 0.0)

    # ---- Multi-Sensor Impervious Classification ----
    # 1. Primary Summer NAIP 4-band impervious: NDVI < 0.085 & not deep cast shadow & not water
    #    Cross-checked against Spring 2025 RGB: if Spring 2025 shows lush green grass (t_exg >= 0.052), veto!
    naip_imp_core = (ndvi < 0.085) & (n_lum >= 58) & (~sat_water_like) & (t_exg < 0.052)
    naip_imp_res = (ndvi < 0.055) & (n_lum >= 65) & (~sat_water_like) & (t_exg < 0.032)
    naip_imp = np.where(in_high_priority, naip_imp_core, naip_imp_res)

    # 2. Under-canopy urban concrete recovery (ONLY in Chauncey / Wabash Landing & <= 6m of campus/commercial buildings)
    leaf_off_concrete = (t_lum >= 128) & (t_exg < 0.010) & (t_sat < 0.21)
    urban_apron_recovery = leaf_off_concrete & (in_chauncey | in_wabash_landing | (dist_cbldg_px <= 3.0))

    # 3. Official Purdue Surface_Parking_Lots (outside buildings & protected areas)
    purdue_asphalt_lots = m_plots & (~m_bldg) & (~m_prot)

    raw_imp = (naip_imp | urban_apron_recovery | purdue_asphalt_lots) & (~m_prot) & (~m_water)

    # 4. Suppress noisy specks on single-family residential lawns while keeping campus/Chauncey seamless
    lbl_all, _ = ndimage.label(raw_imp)
    sz_all = np.bincount(lbl_all.ravel())
    sz_all[0] = 0
    keep_hi = (sz_all[lbl_all] >= 4) & (in_high_priority | purdue_asphalt_lots)
    keep_res = (sz_all[lbl_all] >= 12) & (~in_high_priority)
    clean_imp = keep_hi | keep_res

    # Smooth 1px close inside Chauncey/Wabash Landing & core campus building aprons to seal narrow slivers
    closed_core = ndimage.binary_closing(clean_imp, structure=np.ones((3, 3)))
    clean_imp = clean_imp | (closed_core & (in_chauncey | in_wabash_landing | (dist_cbldg_px <= 2.5)) & (~m_prot) & (~m_water) & (t_exg < 0.04))

    # ---- Coherent Material Classification (1=Concrete, 2=Asphalt, 3=Campus Paver) ----
    # Use smoothed local luminance (5x5 mean, 10m window) so single-pixel tree/car shadows NEVER
    # turn a patch of concrete plaza into blotchy asphalt!
    t_lum_smooth = ndimage.uniform_filter(t_lum, size=5)
    t_sat_smooth = ndimage.uniform_filter(t_sat, size=5)
    t_warm_smooth = ndimage.uniform_filter(tR - tB, size=3)

    lc = np.zeros((H, W), dtype=np.uint8)
    lc[clean_imp] = 1

    # Asphalt (2): official Purdue/OSM parking lots, OR genuinely dark cohesive lots/alleys/drives (smoothed lum < 112)
    # Never paint asphalt directly inside core campus brick/paver plazas unless it's an actual parking lot!
    is_asphalt = clean_imp & (
        purdue_asphalt_lots |
        m_opark |
        ((t_lum_smooth < 114) & (t_sat_smooth < 0.22) & (~in_paver_core)) |
        ((t_lum_smooth < 98) & (t_sat_smooth < 0.20) & (dist_cbldg_px > 2.0))
    )
    lc[is_asphalt] = 2

    # Campus Architectural Paver / Brick Courtyard (3):
    # Cohesive warm architectural pavers inside core campus plazas (Memorial Mall, Bell Tower, WALC, Stewart, PMU, Mackey/Lambert)
    is_paver = clean_imp & (~is_asphalt) & in_paver_core & ((t_warm_smooth > 15) | ((t_lum_smooth >= 112) & (t_lum_smooth <= 165)))
    lc[is_paver] = 3

    # Cohesive cluster cleanup: remove tiny < 8 px (32 m^2) material-class islands so plazas/lots stay uniform
    for cls in (2, 3):
        m_c = (lc == cls)
        l_c, _ = ndimage.label(m_c)
        s_c = np.bincount(l_c.ravel())
        s_c[0] = 0
        tiny = m_c & (s_c[l_c] < 8) & (~purdue_asphalt_lots) & (~m_opark)
        lc[tiny] = 1

    # ---- Write compact gzipped binary ----
    out_path = Path(args.out)
    out_path.parent.mkdir(parents=True, exist_ok=True)
    header = struct.pack('<HH', W, H)
    raw_bytes = header + lc.tobytes()
    with gzip.open(out_path, 'wb', compresslevel=9) as f:
        f.write(raw_bytes)
    gz_size = out_path.stat().st_size

    tot_px = W * H
    px_m2 = (SX / W) * (SZ / H)
    print(f'\n=== BAKED LANDCOVER SUMMARY ({out_path.name}) ===')
    print(f'Grid: {W} x {H} | Raw: {len(raw_bytes):,d} B | Gzipped: {gz_size:,d} B ({gz_size/1024:.1f} KB)')
    for cid, cname in [(0, 'Grass / Green Space'), (1, 'Concrete Apron / Plaza'), (2, 'Asphalt Lot / Alley / Drive'), (3, 'Campus Paver / Brick')]:
        cnt = int((lc == cid).sum())
        print(f'  Class {cid} ({cname:28s}): {cnt:7,d} px = {cnt*px_m2:10,.0f} m^2 ({100*cnt/tot_px:5.1f}%)')

    # Verify iconic green lawns stayed 95%+ grass!
    print('\n=== GREEN-SPACE PROTECTION SANITY CHECK ===')
    lawn_checks = [
        ('Memorial Mall Central Lawn', (-45, 425, 16)),
        ('Slayter Hill Lawn', (-780, -390, 35)),
        ('IM Fields Grass', (-980, -100, 40)),
        ('Eng Mall East Terrace Lawn', (52, -22, 10)),
        ('Birck Golf Fairway (NW)', (-950, -750, 60)),
        ('New Chauncey Residential Yard', (480, -100, 25)),
    ]
    for name, (cx, cz, rad) in lawn_checks:
        x0, x1 = max(0, int(wx(cx - rad))), min(W, int(wx(cx + rad)))
        z0, z1 = max(0, int(wz(cz - rad))), min(H, int(wz(cz + rad)))
        sub = lc[z0:z1, x0:x1]
        pct_grass = 100.0 * (sub == 0).mean()
        print(f'  {name:34s}: {pct_grass:5.1f}% grass')

    # Verify worst excess-grass areas are now properly paved!
    print('\n=== EXCESS-GRASS RECOVERY CHECK ===')
    paved_checks = [
        ('Chauncey behind Chipotle/Target', (520, 560, 30)),
        ('Lambert Fieldhouse South Plaza', (-132, -360, 25)),
        ('Mackey Arena Concourse', (-170, -460, 20)),
        ('Young Hall / Krannert Plaza', (233, 640, 22)),
        ('Stewart Center South Plaza', (90, 445, 18)),
        ('Forney / MSEE Plaza', (25, -63, 18)),
    ]
    for name, (cx, cz, rad) in paved_checks:
        x0, x1 = max(0, int(wx(cx - rad))), min(W, int(wx(cx + rad)))
        z0, z1 = max(0, int(wz(cz - rad))), min(H, int(wz(cz + rad)))
        sub = lc[z0:z1, x0:x1]
        pct_paved = 100.0 * (sub > 0).mean()
        print(f'  {name:34s}: {pct_paved:5.1f}% paved (concrete:{100*(sub==1).mean():.0f}% asphalt:{100*(sub==2).mean():.0f}% paver:{100*(sub==3).mean():.0f}%)')

    if args.qa:
        # ---- QA Figure 1: Full-world baked landcover map vs aerial ----
        fig, axes = plt.subplots(1, 2, figsize=(16, 7.5), dpi=130)
        ext = [X_MIN, X_MAX, Z_MAX, Z_MIN]
        axes[0].imshow(tipp_rgb, extent=ext)
        axes[0].set_title('Tippecanoe Spring 2025 Leaf-Off Aerial (Full World Bounds)', fontsize=11, fontweight='bold')

        vis = np.zeros((H, W, 3), dtype=np.uint8)
        vis[lc == 0] = [84, 132, 72]      # Grass
        vis[lc == 1] = [206, 208, 202]    # Concrete
        vis[lc == 2] = [62, 66, 74]       # Asphalt
        vis[lc == 3] = [184, 132, 108]    # Campus Paver/Brick
        vis[m_water] = [52, 96, 140]
        vis[m_bldg] = [142, 72, 54]
        axes[1].imshow(vis, extent=ext)
        axes[1].set_title(f'Baked Landcover ({W}x{H}, {gz_size/1024:.1f} KB gz)\nGreen=Grass | LtGray=Concrete | Charcoal=Asphalt | Brick=Paver | Brown=Bldg', fontsize=10.5, fontweight='bold')
        for ax in axes:
            ax.set_xlabel('World X (m)')
            ax.set_ylabel('World Z (m)')
        plt.tight_layout()
        qa1 = SCRATCH / 'landcover_qa.png'
        plt.savefig(qa1, dpi=130)
        plt.close()
        print(f'\nSaved {qa1}')

        # ---- QA Figure 2: 6 High-Res Zoomed Verification Crops on Spring 2025 Aerials ----
        zooms = [
            ('Chauncey Village (Target/Chipotle/Rise)', 480, 520),
            ('Lambert Fieldhouse / Mackey / Cary',     -210, -420),
            ('PMU / Stewart / Memorial Mall / Hicks',    80, 420),
            ('Young Hall / Krannert / Rawls / Grant',   250, 610),
            ('Engineering Mall / MSEE / WALC / Bell',    10,  40),
            ('New Chauncey Residential (Preserved!)',   460, -90),
        ]
        fig, axes = plt.subplots(2, 3, figsize=(16, 11), dpi=130)
        half_m = 115
        for ax, (title, cx, cz) in zip(axes.flat, zooms):
            crop = fetch_tipp_crop(cx, cz, half_m=half_m, px=460)
            ax.imshow(crop, extent=[cx - half_m, cx + half_m, cz + half_m, cz - half_m])
            x0, x1 = max(0, int(wx(cx - half_m))), min(W, int(wx(cx + half_m)))
            z0, z1 = max(0, int(wz(cz - half_m))), min(H, int(wz(cz + half_m)))
            sub_lc = lc[z0:z1, x0:x1]
            sub_b = m_bldg[z0:z1, x0:x1]
            rgba = np.zeros((sub_lc.shape[0], sub_lc.shape[1], 4), dtype=np.float32)
            rgba[(sub_lc == 1) & (~sub_b)] = [0.95, 0.96, 1.00, 0.42]  # Concrete (crisp white-blue tint)
            rgba[(sub_lc == 2) & (~sub_b)] = [0.15, 0.55, 1.00, 0.44]  # Asphalt (blue tint for visual QA)
            rgba[(sub_lc == 3) & (~sub_b)] = [1.00, 0.58, 0.25, 0.48]  # Campus Paver (amber tint)
            ax.imshow(rgba, extent=[X_MIN + x0*(SX/W), X_MIN + x1*(SX/W), Z_MIN + z1*(SZ/H), Z_MIN + z0*(SZ/H)])
            ax.set_title(title, fontsize=10, fontweight='bold')
            ax.set_xticks([]); ax.set_yticks([])
        plt.suptitle('Baked GIS Landcover QA Overlay on Spring 2025 2-7cm/px Tippecanoe Aerials\nWhite=Concrete | Blue=Asphalt | Amber=Campus Paver | Unshaded=Grass/Protected', fontsize=12, fontweight='bold')
        plt.tight_layout()
        qa2 = SCRATCH / 'landcover_zoom_qa.png'
        plt.savefig(qa2, dpi=130)
        plt.close()
        print(f'Saved {qa2}')

if __name__ == '__main__':
    main()
