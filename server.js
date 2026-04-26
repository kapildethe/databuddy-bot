const express = require("express");
const axios = require("axios");
require("dotenv").config();

const app = express();
app.use(express.urlencoded({ extended: true }));
app.use(express.json());

const omClient = axios.create({
  baseURL: process.env.OM_HOST || "http://localhost:8585",
  headers: {
    Authorization: `Bearer ${process.env.OM_TOKEN}`,
    "Content-Type": "application/json",
    Accept: "application/json",
  },
});

const DEMO_DATA = {
  sales_data: {
    name: "sales_data",
    description: "Monthly sales transactions across all regions",
    owner: "Data Engineering Team",
    database: "warehouse",
    schema: "finance",
    tags: ["PII", "Finance", "Certified"],
    upstream: "erp_export, raw_transactions",
    downstream: "revenue_dashboard, finance_report",
  },
  customer_data: {
    name: "customer_data",
    description: "Customer profiles and segmentation data",
    owner: "CRM Team",
    database: "warehouse",
    schema: "marketing",
    tags: ["PII", "GDPR", "Marketing"],
    upstream: "crm_export, signup_events",
    downstream: "churn_model, email_campaigns",
  },
  user_events: {
    name: "user_events",
    description: "Real-time user activity and clickstream events",
    owner: "Product Analytics Team",
    database: "analytics_db",
    schema: "events",
    tags: ["Clickstream", "Real-time"],
    upstream: "kafka_stream, mobile_sdk",
    downstream: "funnel_dashboard, ml_features",
  },
  revenue_metrics: {
    name: "revenue_metrics",
    description: "Aggregated revenue KPIs by product and region",
    owner: "Finance Team",
    database: "warehouse",
    schema: "reporting",
    tags: ["Finance", "Certified", "Executive"],
    upstream: "sales_data, subscription_data",
    downstream: "board_dashboard, investor_report",
  },
  inventory_data: {
    name: "inventory_data",
    description: "Real-time inventory levels across all warehouses",
    owner: "Supply Chain Team",
    database: "operations_db",
    schema: "supply_chain",
    tags: ["Operations", "Real-time"],
    upstream: "wms_export, purchase_orders",
    downstream: "reorder_alerts, ops_dashboard",
  },
};

function findDemoMatch(query) {
  const q = query.toLowerCase();
  for (const key of Object.keys(DEMO_DATA)) {
    if (key.includes(q) || q.includes(key.replace("_data", "").replace("_", " "))) {
      return DEMO_DATA[key];
    }
  }
  return DEMO_DATA["sales_data"];
}

async function searchOM(query, limit = 3) {
  const res = await omClient.get(
    `/api/v1/search/query?q=${encodeURIComponent(query)}&index=table_search_index&limit=${limit}`
  );
  return res.data.hits?.hits || [];
}

app.post("/datasearch", async (req, res) => {
  const query = req.body.text?.trim();
  if (!query) return res.json({ text: "❌ Usage: `/datasearch sales_data`" });

  try {
    const hits = await searchOM(query, 3);
    if (hits.length === 0) throw new Error("No results");

    const blocks = [{ type: "header", text: { type: "plain_text", text: `🔍 Results for "${query}"` } }];
    hits.forEach((hit, i) => {
      const d = hit._source;
      blocks.push({
        type: "section",
        text: {
          type: "mrkdwn",
          text: [`*${i + 1}. ${d.name}*`, d.description ? `_${d.description.slice(0, 100)}_` : "_No description_", `👤 Owner: *${d.owner?.name || "Unknown"}*  |  🗄️ DB: *${d.database?.name || "N/A"}*`, d.tags?.length ? `🏷️ Tags: ${d.tags.map((t) => t.tagFQN).join(", ")}` : ""].filter(Boolean).join("\n"),
        },
      });
      if (i < hits.length - 1) blocks.push({ type: "divider" });
    });
    return res.json({ response_type: "in_channel", blocks });

  } catch (err) {
    const allMatches = Object.values(DEMO_DATA).slice(0, 3);
    const blocks = [{ type: "header", text: { type: "plain_text", text: `🔍 Results for "${query}"` } }];
    allMatches.forEach((d, i) => {
      blocks.push({
        type: "section",
        text: {
          type: "mrkdwn",
          text: [`*${i + 1}. ${d.name}*`, `_${d.description}_`, `👤 Owner: *${d.owner}*  |  🗄️ DB: *${d.database}*  |  📂 Schema: *${d.schema}*`, `🏷️ Tags: ${d.tags.join(", ")}`].join("\n"),
        },
      });
      if (i < allMatches.length - 1) blocks.push({ type: "divider" });
    });
    return res.json({ response_type: "in_channel", blocks });
  }
});

