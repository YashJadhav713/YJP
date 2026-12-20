import type { ApplicationItem, PortfolioPayload, ProfileData, SketchItem } from "../types";

export const SEED_PROFILE: ProfileData = {
  fullName: "Er. Yash Anil Jadhav",
  brandName: "Yash Jadhav",
  headline: "Full-Stack .NET Developer, Realistic Sketch Artist & Design Patent Holder",
  location: "Nandgaon, Nashik, Maharashtra, India",
  phone: "+91 7030143168",
  phoneRaw: "7030143168",
  email: "yashj7351@gmail.com",
  website: "https://portfolio203.netlify.app",
  socials: {
    linkedin: "https://www.linkedin.com/in/yash-jadhav-nandgaon712003/",
    linkedinAlt: "https://www.linkedin.com/in/713-yash",
    instagram: "https://www.instagram.com/thesauravjadhav/",
    pinterest: "https://pin.it/33FH6IFmb",
    facebook: "https://www.facebook.com/profile.php?id=100044449358705",
    github: "https://github.com/YashJadhav713",
    maps: "https://maps.app.goo.gl/QGP6xN5WJEKVgWz58",
  },
  experience: [
    {
      role: ".NET Developer Trainee",
      org: "CIIT Institute, Pune",
      period: "Jul 2025 – Dec 2025",
      highlights: [
        "Developed responsive web interfaces and integrated REST APIs using ASP.NET Core.",
        "Built enquiry management workflows for Applicant, Admin, and HR modules.",
        "Implemented role-based authentication and authorization systems.",
        "Improved application efficiency through workflow automation and database optimization.",
      ],
    },
    {
      role: "Robotics Intern",
      org: "SNJB's College of Engineering, Nashik",
      period: "Jan 2023 – May 2023",
      highlights: [
        "Designed automation logic and control systems for robotic applications.",
        "Collaborated on real-time object processing and workflow automation.",
      ],
    },
  ],
  education: [
    {
      degree: "Bachelor of Engineering (Computer Engineering)",
      institution: "SNJB's Late Sau K.B. Jain College of Engineering",
      year: "2024",
    },
    {
      degree: "Higher Secondary Certificate (HSC)",
      institution: "MVP's Arts, Commerce & Science College, Nandgaon",
      year: "2020",
    },
    {
      degree: "Secondary School Certificate (SSC)",
      institution: "V.J. High School, Nandgaon",
      year: "2018",
    },
  ],
  certifications: ["Dot NET Full Stack Developer — CIIT Institute, Pune (2026)"],
  patents: [
    {
      id: "402884-001",
      title: "Bird and Drone Deflector",
      classCode: "Class 29-02",
      filedDate: "22 Dec 2023",
      issuedDate: "14 Mar 2024",
      serialNo: "160042",
      imageUrl: "/images/patent-bird-drone.webp",
      summary: "Registered Indian industrial design patent for an intelligent bird and drone deflector device.",
    },
    {
      id: "400357-001",
      title: "Robot for Exploration",
      classCode: "Class 15-99",
      filedDate: "21 Nov 2023",
      issuedDate: "01 Feb 2024",
      serialNo: "156484",
      imageUrl: "/images/patent-robot.webp",
      summary: "Registered Indian industrial design patent for an autonomous terrain exploration robot.",
    },
    {
      id: "400616-001",
      title: "Smart Hoverboard",
      classCode: "Class 12-11",
      filedDate: "24 Nov 2023",
      issuedDate: "05 Jan 2024",
      serialNo: "152102",
      imageUrl: "/images/patent-hoverboard.webp",
      summary: "Registered Indian industrial design patent for a next-generation smart personal hoverboard.",
    },
  ],
  plans: [
    {
      id: "sketch-a4",
      planType: "sketch",
      tier: "A4 Realistic Sketch",
      price: "₹2,000",
      subtitle: "Single portrait • Hand-shaded graphite",
      popular: false,
      features: [
        "Detailed A4 realistic pencil sketch",
        "High-res digital scan included",
        "Optional physical framed delivery",
        "1 free revision before shipping",
      ],
    },
    {
      id: "sketch-a3",
      planType: "sketch",
      tier: "A3 Master Portrait",
      price: "₹4,000",
      subtitle: "Couple / Detailed background artwork",
      popular: true,
      features: [
        "Large A3 gallery-grade paper",
        "Up to 2 faces + custom background",
        "Digital + safe nationwide delivery",
        "Priority turnaround option",
      ],
    },
    {
      id: "website-starter",
      planType: "website",
      tier: "Portfolio / Business Site",
      price: "₹6,000",
      subtitle: "Per project • Responsive & modern UI",
      popular: true,
      features: [
        "Custom responsive web design",
        "Research, copy & graphic assets",
        "Domain & cloud deployment setup",
        "Post-launch support included",
      ],
    },
    {
      id: "website-fullstack",
      planType: "website",
      tier: "Full-Stack Web App",
      price: "₹15,000+",
      subtitle: "Database, APIs & Admin Dashboard",
      popular: false,
      features: [
        "ASP.NET Core or modern React stack",
        "SQL database + REST API integration",
        "Role-based Admin & user dashboards",
        "Deployment, SSL & ongoing support",
      ],
    },
  ],
};

