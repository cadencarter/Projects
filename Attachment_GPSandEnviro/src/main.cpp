#include <Arduino.h>
#include <WiFi.h>
#include <WiFiUdp.h>
#include <Wire.h>
#include <Adafruit_Sensor.h>
#include <Adafruit_BME680.h>
#include <TinyGPS++.h>
#include "WiFi_Info.h"

Adafruit_BME680 bme;
static bool bmeOk = false;

// ---------------------------------------------------------------------------
// GPS (ATGM336H)
// ---------------------------------------------------------------------------
// The ATGM336H sends NMEA sentences over UART at 9600 baud by default.
// Wiring: GPS TX -> GPS_RX_PIN, GPS RX -> GPS_TX_PIN, VCC -> 3V3, GND -> GND.
// USB-C (Serial) is the ESP32-C3's built-in USB CDC port, so the hardware
// UART pins are free for the GPS.
static const int GPS_RX_PIN = 20; // ESP32 receives on this pin
static const int GPS_TX_PIN = 21; // ESP32 transmits on this pin
static const uint32_t GPS_BAUD = 9600;

// BME680 I2C pins (ESP32-C3 SuperMini).
static const int BME_SDA_PIN = 6;
static const int BME_SCL_PIN = 5;

TinyGPSPlus gps;
HardwareSerial GPSSerial(1);

WiFiUDP udp;                                 // UDP for sending reports to the receiving ESP32
static const uint16_t RECEIVER_PORT = 12345; // port on the receiving ESP32

// How often a combined GPS + environment record is taken.
static const unsigned long REPORT_INTERVAL_MS = 3000;

// Reads all bytes waiting from the GPS and passes them to the NMEA parser.
// Call this as often as possible so the UART buffer never overflows.
void updateGPS()
{
  while (GPSSerial.available() > 0)
    gps.encode(GPSSerial.read());
}

// ---------------------------------------------------------------------------
// Air quality
// ---------------------------------------------------------------------------
// The Adafruit library only reports raw gas resistance; Bosch's IAQ index
// needs their closed-source BSEC library. This is an approximation instead:
// the score is 25% humidity (40% RH is ideal) and 75% gas resistance compared
// to a clean-air baseline. VOCs lower the gas resistance, so a lower
// resistance than the baseline means worse air.
//
// The baseline is the average resistance during a burn-in period after power
// on. After that it moves up slowly when the air gets cleaner than the
// baseline. Start the device in clean air for best results.

struct AirQuality
{
  bool valid;         // false while the sensor is warming up or a read failed
  float iaq;          // 0 (excellent) .. 500 (hazardous), IAQ-style scale
  float score;        // 0 (worst) .. 100 (best)
  const char *rating; // human-readable category
  float temperature;  // degrees C
  float humidity;     // %RH
  float pressure;     // hPa
  float gasKOhms;     // gas resistance in kOhms
};

static const float HUM_REFERENCE = 40.0f;                    // ideal relative humidity (%)
static const float HUM_WEIGHT = 0.25f;                       // humidity share of the score
static const unsigned long BURN_IN_MS = 4UL * 60UL * 1000UL; // 4 minutes

static float gasBaseline = 0.0f;
static double burnInSum = 0.0;
static unsigned long burnInCount = 0;
static unsigned long burnInStart = 0;
static bool burnInDone = false;

static const char *iaqRating(float iaq)
{
  if (iaq <= 50)
    return "Excellent";
  if (iaq <= 100)
    return "Good";
  if (iaq <= 150)
    return "Lightly polluted";
  if (iaq <= 200)
    return "Moderately polluted";
  if (iaq <= 250)
    return "Heavily polluted";
  if (iaq <= 350)
    return "Severely polluted";
  return "Hazardous";
}

