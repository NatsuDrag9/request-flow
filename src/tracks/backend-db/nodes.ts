/**
 * @fileoverview Native node and edge topology for the `backend-db` track.
 *
 * @example
 * ```ts
 * import { BACKEND_DB_NODES, BACKEND_DB_EDGES } from "@tracks/backend-db/nodes";
 * console.log(BACKEND_DB_NODES.length); // 6
 * ```
 */

import type { TrackEdge, TrackNode } from "@services/runner/types";

/** 6-stage HTTP/backend/database architecture topology. */
export const BACKEND_DB_NODES: TrackNode[] = [
  {
    id: "client",
    index: 0,
    name: "CLIENT",
    subtext: "Browser / App",
    badgeLabel: "192.168.1.104",
    iconKey: "client",
    coords: { x: 45, y: 155 },
  },
  {
    id: "dns_tls",
    index: 1,
    name: "DNS & TLS 1.3",
    subtext: "Domain & Crypto Edge",
    badgeLabel: "1.1.1.1 / TLS 1.3",
    iconKey: "dns_tls",
    coords: { x: 110, y: 125 },
  },
  {
    id: "lb",
    index: 2,
    name: "LOAD BALANCER",
    subtext: "L4/L7 Traffic Ingress",
    badgeLabel: "198.51.100.1",
    iconKey: "lb",
    coords: { x: 175, y: 85 },
  },
  {
    id: "gateway",
    index: 3,
    name: "API GATEWAY",
    subtext: "Nginx / Rate Limiter",
    badgeLabel: "10.0.0.1",
    iconKey: "gateway",
    coords: { x: 240, y: 125 },
  },
  {
    id: "backend",
    index: 4,
    name: "BACKEND APP",
    subtext: "Express / Auth Service",
    badgeLabel: "10.0.1.25",
    iconKey: "backend",
    coords: { x: 305, y: 85 },
  },
  {
    id: "database",
    index: 5,
    name: "DATABASE",
    subtext: "PostgreSQL 16 ACID",
    badgeLabel: "10.0.2.80",
    iconKey: "database",
    coords: { x: 365, y: 45 },
  },
];

/** Directed edges connecting consecutive backend-db nodes. */
export const BACKEND_DB_EDGES: TrackEdge[] = [
  { from: 0, to: 1, label: "DNS / TLS" },
  { from: 1, to: 2, label: "HTTPS" },
  { from: 2, to: 3, label: "L7 Route" },
  { from: 3, to: 4, label: "Upstream" },
  { from: 4, to: 5, label: "SQL / Pool" },
];
