const express = require("express");
const bodyParser = require("body-parser");
const fs = require("fs");
const path = require("path");
const cors = require("cors");

const app = express();
app.use(cors());
app.use(bodyParser.json());

const DATA_FILE = path.join(__dirname, "data.json");

// -------- Load existing data on startup --------
let sensorData = [];
if (fs.existsSync(DATA_FILE)) {
  try {
    sensorData = JSON.parse(fs.readFileSync(DATA_FILE, "utf8"));
    console.log(`Loaded ${sensorData.length} records`);
  } catch (err) {
    console.error("Error reading data file:", err);
  }
}

// -------- Save helper --------
function saveData() {
  fs.writeFileSync(DATA_FILE, JSON.stringify(sensorData, null, 2));
}

// -------- POST: receive ESP32 data --------
app.post("/api/data", (req, res) => {
  const { lat, lon, pm25, city } = req.body;

  if (!lat || !lon || !pm25 || !city) {
    return res.status(400).json({ message: "Missing required fields" });
  }

  const record = {
    lat,
    lon,
    pm25,
    city,
    timestamp: new Date().toISOString(),
  };

  sensorData.push(record);
  saveData();

  console.log("Received data:", record);
  res.json({ success: true });
});

// -------- GET: latest + previous AQI for a city --------
app.get("/latest/:city", (req, res) => {
  const city = req.params.city;
  const cityData = sensorData.filter((d) => d.city.toLowerCase() === city.toLowerCase());

  if (cityData.length >= 2) {
    const latest = cityData[cityData.length - 1];
    const previous = cityData[cityData.length - 2];
    res.json({ latest, previous });
  } else if (cityData.length === 1) {
    res.json({ latest: cityData[0], previous: null });
  } else {
    res.status(404).json({ message: "No data found for this city" });
  }
});

// -------- (Optional) GET all data for debugging --------
app.get("/all", (req, res) => {
  res.json(sensorData);
});

// -------- Start Server --------
const PORT = 3000;
app.listen(PORT, () => {
  console.log(`Server running at http://localhost:${PORT}`);
});