// Takes a reading from the BME680 and returns the current air quality.
// Call it regularly (every few seconds); the first BURN_IN_MS after the first
// call are used to learn the gas baseline and return valid = false.
AirQuality calculateAirQuality()
{
  AirQuality aq = {};
  aq.valid = false;
  aq.rating = "Unknown";

  if (!bmeOk)
  {
    aq.rating = "Sensor not found";
    return aq;
  }

  if (!bme.performReading())
  {
    aq.rating = "Sensor read failed";
    return aq;
  }

  aq.temperature = bme.temperature;
  aq.humidity = bme.humidity;
  aq.pressure = bme.pressure / 100.0f;
  aq.gasKOhms = bme.gas_resistance / 1000.0f;

  const float gas = (float)bme.gas_resistance;

  // Burn-in: average the gas resistance to get the clean-air baseline.
  if (!burnInDone)
  {
    if (burnInStart == 0)
      burnInStart = millis();

    burnInSum += gas;
    burnInCount++;

    unsigned long elapsed = millis() - burnInStart;
    if (elapsed < BURN_IN_MS)
    {
      // Show the time left, e.g. "Warming up (3:12 left)".
      static char warmingText[32];
      unsigned long secsLeft = (BURN_IN_MS - elapsed + 999) / 1000;
      snprintf(warmingText, sizeof(warmingText), "Warming up (%lu:%02lu left)",
               secsLeft / 60, secsLeft % 60);
      aq.rating = warmingText;
      return aq;
    }

    gasBaseline = burnInSum / burnInCount;
    burnInDone = true;
  }

  // Cleaner air than the baseline: slowly move the baseline up.
  if (gas > gasBaseline)
    gasBaseline += (gas - gasBaseline) * 0.01f;

  // Humidity score: full marks at HUM_REFERENCE, falling off linearly to 0
  // at 0% or 100% RH.
  float humOffset = aq.humidity - HUM_REFERENCE;
  float humScore;
  if (humOffset <= 0)
    humScore = (aq.humidity / HUM_REFERENCE) * (HUM_WEIGHT * 100.0f);
  else
    humScore = ((100.0f - aq.humidity) / (100.0f - HUM_REFERENCE)) * (HUM_WEIGHT * 100.0f);

  // Gas score: full marks at or above the baseline.
  float gasRatio = gas / gasBaseline;
  if (gasRatio > 1.0f)
    gasRatio = 1.0f;
  float gasScore = gasRatio * ((1.0f - HUM_WEIGHT) * 100.0f);

  aq.score = constrain(humScore + gasScore, 0.0f, 100.0f);
  aq.iaq = (100.0f - aq.score) * 5.0f;
  aq.rating = iaqRating(aq.iaq);
  aq.valid = true;
  return aq;
}

// ---------------------------------------------------------------------------
// Reports
// ---------------------------------------------------------------------------
// Each report is a JSON object. Values that aren't available yet are null.
// Each report is sent to the receiving ESP32 over WiFi.

static uint32_t reportCount = 0;
static String bmeError = "";   // set once at start-up if the sensor is missing
static String gpsError = "";   // updated continuously by checkGPS()

// Works out whether GPS data is arriving right now, and whether it makes
// sense. Called every loop; the message is cleared as soon as things are OK.
void checkGPS()
{
  static uint32_t lastChars = 0;
  static unsigned long lastDataAt = 0;
  uint32_t chars = gps.charsProcessed();
  if (chars != lastChars)
  {
    lastChars = chars;
    lastDataAt = millis();
  }

  String err;
  if (millis() - lastDataAt > 5000)
    err = "No data from GPS for 5 s: check GPS TX -> GPIO" + String(GPS_RX_PIN) + ", power and GND";
  else if (gps.passedChecksum() == 0 && gps.failedChecksum() > 5)
    err = "GPS data is garbled: check the baud rate (GPS_BAUD) and wiring";

  if (err != gpsError)
  {
    gpsError = err;
    Serial.println(err.length() ? err : String("GPS data OK"));
  }
}

String currentError()
{
  if (bmeError.length() && gpsError.length())
    return bmeError + "; " + gpsError;
  return bmeError.length() ? bmeError : gpsError;
}

static void addField(String &out, const char *key, const String &value)
{
  if (out.length() > 1)
    out += ',';
  out += '"';
  out += key;
  out += "\":";
  out += value;
}

