import express from "express";
import cors from "cors";

import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";

const app = express();

app.use(cors());
app.use(express.json());
console.log("================================");
console.log("OPENAI KEY AVAILABLE:", Boolean(process.env.OPENAI_API_KEY));
console.log("================================");



const mcpClient = new Client({
    name: "HealthTrack AI Backend",
    version: "1.0.0"
});

const transport = new StdioClientTransport({
    command: "node",
    args: ["mcpserver.js"],
    env: process.env
});

await mcpClient.connect(transport);

console.log("Connected to HealthTrack AI MCP Server");




app.get("/", (req, res) => {
    res.send("HealthTrack AI Backend is Running!");
});




app.post("/analyze", async (req, res) => {

    try {

        const healthData = req.body.healthData;

console.log("Health Data Received:", healthData);


   
        const result = await mcpClient.callTool({
            name: "analyze_health",
            arguments: {
                healthData: healthData
            }
        });


        console.log("MCP Result:", result);


        res.json({
            message: "Health analysis completed successfully!",
            result: result
        });

    } catch (error) {

        console.error("MCP Error:", error);

        res.status(500).json({
            message: "Health analysis failed",
            error: error.message
        });

    }

});



const PORT = process.env.PORT || 5000;

app.listen(PORT, "0.0.0.0", () => {
    console.log(`HealthTrack AI server running on port ${PORT}`);
});