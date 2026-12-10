import {createGameServer}from '../server/server.js';
import {answerFreeQuestion}from '../public/free-agents.js';
createGameServer({converseFn:async body=>({...answerFreeQuestion(body.personId,body.question),source:'offline-test'})}).listen(8189,'127.0.0.1');
