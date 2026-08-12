import { GoogleGenAI } from "@google/genai";
import dotenv from "dotenv";
dotenv.config();

const ai = process.env.GEMINI_API_KEY
  ? new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY })
  : null;

// Common role keywords -> normalized search terms (used as fallback + to help Gemini)
const KNOWN_ROLES = [
  "full stack developer",
  "frontend developer",
  "backend developer",
  "mern stack developer",
  "mean stack developer",
  "node.js developer",
  "react developer",
  "next.js developer",
  ".net developer",
  "ui/ux designer",
  "ui ux designer",
  "software engineer",
  "web developer",
  "mobile app developer",
  "devops engineer",
];

/**
 * Extracts { role, location, datePosted } from a free-text query like:
 * "full stack jobs in karachi" or "UI/UX jobs in lahore"
 */
export async function parseJobQuery(query) {
  // Try Gemini first (handles typos, synonyms, mixed Hinglish input etc.)
  if (ai) {
    try {
      const prompt = `Extract job search parameters from this query and return ONLY valid JSON, no markdown, no explanation.
Query: "${query}"

Return JSON in exactly this shape:
{
  "role": "<normalized job role/title, e.g. 'full stack developer', 'UI/UX designer', 'MERN stack developer'>",
  "location": "<city name, e.g. 'Karachi', 'Lahore'>",
  "datePosted": "<one of: today, 3days, week, month — default to 'week' if not specified>"
}

If the query mentions Pakistan cities like Karachi, Lahore, Islamabad, Rawalpindi, Faisalabad etc, use that as location.
If no location is mentioned, default location to "Pakistan".`;

      const response = await ai.models.generateContent({
        model: "gemini-flash-latest",
        contents: prompt,
      });

      const text = response.text
        .trim()
        .replace(/```json|```/g, "")
        .trim();
      const parsed = JSON.parse(text);
      if (parsed.role && parsed.location) return parsed;
    } catch (err) {
      console.warn(
        "Gemini parsing failed, falling back to regex:",
        err.message,
      );
    }
  }

  // --- Fallback: simple regex-based parser (works without any API key) ---
  return regexFallbackParser(query);
}

function regexFallbackParser(query) {
  const lower = query.toLowerCase();

  // Extract location: text after " in "
  const locationMatch = lower.match(/\bin\s+([a-z\s]+)$/i);
  const location = locationMatch
    ? capitalize(locationMatch[1].trim())
    : "Pakistan";

  // Extract role: try matching known roles, else take text before " jobs"
  let role = KNOWN_ROLES.find((r) => lower.includes(r));
  if (!role) {
    const roleMatch = lower.match(/^(.*?)\s+jobs?\b/);
    role = roleMatch ? roleMatch[1].trim() : lower;
  }

  return {
    role: capitalize(role),
    location,
    datePosted: "week",
  };
}

function capitalize(str) {
  return str
    .split(" ")
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(" ");
}