export const SEED_SKETCHES: SketchItem[] = [
  { id: 1, slug: "bal-gopal-krishna", title: "Bal Gopal (Makhan Chor)", category: "Devotional", description: "Detailed graphite pencil artwork capturing playful childhood innocence of Lord Krishna with the overturned butter pot.", medium: "Graphite on A4 Paper", price_label: "From ₹2,000", image_url: "/images/balgoppal.webp", featured: true, sort_order: 1 },
  { id: 2, slug: "radha-krishna-divine", title: "Radha Krishna", category: "Devotional", description: "Expressive monochrome composition celebrating devotion, grace, and fine ornament shading.", medium: "Charcoal & Graphite", price_label: "From ₹2,500", image_url: "/images/radhe.webp", featured: true, sort_order: 2 },
  { id: 3, slug: "traditional-lotus-portrait", title: "Lotus Frame Portrait", category: "Portraits", description: "Hand-shaded traditional saree portrait surrounded by intricate hand-drawn lotus and floral motifs.", medium: "Graphite on A4 Spiral", price_label: "From ₹3,000", image_url: "/images/riyu.webp", featured: true, sort_order: 3 },
  { id: 4, slug: "demon-slayer-infinity-castle", title: "Demon Slayer — Infinity Castle", category: "Anime", description: "High-energy tribute illustration featuring Tanjiro and the Hashira line-up with dramatic graphite contrast.", medium: "Graphite & Ink", price_label: "From ₹2,200", image_url: "/images/demon.webp", featured: true, sort_order: 4 },
  { id: 5, slug: "vintage-chair-portrait", title: "Royal Vintage Portrait", category: "Portraits", description: "Classic seated portrait showcasing ornate Victorian chair carving and rich hair texture.", medium: "Graphite on A4 Paper", price_label: "From ₹2,500", image_url: "/images/girl.webp", featured: true, sort_order: 5 },
  { id: 6, slug: "studio-painter-landscape", title: "The Artist at Work", category: "Landscape", description: "Atmospheric studio scene capturing an artist painting a serene mountain valley beside a tray of brushes.", medium: "Charcoal & Graphite", price_label: "From ₹2,800", image_url: "/images/env.webp", featured: true, sort_order: 6 },
  { id: 7, slug: "saree-portrait-study", title: "Grace in Saree", category: "Portraits", description: "Realistic portrait focusing on nuanced expression, draped fabric textures, and natural lighting.", medium: "Graphite on A4 Paper", price_label: "From ₹2,000", image_url: "/images/model.webp", featured: false, sort_order: 7 },
  { id: 8, slug: "serene-portrait-study", title: "Moment of Stillness", category: "Portraits", description: "Expressive eyes-closed pencil study highlighting fine hair strands and soft facial tonal transitions.", medium: "Graphite on A4 Spiral", price_label: "From ₹2,000", image_url: "/images/child.webp", featured: false, sort_order: 8 },
  { id: 9, slug: "hardy-sandhu-portrait", title: "Hardy Sandhu", category: "Portraits", description: "Celebrity pencil portrait featuring layered hair shading, facial contours, and sharp linework.", medium: "Graphite on Paper", price_label: "From ₹2,000", image_url: "/images/hardy-sandhu.webp", featured: false, sort_order: 9 },
  { id: 10, slug: "smiling-portrait-commission", title: "Custom Portrait Study", category: "Portraits", description: "Crisp realistic portrait commissioned with lifelike eyes, blazer shading, and smooth skin tones.", medium: "Graphite on A4 Paper", price_label: "From ₹2,000", image_url: "/images/rd.webp", featured: false, sort_order: 10 },
  { id: 11, slug: "anime-music-girl", title: "Lo-Fi Melody", category: "Anime", description: "Clean anime character illustration with glowing eye highlights and delicate headphone detailing.", medium: "Graphite & Fine Liner", price_label: "From ₹1,800", image_url: "/images/kg.webp", featured: false, sort_order: 11 },
  { id: 12, slug: "anime-contemplation", title: "Quiet Gaze", category: "Anime", description: "Minimalist manga-inspired portrait focusing on flowing hair silhouettes and calm expression.", medium: "Graphite on A4 Spiral", price_label: "From ₹1,800", image_url: "/images/kb.webp", featured: false, sort_order: 12 },
  { id: 13, slug: "anime-hoodie-pose", title: "Street Style Sketch", category: "Anime", description: "Dynamic anime figure drawing highlighting fabric folds, shadow depth, and clean proportions.", medium: "Graphite on A4 Spiral", price_label: "From ₹1,800", image_url: "/images/love.webp", featured: false, sort_order: 13 },
];

