# Ariwatch Catalog MCP Server

Zero-dependency Model Context Protocol (MCP) server for managing Ariwatch products with a scoped `staff_catalog` Agent API Key.

## 1. Create an Agent API Key

1. Sign in to the Ariwatch Admin Panel as a full administrator (`admin`).
2. Open **AI Agent Keys** (`/[lang]/admin/agent-keys`).
3. Create a key (e.g. `Antigravity Catalog Agent`) and copy the `aw_agent_...` token shown once.

Keys are strictly limited to the `staff_catalog` permission:
- Allowed: list, create, update, delete watches & variants, manage stock/sale prices, list/add competitive prices, bulk catalog import.
- Denied (`403`): orders, customer inquiries, sales reports, users/roles, store settings, discount codes, blog, agent key management.

## 2. Connect from Antigravity / Claude Desktop / Cursor

Add the following to your MCP client configuration (replace the path and key):

```json
{
  "mcpServers": {
    "ariwatch-catalog": {
      "command": "node",
      "args": ["d:/Ariwatch/website/mcp/index.mjs"],
      "env": {
        "ARIWATCH_API_URL": "https://api.ariwatch.ir",
        "ARIWATCH_AGENT_KEY": "aw_agent_your_48_hex_token_here"
      }
    }
  }
}
```

## 3. Direct REST API Usage (without MCP)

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
