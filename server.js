const express = require("express");
const axios = require("axios");
const cheerio = require("cheerio");
const cors = require("cors");

const app = express();
app.use(cors());

const PORT = process.env.PORT || 3000;

const URL = "https://chernigiv.energy-ua.info/grafik/ГОРОДНЯ%20(Городнянська%20дільниця)/Максимівська/2";

function parseSchedule($) {
    const result = [];

    $(".schedule-row").each((i, el) => {
        const time = $(el).find(".time").text().trim();
        const statusText = $(el).find(".status").text().trim().toLowerCase();

        if (time) {
            result.push({
                time,
                hasLight: !statusText.includes("немає")
            });
        }
    });

    return result;
}

function calculateNow(schedule) {
    const now = new Date();
    const currentMinutes = now.getHours() * 60 + now.getMinutes();

    for (const item of schedule) {
        const match = item.time.match(/(\d{2}):(\d{2}).*(\d{2}):(\d{2})/);
        if (!match) continue;

        const start = parseInt(match[1]) * 60 + parseInt(match[2]);
        const end = parseInt(match[3]) * 60 + parseInt(match[4]);

        if (currentMinutes >= start && currentMinutes < end) {
            return item.hasLight;
        }
    }

    return true;
}

app.get("/schedule", async (req, res) => {
    try {
        const { data } = await axios.get(URL, {
            headers: { "User-Agent": "Mozilla/5.0" }
        });

        const $ = cheerio.load(data);
        const today = parseSchedule($);

        res.json({
            updated: new Date(),
            isLightNow: calculateNow(today),
            today
        });

    } catch (error) {
        res.status(500).json({ error: "Parsing failed" });
    }
});

app.listen(PORT, () => {
    console.log("Energy API running...");
});
