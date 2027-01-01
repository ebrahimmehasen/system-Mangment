import { Prisma, type TargetClientBranches } from "@prisma/client";

/** Size scale by headcount; the keys are stored in size_level, smallest first. */
export const COMPANY_SIZE_LEVELS: Record<number, string> = {
  1: "صغيرة جدًا (أقل من 20)",
  2: "صغيرة (20-49)",
  3: "متوسطة (50-199)",
  4: "كبيرة (200-499)",
  5: "كبيرة جدًا (500 أو أكتر)",
};

export const BRANCHES_LABELS: Record<string, string> = {
  yes: "ليها فروع",
  possible: "احتمال، محتاج تأكيد",
  none_found: "ملقيناش فروع",
};

export const SIZE_SOURCE_LABELS: Record<string, string> = {
  published: "رقم منشور",
  estimate: "تقدير",
};

/** Smallest company first; unsized ones last, and the published headcount orders companies inside a level. */
export const TARGET_CLIENT_ORDER: Prisma.TargetClientOrderByWithRelationInput[] = [
  { sizeLevel: { sort: "asc", nulls: "last" } },
  { employeeCount: { sort: "asc", nulls: "first" } },
  { companyName: "asc" },
];

export function companySizeLabel(t: { sizeLevel: number | null; employeeCount: number | null }): string | null {
  if (!t.sizeLevel) return null;
  return `${COMPANY_SIZE_LEVELS[t.sizeLevel]}${t.employeeCount ? "" : " - تقدير"}`;
}

export const TARGET_CLIENT_STATUS_LABELS: Record<string, string> = {
  available: "متاح",
  claimed: "شغال عليه",
  won: "نجح",
  lost: "فشل",
  inactive: "معطّل",
};

export const WHATSAPP_MESSAGE_MAX = 2000;

/** One-tap WhatsApp follow-ups; the label is what gets written in the timeline. */
export const WHATSAPP_UPDATES: Record<string, string> = {
  sent: "بعتله على الواتساب، مستني رد",
  replied: "رد على الواتساب",
  no_reply: "مردش على الواتساب",
  not_interested: "رد على الواتساب ومش مهتم",
};

/** Digits for a wa.me link, or null when it is not a mobile number (landlines have no WhatsApp). */
export function toWhatsappNumber(raw: string | null | undefined): string | null {
  const digits = (raw ?? "").replace(/\D/g, "").replace(/^00/, "");
  if (/^01[0125]\d{8}$/.test(digits)) return `2${digits}`;
  if (/^201[0125]\d{8}$/.test(digits)) return digits;
  // Any other country must be written with its code; Egyptian landlines start with 0 or 20.
  return /^(?!0|20)\d{10,15}$/.test(digits) ? digits : null;
}

export interface TargetClientFormValues {
  companyName: string;
  phones: string; // comma/newline-separated in the form, stored as string[]
  facebook: string;
  instagram: string;
  whatsapp: string;
  website: string;
  sizeLevel: string;
  employeeCount: string;
  companySize: string;
  industry: string;
  area: string;
  branches: string;
  script: string;
  notes: string;
}

export interface TargetClientParsed {
  contactPhones: string[];
  socialLinks: Record<string, string> | null;
  sizeLevel: number | null;
  employeeCount: number | null;
  branches: TargetClientBranches | null;
}

export interface TargetClientFilters {
  q: string;
  status?: string;
  size?: string;
  source?: string;
  area?: string;
  industry?: string;
  branches?: string;
}

/** Shared list filter for the /target-clients page. */
export function targetClientListWhere(f: TargetClientFilters): Prisma.TargetClientWhereInput {
  const term = f.q.trim();
  return {
    // Values come from the URL: anything outside the known options is ignored.
    ...(f.status && f.status in TARGET_CLIENT_STATUS_LABELS ? { status: f.status as never } : {}),
    ...(f.branches && f.branches in BRANCHES_LABELS ? { branches: f.branches as never } : {}),
    ...(f.source === "published" ? { employeeCount: { not: null } } : {}),
    ...(f.source === "estimate" ? { employeeCount: null, sizeLevel: { not: null } } : {}),
    // After the estimate rule, so a chosen size wins over its "has any size".
    ...(f.size && f.size in COMPANY_SIZE_LEVELS ? { sizeLevel: Number(f.size) } : {}),
    ...(f.area ? { area: f.area } : {}),
    ...(f.industry ? { industry: f.industry } : {}),
    ...(term
      ? {
          OR: [
            { companyName: { contains: term, mode: "insensitive" } },
            { website: { contains: term, mode: "insensitive" } },
            { notes: { contains: term, mode: "insensitive" } },
          ],
        }
      : {}),
  };
}

