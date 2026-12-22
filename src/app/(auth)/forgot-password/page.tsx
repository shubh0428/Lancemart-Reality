import { Suspense } from "react";
import { ForgotForm } from "@/components/auth/forms";

export default function ForgotPasswordPage() {
  return (
    <Suspense>
      <ForgotForm />
    </Suspense>
  );
}
