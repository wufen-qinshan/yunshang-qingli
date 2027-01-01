"""Internal walking directions. All weights come from the public 3D graph."""
from collections import defaultdict
import heapq
import json
import math
from pathlib import Path

from aiohttp import web


class Network:
    def __init__(self, data):
        self.entry = data['entry']
        self.links = defaultdict(list)
        for edge in data['edges']:
            a, b = edge['a'], edge['b']
            weight = edge['meters']
            if not math.isfinite(weight) or weight <= 0:
                raise ValueError('Invalid edge length')
            self.links[a].append((b, weight, edge['road']))
            self.links[b].append((a, weight, edge['road']))
        if len(self.entry) != 34 or not set(self.entry.values()) <= self.links.keys():
            raise ValueError('Missing campus entrances')

    def plan(self, origin, destination):
        if origin == destination or origin not in self.entry or destination not in self.entry:
            raise ValueError('Select two distinct places')
        start, end = self.entry[origin], self.entry[destination]
        distances, previous, order = {start: 0}, {}, {start: 0}
        queue = [(0, 0, start)]
        while queue:
            cost, _, point = heapq.heappop(queue)
            if point == end:
                break
            if cost > distances[point]:
                continue
            for other, weight, road in self.links[point]:
                updated = cost + weight
                if updated < distances.get(other, math.inf):
                    distances[other] = updated
                    previous[other] = (point, road, weight)
                    heapq.heappush(queue, (updated, order.setdefault(other, len(order)), other))
        if end not in previous:
            raise LookupError('No route')
        path, legs = [end], []
        while path[-1] != start:
            point, road, weight = previous[path[-1]]
            path.append(point)
            legs.append((road, weight))
        steps = []
        for road, weight in reversed(legs):
            if not steps or steps[-1]['road'] != road:
                steps.append(dict(road=road, meters=0))
            steps[-1]['meters'] += weight
        for step in steps:
            step['meters'] = round(step['meters'], 2)
        return dict(origin=origin, destination=destination, meters=round(distances[end], 2),
                    minutes=max(1, math.ceil(distances[end] / 75)), steps=steps,
                    points=[list(map(int, point.split(','))) for point in reversed(path)])


def application(data):
    network = Network(data)

    async def route(request):
        try:
            return web.json_response(network.plan(request.query.get('from'), request.query.get('to')))
        except ValueError as exc:
            return web.json_response({'error': str(exc)}, status=400)
        except LookupError as exc:
            return web.json_response({'error': str(exc)}, status=404)

    async def health(request):
        return web.json_response({'places': len(network.entry), 'edges': len(data['edges'])})

    app = web.Application()
    app.router.add_get('/route', route)
    app.router.add_get('/health', health)
    return app


if __name__ == '__main__':
    data = json.loads(Path(__file__).with_name('graph.json').read_bytes())
    web.run_app(application(data), port=8080, access_log=None)
