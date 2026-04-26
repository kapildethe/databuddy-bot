# 🤖 DataBuddy — OpenMetadata Slack Bot

> A Slack bot that brings OpenMetadata directly into your team's workflow — search datasets, find owners, and explore data lineage without leaving Slack.

---

## 🏆 Built for WeMakeDevs × OpenMetadata Hackathon

**Track:** Community & Comms Apps

---

## 💡 Problem

Data teams waste time jumping between tools to answer basic questions:
- *"Who owns this dataset?"*
- *"Where does this data come from?"*
- *"Which tables are related to sales_data?"*

With DataBuddy, your team gets answers instantly inside Slack — where they already work.

---

## ✨ Features

| Command | Description |
|---|---|
| `/datasearch <name>` | Search datasets in OpenMetadata by name |
| `/dataowner <name>` | Find who owns a dataset |
| `/datalineage <name>` | View upstream & downstream data lineage |
| `/datahelp` | Show all available commands |

---

## 🏗️ Architecture

```
Slack User types /datasearch sales_data
        ↓
Slack sends POST request to DataBuddy server
        ↓
Node.js (Express) server receives request
        ↓
Calls OpenMetadata REST API
        ↓
Formats response using Slack Block Kit
        ↓
Returns rich response to Slack channel
```

---

## 🛠️ Tech Stack

- **Runtime:** Node.js
- **Framework:** Express.js
- **OpenMetadata:** REST API (`/api/v1/search`, `/api/v1/lineage`)
- **Slack:** Slash Commands + Block Kit
- **Tunnel:** ngrok (for local development)

---

## 🚀 Setup & Installation

### Prerequisites
- Node.js v18+
- Docker Desktop
- Slack workspace (admin access)
- ngrok account (free)

### 1. Clone the repo
```bash
git clone https://github.com/kapildethe/databuddy-bot
cd databuddy-bot
```

### 2. Install dependencies
```bash
npm install
```

### 3. Start OpenMetadata
```bash
docker compose up -d
```
Wait ~2 minutes, then open `http://localhost:8585` (login: `admin` / `admin`)

### 4. Get OpenMetadata Bot Token
1. Go to `http://localhost:8585`
2. Settings → Bots → Add Bot
3. Set token expiry to **Never**
4. Copy the JWT token

### 5. Configure environment
```bash
cp .env.example .env
```
Edit `.env`:
```env
OM_HOST=http://localhost:8585
OM_TOKEN=your-jwt-token-here
```

### 6. Run the server
```bash
node server.js
# ✅ DataBuddy bot running on port 3000
```

### 7. Expose with ngrok
```bash
ngrok http 3000
# Copy the https://xxxx.ngrok-free.app URL
```

### 8. Set up Slack App
1. Go to [https://api.slack.com/apps](https://api.slack.com/apps)
2. Create New App → From Scratch → Name: `DataBuddy`
3. Click **Slash Commands** → Create New Command for each:

| Command | Request URL |
|---|---|
| `/datasearch` | `https://your-ngrok-url/datasearch` |
| `/dataowner` | `https://your-ngrok-url/dataowner` |
| `/datalineage` | `https://your-ngrok-url/datalineage` |
| `/datahelp` | `https://your-ngrok-url/datahelp` |

4. Install App to Workspace → Allow

---

## 📸 Demo

### `/datasearch sales_data`
Searches OpenMetadata and returns matching datasets with owner, database, schema and tags.

### `/dataowner customer_data`
Returns the team that owns the dataset along with database and schema info.

### `/datalineage user_events`
Shows upstream sources and downstream consumers for any dataset.

### `/datahelp`
Lists all available commands with example dataset names to try.

---

## 📁 Project Structure

```
databuddy-bot/
├── server.js          # Main Express server + all slash command handlers
├── .env               # Environment variables (not committed)
├── .env.example       # Template for environment setup
├── .gitignore         # Ignores node_modules and .env
├── package.json       # Dependencies
└── README.md          # This file
```

---

## 🔌 OpenMetadata API Endpoints Used

| Endpoint | Purpose |
|---|---|
| `GET /api/v1/search/query` | Search datasets by name |
| `GET /api/v1/lineage/table/{fqn}` | Get upstream/downstream lineage |
| `GET /api/v1/tables` | List available tables |

---

## 🔮 Future Improvements

- [ ] Slack signature verification for security
- [ ] `/dataquality` command for test case results
- [ ] `/dataalert` — webhook-based real-time alerts for pipeline failures
- [ ] Support for multiple workspaces
- [ ] Interactive buttons to explore related datasets

---

## 👨‍💻 Author

Built with ❤️ for the WeMakeDevs × OpenMetadata Hackathon 2026