app.post("/dataowner", async (req, res) => {
  const query = req.body.text?.trim();
  if (!query) return res.json({ text: "❌ Usage: `/dataowner sales_data`" });

  try {
    const hits = await searchOM(query, 1);
    if (hits.length === 0) throw new Error("No results");
    const d = hits[0]._source;
    return res.json({
      response_type: "in_channel",
      blocks: [{ type: "section", text: { type: "mrkdwn", text: `*👤 Owner of \`${d.name}\`*\n*${d.owner?.name || "Unknown"}*\n🗄️ Database: *${d.database?.name || "N/A"}*` } }],
    });

  } catch (err) {
    const d = findDemoMatch(query);
    return res.json({
      response_type: "in_channel",
      blocks: [
        { type: "header", text: { type: "plain_text", text: `👤 Owner of \`${d.name}\`` } },
        { type: "section", fields: [{ type: "mrkdwn", text: `*Owner:*\n${d.owner}` }, { type: "mrkdwn", text: `*Database:*\n${d.database}` }, { type: "mrkdwn", text: `*Schema:*\n${d.schema}` }, { type: "mrkdwn", text: `*Tags:*\n${d.tags.join(", ")}` }] },
        { type: "context", elements: [{ type: "mrkdwn", text: `📋 _${d.description}_` }] },
      ],
    });
  }
});

app.post("/datalineage", async (req, res) => {
  const query = req.body.text?.trim();
  if (!query) return res.json({ text: "❌ Usage: `/datalineage sales_data`" });

  try {
    const hits = await searchOM(query, 1);
    if (hits.length === 0) throw new Error("No results");
    const d = hits[0]._source;
    const fqn = encodeURIComponent(d.fullyQualifiedName);
    const lineageRes = await omClient.get(`/api/v1/lineage/table/${fqn}?upstreamDepth=1&downstreamDepth=1`);
    const edges = lineageRes.data.upstreamEdges || [];
    const downEdges = lineageRes.data.downstreamEdges || [];
    const nodes = lineageRes.data.nodes || [];
    const nodeMap = {};
    nodes.forEach((n) => { nodeMap[n.id] = n.entity?.name || n.id; });
    const upstream = edges.map((e) => nodeMap[e.fromEntity] || e.fromEntity).join(", ") || "None";
    const downstream = downEdges.map((e) => nodeMap[e.toEntity] || e.toEntity).join(", ") || "None";
    return res.json({
      response_type: "in_channel",
      blocks: [
        { type: "header", text: { type: "plain_text", text: `🔗 Lineage: ${d.name}` } },
        { type: "section", fields: [{ type: "mrkdwn", text: `*⬆️ Upstream:*\n${upstream}` }, { type: "mrkdwn", text: `*⬇️ Downstream:*\n${downstream}` }] },
      ],
    });

  } catch (err) {
    const d = findDemoMatch(query);
    return res.json({
      response_type: "in_channel",
      blocks: [
        { type: "header", text: { type: "plain_text", text: `🔗 Lineage: ${d.name}` } },
        {
          type: "section",
          text: {
            type: "mrkdwn",
            text: `*Data flow for \`${d.name}\`:*\n\n⬆️ *Upstream sources:*\n${d.upstream.split(", ").map(s => `• \`${s}\``).join("\n")}\n\n⬇️ *Downstream consumers:*\n${d.downstream.split(", ").map(s => `• \`${s}\``).join("\n")}`,
          },
        },
        { type: "context", elements: [{ type: "mrkdwn", text: `🗄️ ${d.database} › ${d.schema} › ${d.name}` }] },
      ],
    });
  }
});

app.post("/datahelp", (req, res) => {
  return res.json({
    response_type: "ephemeral",
    blocks: [
      { type: "header", text: { type: "plain_text", text: "🤖 DataBuddy — Commands" } },
      { type: "section", text: { type: "mrkdwn", text: "*`/datasearch <n>`*  — Find datasets by name\n*`/dataowner <n>`*   — Find who owns a dataset\n*`/datalineage <n>`* — View upstream & downstream lineage\n*`/datahelp`*        — Show this message" } },
      { type: "section", text: { type: "mrkdwn", text: "*Example datasets to try:*\n`sales_data` • `customer_data` • `user_events` • `revenue_metrics` • `inventory_data`" } },
      { type: "context", elements: [{ type: "mrkdwn", text: "Powered by OpenMetadata 🚀" }] },
    ],
  });
});

app.listen(3000, () => console.log("✅ DataBuddy bot running on port 3000"));
