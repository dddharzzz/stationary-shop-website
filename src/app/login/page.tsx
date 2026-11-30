import { AuthForm } from "@/components/AuthForm";

export const instant = false;

type LoginPageProps = {
  searchParams: Promise<{ next?: string }>;
};

export default async function LoginPage({ searchParams }: LoginPageProps) {
  const { next } = await searchParams;
  return <AuthForm mode="login" nextPath={next} />;
}
