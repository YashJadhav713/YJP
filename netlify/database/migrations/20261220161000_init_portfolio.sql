-- Initial global PostgreSQL schema & seed data for Yash Jadhav Portfolio (portfolio203.netlify.app)

CREATE TABLE IF NOT EXISTS orders (
  id BIGSERIAL PRIMARY KEY,
  order_ref TEXT UNIQUE NOT NULL,
  customer_name TEXT NOT NULL,
  customer_email TEXT,
  customer_phone TEXT,
  plan_type TEXT NOT NULL CHECK (plan_type IN ('sketch', 'website', 'custom')),
  plan_tier TEXT NOT NULL,
  price_label TEXT,
  preferred_call_slot TEXT,
  project_details TEXT,
  source TEXT NOT NULL DEFAULT 'order_form' CHECK (source IN ('order_form', 'gini_assistant', 'pricing_cta')),
  status TEXT NOT NULL DEFAULT 'new' CHECK (status IN ('new', 'call_scheduled', 'in_progress', 'completed', 'archived')),
  admin_notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_orders_created_at ON orders (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_orders_status ON orders (status);
CREATE INDEX IF NOT EXISTS idx_orders_plan_type ON orders (plan_type);

CREATE TABLE IF NOT EXISTS messages (
  id BIGSERIAL PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  phone TEXT,
  subject TEXT NOT NULL,
  message TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'unread' CHECK (status IN ('unread', 'replied', 'archived')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_messages_created_at ON messages (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_messages_status ON messages (status);

CREATE TABLE IF NOT EXISTS sketches (
  id BIGSERIAL PRIMARY KEY,
  slug TEXT UNIQUE NOT NULL,
  title TEXT NOT NULL,
  category TEXT NOT NULL,
  description TEXT,
  medium TEXT,
  price_label TEXT,
  image_url TEXT NOT NULL,
  featured BOOLEAN NOT NULL DEFAULT FALSE,
  sort_order INTEGER NOT NULL DEFAULT 100,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_sketches_order ON sketches (sort_order ASC, created_at DESC);

CREATE TABLE IF NOT EXISTS applications (
  id BIGSERIAL PRIMARY KEY,
  slug TEXT UNIQUE NOT NULL,
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  app_url TEXT,
  repo_url TEXT,
  image_url TEXT,
  tech_stack TEXT[] NOT NULL DEFAULT '{}',
  status TEXT NOT NULL DEFAULT 'Live' CHECK (status IN ('Live', 'In Progress', 'Prototype')),
  featured BOOLEAN NOT NULL DEFAULT FALSE,
  sort_order INTEGER NOT NULL DEFAULT 100,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_applications_order ON applications (sort_order ASC, created_at DESC);

-- Seed all 13 curated sketches
INSERT INTO sketches (slug, title, category, description, medium, price_label, image_url, featured, sort_order)
VALUES
  ('bal-gopal-krishna', 'Bal Gopal (Makhan Chor)', 'Devotional', 'Detailed graphite pencil artwork capturing playful childhood innocence of Lord Krishna with the overturned butter pot.', 'Graphite on A4 Paper', 'From ₹2,000', '/images/balgoppal.webp', TRUE, 1),
  ('radha-krishna-divine', 'Radha Krishna', 'Devotional', 'Expressive monochrome composition celebrating devotion, grace, and fine ornament shading.', 'Charcoal & Graphite', 'From ₹2,500', '/images/radhe.webp', TRUE, 2),
  ('traditional-lotus-portrait', 'Lotus Frame Portrait', 'Portraits', 'Hand-shaded traditional saree portrait surrounded by intricate hand-drawn lotus and floral motifs.', 'Graphite on A4 Spiral', 'From ₹3,000', '/images/riyu.webp', TRUE, 3),
  ('demon-slayer-infinity-castle', 'Demon Slayer — Infinity Castle', 'Anime', 'High-energy tribute illustration featuring Tanjiro and the Hashira line-up with dramatic graphite contrast.', 'Graphite & Ink', 'From ₹2,200', '/images/demon.webp', TRUE, 4),
  ('vintage-chair-portrait', 'Royal Vintage Portrait', 'Portraits', 'Classic seated portrait showcasing ornate Victorian chair carving and rich hair texture.', 'Graphite on A4 Paper', 'From ₹2,500', '/images/girl.webp', TRUE, 5),
  ('studio-painter-landscape', 'The Artist at Work', 'Landscape', 'Atmospheric studio scene capturing an artist painting a serene mountain valley beside a tray of brushes.', 'Charcoal & Graphite', 'From ₹2,800', '/images/env.webp', TRUE, 6),
  ('saree-portrait-study', 'Grace in Saree', 'Portraits', 'Realistic portrait focusing on nuanced expression, draped fabric textures, and natural lighting.', 'Graphite on A4 Paper', 'From ₹2,000', '/images/model.webp', FALSE, 7),
  ('serene-portrait-study', 'Moment of Stillness', 'Portraits', 'Expressive eyes-closed pencil study highlighting fine hair strands and soft facial tonal transitions.', 'Graphite on A4 Spiral', 'From ₹2,000', '/images/child.webp', FALSE, 8),
  ('hardy-sandhu-portrait', 'Hardy Sandhu', 'Portraits', 'Celebrity pencil portrait featuring layered hair shading, facial contours, and sharp linework.', 'Graphite on Paper', 'From ₹2,000', '/images/hardy-sandhu.webp', FALSE, 9),
  ('smiling-portrait-commission', 'Custom Portrait Study', 'Portraits', 'Crisp realistic portrait commissioned with lifelike eyes, blazer shading, and smooth skin tones.', 'Graphite on A4 Paper', 'From ₹2,000', '/images/rd.webp', FALSE, 10),
  ('anime-music-girl', 'Lo-Fi Melody', 'Anime', 'Clean anime character illustration with glowing eye highlights and delicate headphone detailing.', 'Graphite & Fine Liner', 'From ₹1,800', '/images/kg.webp', FALSE, 11),
  ('anime-contemplation', 'Quiet Gaze', 'Anime', 'Minimalist manga-inspired portrait focusing on flowing hair silhouettes and calm expression.', 'Graphite on A4 Spiral', 'From ₹1,800', '/images/kb.webp', FALSE, 12),
  ('anime-hoodie-pose', 'Street Style Sketch', 'Anime', 'Dynamic anime figure drawing highlighting fabric folds, shadow depth, and clean proportions.', 'Graphite on A4 Spiral', 'From ₹1,800', '/images/love.webp', FALSE, 13)
ON CONFLICT (slug) DO NOTHING;

-- Seed the 3 applications from Yash's resume (editable placeholders for live URLs & uploaded screenshots)
INSERT INTO applications (slug, title, description, app_url, repo_url, image_url, tech_stack, status, featured, sort_order)
VALUES
  (
    'task-management-system',
    'Task Management System',
    'Responsive full-stack task creation, tracking, and update platform built with clean navigation and real-time ASP.NET Core Web API data handling (Oct 2025 – Dec 2025).',
    NULL,
    NULL,
    NULL,
    ARRAY['ASP.NET Core', 'Web API', 'HTML/CSS', 'Bootstrap', 'JavaScript', 'SQL Server'],
    'Prototype',
    TRUE,
    1
  ),
  (
    'centralized-enquiry-system',
    'Centralized Enquiry System',
    'Multi-role enquiry submission and tracking application with dedicated dashboards for Admin, HR, and Applicants — reducing manual tracking effort by 30% (Aug 2025 – Sep 2025).',
    NULL,
    NULL,
    NULL,
    ARRAY['ASP.NET Core', 'REST API', 'SQL Server', 'Bootstrap', 'Role-Based UI'],
    'Prototype',
    TRUE,
    2
  ),
  (
    'student-record-management-system',
    'Student Record Management System',
    'Structured MVC + Web API application for complete student record CRUD operations with intuitive layouts and responsive UI (Jan 2026 – Feb 2026).',
    NULL,
    NULL,
    NULL,
    ARRAY['ASP.NET MVC', 'Entity Framework Core', 'Web API', 'SQL Server', 'Bootstrap'],
    'Prototype',
    TRUE,
    3
  )
ON CONFLICT (slug) DO NOTHING;
