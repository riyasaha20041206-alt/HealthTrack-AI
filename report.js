
// =============================================
// HealthTrack-AI Report (Supabase version)
// =============================================

const SUPABASE_URL = window.HEALTHTRACK_SUPABASE_URL;
const SUPABASE_PUBLISHABLE_KEY = window.HEALTHTRACK_SUPABASE_KEY;

let supabaseClient;
let allWeeklyData = [];
let weeklyData = [];
let dayNumbers = [];
let totalDays = 0;
let reportType = "weekly";
let selectedDay = 0;

console.log("REPORT JS LOADED");

// =============================================
// 1. Helper functions
// =============================================

function getElement(id) {
    return document.getElementById(id);
}

function getNumber(value) {
    const number = Number(value);
    return Number.isFinite(number) ? number : 0;
}

function getBloodPressure(value) {
    const match = String(value || "").match(/\d+(\.\d+)?/);
    return match ? Number(match[0]) : 0;
}

function setText(id, value) {
    const element = getElement(id);
    if (element) element.textContent = value;
}

function showMessage(message) {
    const element = getElement("reportMessage");
    if (element) element.textContent = message;
}

// =============================================
// 2. Select report data
// =============================================

function selectReportData() {
    reportType = localStorage.getItem("reportType") || "weekly";

    if (totalDays < 7) {
        reportType = "daily";
    }

    selectedDay = Number(localStorage.getItem("selectedDay") || 0);

    selectedDay = Math.max(
        0,
        Math.min(selectedDay, Math.max(totalDays - 1, 0))
    );

    weeklyData = [];
    dayNumbers = [];

    if (totalDays > 0) {

        if (totalDays < 7) {

            weeklyData = [allWeeklyData[totalDays - 1]];
            dayNumbers = [totalDays];

        } else if (reportType === "daily") {

            weeklyData = [allWeeklyData[selectedDay]];
            dayNumbers = [selectedDay + 1];

        } else {

            weeklyData = allWeeklyData;
            dayNumbers = [1, 2, 3, 4, 5, 6, 7];
        }
    }
}

// =============================================
// 3. Report options and messages
// =============================================

function updateReportControls() {

    const reportOptions = getElement("reportOptions");
    const reportTypeSelect = getElement("reportType");
    const daySelect = getElement("daySelect");
    const nextDayBtn = getElement("nextDayBtn");

    if (reportOptions) {
        reportOptions.style.display =
            totalDays === 7 ? "block" : "none";
    }

    if (reportTypeSelect) {
        reportTypeSelect.value = reportType;
    }

    if (daySelect) {

        daySelect.innerHTML = "";

        allWeeklyData.forEach((day, index) => {

            const option = document.createElement("option");

            option.value = String(index);
            option.textContent = `Day ${index + 1}`;

            daySelect.appendChild(option);
        });

        daySelect.value = String(selectedDay);

        daySelect.style.display =
            totalDays === 7 && reportType === "daily"
                ? "inline-block"
                : "none";
    }

    if (totalDays === 0) {

        setText("reportTitle", "Health Report");
        setText("reportSubtitle", "Your health overview");
        setText("scoresTitle", "Health Scores");

        showMessage(
            "No health data found. Please enter your health data first."
        );

    } else {

        setText(
            "reportTitle",
            reportType === "weekly" && totalDays === 7
                ? "7-Day Health Report"
                : `Day ${dayNumbers[0] || totalDays} Health Report`
        );

        setText(
            "reportSubtitle",
            reportType === "weekly" && totalDays === 7
                ? "Your health overview for the last seven days"
                : "Your daily health overview"
        );

        setText(
            "scoresTitle",
            reportType === "weekly" && totalDays === 7
                ? "Weekly Health Scores"
                : "Daily Health Scores"
        );

        if (totalDays < 7) {

            showMessage(
                `Day ${totalDays} report is ready. Enter Day ${totalDays + 1} data next.`
            );

        } else if (reportType === "weekly") {

            showMessage("Your 7-day health report is ready.");

        } else {

            showMessage(
                `Showing Day ${selectedDay + 1} report. Choose another day above.`
            );
        }
    }

    if (nextDayBtn) {

        if (totalDays < 7) {

            nextDayBtn.textContent =
                totalDays === 0
                    ? "Enter Health Data"
                    : `Enter Day ${totalDays + 1} Data`;

            nextDayBtn.style.display = "inline-block";

        } else {

            nextDayBtn.style.display = "none";
        }

        nextDayBtn.onclick = () => {
            window.location.href = "Dashboard.html";
        };
    }

    if (reportTypeSelect) {

        reportTypeSelect.onchange = () => {

            localStorage.setItem(
                "reportType",
                reportTypeSelect.value
            );

            window.location.reload();
        };
    }

    if (daySelect) {

        daySelect.onchange = () => {

            localStorage.setItem(
                "selectedDay",
                daySelect.value
            );

            window.location.reload();
        };
    }
}

