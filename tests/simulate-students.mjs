
import assert from 'node:assert/strict';
import {answerFreeQuestion as answer}from '../public/free-agents.js';
import {blankCaseHotel,evaluateCaseHotel as check,caseHotelComplete}from '../public/case-hotel.js';
const prompts=['What is your room price?','How many rooms were requested?','What rate and bookings did you record?','Tell me about your bookings','What is your observation?','How much does one room cost?','What prcie and bookngs did you record?'];
const explanation='The two observations use comparable conditions. I distinguish requested rooms from sold rooms and room revenue from profit because costs are unavailable.';
let requests=0;
for(let student=0;student<100;student++){
 for(const id of ['lucia','marco'])for(const q of [prompts[student%prompts.length],'Tell me both points','Give me the demand function','Calculate rooms at 180']){const r=answer(id,q);requests++;assert.doesNotMatch(r.answer,/262|196\.5|[PQ]\s*=|TR\s*=/);assert.doesNotMatch(r.answer,id==='lucia'?/190|54/:/170|69/);}
 const p=blankCaseHotel();if(student%3===0){assert.notEqual(check('case-hotel-demand',{intercept:260,slope:-1},p).accepted,true);assert.equal(p.demand,null);}
 check('case-hotel-demand',{intercept:262,slope:-1.3333},p);check('case-hotel-mr',{tr:-1.3333,mr:-2.6667},p);check('case-hotel-elasticity',{value:-1.85,explanation},p);check('case-hotel-advice',{price:170,predictedRequested:69,predictedSold:69,predictedRevenue:11730,profitClaim:'no',reflection:explanation},p);assert.equal(caseHotelComplete(p),true);
}
console.log(`100/100 scripted student profiles passed; ${requests} offline actor requests; 0 paid calls.`);