static String num(double value, int decimals, bool valid)
{
  return valid ? String(value, decimals) : String("null");
}

static String quoted(const char *value)
{
  return String("\"") + value + "\"";
}

String buildReport(const AirQuality &aq)
{
  String out = "{";

  // GPS
  char timeStr[25];
  bool timeValid = gps.date.isValid() && gps.time.isValid() && gps.date.year() > 2000;
  if (timeValid)
    snprintf(timeStr, sizeof(timeStr), "%04d-%02d-%02dT%02d:%02d:%02dZ",
             gps.date.year(), gps.date.month(), gps.date.day(),
             gps.time.hour(), gps.time.minute(), gps.time.second());

  bool fix = gps.location.isValid() && gps.location.age() < 2000;
  addField(out, "seq", String(reportCount++)); // lets the receiver spot lost packets
  addField(out, "ms", String(millis()));
  addField(out, "rssi", WiFi.status() == WL_CONNECTED ? String(WiFi.RSSI()) : String("null"));
  addField(out, "utc", timeValid ? quoted(timeStr) : String("null"));
  addField(out, "fix", fix ? "true" : "false");
  addField(out, "lat", num(gps.location.lat(), 6, fix));
  addField(out, "lon", num(gps.location.lng(), 6, fix));
  addField(out, "alt_m", num(gps.altitude.meters(), 1, fix && gps.altitude.isValid()));
  addField(out, "speed_kmh", num(gps.speed.kmph(), 2, fix && gps.speed.isValid()));
  addField(out, "course_deg", num(gps.course.deg(), 1, fix && gps.course.isValid()));
  addField(out, "sats", gps.satellites.isValid() ? String(gps.satellites.value()) : String("null"));
  addField(out, "hdop", num(gps.hdop.hdop(), 2, gps.hdop.isValid()));
  addField(out, "gps_chars", String(gps.charsProcessed()));
  addField(out, "gps_good_sentences", String(gps.passedChecksum()));
  addField(out, "gps_bad_checksums", String(gps.failedChecksum()));

  // Environment
  bool envValid = bmeOk && strcmp(aq.rating, "Sensor read failed") != 0;
  addField(out, "temp_c", num(aq.temperature, 2, envValid));
  addField(out, "humidity_pct", num(aq.humidity, 2, envValid));
  addField(out, "pressure_hpa", num(aq.pressure, 2, envValid));
  addField(out, "gas_kohm", num(aq.gasKOhms, 2, envValid));
  addField(out, "iaq", num(aq.iaq, 0, aq.valid));
  addField(out, "iaq_rating", quoted(aq.rating));
  String err = currentError();
  addField(out, "error", err.length() ? quoted(err.c_str()) : String("null"));

  out += '}';
  return out;
}

// ---------------------------------------------------------------------------
// WiFi
// ---------------------------------------------------------------------------

// The ESP32-C3 SuperMini's onboard antenna is poorly matched: at full
// transmit power its signal is distorted and connections drop even right next
// to the access point. A lower transmit power is much more reliable on these
// boards and also avoids current spikes. If the link is still weak, try
// WIFI_POWER_11dBm or WIFI_POWER_13dBm.
static const wifi_power_t WIFI_TX_POWER = WIFI_POWER_8_5dBm;

// If WiFi has been down this long, start the connection again from scratch
// (auto-reconnect sometimes gets stuck).
static const unsigned long WIFI_RESTART_AFTER_MS = 10000;

// Starts (or restarts) connecting to the receiving ESP32's access point.
void connectWiFi()
{
  WiFi.disconnect();
  WiFi.begin(WIFI_SSID, WIFI_PASS);
  WiFi.setTxPower(WIFI_TX_POWER); // must be set after begin() to take effect
}

// Logs why the connection dropped, e.g. "reason 200" (beacon timeout = weak
// signal) or "reason 15" (wrong password).
void onWiFiDisconnected(WiFiEvent_t event, WiFiEventInfo_t info)
{
  Serial.printf("WiFi lost, reason %d\n", info.wifi_sta_disconnected.reason);
}

