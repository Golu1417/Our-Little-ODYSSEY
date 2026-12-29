import type { WorldId } from '../../types';
import { createTreasureObject, type TreasureMeshRef } from '../treasures';
import type { BuiltWorld, WorldBuildContext } from '../worldTypes';
import { buildWorld1Beginning } from './world1Beginning';
import { buildWorld2Universe } from './world2Universe';
import { buildWorld3Adventures } from './world3Adventures';
import { buildWorld4Through } from './world4Through';
import { buildWorld5Forever } from './world5Forever';
import { buildWorld5Memories } from './world5Memories';
import { buildWorldLavasa } from './worldLavasa';
import { buildWorldSunsetPoint } from './worldSunsetPoint';

export function buildWorldById(id: WorldId, ctx: WorldBuildContext): BuiltWorld {
  let world: BuiltWorld;
  switch (id) {
    case 'beginning':
      world = buildWorld1Beginning(ctx);
      break;
    case 'universe':
      world = buildWorld2Universe(ctx);
      break;
    case 'sunset_point':
      world = buildWorldSunsetPoint(ctx);
      break;
    case 'lavasa':
      world = buildWorldLavasa(ctx);
      break;
    case 'adventures':
      world = buildWorld3Adventures(ctx);
      break;
    case 'through':
      world = buildWorld4Through(ctx);
      break;
    case 'memories_world':
      world = buildWorld5Memories(ctx);
      break;
    case 'forever':
      world = buildWorld5Forever(ctx);
      break;
  }

  // Place hidden surprises automatically inside each chapter!
  const treasureRefs: TreasureMeshRef[] = [];
  ctx.treasures.forEach((tr) => {
    const gy = world.getGroundHeight(tr.position.x, tr.position.z);
    const placed = { ...tr, position: { x: tr.position.x, y: Math.max(0, gy) + tr.position.y, z: tr.position.z } };
    const isFound = ctx.discoveredTreasures.includes(tr.id);
    const ref = createTreasureObject(placed, isFound);
    world.group.add(ref.group);
    world.raycastTargets.push(ref.hitTarget);
    treasureRefs.push(ref);

    world.interactables.push({
      id: tr.id,
      kind: 'treasure',
      label: isFound ? `Reopen ${tr.title}` : tr.rare ? `Open Rare Surprise: ${tr.title}` : `Discover ${tr.title}`,
      position: placed.position,
      radius: 3.1,
      active: true,
      onInteract: () => ctx.callbacks.openTreasure(placed),
    });
  });

  const origUpdate = world.update;
  world.update = (dt, time, playerPos) => {
    origUpdate(dt, time, playerPos);
    treasureRefs.forEach((t) => t.update(time));
  };

  const origRefresh = world.refreshState;
  world.refreshState = (opts) => {
    origRefresh?.(opts);
    if (opts.discoveredTreasures) {
      treasureRefs.forEach((ref) => {
        const found = opts.discoveredTreasures!.includes(ref.id);
        ref.setCollected(found);
        const inter = world.interactables.find((i) => i.id === ref.id);
        if (inter && found) {
          const item = ctx.treasures.find((x) => x.id === ref.id);
          if (item) inter.label = `Reopen ${item.title}`;
        }
      });
    }
  };

  return world;
}
