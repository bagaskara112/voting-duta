import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import LoginForm from "./LoginForm";

interface LoginPageProps {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}

export default async function LoginPage(props: LoginPageProps) {
  const session = await auth();

  // Route authenticated users based on role (admins go to /admin even during maintenance)
  if (session?.user) {
    if (session.user.role === "ADMIN") {
      redirect("/admin");
    }
    redirect("/dashboard");
  }

  const searchParams = await props.searchParams;
  const error = typeof searchParams?.error === "string" ? searchParams.error : undefined;

  return <LoginForm error={error} />;
}
