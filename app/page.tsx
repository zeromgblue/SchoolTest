"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth/AuthContext";
import { Loader } from "@/components/ui/Loader";

export default function Home() {
  const { state } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (state.status === "anonymous") router.replace("/login");
    else if (state.status === "authenticated")
      router.replace(`/${state.profile.role}`);
  }, [state, router]);

  return <Loader fullScreen label="กำลังโหลด..." />;
}
