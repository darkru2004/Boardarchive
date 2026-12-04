# NETWORK ENGINE | 연결망 마스터

Status: v0.1 / independent topology core, not integrated.
Branch: feature/network-engine-v1

## Stage 1: bounded source audit
- Ticket to Ride: games/ticket-to-ride.js contains connected(), longest(), path(), AI graph index and route ownership rules. Keep longest edge-trail and parallel route rules game-specific initially.
- Sprawlopolis: games/sprawlopolis.js has bitmask adjacency, roadComps(), loopCells() and optimized union-find scoring. Keep hot path until benchmark equivalence is proven.
- Mint Delivery: games/mint-delivery.js is an iframe package adapter; its internal route implementation needs a separate audit before migration.
- Map branch feature/board-map-engine-v1: core/board-map-camera.js is pure camera/geometry. No dependency on camera/DOM is needed in the network core.
- This is a targeted audit, not a full archive survey.

## Stage 2: API
ES module core/network-engine.js; no DOM, no dependencies.
- createNetwork(), restoreNetwork(snapshot)
- addNode({id,...metadata})
- addPort({id,node,direction:'in'|'out'|'both',resource:null|string,capacity:number})
- check(edge) is a non-mutating preflight; connect(edge) commits.
- edge: {id,from:portId,to:portId,directed:true|false,cost,capacity,resource,slots:[],...metadata}
- disconnect(edgeId), removePort(portId), removeNode(nodeId) cascade cleanup.
- neighbors(nodeId, options), shortestPath(a,b,{weak,filter,weight}), components({filter}), hasCycle({weak,filter}), snapshot().
- Node/port/edge IDs are stable strings; parallel edges allowed. Slots are caller-defined exclusive physical occupancy keys. Crossing lanes must use separate keys and separate nodes if electrically isolated. A node is a single connectivity domain; resource conversion or distinct internal channels must be modeled explicitly.
- Components are weak components. Cycle check is intended for homogeneous directed or undirected graphs; weak=true treats edges as undirected. Mixed-direction cycle semantics require further tests before use.
- Capacities are individual edge bounds, NOT aggregate port capacity or flow validation. No automatic resource conversion or conservation.
- Data and metadata must be JSON-compatible. Snapshots are versioned and detached. Reconstruct with restoreNetwork; game remains authoritative for legal moves and serialization.
- Dijkstra uses a simple pending-set scan (small boards); benchmark before AI hot-loop adoption. Recursive cycle check is intended for small board-game graphs.

## Remaining stages
3. Square/hex/free-coordinate routing adapters, canonical shared-side keys, occupancy, bounded search, physical route validation.
4. Flow: per-resource conservation, aggregate capacity, producer/consumer demand, split/merge policy, source provenance, game-specific cycle policy. Factory Funner rulebook and machine inventory must be verified before adapter.
5. Renderer: SVG path geometry, lanes, crossings vs junctions, themes, optional FX; no game rule ownership.
6. Editor: drag/drop preview and atomic edits, rollback, undo/redo; integrate map transforms via adapter.
7. Solver: deterministic bounded search, route cost and heuristics, cancellation; no AI hidden-info access.
8. Integration: Ticket to Ride and Sprawlopolis parity fixtures and benchmarks, then Factory Funner. No game changes or main merge without integration review.

## Tests
Run: node tests/network-engine.test.mjs (repository JS ESM runtime).
Ten core scenarios: direction, parallel edges, occupancy and isolated crossing, directed cycle, undirected tree, port rules, serialization/cascade, custom filter/weight, copy isolation, invalid preflight.
The same functions and cases passed 10/10 in a JS isolate before commit. Node runner, full archive CI and browser checks are not verified by that execution.