// Connects to the receiving ESP32's access point. Waits up to 15 s for the
// first connection; after that it keeps retrying in the background while GPS
// and sensor readings carry on.
void startWiFi()
{
  WiFi.persistent(false);       // don't write the credentials to flash each boot
  WiFi.mode(WIFI_STA);
  WiFi.setSleep(false);         // power saving makes it miss packets from the hub
  WiFi.setAutoReconnect(true);
  WiFi.onEvent(onWiFiDisconnected, ARDUINO_EVENT_WIFI_STA_DISCONNECTED);
  connectWiFi();

  unsigned long start = millis();
  while (WiFi.status() != WL_CONNECTED && millis() - start < 15000)
  {
    updateGPS();
    delay(100);
  }

  if (WiFi.status() != WL_CONNECTED)
    Serial.println("WiFi not connected yet, still trying...");
}

// Sends one report to the receiving ESP32. Returns false if WiFi is down or
// the packet could not be sent. UDP doesn't wait for a reply, so a slow or
// missing receiver never holds up the GPS.
bool sendToReceiver(const String &report)
{
  if (WiFi.status() != WL_CONNECTED)
    return false;

  IPAddress receiver = WiFi.gatewayIP();
  if (!udp.beginPacket(receiver, RECEIVER_PORT))
    return false;
  udp.write((const uint8_t *)report.c_str(), report.length());
  return udp.endPacket() == 1;
}

void setup()
{
  Serial.begin(115200);
  delay(1000);

  // GPS UART. A larger receive buffer stops NMEA data being lost while the
  // BME680 reading blocks the loop for a few hundred milliseconds.
  GPSSerial.setRxBufferSize(1024);
  GPSSerial.begin(GPS_BAUD, SERIAL_8N1, GPS_RX_PIN, GPS_TX_PIN);

  // BME680 on I2C: SDA = GPIO6, SCL = GPIO5 (keeps the SuperMini's LED pin
  // GPIO8 and BOOT pin GPIO9 free).
  Wire.begin(BME_SDA_PIN, BME_SCL_PIN);

  // Most breakout boards use 0x77; some use 0x76. If the sensor is missing,
  // keep running so GPS data is still sent.
  bmeOk = bme.begin(0x77) || bme.begin(0x76);
  if (bmeOk)
  {
    bme.setTemperatureOversampling(BME680_OS_8X);
    bme.setHumidityOversampling(BME680_OS_2X);
    bme.setPressureOversampling(BME680_OS_4X);
    bme.setIIRFilterSize(BME680_FILTER_SIZE_3);
    bme.setGasHeater(320, 150); // 320 C for 150 ms
  }
  else
  {
    bmeError = "BME680 not found, check wiring";
    Serial.println(bmeError);
  }

  startWiFi();
}

void loop()
{
  static unsigned long lastReport = 0;

  updateGPS();

  // Log WiFi connects and drops on the USB serial monitor.
  static bool wasConnected = false;
  static unsigned long downSince = 0;
  bool connected = WiFi.status() == WL_CONNECTED;
  if (connected != wasConnected)
  {
    if (connected)
      Serial.printf("WiFi connected to %s (signal %d dBm), sending to %s:%u\n", WIFI_SSID,
                    WiFi.RSSI(), WiFi.gatewayIP().toString().c_str(), RECEIVER_PORT);
    else
      Serial.println("WiFi disconnected, reconnecting...");
    wasConnected = connected;
    downSince = millis();
  }

  // Still down after WIFI_RESTART_AFTER_MS: start connecting again.
  if (!connected && millis() - downSince >= WIFI_RESTART_AFTER_MS)
  {
    Serial.println("WiFi still down, restarting the connection");
    connectWiFi();
    downSince = millis();
  }

  checkGPS();

  if (millis() - lastReport >= REPORT_INTERVAL_MS)
  {
    lastReport = millis();
    AirQuality aq = calculateAirQuality();
    updateGPS();
    String report = buildReport(aq);
    bool sent = sendToReceiver(report);
    Serial.print(sent ? "Sent: " : "Not sent: "); // USB log for debugging
    Serial.println(report);
  }
}
