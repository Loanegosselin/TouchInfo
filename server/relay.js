// Relais local entre les services TouchInfo, Hanyang HY-ON et l'application web.
//
//   POST /notify         (depuis le téléphone, protégé par un token)
//   GET  /notifications  (web app, uniquement depuis ce PC)
//   GET  /events         (web app, flux temps réel SSE, uniquement depuis ce PC)
//   GET  /lms/data       (web app, données Canvas HY-ON, uniquement depuis ce PC)
//
// Lancer : npm run relay

import crypto from "node:crypto";
import fs from "node:fs";
import http from "node:http";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const PORT = Number(process.env.RELAY_PORT ?? 8787);
const MAX_BODY = 10_000;
const MAX_STORED = 30;
const TYPES = new Set(["message", "call", "alert"]);
const CANVAS_BASE_URL = new URL(
  process.env.CANVAS_BASE_URL ?? "https://learning.hanyang.ac.kr"
);
const CANVAS_ACCESS_TOKEN = process.env.CANVAS_ACCESS_TOKEN;
const ALLOWED_ORIGINS = (
  process.env.RELAY_ALLOWED_ORIGINS ??
  "http://localhost:8000,http://127.0.0.1:8000,http://localhost:8001,http://127.0.0.1:8001,http://localhost:5173,http://127.0.0.1:5173,http://localhost:4173"
).split(",");

const here = path.dirname(fileURLToPath(import.meta.url));
const tokenFile = path.join(here, ".relay-token");
const classScheduleFile = path.join(here, ".class-schedule.json");

if (CANVAS_BASE_URL.protocol !== "https:" || CANVAS_BASE_URL.pathname !== "/") {
  throw new Error("CANVAS_BASE_URL must be an HTTPS origin without a path");
}

function loadToken() {
  if (process.env.RELAY_TOKEN) return process.env.RELAY_TOKEN;

  if (fs.existsSync(tokenFile)) {
    return fs.readFileSync(tokenFile, "utf8").trim();
  }

  const token = crypto.randomBytes(4).toString("hex");
  fs.writeFileSync(tokenFile, token);
  return token;
}

const TOKEN = loadToken();
const notifications = [];
const clients = new Set();

function isLocal(request) {
  return ["127.0.0.1", "::1", "::ffff:127.0.0.1"].includes(
    request.socket.remoteAddress
  );
}

