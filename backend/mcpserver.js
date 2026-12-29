import "dotenv/config";
import { GoogleGenAI } from "@google/genai";

import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";

if (!process.env.GEMINI_API_KEY) {
    throw new Error("GEMINI_API_KEY is missing in environment variables.");
}

const ai = new GoogleGenAI({
    apiKey: process.env.GEMINI_API_KEY
});

const server = new McpServer({
    name: "HealthTrack AI",
    version: "1.0.0"
});

server.registerTool(
    "analyze_health",
    {
        description: "Analyze 7-day health data and provide health insights",

        inputSchema: {
            healthData: z.array(
                z.object({
                    weight: z.number(),
                    bloodPressure: z.string(),
                    bloodSugar: z.number(),
                    heartRate: z.number(),
                    waterIntake: z.number(),
                    sleepHours: z.number()
                })
            )
        }
    },

    async ({ healthData }) => {

        console.error("Health data received by MCP:", healthData);

        if (healthData.length !== 7) {
            throw new Error("Exactly 7 days of health data are required.");
        }

        // WATER ANALYSIS
        const goodWaterDays =
            healthData.filter(day => day.waterIntake >= 2).length;

        // SLEEP ANALYSIS
        const goodSleepDays =
            healthData.filter(day => day.sleepHours >= 7).length;

        // HEART RATE ANALYSIS
        const goodHeartRateDays =
            healthData.filter(day =>
                day.heartRate >= 60 && day.heartRate <= 100
            ).length;

        // BLOOD SUGAR ANALYSIS
        const goodBloodSugarDays =
            healthData.filter(day =>
                day.bloodSugar >= 70 && day.bloodSugar <= 99
            ).length;

        // BLOOD PRESSURE ANALYSIS
        const goodBloodPressureDays =
            healthData.filter(day => {
                const bp = day.bloodPressure.split("/");
                const systolic = Number(bp[0]);
                const diastolic = Number(bp[1]);

                return systolic >= 90 && systolic <= 120 &&
                    diastolic >= 60 && diastolic <= 80;
            }).length;

        // WEIGHT ANALYSIS
        const totalDays = healthData.length;

        const averageWeight =
            healthData.reduce((sum, day) => sum + day.weight, 0) / totalDays;

        const goodWeightDays =
            healthData.filter(day =>
                Math.abs(day.weight - averageWeight) <= 5
            ).length;

        // HEALTH SCORE
        const waterScore = goodWaterDays / totalDays * 20;
        const sleepScore = goodSleepDays / totalDays * 20;
        const heartRateScore = goodHeartRateDays / totalDays * 20;
        const bloodSugarScore = goodBloodSugarDays / totalDays * 15;
        const bloodPressureScore = goodBloodPressureDays / totalDays * 15;
        const weightScore = goodWeightDays / totalDays * 10;

        const healthScore = Math.round(
            waterScore +
            sleepScore +
            heartRateScore +
            bloodSugarScore +
            bloodPressureScore +
            weightScore
        );

        // RULE-BASED RECOMMENDATIONS
        const recommendations = [];

        if (waterScore < 20)
            recommendations.push("Try to maintain adequate daily hydration.");

        if (sleepScore < 20)
            recommendations.push("Try to maintain a consistent sleep routine.");

        if (heartRateScore < 20)
            recommendations.push("Continue monitoring your heart rate.");

        if (bloodSugarScore < 15)
            recommendations.push("Keep a record of blood sugar readings and discuss unusual readings with a healthcare professional.");

        if (bloodPressureScore < 15)
            recommendations.push("Continue monitoring blood pressure readings.");

        if (weightScore < 10)
            recommendations.push("Monitor weight trends consistently.");

        if (recommendations.length === 0) {
            recommendations.push(
                "Your tracked indicators remained within the configured reference ranges during this week."
            );
        }

        // GEMINI AI HEALTH SUMMARY
        const prompt = `
You are a health and wellness assistant for HealthTrack AI.

Analyze the following 7-day health tracking data.

Provide:
1. A short personalized weekly health summary.
2. Three to five practical wellness suggestions.

Rules:
- Do not diagnose diseases.
- Do not prescribe medicines.
- Do not claim that readings prove a person is healthy or unhealthy.
- Explain that reference ranges are only general tracking guides.
- Encourage professional advice for concerning or unusual readings.
- Use simple, understandable English.
- Keep the response concise.

Health data:
${JSON.stringify(healthData)}

Calculated health score: ${healthScore}/100

Scores:
Water: ${waterScore.toFixed(1)}/20
Sleep: ${sleepScore.toFixed(1)}/20
Heart rate: ${heartRateScore.toFixed(1)}/20
Blood sugar: ${bloodSugarScore.toFixed(1)}/15
Blood pressure: ${bloodPressureScore.toFixed(1)}/15
Weight: ${weightScore.toFixed(1)}/10
`;

        const response = await ai.models.generateContent({
            model: "gemini-3.5-flash-lite",
            contents: prompt
        });

        const aiSummary = response.text || 
            "Personalized AI summary could not be generated.";

        console.error("Gemini summary generated successfully.");

        // RETURN RESULT
        const result = {
            message: "7-day health analysis completed",
            days: totalDays,
            healthScore,
            averageWeight: Number(averageWeight.toFixed(1)),

            scores: {
                water: Number(waterScore.toFixed(1)),
                sleep: Number(sleepScore.toFixed(1)),
                heartRate: Number(heartRateScore.toFixed(1)),
                bloodSugar: Number(bloodSugarScore.toFixed(1)),
                bloodPressure: Number(bloodPressureScore.toFixed(1)),
                weight: Number(weightScore.toFixed(1))
            },

            analysis: {
                goodWaterDays,
                goodSleepDays,
                goodHeartRateDays,
                goodBloodSugarDays,
                goodBloodPressureDays,
                goodWeightDays
            },

            recommendations,
            aiSummary
        };

        return {
            content: [
                {
                    type: "text",
                    text: JSON.stringify(result)
                }
            ]
        };
    }
);

const transport = new StdioServerTransport();
await server.connect(transport);
