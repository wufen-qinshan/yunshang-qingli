import json
from pathlib import Path
import subprocess
import unittest

from aiohttp.test_utils import AioHTTPTestCase
from service import Network, application

DATA = json.loads(subprocess.check_output([
    'node', str(Path(__file__).resolve().parents[1] / 'graph.mjs'), '--reference'
]))


class Routes(AioHTTPTestCase):
    async def get_application(self):
        return application(DATA)

    async def test_graph_parity(self):
        network = Network(DATA)
        self.assertEqual(len(DATA['reference']), 1122)
        for a, b, meters, minutes in DATA['reference']:
            route = network.plan(a, b)
            self.assertLessEqual(abs(route['meters'] - meters), .0051)
            self.assertEqual(route['minutes'], minutes)
            self.assertEqual(route['points'][0], list(map(int, network.entry[a].split(','))))
            self.assertEqual(route['points'][-1], list(map(int, network.entry[b].split(','))))

    async def test_http(self):
        for query in ('', '?from=p22&to=p22', '?from=p99&to=p01'):
            self.assertEqual((await self.client.get('/route' + query)).status, 400)
        response = await self.client.get('/route?from=p29&to=p22')
        data = await response.json()
        self.assertEqual(round(data['meters']), 406)
        self.assertEqual(data['minutes'], 6)
        self.assertTrue(data['steps'])


if __name__ == '__main__':
    unittest.main()