// =============================================
// 4. Calculate health scores
// =============================================

function calculateScores() {

    const scoreIds = [
        "healthScore",
        "waterScore",
        "sleepScore",
        "heartRateScore",
        "bloodSugarScore",
        "bloodPressureScore",
        "weightScore"
    ];

    if (weeklyData.length === 0) {

        scoreIds.forEach(id => setText(id, "--"));

        return;
    }

    const n = weeklyData.length;

    const goodWaterDays = weeklyData.filter(
        day => getNumber(day.waterIntake) >= 2
    ).length;

    const goodSleepDays = weeklyData.filter(
        day => getNumber(day.sleepHours) >= 7
    ).length;

    const goodHeartRateDays = weeklyData.filter(day => {

        const rate = getNumber(day.heartRate);

        return rate >= 60 && rate <= 100;

    }).length;

    const goodBloodSugarDays = weeklyData.filter(day => {

        const sugar = getNumber(day.bloodSugar);

        return sugar >= 70 && sugar <= 99;

    }).length;

    const goodBloodPressureDays = weeklyData.filter(day => {

        const parts = String(day.bloodPressure || "").split("/");

        const systolic = getBloodPressure(day.bloodPressure);

        const diastolic =
            parts.length > 1 ? getNumber(parts[1]) : 0;

        return (
            systolic >= 90 &&
            systolic <= 120 &&
            diastolic >= 60 &&
            diastolic <= 80
        );

    }).length;

    const validWeights = allWeeklyData
        .map(day => getNumber(day.weight))
        .filter(value => value > 0);

    const averageWeight = validWeights.length
        ? validWeights.reduce((sum, value) => sum + value, 0) /
          validWeights.length
        : 0;

    const goodWeightDays = weeklyData.filter(day => {

        const weight = getNumber(day.weight);

        return (
            weight > 0 &&
            averageWeight > 0 &&
            Math.abs(weight - averageWeight) <= 5
        );

    }).length;

    const waterScore = goodWaterDays / n * 20;
    const sleepScore = goodSleepDays / n * 20;
    const heartRateScore = goodHeartRateDays / n * 20;
    const bloodSugarScore = goodBloodSugarDays / n * 15;
    const bloodPressureScore = goodBloodPressureDays / n * 15;
    const weightScore = goodWeightDays / n * 10;

    const totalScore = Math.round(
        waterScore +
        sleepScore +
        heartRateScore +
        bloodSugarScore +
        bloodPressureScore +
        weightScore
    );

    setText("healthScore", `${totalScore} / 100`);
    setText("waterScore", `${Math.round(waterScore)} / 20`);
    setText("sleepScore", `${Math.round(sleepScore)} / 20`);
    setText("heartRateScore", `${Math.round(heartRateScore)} / 20`);
    setText("bloodSugarScore", `${Math.round(bloodSugarScore)} / 15`);
    setText("bloodPressureScore", `${Math.round(bloodPressureScore)} / 15`);
    setText("weightScore", `${Math.round(weightScore)} / 10`);
}

// =============================================
// 5. Draw charts
// =============================================

