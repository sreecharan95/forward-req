import { FastifyInstance } from "fastify";
import fastifyPostgres from "fastify-postgres";

declare module "fastify" {
  interface FastifyInstance {
    pg: fastifyPostgres.FastifyPostgres;
  }
}
