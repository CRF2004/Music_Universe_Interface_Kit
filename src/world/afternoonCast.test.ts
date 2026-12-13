import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { it } from 'node:test';
import { Object3D } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { initialAfternoonStory } from '../project/afternoonStory';
import { bindCast } from './afternoonCast';

for (const kind of ['player','xiaoman','grandfather'] as const) {
  it(kind+' keeps the hand rig, expressive poses and seated knee bend', async () => {
    const bytes = readFileSync(new URL('../../assets/source/models/afternoon-'+kind+'.glb',import.meta.url));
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
