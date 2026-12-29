import test from 'node:test';
import assert from 'node:assert/strict';
import {ACTOR_GUIDES} from '../server/actor-guides.js';
import {FREE_AGENTS} from '../public/free-agents.js';
import {prepareActorRequest,extractActorReply} from '../server/actor-api.js';

const reply=(answer,factIds,kind)=>({output:[{content:[{type:'output_text',text:JSON.stringify({answer,factIds,kind})}]}]});

test('every actor has a complete guide with no case figures in it',()=>{
  assert.deepEqual(Object.keys(ACTOR_GUIDES),Object.keys(FREE_AGENTS));
  for (const [id,guide] of Object.entries(ACTOR_GUIDES)) {
    for (const key of ['background','manner','smallTalk']) assert.ok(guide[key].length>40,`${id} ${key}`);
    assert.ok(guide.guide.length>=3);
    assert.doesNotMatch(JSON.stringify(guide),/\d|€/,id);
    assert.ok(prepareActorRequest({personId:id,question:'How is your day going?'}).instructions.includes(guide.manner.slice(0,20)));
  }
});

test('in-character small talk and a closing guiding question pass the case guards',()=>{
  for (const [id,guide] of Object.entries(ACTOR_GUIDES)) {
    const prepared=prepareActorRequest({personId:id,question:'How is your day going?'});
    assert.equal(extractActorReply(reply(guide.smallTalk,[],'scope'),prepared).answer,guide.smallTalk);
  }
  const lucia=prepareActorRequest({personId:'lucia',question:'What do you charge?'});
  const answer='We had 69 rooms requested at €170 for one night. Marco has a separate observation in his book. How many observations do you have so far?';
  assert.equal(extractActorReply(reply(answer,['price'],'facts'),lucia).answer,answer);
});

test('character colour cannot smuggle in figures',()=>{
  const prepared=prepareActorRequest({personId:'marta',question:'How is your day going?'});
  assert.throws(()=>extractActorReply(reply('I have baked here for 20 years.',[],'scope'),prepared),/invented a quantity/);
});