function tokenMatches(received) {
  const a = Buffer.from(String(received ?? ""));
  const b = Buffer.from(TOKEN);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

function cors(request, response) {
  const origin = request.headers.origin;

  if (origin && ALLOWED_ORIGINS.includes(origin)) {
    response.setHeader("Access-Control-Allow-Origin", origin);
    response.setHeader("Vary", "Origin");
  }
}

function send(response, status, body) {
  response.writeHead(status, { "Content-Type": "application/json" });
  response.end(JSON.stringify(body));
}

function clean(value, max) {
  return String(value ?? "").slice(0, max);
}

function normalize(input) {
  if (!input || !TYPES.has(input.type)) return null;

  return {
    id: clean(input.id, 120) || crypto.randomUUID(),
    type: input.type,
    app: clean(input.app, 60) || "Unknown",
    sender: clean(input.sender, 80),
    text: clean(input.text, 200),
    receivedAt: clean(input.receivedAt, 40) || new Date().toISOString(),
  };
}

function readBody(request) {
  return new Promise((resolve, reject) => {
    let data = "";

    request.on("data", (chunk) => {
      data += chunk;
      if (data.length > MAX_BODY) {
        reject(new Error("too large"));
        request.destroy();
      }
    });
    request.on("end", () => resolve(data));
    request.on("error", reject);
  });
}

function seoulParts(date) {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Seoul",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    weekday: "short",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(date);
  return Object.fromEntries(parts.map((part) => [part.type, part.value]));
}

function seoulWeekday(date) {
  return {
    Mon: 0,
    Tue: 1,
    Wed: 2,
    Thu: 3,
    Fri: 4,
  }[seoulParts(date).weekday] ?? null;
}

function seoulWeekWindow(now = new Date()) {
  const parts = seoulParts(now);
  const current = new Date(
    Date.UTC(Number(parts.year), Number(parts.month) - 1, Number(parts.day))
  );
  const monday = new Date(
    current.getTime() - ((current.getUTCDay() + 6) % 7) * 86_400_000
  );
  if (current.getUTCDay() === 0 || current.getUTCDay() === 6) {
    monday.setUTCDate(monday.getUTCDate() + 7);
  }
  const friday = new Date(monday.getTime() + 4 * 86_400_000);
  const isoDate = (date) => date.toISOString().slice(0, 10);
  return {
    start: `${isoDate(monday)}T00:00:00+09:00`,
    end: `${isoDate(friday)}T23:59:59+09:00`,
  };
}

async function canvasGet(url) {
  const response = await fetch(url, {
    headers: { Authorization: `Bearer ${CANVAS_ACCESS_TOKEN}` },
    signal: AbortSignal.timeout(15_000),
  });
  if (!response.ok) {
    throw new Error(`Canvas API returned HTTP ${response.status}`);
  }
  return response;
}

async function canvasCollection(pathname) {
  const apiRoot = new URL("/api/v1/", CANVAS_BASE_URL);
  let url = new URL(pathname.replace(/^\/+/, ""), apiRoot);
  const result = [];

  for (let page = 0; url && page < 20; page += 1) {
    if (url.origin !== CANVAS_BASE_URL.origin || !url.pathname.startsWith("/api/v1/")) {
      throw new Error("Canvas API pagination returned an unexpected URL");
    }

    const response = await canvasGet(url);
    const items = await response.json();
    if (!Array.isArray(items)) {
      throw new Error("Canvas API returned an invalid list");
    }
    result.push(...items);

    const next = response.headers.get("link")?.match(/<([^>]+)>;\s*rel="next"/);
    url = next ? new URL(next[1], url) : null;
  }

  if (url) throw new Error("Canvas API pagination limit exceeded");
  return result;
}

function mapLimit(items, limit, mapper) {
  const result = new Array(items.length);
  let nextIndex = 0;
  return Promise.all(
    Array.from({ length: Math.min(limit, items.length) }, async () => {
      while (nextIndex < items.length) {
        const index = nextIndex++;
        result[index] = await mapper(items[index]);
      }
    })
  ).then(() => result);
}

function plainText(value) {
  return String(value ?? "")
    .replace(/<br\s*\/?>/gi, " ")
    .replace(/<\/(p|div|li)>/gi, " ")
    .replace(/<[^>]*>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&#x27;/gi, "'")
    .replace(/\s+/g, " ")
    .trim();
}

function canvasTime(date) {
  return new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Seoul",
    weekday: "long",
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(date);
}

function daysUntilSeoul(date, now) {
  const due = seoulParts(date);
  const today = seoulParts(now);
  const dueDay = Date.UTC(Number(due.year), Number(due.month) - 1, Number(due.day));
  const todayDay = Date.UTC(
    Number(today.year),
    Number(today.month) - 1,
    Number(today.day)
  );
  return Math.round((dueDay - todayDay) / 86_400_000);
}

function moduleMaterialType(item) {
  const extension = String(item.title ?? "").split(".").pop().toLowerCase();
  if (extension === "pdf") return "PDF";
  if (["doc", "docx"].includes(extension)) return "DOC";
  if (["ppt", "pptx"].includes(extension)) return "PPT";
  if (["xls", "xlsx"].includes(extension)) return "XLS";
  return item.type === "Page" ? "Page" : "Link";
}

function loadClassSchedule() {
  if (!fs.existsSync(classScheduleFile)) return [];

  const schedule = JSON.parse(fs.readFileSync(classScheduleFile, "utf8"));
  if (!Array.isArray(schedule)) {
    throw new Error("Local class schedule must be a JSON array");
  }

  return schedule.map((entry, index) => {
    const day = Number(entry.day);
    const courseCode = clean(entry.courseCode, 30);
    const start = clean(entry.start, 5);
    const end = clean(entry.end, 5);
    const room = clean(entry.room, 60);
    const type = clean(entry.type, 20);
    const validTime = /^(?:[01]\d|2[0-3]):[0-5]\d$/;

    if (
      !Number.isInteger(day) ||
      day < 0 ||
      day > 4 ||
      !courseCode ||
      !validTime.test(start) ||
      !validTime.test(end) ||
      start >= end ||
      !room ||
      !["lecture", "lab", "exam"].includes(type)
    ) {
      throw new Error(`Invalid local class schedule entry at index ${index}`);
    }

    return { day, courseCode, start, end, room, type };
  });
}

async function getHanyangLmsData() {
  if (!CANVAS_ACCESS_TOKEN) {
    throw new Error("Set CANVAS_ACCESS_TOKEN in the relay environment");
  }

  const now = new Date();
  const parts = seoulParts(now);
  const weekdayIndex = {
    Mon: 0,
    Tue: 1,
    Wed: 2,
    Thu: 3,
    Fri: 4,
  }[parts.weekday];
  const week = seoulWeekWindow(now);
  const courses = await canvasCollection(
    "courses?enrollment_state=active&include%5B%5D=teachers&per_page=100"
  );

  const details = await mapLimit(courses, 4, async (course) => {
    const courseId = encodeURIComponent(course.id);
    const contextCode = encodeURIComponent(`course_${course.id}`);
    const calendarQuery = new URLSearchParams({
      "context_codes[]": `course_${course.id}`,
      start_date: week.start,
      end_date: week.end,
      type: "event",
      per_page: "100",
    });

    const [assignments, announcements, modules, events] = await Promise.all([
      canvasCollection(
        `courses/${courseId}/assignments?include%5B%5D=submission&per_page=100`
      ),
      canvasCollection(
        `announcements?context_codes%5B%5D=${contextCode}&per_page=100`
      ),
      canvasCollection(
        `courses/${courseId}/modules?include%5B%5D=items&per_page=100`
      ),
      canvasCollection(`calendar_events?${calendarQuery}`),
    ]);

    const key = String(course.id);
    const rawCode = plainText(course.course_code) || key;
    const codeParts = rawCode.match(/^([^_]+)_(.+)$/);
    const courseName = plainText(course.friendly_name) || plainText(course.name);
    const nameMatchesCode = courseName === rawCode ||
      (codeParts && courseName.startsWith(`${codeParts[1]}_`));
    return {
      course: {
        key,
        code: codeParts
          ? codeParts[1].replace(/^\d{6}(?=HY)/, "")
          : rawCode,
        name: nameMatchesCode && codeParts
          ? codeParts[2]
          : courseName || "Untitled course",
        prof:
          (course.teachers ?? [])
            .map((teacher) => plainText(teacher.display_name))
            .filter(Boolean)
            .join(", ") || "Instructor not listed",
        room: "Room not listed",
      },
      assignments: assignments.map((assignment) => {
        const dueAt = assignment.due_at ? new Date(assignment.due_at) : null;
        const validDueAt = dueAt && !Number.isNaN(dueAt.getTime());
        const submitted = assignment.submission?.submitted_at ||
          ["submitted", "graded", "pending_review"].includes(
            assignment.submission?.workflow_state
          );
        const dueWeekday = validDueAt ? seoulWeekday(dueAt) : null;
        return {
          c: key,
          t: plainText(assignment.name) || "Untitled assignment",
          d: validDueAt ? daysUntilSeoul(dueAt, now) : null,
          weekDay:
            validDueAt &&
            dueAt >= new Date(week.start) &&
            dueAt <= new Date(week.end)
              ? dueWeekday
              : null,
          when: validDueAt ? canvasTime(dueAt) : "No due date",
          done: Boolean(submitted),
        };
      }),
      announcements: announcements.map((announcement) => ({
        c: key,
        t: plainText(announcement.title) || "Announcement",
        body: plainText(announcement.message),
        urgent: false,
      })),
      materials: modules.flatMap((module) =>
        (module.items ?? [])
          .filter((item) =>
            ["File", "Page", "ExternalUrl", "ExternalTool"].includes(item.type)
          )
          .map((item) => ({
            c: key,
            t: plainText(item.title) || plainText(module.name) || "Course material",
            w: Number(module.position ?? 0) + 1,
            type: moduleMaterialType(item),
          }))
      ),
      events: events
        .filter((event) => event.type === "event" && event.start_at && event.end_at)
        .map((event) => {
          const start = new Date(event.start_at);
          const end = new Date(event.end_at);
          const startParts = seoulParts(start);
          const endParts = seoulParts(end);
          const eventDay = {
            Mon: 0,
            Tue: 1,
            Wed: 2,
            Thu: 3,
            Fri: 4,
          }[startParts.weekday];
          if (eventDay === undefined) return null;
          const title = plainText(event.title);
          const kind = /exam|test/i.test(title)
            ? "exam"
            : /lab|practical/i.test(title)
              ? "lab"
              : "lecture";
          return {
            d: eventDay,
            s: `${startParts.hour}:${startParts.minute}`,
            e: `${endParts.hour}:${endParts.minute}`,
            c: key,
            r: plainText(event.location_name) || "Room not listed",
            k: kind,
          };
        })
        .filter(Boolean),
    };
  });

  const nowDay = weekdayIndex === undefined ? 4 : weekdayIndex;
  const events = details.flatMap((detail) => detail.events);
  const courseKeysByCode = new Map(
    details.map((detail) => [detail.course.code, detail.course.key])
  );
  const localEvents = loadClassSchedule().map((entry) => {
    const courseKey = courseKeysByCode.get(entry.courseCode);
    if (!courseKey) {
      throw new Error(
        `Local class schedule course ${entry.courseCode} is not in the active HY-ON courses`
      );
    }
    return {
      d: entry.day,
      s: entry.start,
      e: entry.end,
      c: courseKey,
      r: entry.room,
      k: entry.type,
    };
  });

  localEvents.forEach((event) => {
    if (
      !events.some(
        (existing) =>
          existing.d === event.d &&
          existing.s === event.s &&
          existing.e === event.e &&
          existing.c === event.c
      )
    ) {
      events.push(event);
    }
  });

  return {
    courses: details.map((detail) => detail.course),
    assignments: details.flatMap((detail) => detail.assignments),
    announcements: details.flatMap((detail) => detail.announcements),
    materials: details.flatMap((detail) => detail.materials),
    events,
    now: {
      day: nowDay,
      min: weekdayIndex === undefined
        ? 24 * 60
        : Number(parts.hour) * 60 + Number(parts.minute),
    },
    syncedAt: now.toISOString(),
  };
}

const server = http.createServer(async (request, response) => {
  cors(request, response);
  const url = new URL(request.url, "http://relay");

  if (request.method === "OPTIONS") {
    response.setHeader("Access-Control-Allow-Headers", "Content-Type");
    response.writeHead(204);
    return response.end();
  }

  if (request.method === "GET" && url.pathname === "/lms/data") {
    if (!isLocal(request)) {
      return send(response, 403, { error: "local access only" });
    }

    try {
      return send(response, 200, await getHanyangLmsData());
    } catch (error) {
      console.error("Could not sync Hanyang LMS:", error);
      const status = error.message.includes("CANVAS_ACCESS_TOKEN") ? 503 : 502;
      return send(response, status, { error: error.message });
    }
  }

  if (request.method === "POST" && url.pathname === "/notify") {
    if (!tokenMatches(request.headers["x-token"])) {
      return send(response, 401, { error: "invalid token" });
    }

    try {
      const notification = normalize(JSON.parse(await readBody(request)));

      if (!notification) {
        return send(response, 400, { error: "invalid notification" });
      }

      // Même id = mise à jour d'une notification existante : on la remplace
      const existing = notifications.findIndex((n) => n.id === notification.id);
      if (existing !== -1) notifications.splice(existing, 1);

      notifications.unshift(notification);
      notifications.length = Math.min(notifications.length, MAX_STORED);

      const line = `data: ${JSON.stringify(notification)}\n\n`;
      clients.forEach((client) => client.write(line));

      console.log(
        `[${notification.type}] ${notification.app} · ${notification.sender}`
      );
      return send(response, 200, { ok: true });
    } catch {
      return send(response, 400, { error: "bad request" });
    }
  }

  // Lecture des notifications : réservée à ce PC (contenu privé)
  if (request.method === "GET" && ["/notifications", "/events"].includes(url.pathname)) {
    if (!isLocal(request)) {
      return send(response, 403, { error: "local access only" });
    }

    if (url.pathname === "/notifications") {
      return send(response, 200, notifications);
    }

    response.writeHead(200, {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache",
      Connection: "keep-alive",
    });
    response.write(": connected\n\n");
    clients.add(response);
    request.on("close", () => clients.delete(response));
    return;
  }

  // Page de test : à ouvrir depuis le navigateur du téléphone (aucune donnée privée)
  if (request.method === "GET" && ["/", "/health"].includes(url.pathname)) {
    response.writeHead(200, { "Content-Type": "text/plain; charset=utf-8" });
    return response.end("TouchInfo relay OK");
  }

  send(response, 404, { error: "not found" });
});

server.listen(PORT, "0.0.0.0", () => {
  const addresses = Object.values(os.networkInterfaces())
    .flat()
    .filter((net) => net.family === "IPv4" && !net.internal)
    .map((net) => `http://${net.address}:${PORT}`);

  console.log("TouchInfo relay prêt.");
  console.log("URL à saisir sur le téléphone :", addresses.join("  ou  "));
  console.log("Token :", TOKEN);
});