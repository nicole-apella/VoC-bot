/**
 * VoC Slack Bot
 * -------------
 * Posts a weekly Voice of the Customer reminder to Slack every Monday at noon.
 * Figures out who's up this week by matching today's date against the ROTATION
 * list below — no Notion API needed.
 *
 * Run via GitHub Actions (see .github/workflows/voc-reminder.yml)
 *
 * Required environment variables:
 *   SLACK_BOT_TOKEN  — Slack bot OAuth token (starts with xoxb-)
 *   SLACK_CHANNEL_ID — Slack channel ID (e.g. C04UZJ4FZNH)
 *
 * -------------------------------------------------------------------------
 * HOW TO UPDATE THE ROTATION
 * -------------------------------------------------------------------------
 * The ROTATION array below is the only thing you'll ever need to change.
 * Each entry is: { date: "YYYY-MM-DD", slack: "@handle" }
 * The date should be the Monday of that week.
 *
 * To add new weeks:        append new entries to the bottom of the array
 * To change who's on:      update the "slack" value for that week's entry
 * To skip a week:          delete that entry from the array
 * To swap weeks mid-cycle: just swap the "slack" values between two entries
 *
 * Example — changing May 4 from @nicole to @heidi:
 *   BEFORE: { date: "2026-05-04", slack: "@nicole" },
 *   AFTER:  { date: "2026-05-04", slack: "@heidi" },
 *
 * After any edits: commit and push to GitHub — changes take effect immediately.
 * -------------------------------------------------------------------------
 */

const ROTATION = [
  { date: "2026-05-04", slack: "@nicole" },
  { date: "2026-05-11", slack: "@liz.hansen" },
  { date: "2026-05-18", slack: "@carrie" },
  { date: "2026-05-25", slack: "@connor" },
  { date: "2026-06-01", slack: "@maxwell" },
  { date: "2026-06-08", slack: "@heidi" },
  { date: "2026-06-15", slack: "@brandon.ortega" },
  { date: "2026-06-22", slack: "@liz.hansen" },
  { date: "2026-06-29", slack: "@carrie" },
  { date: "2026-07-06", slack: "@maxwell" },
  { date: "2026-07-13", slack: "@connor" },
  { date: "2026-07-20", slack: "@heidi" },
  { date: "2026-07-27", slack: "@brandon.ortega" },
  { date: "2026-08-03", slack: "@liz.hansen" },
  { date: "2026-08-10", slack: "@carrie" },
  { date: "2026-08-17", slack: "@connor" },
  { date: "2026-08-24", slack: "@maxwell" },
  { date: "2026-08-31", slack: "@heidi.middleton" },
  { date: "2026-09-07", slack: "@brandon.ortega" },
  { date: "2026-09-14", slack: "@liz.hansen" },
  { date: "2026-09-21", slack: "@carrie" },
  { date: "2026-09-28", slack: "@connor" },
  // Add more weeks here ↓
];

const NOTION_VOC_URL = "https://www.notion.so/apella/1b5af54ad37a809f8fece15b6258972a";
const SLACK_BOT_TOKEN = process.env.SLACK_BOT_TOKEN;
const SLACK_CHANNEL_ID = process.env.SLACK_CHANNEL_ID;

// Fun message templates — one is picked at random each week
const MESSAGE_TEMPLATES = [
  (slack, date) =>
    `🗣️ It's VoC time, team! ${slack} is this week's lead — but we all need to bring the goods. Log your customer notes in Notion and let's make sure those voices don't go unheard. Deadline: *EOD Tuesday, ${date}*. Let's gooo! 🚀\n\n🔗 ${NOTION_VOC_URL}`,
  (slack, date) =>
    `👀 Hey team — your customers have been living rent free in your head all week. Time to evict them into Notion! ${slack} is leading the charge this week. Drop your Voice of the Customer notes by *EOD Tuesday, ${date}*. 🏠➡️📝\n\n🔗 ${NOTION_VOC_URL}`,
  (slack, date) =>
    `☀️ Happy Monday, team! ${slack} is on point this week — but this is a team sport 🏆 Get your Voice of the Customer notes into Notion by *EOD Tuesday, ${date}*. Your customers are talking — let's make sure we're listening!\n\n🔗 ${NOTION_VOC_URL}`,
  (slack, date) =>
    `🧠 Rent's due, team! Your customers have been living in your head all week — ${slack} is this week's VoC lead. Time to get those thoughts out and into Notion. Deadline: *EOD Tuesday, ${date}*. Let's gooo! 🚀\n\n🔗 ${NOTION_VOC_URL}`,
  (slack, date) =>
    `👋 Hey team! It's that time again 🎉 ${slack} is leading VoC this week. Whether it's something they said, a vibe you got, or a wildly specific request — log it in Notion by *EOD Tuesday, ${date}*. Every note counts!\n\n🔗 ${NOTION_VOC_URL}`,
  (slack, date) =>
    `🚀 Monday means VoC, team! ${slack} is on point this week. Whether it's a rave, a rant, or a random customer shower thought — it all belongs in Notion. Log your notes by *EOD Tuesday, ${date}*. Let's capture the good stuff! ✨\n\n🔗 ${NOTION_VOC_URL}`,
  (slack, date) =>
    `👀 Heads up, team — it's VoC time! ${slack} is this week's lead. You know the drill: those things your customers said that you can't stop thinking about? Yeah, those. Get them into Notion by *EOD Tuesday, ${date}*. 📝\n\n🔗 ${NOTION_VOC_URL}`,
];

// Returns the Monday of the current week as YYYY-MM-DD
function getMondayOfCurrentWeek() {
  const now = new Date();
  const day = now.getUTCDay();
  const diff = now.getUTCDate() - day + (day === 0 ? -6 : 1);
  const monday = new Date(now);
  monday.setUTCDate(diff);
  return monday.toISOString().split("T")[0];
}

// Returns "Month Day" formatted string for the Tuesday deadline
function getTuesdayDeadline() {
  const now = new Date();
  const day = now.getUTCDay();
  const diff = now.getUTCDate() - day + (day === 0 ? -5 : 2);
  const tuesday = new Date(now);
  tuesday.setUTCDate(diff);
  return tuesday.toLocaleDateString("en-US", { month: "long", day: "numeric", timeZone: "UTC" });
}

async function postToSlack(message) {
  const response = await fetch("https://slack.com/api/chat.postMessage", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${SLACK_BOT_TOKEN}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      channel: SLACK_CHANNEL_ID,
      text: message,
      unfurl_links: false,
    }),
  });

  const data = await response.json();
  if (!data.ok) throw new Error(`Slack API error: ${data.error}`);
  return data;
}

async function main() {
  const monday = getMondayOfCurrentWeek();
  console.log(`📅 Looking up rotation for: ${monday}`);

  const entry = ROTATION.find((r) => r.date === monday);

  if (!entry) {
    console.warn(
      `⚠️  No rotation entry found for ${monday}. ` +
      `Add an entry to the ROTATION array in index.js to enable reminders for this week.`
    );
    process.exit(0); // Not an error — just no entry scheduled for this week
  }

  const deadline = getTuesdayDeadline();
  const template = MESSAGE_TEMPLATES[Math.floor(Math.random() * MESSAGE_TEMPLATES.length)];
  const message = template(entry.slack, deadline);

  console.log(`📬 Posting reminder for ${entry.slack}, deadline ${deadline}...`);
  await postToSlack(message);
  console.log("✅ Posted successfully!");
}

main().catch((err) => {
  console.error("Fatal error:", err);
  process.exit(1);
});
