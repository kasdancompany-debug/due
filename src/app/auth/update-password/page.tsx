import type { Metadata } from "next";

import { UpdatePasswordForm } from "@/components/auth/update-password-form";

export const metadata: Metadata = {
  title: "Set new password",
};

export default function UpdatePasswordPage() {
  return (
    <div className="mx-auto w-full max-w-md">
      <UpdatePasswordForm />
    </div>
  );
}
