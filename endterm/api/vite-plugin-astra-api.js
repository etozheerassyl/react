/**
 * AstraOps Public HTTP API Vite Plugin.
 *
 * Exposes real HTTP JSON endpoints in both `vite dev` and production static builds (`dist/api/**`):
 *   - GET api/index.json          -> API manifest & resource directory
 *   - GET api/robots.json         -> Primary entity list seed (120 autonomous units)
 *   - GET api/robots/:id.json     -> Single robot detail specification (16+ fields)
 *   - GET api/missions.json       -> Secondary entity field missions seed
 *   - GET api/dispatches.json     -> Third resource mission dispatch simulation log seed
 *
 * This guarantees real network requests (visible in DevTools with query strings),
 * works 100% independently on Vercel / GitHub Pages / Firebase Hosting over HTTPS,
 * and allows the Service Worker to cache API responses with a Network-First strategy.
 */
import { ROBOTS_FULL_SEED, ROBOTS_LIST_SEED } from './robots.seed.js';
import { DISPATCHES_SEED, MISSIONS_SEED } from './missions.seed.js';

const API_VERSION = '1.0.0';

function createEndpointsMap() {
  const generatedAt = new Date().toISOString();
  const map = new Map();

  map.set('api/index.json', {
    name: 'AstraOps Autonomous Robotics REST API',
    version: API_VERSION,
    generatedAt,
    resources: {
      robotsList: 'api/robots.json',
      robotDetails: 'api/robots/{id}.json',
      missions: 'api/missions.json',
      dispatches: 'api/dispatches.json',
    },
  });

  map.set('api/robots.json', {
    version: API_VERSION,
    generatedAt,
    total: ROBOTS_LIST_SEED.length,
    data: ROBOTS_LIST_SEED,
  });

  for (const robot of ROBOTS_FULL_SEED) {
    map.set(`api/robots/${robot.id}.json`, {
      version: API_VERSION,
      generatedAt,
      data: robot,
    });
  }

  map.set('api/missions.json', {
    version: API_VERSION,
    generatedAt,
    total: MISSIONS_SEED.length,
    data: MISSIONS_SEED,
  });

  map.set('api/dispatches.json', {
    version: API_VERSION,
    generatedAt,
    total: DISPATCHES_SEED.length,
    data: DISPATCHES_SEED,
  });

  return map;
}

export function astraPublicApi() {
  return {
    name: 'astra-public-api',

    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        const cleanPath = (req.url || '').split('?')[0].replace(/^\/+/, '');
        if (!cleanPath.startsWith('api/')) {
          next();
          return;
        }

        const endpoints = createEndpointsMap();
        const payload = endpoints.get(cleanPath);

        if (!payload) {
          res.statusCode = 404;
          res.setHeader('Content-Type', 'application/json; charset=utf-8');
          res.end(
            JSON.stringify({
              error: 'not_found',
              message: `AstraOps API resource '${cleanPath}' was not found.`,
            })
          );
          return;
        }

        res.statusCode = 200;
        res.setHeader('Content-Type', 'application/json; charset=utf-8');
        res.setHeader('Cache-Control', 'no-cache');
        res.end(JSON.stringify(payload));
      });
    },

    generateBundle() {
      for (const [fileName, payload] of createEndpointsMap()) {
        this.emitFile({
          type: 'asset',
          fileName,
          source: JSON.stringify(payload),
        });
      }
    },
  };
}