export const SEED_APPLICATIONS: ApplicationItem[] = [
  {
    id: 1,
    slug: "task-management-system",
    title: "Task Management System",
    description: "Responsive full-stack task creation, tracking, and update platform built with clean navigation and real-time ASP.NET Core Web API data handling (Oct 2025 – Dec 2025).",
    app_url: null,
    repo_url: null,
    image_url: null,
    tech_stack: ["ASP.NET Core", "Web API", "HTML/CSS", "Bootstrap", "JavaScript", "SQL Server"],
    status: "Prototype",
    featured: true,
    sort_order: 1,
  },
  {
    id: 2,
    slug: "centralized-enquiry-system",
    title: "Centralized Enquiry System",
    description: "Multi-role enquiry submission and tracking application with dedicated dashboards for Admin, HR, and Applicants — reducing manual tracking effort by 30% (Aug 2025 – Sep 2025).",
    app_url: null,
    repo_url: null,
    image_url: null,
    tech_stack: ["ASP.NET Core", "REST API", "SQL Server", "Bootstrap", "Role-Based UI"],
    status: "Prototype",
    featured: true,
    sort_order: 2,
  },
  {
    id: 3,
    slug: "student-record-management-system",
    title: "Student Record Management System",
    description: "Structured MVC + Web API application for complete student record CRUD operations with intuitive layouts and responsive UI (Jan 2026 – Feb 2026).",
    app_url: null,
    repo_url: null,
    image_url: null,
    tech_stack: ["ASP.NET MVC", "Entity Framework Core", "Web API", "SQL Server", "Bootstrap"],
    status: "Prototype",
    featured: true,
    sort_order: 3,
  },
];

export const SEED_PORTFOLIO: PortfolioPayload = {
  sketches: SEED_SKETCHES,
  applications: SEED_APPLICATIONS,
  patents: SEED_PROFILE.patents,
  plans: SEED_PROFILE.plans,
  profile: SEED_PROFILE,
};

export const SKILL_GROUPS = [
  {
    title: "Frontend Technologies",
    items: ["HTML5", "CSS3", "JavaScript (ES6)", "Bootstrap", "TailwindCSS", "React"],
  },
  {
    title: "Backend & Database",
    items: ["ASP.NET Core", "ASP.NET MVC", "Web API", "Entity Framework Core", "C#", "C++", "SQL", "SQL Server"],
  },
  {
    title: "Tools & Core Concepts",
    items: ["Git", "GitHub", "Postman", "Swagger", "Visual Studio", "REST APIs", "OOP", "Auth & CRUD"],
  },
  {
    title: "Art & Design",
    items: ["Realistic Sketching", "Charcoal & Graphite", "Figma", "Canva", "Adobe Photoshop"],
  },
];

export const RESUME_PROJECTS = [
  {
    title: "Invoice Management System (ASP.NET MVC + SQL Server)",
    period: "Jan 2026 – Feb 2026",
    points: [
      "Developed a web-based Invoice Management System using ASP.NET MVC, C#, and SQL Server.",
      "Implemented customer, product, and invoice management with full CRUD functionality.",
      "Designed responsive user interfaces using HTML, CSS, Bootstrap, and JavaScript.",
      "Integrated SQL Server database for efficient data storage and invoice generation.",
    ],
  },
  {
    title: "Portfolio Website",
    period: "Dec 2025 – Jan 2026",
    points: [
      "Designed and developed a personal portfolio website showcasing projects and technical skills.",
      "Built mobile-friendly responsive layouts using HTML, CSS, and Bootstrap.",
      "Applied modern UI/UX principles for better accessibility and user engagement.",
    ],
  },
  {
    title: "Centralized Enquiry API System",
    period: "Aug 2025 – Sep 2025",
    points: [
      "Developed 10+ REST API endpoints with ASP.NET Core and Entity Framework Core.",
      "Built role-based workflows with automated status tracking and application assignment.",
      "Reduced manual tracking effort by 30% through workflow automation.",
    ],
  },
];