export function sizeLevelFor(employees: number): number {
  return employees < 20 ? 1 : employees < 50 ? 2 : employees < 200 ? 3 : employees < 500 ? 4 : 5;
}

export function parseTargetClientForm(formData: FormData): {
  values: TargetClientFormValues;
  errors: Partial<Record<keyof TargetClientFormValues, string>>;
  parsed: TargetClientParsed;
} {
  const values: TargetClientFormValues = {
    companyName: String(formData.get("companyName") ?? "").trim(),
    phones: String(formData.get("phones") ?? "").trim(),
    facebook: String(formData.get("facebook") ?? "").trim(),
    instagram: String(formData.get("instagram") ?? "").trim(),
    whatsapp: String(formData.get("whatsapp") ?? "").trim(),
    website: String(formData.get("website") ?? "").trim(),
    sizeLevel: String(formData.get("sizeLevel") ?? "").trim(),
    employeeCount: String(formData.get("employeeCount") ?? "").trim(),
    companySize: String(formData.get("companySize") ?? "").trim(),
    industry: String(formData.get("industry") ?? "").trim(),
    area: String(formData.get("area") ?? "").trim(),
    branches: String(formData.get("branches") ?? "").trim(),
    script: String(formData.get("script") ?? "").trim(),
    notes: String(formData.get("notes") ?? "").trim(),
  };

  const errors: Partial<Record<keyof TargetClientFormValues, string>> = {};

  if (!values.companyName) errors.companyName = "اسم الشركة مطلوب.";
  else if (values.companyName.length > 200) errors.companyName = "الاسم طويل جدًا.";

  if (values.sizeLevel && !(values.sizeLevel in COMPANY_SIZE_LEVELS)) errors.sizeLevel = "حجم غير معروف.";
  if (values.branches && !(values.branches in BRANCHES_LABELS)) errors.branches = "اختيار غير معروف.";
  const employeeCount = values.employeeCount ? Number(values.employeeCount) : null;
  if (employeeCount !== null && !(Number.isInteger(employeeCount) && employeeCount > 0 && employeeCount <= 1_000_000)) {
    errors.employeeCount = "اكتب عدد صحيح أكبر من صفر.";
  }

  const contactPhones = values.phones
    ? values.phones
        .split(/[,\n]/)
        .map((p) => p.trim())
        .filter(Boolean)
    : [];

  const socialLinksEntries = Object.entries({
    facebook: values.facebook,
    instagram: values.instagram,
    whatsapp: values.whatsapp,
  }).filter(([, v]) => v);
  const socialLinks = socialLinksEntries.length
    ? Object.fromEntries(socialLinksEntries)
    : null;

  // A known headcount decides the level, so the two can never disagree.
  const sizeLevel = employeeCount ? sizeLevelFor(employeeCount) : Number(values.sizeLevel) || null;
  const branches = (values.branches || null) as TargetClientBranches | null;

  return { values, errors, parsed: { contactPhones, socialLinks, sizeLevel, employeeCount, branches } };
}

export function toTargetClientData(v: TargetClientFormValues, p: TargetClientParsed) {
  return {
    companyName: v.companyName,
    contactPhones: p.contactPhones,
    socialLinks: p.socialLinks ?? Prisma.JsonNull,
    website: v.website || null,
    sizeLevel: p.sizeLevel,
    employeeCount: p.employeeCount,
    companySize: v.companySize || null,
    industry: v.industry || null,
    area: v.area || null,
    branches: p.branches,
    script: v.script || null,
    notes: v.notes || null,
  };
}
