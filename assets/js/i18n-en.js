/* Full English (ENG) translation pack for angro-raja.me */
window.VOCO_I18N_EN = {
  nav: {
    "Avaleht": "Home",
    "E-portfoolio": "E-Portfolio",
    "VOCO Õppemoodulid": "VOCO Modules",
    "Oskused / Huvid": "Skills / Interests",
    "Profiil & CV": "Profile & CV",
    "Kontakt": "Contact"
  },
  heroRole: "Aspiring Junior IT Systems Specialist",
  railMain: {
    "rail-home-btn": "Home",
    "rail-work-btn": "E-Portfolio",
    "rail-skills-btn": "Skills / Interests",
    "rail-contact-btn": "Contact"
  },
  railGroupLabels: {
    "Kooli projektid": "School Projects",
    "Isiklikud projektid": "Personal Projects"
  },
  railSubs: {
    1: "Who am I?",
    2: "How I learn & work",
    3: "What I learned at VOCO",
    4: "Hosting Hardware",
    5: "Windows — Servers & Workstations",
    6: "Linux — Servers & Workstations",
    7: "Computer Networks & VLAN",
    8: "Scripting",
    9: "Hosting Hardware Thesis",
    10: "Docker & WebGL Portfolio",
    11: "Homelab & Local AI",
    12: "GitHub Projects",
    13: "LLMs & Agents",
    14: "Dante Audio Networks",
    15: "Music & Sound Design",
    16: "Home Automation",
    17: "Graphic & Web Design",
    18: "Engineering & Automation",
    19: "Health & Strength Training"
  },
  ui: {
    backToView: "← Back to view",
    closeEsc: "close [ESC]",
    catA: "A // CATEGORY",
    catB: "B // ROLE & PERIOD",
    catC: "C // OUTCOME",
    catD: "D // TECHNOLOGIES",
    learned: "WHAT I LEARNED & BUILT",
    reflection: "REFLECTION & TAKEAWAY",
    copy: "COPY ⎘",
    copied: "COPIED ✓",
    scrollDown: "Scroll down to continue ↓",
    backTop: "Back to top ↑",
    openThesisDoc: "Open thesis documentation",
    openDoc: "Open documentation"
  },
  slides: {
    1: {
      title: 'I build systems <em class="hx-serif">that last.</em>',
      subtitle: "Tartu Vocational College (VOCO) IS26 student, former manufacturing shift lead (Torm Metall OÜ Department Employee of the Year 2025), and 1st Infantry Brigade eFP signal specialist.",
      hudMeta: "WHO AM I",
      cards: [
        { title: "Leadership & comms", desc: "Shift lead at Torm Metall OÜ (Department Employee of the Year 2025), Flink B.V. Netherlands (English B2), and 1st Inf. Bde eFP signal specialist." },
        { title: "VOCO & homelab", desc: "Proxmox VE HA clusters, Windows Server/AD, Linux, VLAN/MikroTik networking, Home Assistant, and Dante L1/L2." },
        { title: "Spring 2027 Internship", desc: "12.04.2027 – 06.06.2027 · Tartu or across Estonia · Estonian native, English B2 · AM/B/B1 license." }
      ],
      actions: [
        { label: "Open full profile & CV" },
        { label: "How I learn & work ↓" }
      ],
      caseData: {
        title: "Angro Raja — Profile, Motivation Letter & Full CV",
        excerpt: "My path into IT comes from strong hands-on technical curiosity, diverse interests, and real-world work experience. I have led shifts in manufacturing, worked in international teams, and served in Tapa HQ & Signal Company as an eFP signal specialist maintaining communications between Estonian and allied forces.",
        role: "Junior IT Systems Specialist Student (IS26)",
        module: "Tartu Vocational College (VOCO)",
        outcome: "Internship ready · Spring 2027",
        learned: "Curiosity in hardware, audio systems, servers, and home automation guided me from tinkering to systematic IT administration across Windows/Linux servers, virtualization, networking, and diagnostics.",
        reflection: "I have genuine passion for IT and believe strong specialists grow through steady daily progress — every solved fault, configured service, or completed lab widens my perspective."
      }
    },
    2: {
      title: 'From clarity to practice <em class="hx-serif">&amp; growth.</em>',
      subtitle: "New technologies click fastest for me through hands-on building, deliberate testing, and finding root causes.",
      hudMeta: "HOW I LEARN & WORK",
      cards: [
        { title: "Build & test", desc: "I build services from scratch in Proxmox and on bare metal, simulating faults until every link makes sense." },
        { title: "Root-cause analysis", desc: "I read logs and connect networking, OS, and hardware to find the real cause rather than patching symptoms." },
        { title: "Reliability & order", desc: "I keep configs clean, meet deadlines, and take full ownership of results even under pressure." },
        { title: "Continuous growth", desc: "School labs and my 24/7 homelab server are my daily training ground for locking in new skills." }
      ],
      actions: [{ label: "What I learned at VOCO ↓" }]
    },
    3: {
      title: 'What I learned <em class="hx-serif">at VOCO?</em>',
      subtitle: "Tartu Vocational College (IS26, Level 4) — a structured overview of five core domains mastered through hands-on labs and projects.",
      hudMeta: "WHAT I LEARNED AT VOCO",
      cards: [
        { title: "Hosting Hardware", desc: "Physical server rack assembly and electrical checks, software RAID 1 mirroring, iSCSI Target/Initiator block storage, NIC Bonding (ESXi & Proxmox), and Cockpit web management." },
        { title: "Windows & Linux", desc: "Windows Server & workstations: Active Directory domain, OU hierarchy, GPO security & password policies, DHCP, and custom ISO. Linux/BSD: Debian CLI, chmod/chown, systemd, SSH, and Docker." },
        { title: "Networking & DNS", desc: "OSI-7 & TCP/IP layers, IPv4/VLSM subnets, routing, 3-switch VLAN 66/77 topology (0% loss), MikroTik basics, domain binding, and SPF/DKIM/DMARC email security." },
        { title: "Scripting & Git", desc: "Headless Debian VM with SSH keypairs, automation scripts in Bash and PowerShell, variables, conditionals, and version control in Git/GitHub (angro-voco)." }
      ],
      actions: [{ label: "Explore in detail" }],
      duoFoot: {
        text: "VOCO has also sparked a deeper personal interest in building new solutions — explore my school and personal projects in the e-portfolio.",
        cta: "Scroll down to open E-Portfolio ↓"
      }
    },
    4: {
      title: 'Hosting <em class="hx-serif">Hardware</em>',
      subtitle: "Server hardware, disk arrays, network interface redundancy, and physical server rack deployment",
      hudMeta: "HOSTING HARDWARE · 2026",
      cards: [
        { title: "RAID 1 & iSCSI storage", desc: "Mirroring, network block storage, and disk array fault tolerance." },
        { title: "NIC Bonding (ESXi & PVE)", desc: "Combining network interfaces for load balancing and failover." },
        { title: "Cockpit & server rack", desc: "Web-based server administration and physical rack electrical verification." }
      ],
      actions: [{ label: "Quick view: topics & skills →" }],
      caseData: {
        title: "Hosting Hardware",
        excerpt: "Hardware architecture for servers and data centers, storage redundancy, and connecting physical and virtual infrastructure.",
        role: "Systems Administrator (VOCO IS26)",
        module: "Hosting Hardware",
        outcome: "Storage redundancy, NIC teaming, and physical rack readiness",
        learned: "Learned software RAID 1 mirroring, iSCSI Target/Initiator LUN setup, LACP/Active-Backup NIC bonding on ESXi and Proxmox, plus physical 19\" rack assembly and electrical verification.",
        reflection: "Hands-on work with physical hardware and hypervisors gave me solid insight into server reliability and storage array behavior."
      }
    },
    5: {
      title: 'Windows Servers &amp; <em class="hx-serif">Workstations</em>',
      subtitle: "Enterprise domain infrastructure (Active Directory), Group Policy (GPO), DHCP services, and custom installation media (ISO)",
      hudMeta: "WINDOWS — SERVERS & WORKSTATIONS · 2026",
      cards: [
        { title: "Active Directory & domain", desc: "Central domain controller (AD DS), OU hierarchy, user accounts, and role-based access." },
        { title: "GPO & user policies", desc: "Centralized security and password rules, local account management, and workstation restrictions." },
        { title: "DHCP & custom ISO", desc: "Automated IP scope delivery (DHCP) and building standardized Windows ISO installers." }
      ],
      actions: [{ label: "Quick view: topics & skills →" }],
      caseData: {
        title: "Windows — Servers & Workstations",
        excerpt: "Building an enterprise Windows server & client environment from scratch: Active Directory, GPO, DHCP, and custom ISO media.",
        role: "Windows Systems Administrator (VOCO IS26)",
        module: "Windows Servers & Workstations",
        outcome: "Working AD domain, GPO policies, DHCP, and custom ISO",
        learned: "Built an Active Directory Forest/Domain, logical OU tree, GPO security & password policies, DHCP scopes/reservations, and customized Windows 11 installation media (ISO).",
        reflection: "Domain administration and ISO preparation skills directly supported building the 3 golden templates for my 28 Windows 11 VDI workstations."
      }
    },
    6: {
      title: 'Linux Servers &amp; <em class="hx-serif">Workstations</em>',
      subtitle: "Command-line administration of Linux and BSD servers (Debian CLI), users & permissions, systemd services, and Docker containers",
      hudMeta: "LINUX — SERVERS & WORKSTATIONS · 2026",
      cards: [
        { title: "CLI administration", desc: "File management, users and permissions (chmod, chown), package management, and log analysis." },
        { title: "Services & systemd", desc: "Headless Debian servers, systemd service lifecycle, and secure SSH remote management." },
        { title: "Containers & Docker", desc: "Deploying, isolating, and managing containerized workloads with Docker." }
      ],
      actions: [{ label: "Quick view: topics & skills →" }],
      caseData: {
        title: "Linux — Servers & Workstations",
        excerpt: "Command-line administration of Linux and BSD systems, service management, filesystems, and Docker containerization.",
        role: "Linux Systems Administrator (VOCO IS26)",
        module: "Linux / BSD Servers & Workstations",
        outcome: "Solid Linux CLI skills and containerized services",
        learned: "Practiced headless Debian/BSD CLI management, POSIX file permissions (chmod/chown), systemd units and journalctl diagnostics, SSH Ed25519 key auth, and Docker isolation.",
        reflection: "Prior experience with Debian and Proxmox gave me a strong head start; I continue deepening log analysis and BSD specifics."
      }
    },
    7: {
      title: 'Computer Networks &amp; <em class="hx-serif">VLAN</em>',
      subtitle: "Network models, IPv4 subnets, VLAN segmentation, DNS services, domain management, and SPF/DKIM/DMARC email security",
      hudMeta: "NETWORKING, VLAN & DNS · 2026",
      cards: [
        { title: "VLAN 66 / 77 topology", desc: "3 switches, Native VLAN 77, 0% packet loss, <1ms latency, and MikroTik basics." },
        { title: "OSI-7, VLSM & TCP/UDP", desc: "IPv4 subnet design, traffic load planning, DHCP, routing, and protocol analysis." },
        { title: "DNS, domain & mail security", desc: "Custom domain binding, DNS records, and SPF, DKIM, and DMARC hardening." }
      ],
      actions: [{ label: "Quick view: topics & skills →" }],
      caseData: {
        title: "Computer Networks, VLAN & DNS Infrastructure",
        excerpt: "Enterprise LAN architecture, IP addressing, routing, switch VLAN segmentation, and secure DNS & email authentication (SPF, DKIM, DMARC).",
        role: "Network & DNS Administrator (VOCO IS26)",
        module: "Networking & Infrastructure Services",
        outcome: "Segmented VLAN network (0% loss, <1ms) & hardened DNS/mail",
        learned: "Mastered VLSM subnetting, 3-switch 802.1Q VLAN 66/77 trunking (Native VLAN 77, <1ms, 0% packet loss), MikroTik RouterOS basics, and domain SPF/DKIM/DMARC email security.",
        reflection: "Clear understanding of network layers, VLANs, and DNS/mail security forms the foundation for every server and firewall deployment."
      }
    },
    8: {
      title: 'Scripting &amp; <em class="hx-serif">Automation</em>',
      subtitle: "Automating system administration across both Linux (Bash, SSH, Git) and Windows (PowerShell) — both public repos on GitHub",
      hudMeta: "SCRIPTING · 2026",
      cards: [
        { title: "Linux scripting (Bash)", desc: "Headless Debian VM, SSH keys, Bash variables, user input, and conditionals for automation." },
        { title: "Windows scripting (PowerShell)", desc: "PowerShell and CLI scripts for automating users, files, services, and admin tasks." },
        { title: "Version control & Git", desc: "Maintaining scripts and configs in Git/GitHub with clean commit history and folder structure." }
      ],
      actions: [{ label: "Quick view: Linux & Windows scripts →" }],
      caseData: {
        title: "Scripting — Linux (Bash) & Windows (PowerShell)",
        excerpt: "Overview of both Linux and Windows scripting labs from VOCO: Bash scripts, SSH key-based management, PowerShell automation, and Git version control.",
        role: "Script Author & Sysadmin (VOCO IS26)",
        module: "Scripting & Version Control",
        outcome: "2 public script repositories (Bash & PowerShell)",
        learned: "Learned to write reusable automation scripts in both Bash and PowerShell while keeping everything cleanly tracked in Git.",
        reflection: "Testing every concept on a real VM and committing to Git built strong automation habits. Next up: deeper loops and error handling."
      }
    },
    9: {
      title: 'Hosting Hardware <em class="hx-serif">Thesis</em>',
      subtitle: "Critical medical services disaster recovery & VDI (Proxmox VE 9.1.1) · ~60s failover · planned VOCO graduation thesis",
      hudMeta: "HOSTING HARDWARE THESIS · 2026",
      cards: [
        { title: "2 Proxmox VE 9.1 nodes", desc: "Hyperconverged cluster tartudiag-cl (pve01 / pve02) without SAN, monitored by Dell iDRAC9 and Zabbix." },
        { title: "28 Windows 11 VDIs", desc: "5 hospital departments, critical AD/DNS, HIS & PACS services, and 3 golden templates (901–903)." },
        { title: "ZFS & graduation thesis", desc: "5-min ZFS replication, RKAS security — likely evolving into my official VOCO graduation thesis." }
      ],
      extraStrip: [
        { label: "Cluster", value: "Proxmox VE 9.1.1 · tartudiag-cl · 2 nodes + QDevice" },
        { label: "Reliability", value: "28× Win11 VDI · ~60s failover · ZFS 5 min · RPO < 15 min" }
      ],
      actions: [{ label: "Explore thesis in detail" }],
      caseData: {
        title: "Disaster Recovery & VDI Solution for Critical Medical Services on Proxmox Cluster",
        excerpt: "Flagship project of the Hosting Hardware module (likely becoming my official VOCO graduation thesis): 28 Windows 11 VDI workstations on a hyperconverged Proxmox VE 9.1.1 cluster (tartudiag-cl) with ~60s automatic failover, 5-min ZFS replication (no SAN), and RKAS security standards.",
        role: "Infrastructure Architect & Builder (IS26)",
        module: "Hosting Hardware · Flagship Project",
        outcome: "~60s failover · RPO < 15 min · 28 VDI · 3 golden templates",
        learned: "Learned enterprise server hardware, Proxmox VE clustering, RAID/ZFS/LVM-Thin storage, Corosync/HA Manager failover handling, and Disaster Recovery documentation & testing.",
        reflection: "This project laid a rock-solid foundation for my likely VOCO graduation thesis. Next steps: physical external QDevice 3rd quorum vote, automated PBS off-site backups, and RTO/RPO benchmark reporting."
      }
    },
    10: {
      title: 'Docker &amp; WebGL <em class="hx-serif">E-Portfolio</em>',
      subtitle: "Custom-built personal portfolio infrastructure (angro-raja.me): containerized WordPress + MariaDB, 6500-particle GLSL 3D shader engine, and static export to GitHub Pages.",
      hudMeta: "PERSONAL PROJECT · 2026",
      cards: [
        { title: "Docker Compose & WP theme", desc: "Local container environment with persistent volumes, custom PHP theme, and automated diagnostics." },
        { title: "6500-particle WebGL 3D", desc: "Zero-dependency GLSL vertex/fragment shaders and smooth 3D morph transitions." },
        { title: "Static export & DNS", desc: "Static build published to GitHub Pages with custom domain routing and HTTPS/TLS." }
      ],
      actions: [{ label: "Quick view: architecture & build →" }],
      caseData: {
        title: "angro-raja.me — Docker WordPress + WebGL 3D + Static Cloud Hosting",
        excerpt: "Built my e-portfolio as a dual-layer system: authoring runs locally in Docker (WordPress + MariaDB), while a fast static build serves angro-raja.me directly from GitHub Pages.",
        role: "Author, Design & Infrastructure",
        module: "Personal Project",
        outcome: "Working hybrid stack (Docker + angro-raja.me)",
        learned: "Configured Docker Compose with persistent storage, wrote a custom GLSL 3D particle engine, and solved relative-path export, CNAME/A DNS routing, and HTTPS/CSP hardening.",
        reflection: "This project blended systems administration (Docker, DNS, TLS, scripting) and visual design into one maintainable system."
      }
    },
    11: {
      title: 'Homelab &amp; Local <em class="hx-serif">AI Platform</em>',
      subtitle: "24/7 Proxmox home server repurposed from an older desktop: virtualized services, local AI (Ollama), Home Assistant OS, and planned mini-rack upgrade.",
      hudMeta: "HOMELAB · 2024–2026",
      cards: [
        { title: "Hardware (pve-home)", desc: "Intel Core i7-8700 (6C/12T @ 4.6 GHz), 32 GB DDR4-2666, 2× 1 TB NVMe (ZFS RAID-1), 4 TB SATA CMR & Intel I219-V 1GbE." },
        { title: "VM/LXC & local AI", desc: "VM101 HAOS (Zigbee/MQTT), VM102 Debian 12 + Ollama (qwen3.5:9b, Open WebUI), CT103 Tailscale & CT104 Uptime Kuma." },
        { title: "6U–9U mini-rack roadmap", desc: "4 phases: wall rack & UPS → 2.5GbE PoE+ VLAN switch → 64 GB RAM & ZFS RAIDZ1 PBS NAS → 12–16 GB VRAM GPU." }
      ],
      extraStrip: [
        { label: "Core Stack", value: "Proxmox VE · Debian · Docker · Ollama · Home Assistant OS · Tailscale" },
        { label: "Planned", value: "6U–9U mini-rack · UPS · PoE/VLAN switch · ZFS NAS · GPU" }
      ],
      actions: [{ label: "Quick view: homelab architecture →" }],
      caseData: {
        title: "Personal Proxmox Homelab, Smart Home & Local AI Agents",
        excerpt: "Repurposed desktop running 24/7 as a Proxmox server hosting cloud-free Home Assistant OS, local Ollama LLMs, Tailscale access, and monitoring — with a detailed 4-phase mini-rack roadmap.",
        role: "Homelab Builder & Operator",
        module: "Personal Project",
        outcome: "24/7 local virtualization, smart home & AI environment"
      }
    },
    12: {
      title: 'GitHub <em class="hx-serif">Projects</em>',
      subtitle: "Open-source tools, local AI agents, and CLI/desktop utilities — built to solve real problems privately, fast, and without unnecessary dependencies.",
      hudMeta: "GITHUB · 6 REPOS",
      bottomLinkLabel: "Scroll down to explore my skills and interests",
      cards: [
        { title: "local-ai-powered-it-toolkit (ITKit v3.2)", desc: "Standalone 1.5 MB Windows desktop app (.NET 8 WPF + WebView2) for networking, .pcap analysis, TLS/HTTP audits, 127+ refs, and local Ollama AI." },
        { title: "antigravity-quota-tracker (AQT)", desc: "Minimalist Windows taskbar & system tray quota tracker for 7-day and 5-hour limits. Zero settings, Alt+Drag, single-file .NET 8 exe." },
        { title: "cli-localagent", desc: "Autonomous Windows CLI coding & execution agent (Ollama & LiteLLM) with AST repo map, Git loop, and one-line PowerShell install." },
        { title: "local-pwd-manager", desc: "Zero-dependency encrypted Windows CLI/TUI password manager (PWV2: PBKDF2-SHA256 600k + HMAC), lockout backoff, and auto-clear clipboard." },
        { title: "cli-holy-scriptures", desc: "Fast Windows CLI tool (holy) for curated random and topic-based KJV Bible verses with optional 24h daily verse." },
        { title: "angro-raja.github.io", desc: "Personal portfolio website of Angro Raja (angro-raja.me) — 3D WebGL showcase, VOCO modules, diagrams, and CV." }
      ]
    },
    13: {
      title: 'LLMs &amp; <em class="hx-serif">Agents</em>',
      subtitle: "My primary daily workhorse is Google Antigravity — I use local models mainly inside custom tools I build (e.g. local-ai-powered-it-toolkit) and to test their capabilities.",
      hudMeta: "AI MODELS & AGENTS",
      cards: [
        { title: "Google Antigravity", desc: "Primary daily workhorse for scripting, architecture planning, debugging, and documentation." },
        { title: "Local models", desc: "Using local Ollama models embedded inside custom tools like local-ai-powered-it-toolkit." },
        { title: "Agent experiments", desc: "Built custom Python & Bash tool-calling agents to test the real-world capabilities of local models." }
      ],
      caseData: {
        title: "Local AI Models & Custom Agents",
        excerpt: "My primary daily workhorse is Google Antigravity. I use local language models (Ollama) mainly inside my own tools — such as local-ai-powered-it-toolkit — and in custom agent prototypes to test model capabilities.",
        role: "Homelab & Independent Development",
        module: "Skills & Interests · 01",
        outcome: "Antigravity workflow + local Ollama tool integrations",
        learned: "I rely on Google Antigravity daily for rapid development, root-cause analysis, and documentation, while integrating local Ollama models inside my own utilities and testing tool-calling agents (cli-localagent).",
        reflection: "The best results come from balance: a strong cloud workhorse (Google Antigravity) for complex engineering and lightweight local models embedded inside private tools."
      }
    },
    14: {
      title: 'Dante <em class="hx-serif">Audio Networks</em>',
      subtitle: "Audinate Dante Level 1 & Level 2 certified knowledge (IP audio networking, PTPv2 clock sync, QoS, IGMP, and redundancy). Helped build stage & audio systems in the Netherlands for highteamusic.nl events.",
      hudMeta: "DANTE L1 & L2",
      cards: [
        { title: "Dante Level 1 & 2", desc: "Audinate certifications (5h + 11h, 07.2024): designing and troubleshooting multi-switch IP audio networks." },
        { title: "PTPv2, QoS & IGMP", desc: "48 kHz audio transport (<1 ms latency), DSCP/QoS priorities, and IGMP Snooping for multicast control." },
        { title: "highteamusic.nl (NL)", desc: "Hands-on stage & sound system rigging, cabling, and live-event technical support." },
        { title: "Stage to network", desc: "Analog signals convert in stageboxes to IP streams over managed Cat6 switches (Primary/Secondary redundancy)." },
        { title: "Console, DAW & PA", desc: "Dante Controller routing, multitrack DAW recording, and low-latency delivery to main PA and monitors." },
        { title: "Link to IT networks", desc: "Live audio leaves zero room for latency or dropouts — building the exact same root-cause discipline as network ops." }
      ]
    },
    15: {
      title: 'Music &amp; <em class="hx-serif">Sound Design</em>',
      subtitle: "Over 10 years in music production, sound design, and home studio building — blending technical ears, rhythm, and digital signal processing.",
      hudMeta: "MUSIC · 10+ YEARS",
      cards: [
        { title: "Sound design & production", desc: "10+ years writing music, arrangement, synthesis, and digital audio processing in DAWs (e.g. Bitwig)." },
        { title: "Home studio planning & build", desc: "Acoustic planning, cabling, and setup of my own home studio — also helped friends build theirs." },
        { title: "Creative-technical mindset", desc: "Attention to detail, balance, and clarity directly strengthens clean systems architecture and UI design." },
        { title: "Home studio planning, acoustics & audio setups", desc: "Designed and built my personal home studio from scratch (acoustic panels, audio interface, monitor placement, cabling) and helped acquaintances with similar setups." }
      ]
    },
    16: {
      title: 'Home Assistant &amp; <em class="hx-serif">Home Automation</em>',
      subtitle: "Home Assistant OS running on the same Proxmox homelab — local Zigbee/MQTT sensors, lighting & energy monitoring, IoT VLAN readiness, and cloud-free reliability.",
      hudMeta: "HOME AUTOMATION & IOT",
      cards: [
        { title: "Home Assistant OS (PVE VM)", desc: "Runs 24/7 on pve-home (i7-8700 / 2× NVMe RAID-1) with automatic snapshot backups and Uptime Kuma monitoring." },
        { title: "Sensors, MQTT & automations", desc: "Zigbee2MQTT bridge, motion/door/temp/energy sensors with YAML scripts, scenes, and local alerts." },
        { title: "Network security & rack", desc: "Isolated IoT planning, Tailscale remote access, and future UPS + PoE/VLAN switch in the mini-rack." }
      ],
      actions: [{ label: "Quick view: smart home architecture →" }],
      caseData: {
        title: "Home Automation & Home Assistant Systems",
        excerpt: "Using my home as a real-world testbed where IT infrastructure (Proxmox server, backups, VLAN segmentation, and monitoring) meets practical daily automation.",
        role: "Homelab & Smart Home Architect",
        module: "Skills & Interests · 02",
        outcome: "100% locally operating smart home & monitoring",
        learned: "Built Home Assistant OS as a Proxmox VM with Zigbee2MQTT, sensors, event-driven automations, alerts, and local dashboards.",
        reflection: "Smart homes teach systematic thinking best: if a sensor or link drops, the system must stay predictable, logged, and fast to recover."
      }
    },
    17: {
      title: 'Graphic &amp; <em class="hx-serif">Web Design</em>',
      subtitle: "Clean typography, thoughtful user interfaces, and visual identity — from minimalist websites to interactive 3D solutions.",
      hudMeta: "GRAPHIC & WEB DESIGN",
      cards: [
        { title: "Web design & UI", desc: "Structured layouts, strong contrast, blogs, and clean business websites." },
        { title: "Graphic design", desc: "Typography, visual identity, print graphics, and digital creative assets." },
        { title: "Visual presentation", desc: "Blending creative design with working code, 3D graphics, and clear diagrams." }
      ],
      actions: [{ label: "Quick view: design story & surviving works (5) →" }],
      caseData: {
        title: "Graphic & Web Design — from freelance work to 3D web",
        excerpt: "Started graphic design in high school as a freelancer: vehicle advertising decals for a friend's father's company, track & album cover arts, thumbnails for creators, and overlays for live streamers. Most older source files and the old portfolio are lost and unrecoverable from web archives, but 5 surviving cover artworks are shown below.",
        role: "Freelance Designer & Web Builder",
        module: "Skills & Interests · 05",
        outcome: "Vehicle decals, cover arts, stream graphics & websites",
        learned: "Freelancing trained my eye for composition, color contrast, print prep, and hitting client briefs accurately. Web projects taught me to combine crisp design with working code.",
        reflection: "Although older portfolios and source files were lost over time, that same eye for typography, contrast, and clarity lives on in this portfolio and its technical diagrams."
      }
    },
    18: {
      title: 'Engineering &amp; <em class="hx-serif">Automation</em>',
      subtitle: "Hands-on interest in hardware, electronics, audio gear, and mechanics — taking things apart, understanding them, and making them run right.",
      hudMeta: "ENGINEERING & MECHANICS",
      cards: [
        { title: "Hardware & building", desc: "Assembling desktops and servers, cooling, power, and practical component maintenance." },
        { title: "Mechanics & tools", desc: "Mechanical intuition, precise troubleshooting, and practical real-world repair." },
        { title: "Electronics & audio", desc: "Cabling, amplifiers, interfaces, and hands-on stage equipment maintenance." }
      ]
    },
    19: {
      title: 'Health &amp; <em class="hx-serif">Strength Training</em>',
      subtitle: "3 years of consistent strength training — discipline, progressive overload, and mental balance supporting daily work and study.",
      hudMeta: "HEALTH & STRENGTH · 3 YRS",
      cards: [
        { title: "3 years of consistency", desc: "Regular strength training and weightlifting over three years with structured routines and goals." },
        { title: "Systematic progression", desc: "Tracking weights, reps, and recovery much like systems administration — small measurable steps." },
        { title: "Balance & energy", desc: "Good physical conditioning and sleep keep focus sharp during long labs and debugging." }
      ]
    },
    20: {
      title: 'Get in <em class="hx-serif">Touch</em>',
      subtitle: "Looking for an internship (12.04.2027 – 06.06.2027) in IT infrastructure, systems administration, networking, or helpdesk. Eager to apply VOCO skills in a real-world team and grow into a reliable specialist.",
      hudMeta: "INTERNSHIP 12.04–06.06.2027",
      cards: [
        { title: "angroraja@gmail.com", desc: "Email · click to copy" },
        { title: "+372 5553 1836", desc: "Phone · Estonian & English (B2)" }
      ],
      actions: [{ label: "Full CV & profile" }]
    }
  }
};