function createChart(containerId, label, values, unit = "") {

    const container = getElement(containerId);

    if (!container) return;

    const validValues = values.map(getNumber);

    if (validValues.length === 0) {

        container.innerHTML = "<p>No data available yet.</p>";

        return;
    }

    const width = 600;
    const height = 250;

    const left = 50;
    const right = 20;
    const top = 25;
    const bottom = 55;

    const chartWidth = width - left - right;
    const chartHeight = height - top - bottom;

    const maxValue = Math.max(...validValues, 1) * 1.15;
    const minValue = Math.min(0, ...validValues);

    const range = Math.max(maxValue - minValue, 1);

    const points = validValues.map((value, index) => {

        const x = validValues.length === 1
            ? left + chartWidth / 2
            : left + index * chartWidth / (validValues.length - 1);

        const y = top + chartHeight -
            ((value - minValue) / range) * chartHeight;

        return { x, y, value };
    });

    const polyline = points
        .map(point => `${point.x},${point.y}`)
        .join(" ");

    let svg = `
        <svg viewBox="0 0 ${width} ${height}"
             role="img"
             aria-label="${label} chart"
             style="width:100%;height:auto;display:block;">

            <text x="${left}" y="16"
                  font-size="13" fill="#333">${label}</text>

            <line x1="${left}" y1="${top + chartHeight}"
                  x2="${width - right}" y2="${top + chartHeight}"
                  stroke="#aaa" />

            <polyline points="${polyline}"
                      fill="none"
                      stroke="#8b5cf6"
                      stroke-width="3"
                      stroke-linejoin="round"
                      stroke-linecap="round" />
    `;

    points.forEach((point, index) => {

        svg += `
            <circle cx="${point.x}" cy="${point.y}" r="5"
                    fill="#ec4899" />

            <text x="${point.x}" y="${point.y - 10}"
                  text-anchor="middle"
                  font-size="11" fill="#333">
                ${point.value}${unit}
            </text>

            <text x="${point.x}" y="${height - 25}"
                  text-anchor="middle"
                  font-size="12" fill="#333">
                Day ${dayNumbers[index] || index + 1}
            </text>
        `;
    });

    svg += "</svg>";

    container.innerHTML = svg;
}

function createAllCharts() {

    createChart(
        "weightChart",
        "Weight",
        weeklyData.map(day => day.weight),
        " kg"
    );

    createChart(
        "waterChart",
        "Water Intake",
        weeklyData.map(day => day.waterIntake),
        " L"
    );

    createChart(
        "sleepChart",
        "Sleep",
        weeklyData.map(day => day.sleepHours),
        " hrs"
    );

    createChart(
        "heartRateChart",
        "Heart Rate",
        weeklyData.map(day => day.heartRate),
        " bpm"
    );

    createChart(
        "bloodSugarChart",
        "Blood Sugar",
        weeklyData.map(day => day.bloodSugar),
        ""
    );

    createChart(
        "bloodPressureChart",
        "Blood Pressure (systolic)",
        weeklyData.map(day => getBloodPressure(day.bloodPressure)),
        ""
    );
}

// =============================================
// 6. Generate AI-style health summary
// =============================================


