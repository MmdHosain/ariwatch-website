# Ariwatch Catalog MCP Server

Model Context Protocol (MCP) server for managing Ariwatch products with a scoped `staff_catalog` Agent API Key (`aw_agent_...`).

## 1. Create an Agent API Key

1. Sign in to the Ariwatch Admin Panel as a full administrator (`admin`).
2. Open **AI Agent Keys** (`/[lang]/admin/agent-keys`).
3. Create a key (e.g. `Antigravity Catalog Agent`) and copy the `aw_agent_...` token shown once.

Keys are strictly limited to the `staff_catalog` permission:
- Allowed: list, create, update, delete watches & variants, manage stock/sale prices, list/add competitive prices, bulk catalog import, original watch demand reports & draft creation, marketing intelligence reports, and multi-source competitor signals.
- Denied (`403`): orders, customer inquiries, sales reports, users/roles, store settings, discount codes, blog, agent key management.

## 2. Remote MCP (Recommended — Zero Install)

The Ariwatch backend exposes a built-in **Streamable HTTP** MCP endpoint at `https://api.ariwatch.ir/mcp` (and also via the storefront proxy at `https://ariwatch.ir/api/mcp`). Admins do **not** need the repository, local files, or Node.js.

Add the snippet shown in the Admin Panel to your MCP client (`mcp_config.json` in Antigravity, Claude, or Cursor):

```json
{
  "mcpServers": {
    "ariwatch-catalog": {
      "url": "https://api.ariwatch.ir/mcp",
      "headers": {
        "Authorization": "Bearer aw_agent_your_48_hex_token_here"
      }
    }
  }
}
```

## 3. Optional Local Stdio Fallback (`mcp/index.mjs`)

If you prefer running the zero-dependency stdio bridge locally (requires Node.js and the `mcp/` folder):

```json
{
  "mcpServers": {
    "ariwatch-catalog": {
      "command": "node",
      "args": ["/path/to/ariwatch-website/mcp/index.mjs"],
      "env": {
        "ARIWATCH_API_URL": "https://api.ariwatch.ir",
        "ARIWATCH_AGENT_KEY": "aw_agent_your_48_hex_token_here"
      }
    }
  }
}
```

## 4. Available MCP Tools (15 Tools)

- **Catalog & Pricing:** `verify_agent_access`, `list_watches`, `get_watch`, `create_watch`, `update_watch`, `delete_watch`, `list_competitive_prices`, `add_competitive_price`.
- **Original Watch Demand (Spec 009):** `get_demand_report`, `update_demand_request`, `create_original_draft_from_demand`.
- **Marketing & Competitor Intelligence (Spec 010):** `get_marketing_report`, `list_competitor_signals`, `upsert_competitor_signals`, `delete_competitor_signal`.

For local CLI scripts (`run.cjs`, `market-intel.cjs`) and the stdio MCP fallback (`mcp/index.mjs`), `ARIWATCH_AGENT_KEY` and `ARIWATCH_API_URL` are automatically loaded from the gitignored root `.env` file when not already set in the environment.

## 5. Direct REST API Usage (without MCP)

Any HTTP-capable AI agent or script can pass the key directly as a `Bearer` token:

```bash
curl -X POST https://api.ariwatch.ir/api/watches \
  -H "Authorization: Bearer aw_agent_..." \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Rolex Submariner Date",
    "description": "Automatic stainless steel diver watch",
    "price": 12500000,
    "imageUrl": "https://example.com/submariner.jpg",
    "category": "highcopy",
    "stockQuantity": 5
  }'
```
