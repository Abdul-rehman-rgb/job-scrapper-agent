import axios from "axios";
import dotenv from "dotenv";
dotenv.config();

const JSEARCH_HOST = "jsearch.p.rapidapi.com";

/**
 * Fetches recent jobs matching role + location.
 * Uses JSearch (RapidAPI) which sources listings from LinkedIn, Indeed,
 * Glassdoor, ZipRecruiter etc. through licensed/legal data access.
 *
 * datePosted: 'today' | '3days' | 'week' | 'month'
 */
export async function fetchJobs({
  role,
  location,
  datePosted = "week",
  cursor = null,
}) {
  if (!process.env.RAPIDAPI_KEY) {
    throw new Error(
      "RAPIDAPI_KEY missing. Get a free key at https://rapidapi.com/letscrape-6bRBa3QguO5/api/jsearch and add it to .env",
    );
  }

  const query = `${role} in ${location}`;

  // JSearch moved from /search to /search-v2 (cursor-based pagination).
  // Omit "cursor" on the first request; the response includes a cursor
  // you can pass back in to fetch the next page.
  const params = {
    query,
    date_posted: datePosted, // today | 3days | week | month | all
  };
  if (cursor) params.cursor = cursor;

  const { data } = await axios.get(`https://${JSEARCH_HOST}/search-v2`, {
    params,
    headers: {
      "X-RapidAPI-Key": process.env.RAPIDAPI_KEY,
      "X-RapidAPI-Host": JSEARCH_HOST,
    },
  });

  let rawJobs = [];
  if (Array.isArray(data?.data?.jobs)) {
    rawJobs = data.data.jobs;
  } else if (Array.isArray(data?.data)) {
    rawJobs = data.data;
  } else if (Array.isArray(data?.jobs)) {
    rawJobs = data.jobs;
  }

  const jobs = rawJobs.map((job) => ({
    title: job.job_title,
    company: job.employer_name,
    location: [job.job_city, job.job_country].filter(Boolean).join(", "),
    postedAt: job.job_posted_at_datetime_utc,
    source: job.job_publisher, // e.g. "LinkedIn", "Indeed"
    employmentType: job.job_employment_type,
    applyLink: job.job_apply_link,
    description: job.job_description ? job.job_description.slice(0, 300) + "..." : "",
    isRemote: job.job_is_remote,
  }));

  // Sort newest first; keep all jobs even if postedAt is missing
  const sortedJobs = jobs.sort((a, b) => {
    if (!a.postedAt) return 1;
    if (!b.postedAt) return -1;
    return new Date(b.postedAt) - new Date(a.postedAt);
  });

  const nextCursor =
    data?.data?.cursor || data?.cursor || data?.next_cursor || null;

  return {
    jobs: sortedJobs,
    nextCursor,
  };
}
