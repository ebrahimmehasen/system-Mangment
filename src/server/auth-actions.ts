"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { requireUser, requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/db/prisma";
import { writeAuditLog } from "@/lib/audit";
import { generateTempPassword } from "@/lib/temp-password";

export interface ActionState {
  error?: string;
  success?: string;
  /** echoed back so the form can repopulate after a failed submit */
  values?: Record<string, string>;
}

export async function signInAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");

  if (!email || !password) {
    return { error: "أدخل البريد الإلكتروني وكلمة المرور.", values: { email } };
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });

  if (error) {
    return { error: "بيانات الدخول غير صحيحة.", values: { email } };
  }

  redirect("/dashboard");
}

export async function changePasswordAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const me = await requireUser();

  const currentPassword = String(formData.get("currentPassword") ?? "");
  const newPassword = String(formData.get("newPassword") ?? "");
  const confirmPassword = String(formData.get("confirmPassword") ?? "");

  if (!currentPassword || !newPassword) {
    return { error: "أدخل كلمة المرور الحالية والجديدة." };
  }
  if (newPassword.length < 8) {
    return { error: "كلمة المرور الجديدة يجب أن تكون 8 أحرف على الأقل." };
  }
  if (newPassword !== confirmPassword) {
    return { error: "كلمة المرور الجديدة وتأكيدها غير متطابقين." };
  }
  if (newPassword === currentPassword) {
    return { error: "كلمة المرور الجديدة مطابقة للحالية." };
  }

  const supabase = await createClient();

  // Verify the current password before allowing the change.
  const { error: verifyError } = await supabase.auth.signInWithPassword({
    email: me.email,
    password: currentPassword,
  });
  if (verifyError) {
    return { error: "كلمة المرور الحالية غير صحيحة." };
  }

  const { error } = await supabase.auth.updateUser({ password: newPassword });
  if (error) {
    return { error: `تعذّر تغيير كلمة المرور: ${error.message}` };
  }

  return { success: "تم تغيير كلمة المرور بنجاح." };
}

export interface TempPasswordState {
  error?: string;
  login?: string;
  password?: string;
}

/**
 * Gives someone else's account a generated password and returns it once; it
 * is never stored or logged. Any admin may do this for an employee or another
 * admin, but never for the super admin: that would hand over their powers.
 */
export async function issueTempPasswordAction(targetUserId: string): Promise<TempPasswordState> {
  const actingUser = await requireAdmin();

  if (targetUserId === actingUser.id) {
    return { error: "غيّر كلمة مرور حسابك من الإعدادات." };
  }

  const target = await prisma.user.findUnique({ where: { id: targetUserId } });
  if (!target) return { error: "المستخدم غير موجود." };
  if (target.isSuperAdmin) {
    return { error: "السوبر أدمن بس اللي يغيّر كلمة مرور حسابه." };
  }

  const password = generateTempPassword();
  const { error } = await createAdminClient().auth.admin.updateUserById(targetUserId, { password });
  if (error) {
    return { error: `تعذّر تغيير كلمة المرور: ${error.message}` };
  }

  await writeAuditLog({
    userId: actingUser.id,
    action: "updated",
    entity: target.role === "admin" ? "admin_password" : "employee_login",
    entityId: targetUserId,
  });

  return { login: target.email, password };
}

/**
 * Deletes an admin's account entirely (Supabase Auth user + public.users
 * row) — super-admin only. Never yourself, and never the super admin
 * account itself (there must always be exactly one).
 */
export async function deleteAdminAction(
  targetUserId: string,
): Promise<{ error?: string }> {
  const actingUser = await requireUser();

  if (!actingUser.isSuperAdmin) {
    return { error: "بس السوبر أدمن يقدر يحذف حساب مشرف." };
  }
  if (targetUserId === actingUser.id) {
    return { error: "متقدرش تحذف حسابك انت." };
  }

  const target = await prisma.user.findUnique({ where: { id: targetUserId } });
  if (!target) return { error: "المستخدم غير موجود." };
  if (target.role !== "admin") {
    return { error: "الحساب ده مش مشرف." };
  }
  if (target.isSuperAdmin) {
    return { error: "متقدرش تحذف حساب السوبر أدمن." };
  }

  const admin = createAdminClient();
  const { error } = await admin.auth.admin.deleteUser(targetUserId);
  if (error) {
    return { error: `تعذّر حذف الحساب: ${error.message}` };
  }

  await prisma.$transaction(async (tx) => {
    await tx.user.deleteMany({ where: { id: targetUserId } });
    await writeAuditLog(
      {
        userId: actingUser.id,
        action: "deleted",
        entity: "admin_account",
        entityId: targetUserId,
        oldValue: { name: target.name, email: target.email },
      },
      tx,
    );
  });

  revalidatePath("/team");
  return {};
}

export async function signOutAction() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/login");
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function createAdminAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  // Only an existing signed-in admin may add another admin.
  const me = await requireAdmin();

  const name = String(formData.get("name") ?? "").trim();
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");

  if (!name) return { error: "الاسم مطلوب." };
  if (!EMAIL_RE.test(email)) return { error: "صيغة البريد الإلكتروني غير صحيحة." };
  if (password.length < 8) {
    return { error: "كلمة المرور يجب أن تكون 8 أحرف على الأقل." };
  }

  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) return { error: "يوجد مستخدم بهذا البريد بالفعل." };

  const admin = createAdminClient();
  const { data, error } = await admin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: { name },
    app_metadata: { role: "admin" },
  });

  if (error || !data.user) {
    return { error: `تعذّر إنشاء المستخدم: ${error?.message ?? "خطأ غير معروف"}` };
  }

  // The auth trigger mirrors into public.users; ensure name is set.
  await prisma.$transaction(async (tx) => {
    await tx.user.upsert({
      where: { id: data.user.id },
      update: { name, role: "admin" },
      create: { id: data.user.id, email, name, role: "admin" },
    });
    await writeAuditLog(
      {
        userId: me.id,
        action: "created",
        entity: "admin_account",
        entityId: data.user.id,
        newValue: { name, email },
      },
      tx,
    );
  });

  revalidatePath("/team");
  return { success: `تم إنشاء المشرف ${name}.` };
}