function loadAIReport() {
    const healthSummaryElement = getElement("healthSummary");

    if (!healthSummaryElement) return;

    // Daily report
    if (reportType === "daily" && weeklyData.length === 1) {
        const day = weeklyData[0];

        healthSummaryElement.textContent = [
            `DAY ${dayNumbers[0] || selectedDay + 1} HEALTH SNAPSHOT`,
            `Weight: ${day.weight} kg`,
            `Blood pressure: ${day.bloodPressure || "Not recorded"} mmHg`,
            `Blood sugar: ${day.bloodSugar} mg/dL`,
            `Heart rate: ${day.heartRate} bpm`,
            `Water intake: ${day.waterIntake} L`,
            `Sleep: ${day.sleepHours} hours`,
            "",
            "Your 7-day summary will be available after saving all 7 days.",
            "This report is not a medical diagnosis."
        ].join("\n");

        return;
    }

    // Weekly report requires all 7 records
    if (allWeeklyData.length < 7) {
        healthSummaryElement.textContent =
            "Save all 7 days of health data to generate your weekly report.";
        return;
    }

    const valuesFor = key => allWeeklyData
        .map(day => Number(day[key]))
        .filter(value => Number.isFinite(value) && value > 0);

    const average = values =>
        values.length
            ? values.reduce((sum, value) => sum + value, 0) / values.length
            : null;

    const format = (value, unit = "") =>
        value === null ? "Not available" : `${value.toFixed(1)}${unit}`;

    const sleep = average(valuesFor("sleepHours"));
    const water = average(valuesFor("waterIntake"));
    const heartRate = average(valuesFor("heartRate"));
    const sugarValues = valuesFor("bloodSugar");
    const sugar = average(sugarValues);

    const weightValues = valuesFor("weight");
    const firstWeight = weightValues.length ? weightValues[0] : null;
    const lastWeight = weightValues.length
        ? weightValues[weightValues.length - 1]
        : null;

    const bpValues = allWeeklyData.map(day => {
        const match = String(day.bloodPressure || "")
            .match(/(\d{2,3})\s*\/\s*(\d{2,3})/);

        return match
            ? { systolic: Number(match[1]), diastolic: Number(match[2]) }
            : null;
    }).filter(Boolean);

    const avgSystolic = average(bpValues.map(bp => bp.systolic));
    const avgDiastolic = average(bpValues.map(bp => bp.diastolic));

    const summary = ["YOUR 7-DAY HEALTH SUMMARY", ""];
    const actions = [];

    // Sleep
    summary.push("1. Sleep Analysis");
    summary.push(`Average sleep: ${format(sleep, " hours/night")}`);

    if (sleep === null) {
        actions.push("Record your sleep duration every day.");
    } else if (sleep < 7) {
        summary.push("Your average sleep is below the usual adult recommendation.");
        actions.push("Try to maintain a regular sleep schedule.");
    } else if (sleep <= 9) {
        summary.push("Your average sleep is within the usual adult recommendation.");
        actions.push("Continue maintaining a consistent sleep routine.");
    } else {
        summary.push("Your recorded sleep duration is relatively high.");
        actions.push("Review your sleep quality.");
    }

    // Water
    summary.push("", "2. Water Intake");
    summary.push(`Average intake: ${format(water, " L/day")}`);

    if (water === null) {
        actions.push("Record your daily water intake.");
    } else if (water < 2) {
        actions.push("Review your daily fluid intake according to your needs.");
    } else {
        actions.push("Continue tracking your water intake.");
    }

    // Heart rate
    summary.push("", "3. Heart Rate");
    summary.push(`Average: ${format(heartRate, " bpm")}`);

    if (heartRate === null) {
        actions.push("Record your heart rate consistently.");
    } else if (heartRate < 60 || heartRate > 100) {
        actions.push("Repeat the measurement at rest and discuss persistently unusual readings with a healthcare professional.");
    } else {
        actions.push("Continue tracking your resting heart rate.");
    }

    // Blood sugar
    summary.push("", "4. Blood Sugar");
    summary.push(`Average: ${format(sugar, " mg/dL")}`);
    summary.push("Interpretation depends on whether readings were fasting, after meals or random.");

    if (sugar === null) {
        actions.push("Record blood sugar readings when available.");
    } else {
        actions.push("Record the timing of each blood sugar test.");
    }

    // Blood pressure
    summary.push("", "5. Blood Pressure");

    if (bpValues.length) {
        summary.push(
            `Average BP: ${format(avgSystolic)} / ${format(avgDiastolic)} mmHg`
        );
    } else {
        summary.push("No readable blood pressure values found.");
        actions.push('Enter BP in a format such as "120/80".');
    }

    // Weight
    summary.push("", "6. Weight Tracking");

    if (firstWeight !== null && lastWeight !== null) {
        const change = lastWeight - firstWeight;

        summary.push(`First recorded: ${format(firstWeight, " kg")}`);
        summary.push(`Last recorded: ${format(lastWeight, " kg")}`);
        summary.push(`Recorded change: ${change > 0 ? "+" : ""}${format(change, " kg")}`);
    } else {
        summary.push("Not enough valid weight readings to compare.");
    }

    // Action plan
    summary.push("", "YOUR PERSONAL ACTION PLAN", "");

    [...new Set(actions)].forEach((action, index) => {
        summary.push(`${index + 1}. ${action}`);
    });

    summary.push(
        "",
        "Note: This is an automated tracking summary, not a diagnosis."
    );

    // Include saved AI service result, if available
    let aiText = "";

    try {
        const raw = localStorage.getItem(
            `healthAnalysis_${window.__healthTrackUserId || ""}`
        );

        const saved = raw ? JSON.parse(raw) : null;
        const result = saved?.result;

        let rawText = "";

        if (Array.isArray(result?.content)) {
            rawText = result.content
                .map(item => item.text || "")
                .filter(Boolean)
                .join("\n");
        } else if (typeof result === "string") {
            rawText = result;
        }

        if (rawText) {
            try {
                const parsed = JSON.parse(rawText);
                aiText = parsed.aiSummary || parsed.analysisText ||
                    parsed.message || rawText;

                if (Array.isArray(parsed.recommendations)) {
                    aiText += "\n\nRecommendations:\n- " +
                        parsed.recommendations.join("\n- ");
                }
            } catch {
                aiText = rawText;
            }
        }
    } catch (error) {
        console.warn("Could not read AI analysis:", error);
    }

    healthSummaryElement.textContent =
        summary.join("\n") +
        (aiText ? "\n\nAI SERVICE ANALYSIS\n\n" + aiText : "");
}



// =============================================
// 7. Download report as PDF
// =============================================

