import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { it } from 'node:test';
import { Object3D } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { initialAfternoonStory } from '../project/afternoonStory';
import { bindCast } from './afternoonCast';
import { afternoonCastModel, afternoonCastNodes, afternoonKiteModel, afternoonWindWheelModel } from './afternoonModelContract';
import manifest from '../../assets/asset-manifest.json';

const modelContracts = [
  ...(['player', 'adult', 'xiaoman', 'grandfather'] as const).map(
    kind => [afternoonCastModel(kind), afternoonCastNodes] as const,
  ),
  [afternoonKiteModel.id, [afternoonKiteModel.left, afternoonKiteModel.right, afternoonKiteModel.tail]],
  [afternoonWindWheelModel.id, [afternoonWindWheelModel.rotor]],
] as const;

for (const [id, requiredNodes] of modelContracts) {
  it(`${id} preserves the scene's named GLB nodes and optimization settings`, async () => {
    const asset = manifest.assets.find(entry => entry.id === id);
    assert.ok(asset, `No manifest entry for ${id}`);
    assert.equal(asset.type, 'model');
    assert.equal(asset.build.preserveHierarchy, true);
    const bytes = readFileSync(new URL(`../../assets/source/${asset.source}`, import.meta.url));
    const { scene, animations } = await new GLTFLoader().parseAsync(Uint8Array.from(bytes).buffer, '');
    for (const name of requiredNodes) {
      assert.equal(scene.getObjectsByProperty('name', name).length, 1, `${id} needs one reachable node named "${name}"`);
    }
    if (requiredNodes === afternoonCastNodes) {
      for (const name of ['Walk', 'Greet', 'Sit']) {
        assert.ok(animations.some(clip => clip.name === name), `${id} needs animation "${name}"`);
      }
    }
  });
}

for (const kind of ['player','xiaoman','grandfather'] as const) {
  it(kind+' keeps the hand rig, expressive poses and seated knee bend', async () => {
    const bytes = readFileSync(new URL('../../assets/source/models/'+afternoonCastModel(kind)+'.glb',import.meta.url));
    const { scene, animations } = await new GLTFLoader().parseAsync(Uint8Array.from(bytes).buffer,'');
    const parts: Record<string,Object3D> = {};
    scene.traverse(part => { parts[part.name] = part; });
    for (const side of ['left','right']) {
      const elbow = parts[side+'-forearm'];
      assert.equal(elbow.parent, parts[side+'-arm']);
      assert.ok(Math.abs(elbow.position.y+.23)<.0001);
    }
    assert.equal(parts.eyes.parent,parts.head);
    assert.equal(parts.smile.parent,parts.head);
    const pose = bindCast(kind,parts,animations);
    assert.ok(pose);
    const story = initialAfternoonStory();
    story.active = true;
    if (kind==='xiaoman') {
      story.node='boat';
      story.facts.mapOwner='player';
    }
    for(let i=0;i<14;i++) pose(story,.05,0,false,true,true,false,false,false);
    assert.ok(Math.abs(parts['right-arm'].rotation.x)+Math.abs(parts['right-arm'].rotation.z)>.15);
    for(let i=0;i<30;i++) pose(story,.05,2,false,false,false,false,false,false);
    assert.ok(Math.abs(parts['left-leg'].rotation.x-parts['right-leg'].rotation.x)>.08);
    for(let i=0;i<16;i++) pose(story,.05,0,true,false,false,false,false,false);
    assert.ok(parts['left-leg'].rotation.x < -1.2 && parts['left-shin'].rotation.x > 1.3);
    pose(story,.05,0,true,false,false,true,false,false);
    assert.equal(parts.eyes.scale.y,1);
  });
}
