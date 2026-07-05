import { defineMcp } from "@lovable.dev/mcp-js";
import listMarketplaceListings from "./tools/list-marketplace-listings";
import getPlatformStatus from "./tools/get-platform-status";

export default defineMcp({
  name: "canada-coin-token-mcp",
  title: "Canada Coin Token MCP",
  version: "0.1.0",
  instructions:
    "Read-only tools for the Canada Coin Token pilot platform. Use `list_marketplace_listings` to browse active listings and `get_platform_status` to check current pilot/feature flags.",
  tools: [listMarketplaceListings, getPlatformStatus],
});
