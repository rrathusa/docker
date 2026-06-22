const express = require("express");
const cors = require("cors");
const crypto = require("crypto");
const { createClient } = require("redis");

const app = express();

const PORT = Number(process.env.BACKEND_PORT || 3001);
const REDIS_HOST = process.env.REDIS_HOST || "cache";
const REDIS_PORT = Number(process.env.REDIS_PORT || 6379);
const TASKS_KEY = "taskflow:tasks";

app.use(cors());
app.use(express.json());

const redisClient = createClient({
  socket: {
    host: REDIS_HOST,
    port: REDIS_PORT,
    reconnectStrategy: (retries) => Math.min(retries * 100, 3000),
  },
});

redisClient.on("error", (err) => {
  console.error("Erreur Redis :", err.message);
});

function createId() {
  if (typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function asyncHandler(handler) {
  return (req, res, next) => Promise.resolve(handler(req, res, next)).catch(next);
}

async function getTasks() {
  const rawTasks = await redisClient.get(TASKS_KEY);
  if (!rawTasks) return [];

  try {
    return JSON.parse(rawTasks);
  } catch (err) {
    console.error("Données Redis invalides, réinitialisation de la liste.");
    await redisClient.del(TASKS_KEY);
    return [];
  }
}

async function saveTasks(tasks) {
  await redisClient.set(TASKS_KEY, JSON.stringify(tasks));
}

async function connectRedisWithRetry(maxRetries = 30) {
  for (let attempt = 1; attempt <= maxRetries; attempt += 1) {
    try {
      await redisClient.connect();
      console.log(`Connecté à Redis sur ${REDIS_HOST}:${REDIS_PORT}`);
      return;
    } catch (err) {
      console.log(`Redis pas encore prêt (${attempt}/${maxRetries}) : ${err.message}`);
      await new Promise((resolve) => setTimeout(resolve, 1000));
    }
  }

  throw new Error("Impossible de se connecter à Redis après plusieurs tentatives.");
}

app.get("/health", (req, res) => {
  res.json({ status: "ok" });
});

app.get("/ready", asyncHandler(async (req, res) => {
  await redisClient.ping();
  res.json({ status: "ready", redis: "connected" });
}));

app.get("/tasks", asyncHandler(async (req, res) => {
  const tasks = await getTasks();
  res.json(tasks);
}));

app.post("/tasks", asyncHandler(async (req, res) => {
  const title = String(req.body.title || "").trim();

  if (!title) {
    return res.status(400).json({ error: "Le titre de la tâche est obligatoire." });
  }

  const tasks = await getTasks();
  const task = {
    id: createId(),
    title,
    done: false,
    createdAt: new Date().toISOString(),
  };

  tasks.unshift(task);
  await saveTasks(tasks);

  return res.status(201).json(task);
}));

app.patch("/tasks/:id/toggle", asyncHandler(async (req, res) => {
  const tasks = await getTasks();
  const task = tasks.find((item) => item.id === req.params.id);

  if (!task) {
    return res.status(404).json({ error: "Tâche introuvable." });
  }

  task.done = !task.done;
  await saveTasks(tasks);

  return res.json(task);
}));

app.delete("/tasks/:id", asyncHandler(async (req, res) => {
  const tasks = await getTasks();
  const filteredTasks = tasks.filter((item) => item.id !== req.params.id);

  if (filteredTasks.length === tasks.length) {
    return res.status(404).json({ error: "Tâche introuvable." });
  }

  await saveTasks(filteredTasks);
  return res.status(204).send();
}));

app.delete("/tasks", asyncHandler(async (req, res) => {
  await redisClient.del(TASKS_KEY);
  res.status(204).send();
}));

app.use((req, res) => {
  res.status(404).json({ error: "Route introuvable." });
});

app.use((err, req, res, next) => {
  console.error("Erreur API :", err.message);
  res.status(500).json({ error: "Erreur interne du serveur." });
});

connectRedisWithRetry()
  .then(() => {
    app.listen(PORT, () => {
      console.log(`Backend TaskFlow lancé sur le port ${PORT}`);
    });
  })
  .catch((err) => {
    console.error(err.message);
    process.exit(1);
  });
