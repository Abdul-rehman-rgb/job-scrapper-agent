import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import { parseJobQuery } from "./nlpParser.js";
import { fetchJobs } from "./jobService.js";

dotenv.config();

const app = express();
app.use(cors());
app.use(express.json());
app.use(express.static("public"));

/**
 * POST /api/search
 * Body: { "query": "full stack jobs in karachi" }
 *
 * Agent flow:
 * 1. Parse natural language query -> { role, location, datePosted }
 * 2. Fetch matching jobs (recent only) from JSearch (LinkedIn + others)
 * 3. Return structured, sorted-by-recency results
 */
app.post("/api/search", async (req, res) => {
  try {
    const { query } = req.body;
    if (!query || typeof query !== "string") {
      return res
        .status(400)
        .json({ error: "Body must include a 'query' string." });
    }

    const parsed = await parseJobQuery(query);
    const { jobs, nextCursor } = await fetchJobs(parsed);

    res.json({
      understood: parsed, // shows what the agent extracted from the query
      totalResults: jobs.length,
      nextCursor, // pass this back as "cursor" to get the next page
      jobs,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
});

// Simple GET version for quick browser testing:
// /api/search?q=full stack jobs in karachi
app.get("/api/search", async (req, res) => {
  try {
    const query = req.query.q;
    if (!query)
      return res.status(400).json({ error: "Add ?q=<your search query>" });

    const parsed = await parseJobQuery(query);
    const { jobs, nextCursor } = await fetchJobs(parsed);

    res.json({
      understood: parsed,
      totalResults: jobs.length,
      nextCursor,
      jobs,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
});

app.get("/api", (req, res) => {
  res.json({
    message: "Job Search AI Agent API is running.",
    usage: {
      post: "POST /api/search  { query: 'full stack jobs in karachi' }",
      get: "GET /api/search?q=UI/UX jobs in lahore",
    },
  });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`🚀 Job Search AI Agent running on http://localhost:${PORT}`);
});
