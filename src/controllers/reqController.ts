import {
  getFinalURL,
  getRequiredKeys,
  getRequestCounts,
  groupedArray,
  MAX_REQUEST_COUNTS,
  convertDate,
  getTodayDate,
} from "../Utilities";
import { Agent } from "https";
import { FastifyRequest, FastifyReply, FastifyInstance } from "fastify";
import fetch from "node-fetch";
import { IExternal, IFinal, IForward, IData } from "../schema";
import fastifyCors from "@fastify/cors";
import {
  currentDbQuery,
  checkTableQuery,
  createTableQuery,
  tableToCreate,
  fetchQuery,
  insertQuery,
} from "../Queries";

const pg = require("@fastify/postgres");

const logError = (
  fastify: FastifyInstance,
  message: string,
  error: unknown
) => {
  fastify.log.error(
    message,
    error instanceof Error ? error.message : String(error)
  );
};

const forwardToExternal = async (
  finalURL: string,
  keysObject: Record<string, any>,
  agent: Agent
) => {
  try {
    const response = await fetch(finalURL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(keysObject),
      agent,
      timeout: 5000,
    });

    if (!response.ok) {
      throw new Error(
        `External service responded with status ${response.status}`
      );
    }

    return response;
  } catch (error) {
    throw new Error(
      `Failed to forward request to external service: ${
        error instanceof Error ? error.message : String(error)
      }`
    );
  }
};

const reqController = (fastify: FastifyInstance, _options: any, done: any) => {
  fastify.register(fastifyCors, {
    origin: "*",
    methods: ["POST", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
  });

  fastify.register(pg, {
    connectionString: process.env.DATABASE_URL,
  });

  fastify.addHook(
    "preValidation",
    async (request: FastifyRequest, reply: FastifyReply) => {
      const { isAIEnabled } = request.body as IFinal;
      if (typeof isAIEnabled !== "boolean" || !isAIEnabled) {
        return reply
          .status(400)
          .send({ message: "AI parsing is not allowed." });
      }
    }
  );

  fastify.addHook("onReady", async () => {
    try {
      const dbResult = await fastify.pg.query(currentDbQuery);
      const currentDB = dbResult.rows[0].current_database;

      const tableExists = await fastify.pg.query(checkTableQuery);
      if (!tableExists.rows[0].to_regclass) {
        await fastify.pg.query(createTableQuery);
        fastify.log.info(
          `Table '${tableToCreate}' checked successfully in '${currentDB}' database.`
        );
      } else {
        fastify.log.info(
          `Table '${tableToCreate}' exists in '${currentDB}' database.`
        );
      }
    } catch (error) {
      fastify.log.error(`Error creating table '${tableToCreate}': ${error}.`);
    }
  });

  fastify.post(
    "/forward",
    {
      schema: {
        body: IForward.request,
        response: { 200: IForward.response },
      },
    },
    async (request: FastifyRequest, reply: FastifyReply) => {
      const reqBody = request.body as IFinal;
      const { app, UserGUID, requestedTime, file, licence } = reqBody;

      const client = await fastify.pg.connect();

      if (!app) {
        return reply.status(400).send({ message: "App name is required." });
      }

      try {
        const fetchResult = await client.query(fetchQuery);
        const rCounts = getRequestCounts(fetchResult.rows);
        const compositeKey = `${request.headers.origin}-${app}`;

        const requestCounts = rCounts[compositeKey] ?? 0;

        if (requestCounts >= MAX_REQUEST_COUNTS(licence)) {
          return reply.status(429).send({
            message: `Request limit exceeded for ${app}. Please try again later.`,
          });
        }

        const keysObject = getRequiredKeys(reqBody, ["b64", "keys"]);

        if (!keysObject || Object.keys(keysObject).length === 0) {
          return reply
            .status(400)
            .send({ message: "Request data is missing." });
        }

        fastify.log.info({
          message: "Forwarding request",
          appRequested: app,
        });

        const finalURL = getFinalURL(app);
        if (!finalURL) {
          return reply.status(400).send({ message: "Invalid app type" });
        }

        const agent = new Agent({ keepAlive: true, rejectUnauthorized: false });
        const startTime = Date.now();

        const response = await forwardToExternal(finalURL, keysObject, agent);

        if (!response.ok) {
          return reply
            .status(response.status)
            .send({ message: "Error from external server" });
        }

        let data: IExternal[] = [];
        try {
          data = await response.json();
        } catch (error) {
          logError(fastify, "Failed to parse response", error);
          return reply
            .status(500)
            .send({ message: "Failed to parse response from external server" });
        }

        const resTime = (Date.now() - startTime) / 1000;
        const { pagesNumber, finalResponse } = groupedArray(data);

        const dataSummary: IData = {
          reqorigin: request.headers.origin ?? "unknown",
          app,
          UserGUID: UserGUID ?? "",
          requestedTime: convertDate(requestedTime) ?? getTodayDate(),
          NumberOfPages: pagesNumber[0]?.NumberOfPages ?? 0,
          file,
        };

        fastify.log.info({
          message: "Request forwarded successfully",
          responseTime: `${resTime}s`,
          statusCode: 200,
          requestCounts: rCounts[compositeKey],
          dataSummary,
        });

        try {
          const values = [
            dataSummary.reqorigin,
            dataSummary.app,
            dataSummary.UserGUID,
            dataSummary.requestedTime,
            dataSummary.NumberOfPages,
            dataSummary.file,
          ];

          const result = await client.query(insertQuery, values);
          const insertedId = result.rows[0].id;

          fastify.log.info({
            message: "Request data successfully logged to database.",
            insertedId,
          });
        } catch (dbError) {
          logError(
            fastify,
            `Error inserting data into PostgreSQL, ${dbError}`,
            dbError
          );
          return reply
            .status(500)
            .send({ message: "Failed to insert data into database." });
        }

        return reply.status(200).send(finalResponse);
      } catch (error) {
        logError(fastify, "Error forwarding POST request", error);
        return reply.status(500).send({
          message: "An error occurred while forwarding the request",
          error: error instanceof Error ? error.message : "Unknown error",
        });
      } finally {
        client.release();
      }
    }
  );

  done();
};

export default reqController;
