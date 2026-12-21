export interface NavItem {
  label: string;
  href: string;
}

export interface MobileFeatureItem {
  id: "scanner" | "camera" | "idempotency" | "sync";
  title: string;
  description: string;
}

export interface ReliabilityPillar {
  id: "isolation" | "softDelete" | "atomicStock" | "security";
  title: string;
  description: string;
}

export interface WorkflowStep {
  step: string;
  title: string;
  description: string;
}

export interface FaqItem {
  question: string;
  answer: string;
}

export const LANDING_NAV_ITEMS: NavItem[] = [
  { label: "Features", href: "#features" },
  { label: "Mobile app", href: "#mobile-app" },
  { label: "Reliability", href: "#reliability" },
  { label: "How it works", href: "#how-it-works" },
  { label: "FAQ", href: "#faq" },
];

export const HERO_HIGHLIGHTS: string[] = [
  "Secure Environment",
  "Complete movement audit trail",
  "Mobile App",
];

export const MOBILE_FEATURES: MobileFeatureItem[] = [
  {
    id: "scanner",
    title: "Instant barcode lookup and catalog add",
    description:
      "Scan packaging to pull up on-hand quantities right away, or register a missing medication directly from the floor.",
  },
  {
    id: "camera",
    title: "Camera active only on the Scan tab",
    description:
      "The camera activates strictly while scanning and turns off immediately when you switch tabs to save battery.",
  },
  {
    id: "idempotency",
    title: "Duplicate-proof scans on weak Wi-Fi",
    description:
      "Automatic retry protection ensures a weak counter connection never records the same dispense or receipt twice.",
  },
  {
    id: "sync",
    title: "Persistent staff sign-in and live sync",
    description:
      "Staff stay signed in across shifts and every movement updates the exact same cloud inventory seen on the web.",
  },
];

export const RELIABILITY_PILLARS: ReliabilityPillar[] = [
  {
    id: "isolation",
    title: "Dedicated private workspace per pharmacy",
    description:
      "Every staff account is bound strictly to one pharmacy. Your catalog, stock ledger, and team records stay completely separate from other pharmacies.",
  },
  {
    id: "softDelete",
    title: "Zero erased records across catalog and staff",
    description:
      "Discontinued medications and former staff accounts are archived rather than erased, preserving your complete dispensing and audit history.",
  },
  {
    id: "atomicStock",
    title: "Negative stock prevented automatically",
    description:
      "Simultaneous dispenses check live shelf availability before deducting units, so counts stay accurate and every entry receives a unique tracking reference.",
  },
  {
    id: "security",
    title: "Encrypted passwords and role-verified access",
    description:
      "Staff passwords are strongly encrypted, sessions renew every 24 hours, and permissions are verified on every action.",
  },
];

export const WORKFLOW_STEPS: WorkflowStep[] = [
  {
    step: "01",
    title: "Register your pharmacy",
    description:
      "Enter your pharmacy name, license number, country, address, and owner account. Your local currency is set up automatically.",
  },
  {
    step: "02",
    title: "Add catalog and staff",
    description:
      "Add medications with barcodes, dosage forms, strength units, reorder alerts, and opening stock. Invite staff with role-specific access.",
  },
  {
    step: "03",
    title: "Scan and reconcile daily",
    description:
      "Record supplier deliveries, dispenses, returns, and supervisor adjustments from either the web dashboard or the Android scanner app.",
  },
];

export const FAQ_ITEMS: FaqItem[] = [
  {
    question: "How are staff permissions separated between counter staff and supervisors?",
    answer:
      "Owners and Managers can add or deactivate staff, update pharmacy contact details, and approve stock adjustments. Pharmacists can add and edit products plus record movements, while Technicians focus on receipts, issues, returns, and dispenses.",
  },
  {
    question: "What happens if two staff members dispense the last units at the same time?",
    answer:
      "Live shelf availability is verified right before stock is deducted. If there are not enough units remaining, the second request is blocked with a clear notice so inventory never drops below zero.",
  },
  {
    question: "Does the mobile app require dedicated barcode hardware?",
    answer:
      "No. The Android companion uses the phone camera strictly while scanning is open, and also supports manual barcode entry whenever packaging labels are worn.",
  },
  {
    question: "Are archived products or deactivated staff erased from audit history?",
    answer:
      "Never. Archiving a medication or deactivating a staff member hides it from active lists while keeping every historical movement and tracking reference intact for audits.",
  },
  {
    question: "Which currencies and countries are supported?",
    answer:
      "Selecting your pharmacy country during registration automatically configures the matching currency across stock valuations, unit prices, and both web and mobile apps.",
  },
];
