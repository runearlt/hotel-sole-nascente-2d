import test from 'node:test';
import assert from 'node:assert/strict';
import {canWalk,findWalkPath,SPAWNS,ENTRANCES,nearestWalkable} from '../public/city-walk.js';
test('all district spawns and entrances lie on pedestrian routes',()=>{for(const p of [...Object.values(SPAWNS),...Object.values(ENTRANCES)])assert.ok(canWalk(p.x,p.z),JSON.stringify(p));});
test('water, hotel walls and world boundaries block movement',()=>{for(const[x,z]of[[0,10],[-13,-12],[-22,-15],[30,0],[NaN,0],[0,Infinity]])assert.equal(canWalk(x,z),false);assert.equal(canWalk(0,1.15),true);});
test('every entrance is reachable through connected safe paths',()=>{for(const target of Object.values(ENTRANCES)){for(const start of [SPAWNS[target.district],SPAWNS.city]){const path=findWalkPath(start,target);assert.ok(path.length,target.id);assert.ok(path.every(p=>canWalk(p.x,p.z)),target.id);let previous=start;for(const p of path){assert.ok(Math.hypot(p.x-previous.x,p.z-previous.z)<.65);previous=p;}assert.ok(Math.hypot(previous.x-target.x,previous.z-target.z)<.1);}}});
test('clicks inside solid buildings resolve to nearby paths or are rejected',()=>{const p=nearestWalkable({x:-13,z:-12});assert.ok(!p||canWalk(p.x,p.z));assert.deepEqual(findWalkPath(SPAWNS.city,{x:1000,z:1000}),[]);});
