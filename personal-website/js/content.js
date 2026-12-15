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
   - Images: put files in assets/img/ and give their path below. With an
     empty images list the photo area is left out.
   - An optional field left as "" (or an empty list []) is simply hidden.
   ========================================================================= */

window.SITE = {
  /* ---------------------------------------------------------------- basics */
  name: "Caden Carter",
  title: "Computer Engineer",
  location: "Laurel, MS, USA",
  relocation: "open to relocation",   // shown next to the location in the header; "" hides it
  // Rotating phrases typed out in the header ("I build …").
  focus: [
    "embedded firmware",
    "electrical systems",
    "drone payloads",
    "IoT devices",
  ],
  intro:
    "Electrical & Computer Engineering graduate from Mississippi State University (Dec 2026). I build embedded systems end to end, from C/C++ firmware and sensor integration to the wireless links and test tooling around them, and I don't call something done until I've measured it.",
  headshot: "assets/img/headshot",          // .webp and .jpg versions both exist
  stats: [
    { value: "Dec '26", label: "B.S. ECE" },
    { value: "Jan '27", label: "Available" },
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
      { icon: "chip", title: "Embedded first", text: "C/C++ on FreeRTOS, Zephyr and bare metal, plus the sensors, buses and radios around it." },
      { icon: "bolt", title: "Electrical systems", text: "Integrating and troubleshooting hardware, from optocoupler isolation to networked equipment." },
    ],
    hobbies: ["Golf", "Guitar", "Music", "Video games", "Books"],
  },

  /* -------------------------------------------------------------- projects */
  // The featured project is shown large with its hub diagram and attachment
  // tabs. Add more projects to "more" later; they appear as cards below it.
  featured: {
    name: "Aerial Matrix",
    tagline: "An autonomous drone that finds and follows a person, with a modular attachment system for lights, cameras, GPS and sensors.",
    year: "Dec 2026",
    kind: "senior design · team project",
    role: "Attachments Lead & Object Detection Support. I designed the hardware and wrote the software for all four attachments, and helped build and debug the AI tracking, the flight code, the website and the app.",
    links: [
      // Uncomment / add as you have them; an empty list hides the buttons.
      // { label: "GitHub", url: "https://github.com/..." },
      // { label: "Demo video", url: "https://youtube.com/..." },
    ],
    overview: [
      "Aerial Matrix tracks a person with a lightweight YOLO model and follows them, using the target's bounding box to work out which way to move. Payloads aren't built into the airframe: they're swappable attachments that stream their data to the drone over USB and Wi-Fi.",
      "An ESP32-S3 hub collects it all and shows each attachment's controls and readings on a live web dashboard. The light takes its controls over the hub's USB-C port; the GPS and vision attachments send their information over Wi-Fi. Each attachment is a complete subsystem that was brought up and checked on the bench before it went on the drone.",
    ],
    // Work on the project beyond the attachments.
    beyond: [
      "Wrote Python test harnesses that simulate flight and attachment inputs, so control logic could be tested without the physical drone.",
      "Helped design and troubleshoot the YOLO-based tracking system, which turns bounding boxes into vectors to follow the target.",
      "Debugged flight code, and contributed to the project website and, briefly, the app.",
    ],
    hub: {
      title: "The hub",
      chip: "ESP32-S3",
      points: [
        "Runs a Wi-Fi access point and web server; the dashboard asks the hub for its status every 2 s and swaps to the right attachment panel.",
        "Sends the light attachment its controls over the USB-C port's data lines, and receives the other attachments' readings over Wi-Fi, counting one as connected while its data keeps arriving.",
        "Designed the USB-C port for future attachments: an ID resistor in each attachment and a reference resistor in the hub form a voltage divider, with resistance values calculated so each attachment type reads as its own voltage and can be identified the moment it's plugged in.",
        "A custom web-server loop drops idle browser connections after 300 ms, so button presses on the page respond immediately instead of waiting up to 5 s behind them.",
      ],
      tech: ["ESP32-S3", "C++", "PlatformIO", "Wi-Fi SoftAP", "HTTP", "UDP", "Voltage-divider ID", "HTML/CSS/JS"],
    },
    attachments: [
      {
        id: "light",
        short: "Light",
        name: "Light attachment",
        summary: "Replaces a six-mode lamp's physical button with microcontroller control from the drone's web dashboard.",
        detect: "USB-C: the hub sends button presses over the port's data lines",
        points: [
          "The hub presses the lamp's only button by driving `D+` through a 330 Ω resistor into an optocoupler, so the lamp's own circuit stays electrically isolated from the hub.",
          "The lamp can't report its state, so the hub tracks the mode by counting presses (Off → Spotlight → Floodlight → Ultra Bright → Red → Flashing Red) and models the lamp's idle timeout.",
          "Fixed real-world quirks found on the bench: the lamp ignores its very first press after power-up, so the first click sends a wake-up press first, timed so the lamp doesn't read it as a double click.",
          "The page lets the user re-sync the hub if the lamp is ever out of step.",
        ],
        tech: ["ESP32-S3", "Optocoupler", "GPIO timing", "C++", "Web UI"],
        credit: "",
        images: [
          { src: "assets/img/light-attachment.jpg", alt: "The light attachment mounted under the drone, with its USB-C connector beside the lamp" },
        ],
      },
      {
        id: "grove",
        short: "Grove AI",
        name: "Grove Vision AI V2 attachment",
        summary: "Detects people on-board with a Grove Vision AI V2 and raises an alert line, with no cloud in the loop.",
        detect: "Wi-Fi: detection results to the hub",
        points: [
          "A Seeed XIAO ESP32-C3 requests inferences from the Grove Vision AI V2 over I²C; the model runs on the vision module itself.",
          "A person (class 0) at 60%+ confidence drives the `D0` alert pin high; any capture error forces it low, so a fault can never look like a detection.",
          "A browser-based bench viewer (Web Serial) draws the camera's JPEG with its bounding boxes, confidence and timing. The image and the detections come from the same capture, so they always match.",
          "Memory is capped for the C3 (64 KiB per response), and old frames are cleared on errors or after 20 s so stale images are never shown as live.",
        ],
        tech: ["XIAO ESP32-C3", "Grove Vision AI V2", "I²C", "ArduinoJson", "Web Serial", "JavaScript"],
        // Shown under the bullets. Delete the text if you'd rather not include it.
        credit: "Teammate Josh helped get the module to flash and reworked my viewer so it's easier to run and view locally.",
        images: [
          { src: "assets/img/grove-attachment.jpg", alt: "The Grove Vision AI V2 attachment on the drone, camera facing forward above two USB-C ports" },
        ],
      },
      {
        id: "portenta",
        short: "Portenta",
        name: "Portenta H7 vision attachment",
        summary: "The same on-board person detection as the Grove attachment, on faster hardware with a model built in Edge Impulse.",
        detect: "Wi-Fi: detection results to the hub",
        points: [
          "Does the same job as the Grove Vision AI V2 attachment: spots a person on-board and raises an alert, with no cloud in the loop.",
          "Built on the Arduino Portenta H7 (dual-core Cortex-M7 + M4) with the Portenta Vision Shield camera; the stronger hardware runs detection at a higher frame rate.",
          "Built the person-detection model with Edge Impulse and deployed it to run directly on the Portenta.",
        ],
        tech: ["Arduino Portenta H7", "Portenta Vision Shield", "Edge Impulse", "TinyML", "Computer vision"],
        credit: "",
        images: [],
      },
      {
        id: "gps",
        short: "GPS + Sensors",
        name: "GPS & environmental sensors attachment",
        summary: "A low-power wireless payload that streams position, temperature, humidity, pressure and an air-quality score.",
        detect: "Wi-Fi: JSON readings to the hub over UDP",
        points: [
          "An ESP32-C3 reads an ATGM336H GPS over UART (NMEA at 9600 baud, parsed with TinyGPS++) and a Bosch BME680 over I²C.",
          "Built an air-quality score without Bosch's closed-source library: 75% gas resistance against a learned clean-air baseline, 25% humidity against an ideal 40% RH, mapped to a 0–500 IAQ-style scale.",
          "A 4-minute burn-in learns the baseline, with a live countdown on the dashboard so nobody trusts a number too early.",
          "Sends a combined JSON report to the hub over UDP every 3 s and recovers its link to the hub on its own.",
        ],
        tech: ["ESP32-C3", "ATGM336H GPS", "BME680", "UART", "I²C", "UDP / JSON"],
        credit: "",
        images: [],
      },
    ],
    takeaways: [
      "Bringing up hardware means designing for quirks you only find on the bench, then writing them down.",
      "Design the connector for attachments that don't exist yet: resistor-based IDs leave room for new payloads without redesigning the hub.",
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
  // Newest first, by start date.
  experience: [
    {
      title: "Rapid Response Engineer",
      org: "Business Communications Inc.",
      place: "Ridgeland, MS (Remote)",
      dates: "Aug 2026 – Present",
      points: [
        "Diagnose and resolve hardware, software and network issues across interconnected systems in remote environments.",
        "Perform hardware diagnostics, component replacement and corrective maintenance to restore functionality and minimize downtime.",
        "Investigate network connectivity and device configuration issues, isolating faults and implementing fixes with minimal supervision.",
      ],
      tech: ["Hardware diagnostics", "Networking", "Troubleshooting", "Remote support"],
    },
    {
      title: "Managed Services Engineer Intern",
      org: "Business Communications Inc.",
      place: "Ridgeland, MS",
      dates: "Jun 2026 – Jul 2026",
      points: [
        "Helped deploy, integrate and configure network infrastructure, including firewalls, managed switches and wireless access points.",
        "Set up, configured and tested network equipment before deployment to verify it was ready for service.",
        "Diagnosed hardware and connectivity issues in networked systems alongside experienced engineers.",
      ],
      tech: ["Firewalls", "Managed switches", "Wireless APs", "Pre-deployment testing"],
    },
    {
      title: "Golf Shop Assistant",
      org: "Starkville Country Club",
      place: "Starkville, MS",
      dates: "Aug 2024 – Present",
      points: [
        "Help members with their golf equipment and merchandise needs.",
        "Handle sales transactions in the golf shop.",
      ],
      tech: ["Customer service", "Point of sale"],
    },
    {
      title: "Golf Shop Assistant",
      org: "Laurel Country Club",
      place: "Laurel, MS",
      dates: "Mar 2023 – Present",
      points: [
        "Help members with their golf equipment and merchandise needs, and handle sales transactions.",
        "Support the club's golf simulator, troubleshooting and fixing it when it breaks down.",
      ],
      tech: ["Customer service", "Point of sale", "Simulator break/fix"],
    },
    {
      title: "Team Leader",
      org: "Chick-fil-A",
      place: "Laurel, MS",
      dates: "May 2020 – Feb 2023",
      points: [
        "Assisted the manager with day-to-day restaurant operations.",
        "Trained new team members.",
        "Worked both front of house and back of house, learning the business from start to finish.",
      ],
      tech: ["Leadership", "Training", "Operations"],
    },
  ],
  // Optional compact list under the timeline (same fields as above, with
  // "role" instead of "title"). Empty hides it.
  earlier: [],

  /* ------------------------------------------------------------- education */
  education: [
    {
      school: "Mississippi State University",
      degree: "B.S. Electrical & Computer Engineering",
      minor: "Minor in Mathematics",
      dates: "Dec 2026",
      place: "Starkville, MS",
      gpa: "3.89",
      honors: [
        "Tau Beta Pi, Alumni Relations Coordinator (MS Alpha Chapter)",
        "Eta Kappa Nu, IEEE-HKN (Gamma Omega Chapter)",
      ],
      coursework: [
        "Microprocessors",
        "Digital Logic",
        "Computer Architecture",
        "Circuits I & II",
        "Signals & Systems",
        "Data Communications",
        "Machine Learning with ECE Applications",
        "Algorithms I",
        "Senior Design (Aerial Matrix)",
      ],
      photo: "assets/img/graduation",
      photoAlt: "Caden at Mississippi State University commencement holding a diploma",
    },
    {
      school: "Jones County Junior College",
      degree: "Associate of Arts",
      minor: "Charles Pickering Honors Institute",
      dates: "May 2024",
      place: "Ellisville, MS",
      gpa: "3.90",
      honors: [
        "Charles Pickering Honors Institute Graduate",
        "2023–2024 Hall of Fame Finalist",
        "Phi Theta Kappa (Rho Sigma Chapter)",
      ],
      coursework: [],
    },
  ],
  certifications: [
    {
      name: "CompTIA Network+",
      detail: "N10-009",
      issuer: "CompTIA",
      year: "earned Jul 2026 · valid through Jul 2029",
      // Candidate ID and verification code are covered in this copy.
      image: "assets/img/network-plus-certificate.jpg",
      url: "",   // optional: your Credly / CompTIA verification link
    },
  ],

  /* ---------------------------------------------------------------- skills */
  // Groups and items are listed most-proficient first.
  // Optional "learning" list per group: shown under it as "currently learning".
  skills: [
    { group: "Languages", icon: "code", items: ["C", "C++", "Python", "JavaScript", "HTML / CSS", "Verilog / VHDL"], learning: ["Rust"] },
    {
      group: "Embedded & RTOS", icon: "chip",
      // "subgroups" splits one card into labeled rows.
      subgroups: [
        { label: "rtos & firmware", items: ["FreeRTOS", "Bare metal", "Zephyr RTOS"] },
        { label: "boards", items: ["ESP32 (S3, C3)", "Arduino Portenta H7", "Seeed XIAO", "Raspberry Pi Pico"] },
      ],
    },
    { group: "Interfaces & Wireless", icon: "bus", items: ["I²C", "UART", "SPI", "USB", "Wi-Fi", "BLE", "UDP / HTTP"] },
    { group: "Hardware & Networking", icon: "scope", items: ["Hardware diagnostics", "Oscilloscopes", "NI VirtualBench", "Sensor integration", "Firewalls & switches", "Wireless APs"] },
    { group: "ML & Data", icon: "brain", items: ["OpenCV", "NumPy", "PyTorch", "Pandas", "YOLO"] },
    { group: "Tools & OS", icon: "tool", items: ["Git", "PlatformIO", "Linux (Ubuntu, Fedora, Arch, Kali)", "Windows", "Docker", "Kubernetes", "LaTeX", "AI coding assistants"] },
  ],

  /* ---------------------------------------------------------------- resume */
  resume: {
    file: "assets/resume/Caden_Carter_Resume.pdf",      // replace this file to update the resume
    preview: "assets/resume/resume-preview.jpg",       // picture of page 1 (see README to regenerate)
    updated: "Dec 2026",
  },

  /* --------------------------------------------------------------- contact */
  contact: {
    blurb: "Hiring for embedded, electrical or avionics systems roles? I'd like to hear about it. Email is the fastest way to reach me.",
    email: "cadenmcarter05@gmail.com",
    note: "Available January 2027 · open to relocation",   // "" hides it
    links: [
      { label: "LinkedIn", url: "https://www.linkedin.com/in/caden-m-carter", icon: "linkedin" },
      { label: "GitHub", url: "https://github.com/cadencarter", icon: "github" },
    ],
  },
};
