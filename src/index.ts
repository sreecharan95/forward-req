import Fastify from "fastify";
import reqController from "./controllers/reqController";

const fastify = Fastify({
  logger: {
    level: "info",
  },
  connectionTimeout: 5000,
  keepAliveTimeout: 5000,
});

require("dotenv").config();

fastify.register(reqController, { prefix: "/ai" });

const port = parseInt(process.env.PORT || "8080", 10);

const start = async () => {
  try {
    fastify.log.info("Incoming request at /ai/forward");
    await fastify.listen({ port, host: "0.0.0.0" });
  } catch (err) {
    fastify.log.error(err);
    process.exit(1);
  }
};

start();
