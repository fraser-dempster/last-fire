import cors from '@fastify/cors';
import Fastify from 'fastify';
import type { AnswerRequest, StartRunRequest } from '../../shared/api.ts';
import type { Db } from './db.ts';
import { beginRun, finishRun, getToday, NotFound, startRun, submitAnswer } from './game.ts';

/** Postgres can't store a null character, and nobody types one. */
const pattern = '^[^\\u0000]*$';
const text = (maxLength: number) => ({ type: 'string', minLength: 1, maxLength, pattern });
const body = (properties: object) => ({
  type: 'object',
  required: Object.keys(properties),
  properties,
});
const runParams = body({ id: { type: 'string', format: 'uuid' } });

export function buildServer(db: Db, options: { logger?: boolean } = {}) {
  const app = Fastify({ logger: options.logger ?? false, bodyLimit: 2048 });
  if (process.env.CORS_ORIGIN) app.register(cors, { origin: process.env.CORS_ORIGIN.split(',') });

  app.setErrorHandler((error: Error & { statusCode?: number }, request, reply) => {
    if (error instanceof NotFound) return reply.code(404).send({ error: error.message });
    if (error.statusCode && error.statusCode < 500)
      return reply.code(error.statusCode).send({ error: error.message });
    request.log.error(error);
    return reply.code(500).send({ error: 'Something went wrong.' });
  });

  app.get('/api/today', () => getToday(db));
  app.post<{ Body: StartRunRequest }>(
    '/api/runs',
    { schema: { body: body({ deviceId: text(64) }) } },
    (request) => startRun(db, request.body.deviceId),
  );
  app.post<{ Params: { id: string } }>(
    '/api/runs/:id/start',
    { schema: { params: runParams } },
    async (request, reply) => {
      await beginRun(db, request.params.id);
      return reply.code(204).send();
    },
  );
  app.post<{ Params: { id: string }; Body: AnswerRequest }>(
    '/api/runs/:id/answers',
    { schema: { params: runParams, body: body({ text: text(40) }) } },
    (request) => submitAnswer(db, request.params.id, request.body.text),
  );
  app.post<{ Params: { id: string } }>(
    '/api/runs/:id/finish',
    { schema: { params: runParams } },
    (request) => finishRun(db, request.params.id),
  );
  return app;
}
