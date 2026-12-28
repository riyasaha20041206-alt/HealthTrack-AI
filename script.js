
(() => {
  const client = window.supabase.createClient(
    window.HEALTHTRACK_SUPABASE_URL,
    window.HEALTHTRACK_SUPABASE_KEY
  );

  const $ = id => document.getElementById(id);

  const form = $("healthForm");
  const saveBtn = $("saveBtn");
  const status = $("statusMessage");
  const dayIndicator = $("dayIndicator");
  const postSave = $("postSaveOptions");
  const savedMessage = $("savedMessage");
  const viewBtn = $("viewReportsBtn");
  const nextBtn = $("nextDayInputBtn");

  let user = null;
  let records = [];

  const say = message => {
    if (status) status.textContent = message;
  };

  const todayLocal = () => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  };

  const mapRow = r => ({
    id: r.id,
    dayNumber: Number(r.day_number),
    date: r.record_date,
    weight: Number(r.weight),
    bloodPressure: r.blood_pressure,
    bloodSugar: Number(r.blood_sugar),
    heartRate: Number(r.heart_rate),
    waterIntake: Number(r.water_intake),
    sleepHours: Number(r.sleep_hours)
  });

  function render() {
    const count = records.length;
    const complete = count >= 7;

    if (dayIndicator) {
      dayIndicator.textContent = complete
        ? "All 7 days completed"
        : `Entering Day ${count + 1}`;
    }

    if (form) form.hidden = complete;

    if (postSave) postSave.hidden = count === 0;

    if (savedMessage) {
      savedMessage.textContent = complete
        ? "Your 7 days of health data are complete!"
        : `${count} day(s) saved successfully.`;
    }

    if (viewBtn) {
      viewBtn.textContent = complete
        ? "View 7-Day Report"
        : "View Saved Report";
    }

    if (nextBtn) {
      nextBtn.hidden = complete;
      nextBtn.textContent = count === 0
        ? "Enter Day 1 Data"
        : `Enter Day ${count + 1}`;
    }

    const score = $("healthScore");

    if (score) {
      if (!count) {
        score.textContent = "-- / 100";
      } else {
        const water = records.filter(x => x.waterIntake >= 2).length / count * 20;
        const sleep = records.filter(x => x.sleepHours >= 7).length / count * 20;
        const heart = records.filter(x => x.heartRate >= 60 && x.heartRate <= 100).length / count * 20;

        const sugar = records.filter(x =>
          x.bloodSugar >= 70 && x.bloodSugar <= 99
        ).length / count * 15;

        const bp = records.filter(x => {
          const p = String(x.bloodPressure || "").split("/").map(Number);
          return p.length === 2 &&
            p[0] >= 90 && p[0] <= 120 &&
            p[1] >= 60 && p[1] <= 80;
        }).length / count * 15;

        const weights = records.map(x => x.weight).filter(x => x > 0);
        const mean = weights.length
          ? weights.reduce((a, b) => a + b, 0) / weights.length
          : 0;

        const weight = weights.length
          ? weights.filter(x => Math.abs(x - mean) <= 5).length / count * 10
          : 0;

        score.textContent = `${Math.round(water + sleep + heart + sugar + bp + weight)} / 100`;

        [
          ["waterScore", water, 20],
          ["sleepScore", sleep, 20],
          ["heartRateScore", heart, 20],
          ["bloodSugarScore", sugar, 15],
          ["bloodPressureScore", bp, 15],
          ["weightScore", weight, 10]
        ].forEach(([id, value, max]) => {
          if ($(id)) $(id).textContent = `${value.toFixed(1)} / ${max}`;
        });
      }
    }
  }

  async function load() {
    const { data, error } = await client.auth.getUser();

    if (error || !data.user) {
      window.location.href = "Login.html";
      return;
    }

    user = data.user;

    const { data: rows, error: dbError } = await client
      .from("health_records")
      .select("id,user_id,day_number,record_date,weight,blood_pressure,blood_sugar,heart_rate,water_intake,sleep_hours")
      .eq("user_id", user.id)
      .order("day_number", { ascending: true })
      .limit(7);

    if (dbError) {
      say(`Could not load saved data: ${dbError.message}`);
      return;
    }

    records = (rows || []).map(mapRow);

    localStorage.setItem(`weeklyData_${user.id}`, JSON.stringify(records));
    localStorage.setItem("weeklyData", JSON.stringify(records));

    render();
  }

  if (form) {
    form.addEventListener("submit", async event => {
      event.preventDefault();

      if (!user) {
        say("Please log in again.");
        return;
      }

      if (records.length >= 7) {
        say("All 7 days are complete.");
        return;
      }

      const bp = $("bloodPressure").value.trim();

      const values = {
        weight: Number($("weight").value),
        bloodPressure: bp,
        bloodSugar: Number($("bloodSugar").value),
        heartRate: Number($("heartRate").value),
        waterIntake: Number($("waterIntake").value),
        sleepHours: Number($("sleepHours").value)
      };

      if (Object.entries(values).some(([key, value]) =>
        key !== "bloodPressure" && !Number.isFinite(value)
      )) {
        say("Please enter valid values in every field.");
        return;
      }

      if (!/^\d{2,3}\s*\/\s*\d{2,3}$/.test(bp)) {
        say("Enter blood pressure like 120/80.");
        return;
      }

      const dayNumber = records.length + 1;
      const date = todayLocal();

      saveBtn.disabled = true;
      say(`Saving Day ${dayNumber}...`);

      try {
        const row = {
          user_id: user.id,
          day_number: dayNumber,
          record_date: date,
          weight: values.weight,
          blood_pressure: bp,
          blood_sugar: values.bloodSugar,
          heart_rate: values.heartRate,
          water_intake: values.waterIntake,
          sleep_hours: values.sleepHours
        };

        const { data: inserted, error } = await client
          .from("health_records")
          .insert(row)
          .select()
          .single();

        if (error) throw error;

        records.push(mapRow(inserted));

        localStorage.setItem(`weeklyData_${user.id}`, JSON.stringify(records));
        localStorage.setItem("weeklyData", JSON.stringify(records));

        form.reset();

        if (records.length === 7) {
          say("All 7 days saved. Generating AI analysis...");

          localStorage.setItem("reportType", "weekly");

          try {
            const response = await fetch(
              "https://healthtrack-ai-oydh.onrender.com/analyze",
              {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                  healthData: records.map(({ date, dayNumber, ...d }) => d)
                })
              }
            );

            if (!response.ok) {
              throw new Error(`AI service returned ${response.status}`);
            }

            const result = await response.json();

            localStorage.setItem(
              `healthAnalysis_${user.id}`,
              JSON.stringify(result)
            );

            localStorage.setItem("healthAnalysis", JSON.stringify(result));

            say("All 7 days saved and AI analysis completed.");
          } catch (aiError) {
            console.error(aiError);
            say("7 days saved. AI analysis is temporarily unavailable.");
          }
        } else {
          localStorage.setItem("reportType", "daily");
          localStorage.setItem("selectedDay", String(records.length - 1));
          say(`Day ${dayNumber} saved successfully!`);
        }

        render();

      } catch (error) {
        console.error(error);
        say(`Could not save data: ${error.message}`);
      } finally {
        saveBtn.disabled = false;
      }
    });
  }

  if (viewBtn) {
    viewBtn.addEventListener("click", () => {
      if (!records.length) {
        say("Save your first day of data before opening a report.");
        return;
      }

      localStorage.setItem(
        "reportType",
        records.length === 7 ? "weekly" : "daily"
      );

      localStorage.setItem("selectedDay", String(records.length - 1));

      window.location.href = "report.html";
    });
  }

  if (nextBtn) {
    nextBtn.addEventListener("click", () => {
      if (records.length >= 7) return;

      if (form) {
        form.hidden = false;
        form.reset();
        $("weight")?.focus();
        say(`Enter Day ${records.length + 1} health data.`);
      }
    });
  }

  const logout = document.createElement("button");
  logout.type = "button";
  logout.textContent = "Log out";
  logout.style.cssText =
    "position:fixed;top:14px;right:14px;z-index:1000;padding:9px 16px;border:0;border-radius:8px;background:#173b73;color:white;cursor:pointer";

  logout.addEventListener("click", async () => {
    await client.auth.signOut();
    localStorage.removeItem("weeklyData");
    window.location.href = "Login.html";
  });

  document.body.appendChild(logout);

  load().catch(error => {
    console.error(error);
    say(error.message);
  });
})();
