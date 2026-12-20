import { getDb, type ApplicationRow, type SketchRow } from "./db.mts";

export const YASH_PROFILE = {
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
    instagram: "https://www.instagram.com/y.a.j_2k3/",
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
        "Designed responsive frontend interfaces for enquiry management workflows using HTML, CSS, and Bootstrap.",
        "Developed and integrated RESTful APIs using ASP.NET Core and SQL Server.",
        "Implemented role-based UI flows for Admin, HR, and Applicant dashboards.",
        "Improved system usability and reduced manual effort by 30% through workflow optimization.",
      ],
    },
    {
      role: "Robotics Intern",
      org: "SNJB's College of Engineering, Nashik",
      period: "Jan 2023 – May 2023",
      highlights: [
        "Designed structured workflows for real-time automation systems.",
        "Developed logic improving system efficiency and operational flow.",
      ],
    },
  ],
  education: [
    {
      degree: "B.E. Computer Engineering",
      institution: "SNJB's Late Sau K.B. Jain College of Engineering",
      year: "2024",
    },
    {
      degree: "Higher Secondary Certificate (HSC)",
      institution: "MVP's Arts, Commerce & Science College, Nandgaon",
      year: "2020",
    },
  ],
  certifications: [".NET Full Stack Developer — CIIT Institute (2026)"],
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
      planType: "sketch" as const,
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
      planType: "sketch" as const,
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
      planType: "website" as const,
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
      planType: "website" as const,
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

export async function getLiveCatalog() {
  const db = getDb();
  const [sketches, applications] = await Promise.all([
    db.sql<SketchRow>`
      SELECT id, slug, title, category, description, medium, price_label, image_url, featured, sort_order, created_at, updated_at
      FROM sketches
      ORDER BY sort_order ASC, created_at DESC
    `,
    db.sql<ApplicationRow>`
      SELECT id, slug, title, description, app_url, repo_url, image_url, tech_stack, status, featured, sort_order, created_at, updated_at
      FROM applications
      ORDER BY sort_order ASC, created_at DESC
    `,
  ]);
  return { sketches, applications };
}
