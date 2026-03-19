import Redis from "ioredis";
import axios from "axios";

const redisConfig = {
  host: process.env.REDIS_HOST,
  port: process.env.REDIS_PORT,
  password: process.env.REDIS_PASSWORD
};

// conexão normal
const redis = new Redis(redisConfig);

// conexão dedicada ao pub/sub
const sub = new Redis(redisConfig);

// garante eventos
await sub.config("SET", "notify-keyspace-events", "Ex");

// escuta expiração
await sub.subscribe("__keyevent@0__:expired");

console.log("🔥 Redis listener ativo");

sub.on("message", async (_, key) => {
  try {
    if (!key.startsWith("att:active:contact:")) return;

    const [, , , contact_id] = key.split(":");

    await axios.post(process.env.N8N_WEBHOOK_URL, {
      contact_id: contact_id,
      source: "redis-listener"
    });

    console.log("➡️ Evento enviado:", key);
  } catch (err) {
    console.error("❌ Erro ao enviar evento:", err.message);
  }
});
