"""Rebuild the playable Outer Lake from the coordinates also used by Blender.

Data © OpenStreetMap contributors, ODbL 1.0. This is authored game space,
never a nautical chart. A band of shallow water reserves clearance for the
hull, sweep and follow camera. Bridge openings are deliberately excluded.
"""
import json
import pathlib
import shapely as sh
from shapely.geometry import Point, Polygon, LineString, box
from shapely.affinity import rotate

root = pathlib.Path(__file__).resolve().parent / 'site'
site = json.loads((root/'lake.json').read_text())
heading = site['pavilion']['angle']

def local(g):
    return rotate(g, -heading, origin=(0,0), use_radians=True)

def water():
    shore = Polygon(site['front'])
    land = [Polygon(site['facing'].get(str(i), g))
            for i,g in enumerate(site['land'])]
    land.append(Polygon(site['island']['outline']))
    for _,line,_ in site['causeways'].values():
        land.append(LineString(line).buffer(8.85))
    for centre in site['pond']['stones'].values():
        land.append(Point(*centre).buffer(1.4))
    wet = local(shore - sh.union_all(land)) - box(10.45,-50.66,14.45,-41)
    # Round very narrow inlets and headlands before simplification. Keep
    # the exterior basin only, with no connection through a dike or quay.
    sections = wet.buffer(-17.9, quad_segs=5).buffer(5.6,quad_segs=5)
    start = Point(12.45,-71.)
    basin = next(p for p in sh.get_parts(sections) if p.contains(start))
    shape = sh.set_precision(basin.simplify(1.55), .01)
    assert wet.buffer(-10.05).contains(shape)
    return shape

def mesh(poly):
    # A navigable polygon with a constrained triangulation. Internal edges
    # are gates. No chords across land can be introduced by triangulating.
    pts = []
    idx = {}
    def key(xy):
        if xy not in idx:
            idx[xy] = len(pts)
            pts.append([round(v,2) for v in xy])
        return idx[xy]
    rings = [[key(p) for p in ring.coords] for ring in [poly.exterior, *poly.interiors]]
    triangles = [[key(p) for p in list(t.exterior.coords)[:-1]]
                 for t in sh.constrained_delaunay_triangles(poly).geoms]
    assert abs(sum(Polygon([pts[i] for i in t]).area for t in triangles)-poly.area) < .1
    return dict(credit=site['credit'], units='pavilion metres', pts=pts,
                rings=rings, cells=triangles)

if __name__=='__main__':
    outer = water()
    payload = mesh(outer)
    (root/'channels.json').write_text(json.dumps(payload,ensure_ascii=False,separators=(',',':'))+'\n')
    print(round(outer.area),'m²,',len(payload['rings']),'rings,',len(payload['cells']),'cells')