function setupPDFDownload() {

    const downloadBtn = getElement("downloadBtn");

    if (!downloadBtn) return;

    downloadBtn.onclick = async () => {

        if (!window.html2canvas || !window.jspdf) {
            alert("PDF libraries did not load. Check your internet connection and try again.");
            return;
        }

        const reportElement =
            document.querySelector(".report-container") ||
            document.querySelector("main") ||
            document.body;

        const originalText = downloadBtn.textContent;

        try {

            downloadBtn.disabled = true;
            downloadBtn.textContent = "Generating PDF...";

            const canvas = await window.html2canvas(reportElement, {
                scale: 2,
                useCORS: true,
                backgroundColor: "#ffffff"
            });

            const imageData = canvas.toDataURL("image/png");

            const { jsPDF } = window.jspdf;

            const pdf = new jsPDF("p", "mm", "a4");

            const pageWidth = pdf.internal.pageSize.getWidth();
            const pageHeight = pdf.internal.pageSize.getHeight();

            const imageHeight =
                canvas.height * pageWidth / canvas.width;

            let heightLeft = imageHeight;
            let position = 0;

            pdf.addImage(
                imageData,
                "PNG",
                0,
                position,
                pageWidth,
                imageHeight
            );

            heightLeft -= pageHeight;

            while (heightLeft > 0) {

                position = heightLeft - imageHeight;

                pdf.addPage();

                pdf.addImage(
                    imageData,
                    "PNG",
                    0,
                    position,
                    pageWidth,
                    imageHeight
                );

                heightLeft -= pageHeight;
            }

            const filename =
                totalDays === 7 && reportType === "weekly"
                    ? "HealthTrack-AI-Weekly-Report.pdf"
                    : `HealthTrack-AI-Day-${dayNumbers[0] || totalDays}-Report.pdf`;

            pdf.save(filename);

        } catch (error) {

            console.error("PDF download error:", error);

            alert("Could not generate the PDF. Please try again.");

        } finally {

            downloadBtn.textContent =
                originalText || "Download PDF";

            downloadBtn.disabled = false;
        }
    };
}

// =============================================
// 8. Load logged-in user's data from Supabase
// =============================================

async function loadUserDataAndReport() {

    try {

        if (!window.supabase) {
            throw new Error(
                "Supabase library did not load. Check the Supabase script in report.html."
            );
        }

        if (
            !SUPABASE_PUBLISHABLE_KEY ||
            SUPABASE_PUBLISHABLE_KEY === ""
        ) {
            throw new Error(
                "Please add your Supabase sb_publishable key in report.js."
            );
        }

        supabaseClient = window.supabase.createClient(
            SUPABASE_URL,
            SUPABASE_PUBLISHABLE_KEY
        );

        const {
            data: userData,
            error: userError
        } = await supabaseClient.auth.getUser();

        if (userError) throw userError;

        const user = userData.user;

        if (!user) {
            window.location.href = "Login.html";
            return;
        }
        window.__healthTrackUserId = user.id;

        const { data, error } = await supabaseClient
            .from("health_records")
            .select(
                "id, user_id, record_date, weight, blood_pressure, blood_sugar, heart_rate, water_intake, sleep_hours"
            )
            .eq("user_id", user.id)
            .order("record_date", { ascending: false })
            .limit(7);

        if (error) throw error;

        allWeeklyData = (data || []).reverse().map(row => ({

            date: row.record_date,
            weight: row.weight,
            bloodPressure: row.blood_pressure,
            bloodSugar: row.blood_sugar,
            heartRate: row.heart_rate,
            waterIntake: row.water_intake,
            sleepHours: row.sleep_hours

        }));

        totalDays = allWeeklyData.length;

        // Supabase is the source of truth.
        // This local copy is only for compatibility with existing page features.
        localStorage.setItem(
            "weeklyData",
            JSON.stringify(allWeeklyData)
        );

        selectReportData();

        updateReportControls();

        calculateScores();

        createAllCharts();

        loadAIReport();

        setupPDFDownload();
        const logout = document.createElement("button");
        logout.type = "button"; logout.textContent = "Log out";
        logout.style.cssText = "position:fixed;top:14px;right:14px;z-index:1000;padding:9px 16px;border:0;border-radius:8px;background:#173b73;color:white;cursor:pointer";
        logout.onclick = async () => { await supabaseClient.auth.signOut(); localStorage.removeItem("weeklyData"); window.location.href = "Login.html"; };
        document.body.appendChild(logout);

        console.log("User report data loaded:", allWeeklyData);

    } catch (error) {

        console.error("Report loading error:", error);

        showMessage(
            `Could not load your report: ${error.message || "Unknown error"}`
        );
    }
}

// =============================================
// 9. Start report after page loads
// =============================================

if (document.readyState === "loading") {

    document.addEventListener(
        "DOMContentLoaded",
        loadUserDataAndReport
    );

} else {

    loadUserDataAndReport();
}
