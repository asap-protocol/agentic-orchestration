import type { Tool } from "./types"

export const builtInTools: Tool[] = [
  {
    id: "web-search",
    name: "web_search",
    description: "Search the web for current information",
    inputSchema: { query: { type: "string", description: "Search query" } },
    category: "web",
    simulated: true,
  },
  {
    id: "get-weather",
    name: "get_weather",
    description: "Get current weather for a location",
    inputSchema: { location: { type: "string", description: "City name" } },
    category: "data",
    simulated: true,
  },
  {
    id: "calculate",
    name: "calculate",
    description: "Perform mathematical calculations",
    inputSchema: { expression: { type: "string", description: "Math expression" } },
    category: "utility",
  },
  {
    id: "code-interpreter",
    name: "code_interpreter",
    description: "Execute Python code and return results",
    inputSchema: { code: { type: "string", description: "Python code to execute" } },
    category: "code",
    simulated: true,
  },
  {
    id: "file-search",
    name: "file_search",
    description: "Search through uploaded files",
    inputSchema: { query: { type: "string", description: "Search query" } },
    category: "data",
    simulated: true,
  },
]
