/* =========================================================================
   SITE CONTENT: edit this file to change what the website says.
   -------------------------------------------------------------------------
   - All text on the page comes from here; you never need to touch the HTML.
   - Any text that starts with "TODO" shows on the page with a dashed orange
     outline, so nothing unfinished goes live unnoticed. Search this file
     for "TODO" before you publish.
   - Wrap a word in `backticks` to show it in the monospace "code" style.
   - Lists are shown in the order written here (most proficient / most
     important first).
   - Images: put files in assets/img/ and give their path below. An empty
     images list shows a "photo coming soon" frame instead.
   ========================================================================= */

window.SITE = {
  /* ---------------------------------------------------------------- basics */
  name: "Caden Carter",
  title: "Computer Engineer",
  location: "Laurel, MS, USA",
  // Rotating phrases typed out in the header ("I build …").
  focus: [
    "embedded firmware",
    "electrical systems",
    "IoT devices",
    "hardware that gets tested",
  ],
  intro:
    "B.S. in Electrical & Computer Engineering from Mississippi State University. I design, build and debug embedded and electrical systems, and I don't call something done until I've measured it.",
  headshot: "assets/img/headshot",          // .webp and .jpg versions both exist
  stats: [
    { value: "3.9", label: "GPA" },
    { value: "Dec '26", label: "B.S. ECE" },
    { value: "4", label: "attachments" },
  ],

  /* ----------------------------------------------------------------- about */
  about: {
    paragraphs: [
      "I'm a computer engineer who enjoys working on embedded projects: the place where firmware, circuits and the physical world meet. My spare time goes to playing guitar, golfing, listening to music and building IoT devices.",
      "What I'd like people to remember is how I work: I'm dedicated, thorough and meticulous. I write down what I've tested and what I haven't, I check results on the bench, and I keep going until a system works every time, not just once.",
    ],
    // Small "how I work" cards next to the bio.
    traits: [
      { icon: "scope", title: "Thorough", text: "Every subsystem is checked on the bench and the limits are written down, not assumed." },
      { icon: "chip", title: "Embedded first", text: "Microcontrollers, sensors, buses and the firmware that ties them together." },
      { icon: "bolt", title: "Electrical systems", text: "From reading a schematic to isolating a circuit with an optocoupler." },
    ],
    hobbies: ["Golf", "Guitar", "Music", "Video games", "Books"],
  },

  /* -------------------------------------------------------------- projects */
  // The featured project is shown large with its hub diagram and attachment
  // tabs. Add more projects to "more" later; they appear as cards below it.
  featured: {
    name: "Aerial Matrix",
    tagline: "A modular drone platform: one hub, four swappable attachments, each recognized the moment it's plugged in.",
    year: "2026",
    role: "Team project. My work: attachment firmware and hardware integration, the hub's web interface, website development, some app development, and debugging the flight code.",
    links: [
      // { label: "GitHub", url: "https://github.com/..." },
      // { label: "Demo video", url: "https://youtube.com/..." },
      { label: "TODO: add repo / demo links", url: "" },
    ],
    overview: [
      "Aerial Matrix gives a drone one standard port for many jobs. An ESP32-S3 hub on the airframe hosts its own Wi-Fi network and a live web dashboard. Whatever is plugged into its USB-C port, it works out which attachment that is from how the attachment ties the `D-` and `D+` lines to ground, then shows that attachment's controls.",
      "Each attachment is a complete subsystem of its own: lighting, location and air sensing, or on-board AI vision. Each one was brought up and checked on the bench before it went on the drone.",
    ],
    hub: {
      title: "The hub",
      chip: "ESP32-S3",
      points: [
        "Runs a Wi-Fi access point and web server; the dashboard asks the hub for its status every 2 s and swaps to the right attachment panel.",
        "Identifies attachments from the native USB-C port's `D-`/`D+` lines (internal pull-ups, attachments pull lines to ground), requiring 3 identical reads before it trusts a change.",
        "A custom web-server loop drops idle browser connections after 300 ms, so button presses on the page respond immediately instead of waiting up to 5 s behind them.",
      ],
      tech: ["ESP32-S3", "C++", "PlatformIO", "Wi-Fi SoftAP", "HTTP", "UDP", "HTML/CSS/JS"],
    },
    attachments: [
      {
        id: "light",
        short: "Light",
        name: "Light attachment",
        summary: "Drives a commercial six-mode lamp from the hub's web page through an optocoupler.",
        detect: "`D-` and `D+` both pulled to ground",
        points: [
          "The hub presses the lamp's only button by driving `D+` through a 330 Ω resistor into an optocoupler, so the lamp's own circuit stays electrically isolated from the hub.",
          "The lamp can't report its state, so the hub tracks the mode by counting presses (Off → Spotlight → Floodlight → Ultra Bright → Red → Flashing Red) and models the lamp's idle timeout.",
          "Fixed real-world quirks found on the bench: the lamp ignores its very first press after power-up, so the first click sends a wake-up press first, timed so the lamp doesn't read it as a double click.",
          "The page lets the user re-sync the hub if the lamp is ever out of step.",
        ],
        tech: ["ESP32-S3", "Optocoupler", "GPIO timing", "C++", "Web UI"],
        images: [],   // e.g. ["assets/img/light-1.jpg", "assets/img/light-2.jpg"]
      },
      {
        id: "gps",
        short: "GPS + Env",
        name: "GPS & environment attachment",
        summary: "Streams position, temperature, humidity, pressure and an air-quality score to the hub over Wi-Fi.",
        detect: "Only `D+` pulled to ground, then confirmed by its Wi-Fi data",
        points: [
          "An ESP32-C3 reads an ATGM336H GPS over UART (NMEA at 9600 baud, parsed with TinyGPS++) and a Bosch BME680 over I²C.",
          "Built an air-quality score without Bosch's closed-source library: 75% gas resistance against a learned clean-air baseline, 25% humidity against an ideal 40% RH, mapped to a 0–500 IAQ-style scale.",
          "A 4-minute burn-in learns the baseline, with a live countdown on the dashboard so nobody trusts a number too early.",
          "Sends a combined JSON report to the hub over UDP every 3 s and recovers its link to the hub on its own.",
        ],
        tech: ["ESP32-C3", "ATGM336H GPS", "BME680", "UART", "I²C", "UDP / JSON"],
        images: [],
      },
      {
        id: "vision",
        short: "AI Vision",
        name: "AI vision attachment",
        summary: "Detects people on-board with a Grove Vision AI V2 and raises an alert line, with no cloud in the loop.",
        detect: "TODO: describe how the hub identifies this attachment",
        points: [
          "A Seeed XIAO ESP32-C3 requests inferences from a Grove Vision AI V2 over I²C; the model runs on the vision module itself.",
          "A person (class 0) at 60%+ confidence drives the `D0` alert pin high; any capture error forces it low, so a fault can never look like a detection.",
          "Built a browser-based bench viewer (Web Serial) that draws the camera's JPEG with its bounding boxes, confidence and timing. The image and the detections come from the same capture, so they always match.",
          "Memory is capped for the C3 (64 KiB per response), and old frames are cleared on errors or after 20 s so stale images are never shown as live.",
        ],
        tech: ["XIAO ESP32-C3", "Grove Vision AI V2", "I²C", "ArduinoJson", "Web Serial", "JavaScript"],
        images: [],
      },
      {
        id: "att4",
        short: "TODO",
        name: "TODO: fourth attachment name",
        summary: "TODO: one-line summary of the fourth attachment.",
        detect: "TODO",
        points: [
          "TODO: what it does / what problem it solves",
          "TODO: what you built or debugged on it",
          "TODO: result or what you learned",
        ],
        tech: ["TODO"],
        images: [],
      },
    ],
    takeaways: [
      "Bringing up hardware means designing for quirks you only find on the bench, then writing them down.",
      "One small, well-defined interface (two data lines, one Wi-Fi protocol) keeps four very different subsystems interchangeable.",
      "Fail safe: on any error, outputs go to a known state and the UI says so.",
    ],
  },

  // Other projects as small cards. Leave empty to hide the section.
  more: [],

  // What's on the bench next (from your bio). status: "Planned" | "In progress" | "Done"
  next: [
    { name: "Face-ID door lock", text: "A facial-recognition device that replaces the need for a physical key.", status: "Planned", tags: ["Computer vision", "Embedded"] },
    { name: "DSP guitar pedal", text: "A guitar effects pedal with the audio processing done on a microcontroller.", status: "Planned", tags: ["DSP", "Audio", "MCU"] },
    { name: "Desk media board", text: "A media control board for my desk.", status: "Planned", tags: ["IoT", "HID"] },
  ],

  /* ------------------------------------------------------------ experience */
  // Newest first. Add the roles from your resume here (title, org, dates,
  // 2–4 bullets, tech). Fields left as "TODO…" are outlined on the page.
  experience: [
    {
      title: "TODO: role (from resume)",
      org: "Starkville Country Club",
      place: "Starkville, MS",
      dates: "TODO: dates",
      points: ["TODO: 2–4 bullets on what you did"],
      tech: [],
    },
    {
      title: "TODO: role",
      org: "Laurel Country Club",
      place: "Laurel, MS",
      dates: "TODO: dates",
      points: ["TODO: 2–4 bullets on what you did"],
      tech: [],
    },
    {
      title: "TODO: role",
      org: "Chick-fil-A",
      place: "Laurel, MS",
      dates: "TODO: dates",
      points: ["TODO: 2–4 bullets on what you did"],
      tech: [],
    },
  ],

  /* ------------------------------------------------------------- education */
  education: [
    {
      school: "Mississippi State University",
      degree: "B.S. Electrical & Computer Engineering",
      minor: "Minor in Mathematics",
      dates: "Dec 2026",
      place: "Starkville, MS",
      gpa: "3.9",
      honors: ["TODO: honors, societies, leadership (from resume)"],
      // Course names only. Check each against your transcript / MSU's
      // catalog before publishing and swap in your real list.
      coursework: [
        "Microprocessors",
        "Digital Devices & Logic Design",
        "Embedded Systems",
        "Computer Architecture",
        "Electronic Circuits",
        "Signals & Systems",
        "Digital Signal Processing",
        "Electromagnetics",
        "Data Structures",
        "Senior Design (Aerial Matrix)",
      ],
      photo: "assets/img/graduation",
      photoAlt: "Caden at Mississippi State University commencement holding a diploma",
    },
    {
      school: "Jones County Junior College",
      degree: "Associate of Arts",
      minor: "",
      dates: "May 2024",
      place: "Ellisville, MS",
      gpa: "3.9",
      honors: [],
      coursework: [],
    },
  ],

  /* ---------------------------------------------------------------- skills */
  // Groups and items are listed most-proficient first.
  skills: [
    { group: "Languages", icon: "code", items: ["C", "C++", "Python", "JavaScript", "HTML / CSS", "Assembly", "Rust"] },
    { group: "Embedded & MCUs", icon: "chip", items: ["ESP32 (S3, C3)", "Arduino", "Seeed XIAO", "Raspberry Pi Pico", "Arduino Portenta H7", "FreeRTOS", "Zephyr"] },
    { group: "Interfaces & Protocols", icon: "bus", items: ["I²C", "UART", "SPI", "GPIO", "Wi-Fi / UDP / HTTP", "USB", "Web Serial"] },
    { group: "Hardware & Lab", icon: "scope", items: ["Oscilloscopes", "Multimeters", "NI VirtualBench", "Circuit analysis", "Prototyping", "Sensor integration"] },
    { group: "Tools", icon: "tool", items: ["Git & GitHub", "PlatformIO", "VS Code", "Docker", "Kubernetes", "LaTeX"] },
    { group: "Operating Systems", icon: "os", items: ["Windows", "Linux"] },
  ],

  /* ---------------------------------------------------------------- resume */
  resume: {
    file: "assets/resume/Caden_Carter_Resume.pdf",   // drop your PDF here with this exact name
    updated: "TODO: month year",
  },

  /* --------------------------------------------------------------- contact */
  contact: {
    blurb: "Hiring for embedded or electrical systems roles? I'd like to hear about it. Email is the fastest way to reach me.",
    email: "TODO@cadencarter.me",                   // shown on the page and used for the mail link
    note: "TODO: e.g. \"Open to relocation\" (or delete this line)",
    links: [
      { label: "GitHub", url: "https://github.com/cadencarter", icon: "github" },
      { label: "LinkedIn", url: "", icon: "linkedin" },  // TODO: paste your LinkedIn URL
    ],
  },
};
