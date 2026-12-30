"""Run with $WORK/blender/bin/python tests/cyprus-3d/model-review.py."""
import json
import sys
import unittest
from pathlib import Path
from unittest.mock import patch

from shapely.geometry import LineString, Polygon

sys.path.insert(0, str(Path(__file__).resolve().parents[2] / 'tools/landmarks'))
import build


class Models(unittest.TestCase):
    def test_report_matches_files(self):
        root = Path(__file__).resolve().parents[2]
        report = (root / 'docs/cyprus-3d/models-report.md').read_text(encoding='utf-8')
        for name in list(build.INFO)[10:22]:
            with self.subTest(model=name):
                data = (root / f'3d/models/{name}.glb').read_bytes()
                header = json.loads(data[20:20 + int.from_bytes(data[12:16], 'little')])
                count = sum(header['accessors'][p['indices']]['count'] for mesh in header['meshes'] for p in mesh['primitives']) // 3
                osm = build.OSM[name]['osm'].replace('/', ' ')
                line, = [row for row in report.splitlines() if row.startswith('|') and osm in row]
                self.assertTrue(line.endswith(f'| {count:,} | {round(len(data) / 1024)} |'), name)

    def test_cathedral_front(self):
        # Commons: Limassol - Agia Napa 1 Fassade.jpg and Limassol Kathedrale Agia Napa.JPG
        with patch.object(build.Shape, 'slab', autospec=True) as slabs, patch.object(build, 'bell_tower') as towers, patch.object(build.Shape, 'hall', autospec=True) as halls:
            build.agia_napa()
        with self.subTest(part='towers'):
            self.assertEqual([call.args[5] for call in towers.call_args_list], [(), ()])
        with self.subTest(part='west'):
            front, = [call.args for call in slabs.call_args_list if call.args[1][0] == -16.8]
            self.assertEqual(len(front[6]), 10)  # five arches and five windows above
        with self.subTest(part='aisles'):
            for side in ('south', 'north'):
                self.assertEqual(len(halls.call_args_list[0].kwargs[side]), 12)  # five pairs and one pair beyond the transept

    def test_palace_east_front(self):
        # Commons: Nicosia 01-2017 img10 Archbishops Palace.jpg, upper storey,
        # from south to north: seven arches, a pair, five arches, six windows.
        with patch.object(build.Shape, 'wall', autospec=True) as wall:
            build.archbishops_palace()
        front, = [call.args for call in wall.call_args_list
                  if call.args[1][0] > 41 and call.args[2][0] > 41]
        for upper in (False, True):
            widths = sorted((min(x for x, z in hole), max(x for x, z in hole) - min(x for x, z in hole))
                            for hole in front[6] if (min(z for x, z in hole) > 5) == upper)
            self.assertEqual([w > 1.7 for _, w in widths],
                             [True] * 7 + [False] * 2 + [True] * 5 + [False] * 6)

    def test_visible_panes(self):
        import bpy  # registers mathutils
        from mathutils import Vector
        from mathutils.bvhtree import BVHTree

        for name in ('agia-napa-cathedral', 'angeloktisti'):
            shape = build.LANDMARKS[name]()
            panes = ('window', 'door')
            faces = list(zip(shape.faces, shape.names))
            solid = BVHTree.FromPolygons(shape.points, [f for f, m in faces if m not in panes])
            with self.subTest(model=name):
                for face, material in faces:
                    if material not in panes:
                        continue
                    points = [Vector(shape.points[i]) for i in face]
                    a, b, c = points[:3]
                    normal = (b - a).cross(c - a).normalized()
                    center = sum(points, Vector()) / len(points)
                    # A second wall directly in front of the pane conceals it.
                    self.assertIsNone(solid.ray_cast(center, normal, .35)[0], f'{material} at {center}')

    def test_openings(self):
        # Intersecting window cutouts break Blender's triangulation of a wall.
        original = build.Shape.filled

        def checked(shape, ring, holes, *args, **kwargs):
            for i, hole in enumerate(holes):
                for other in holes[:i]:
                    self.assertLess(Polygon(hole).intersection(Polygon(other)).area, 1e-6, name)
            return original(shape, ring, holes, *args, **kwargs)

        with patch.object(build.Shape, 'filled', checked):
            for name, make in list(build.LANDMARKS.items())[10:]:
                with self.subTest(model=name):
                    make()

    def test_span(self):
        length = LineString(build.OSM['kamares']['l'][0]).length
        self.assertIn(f'{round(length)} m', build.INFO['kamares'][5])
        self.assertIn('span', build.INFO['kamares'][5])

    def test_seats(self):
        self.assertIn('Roman', build.INFO['kourion-theatre'][5])

    def test_shaft_source(self):
        self.assertIn('Iplik_Bazar', build.INFO['venetian-column'][-1])


if __name__ == '__main__':
    unittest.main()
