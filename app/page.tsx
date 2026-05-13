"use client";

import dynamic from "next/dynamic";

const HerdLook = dynamic(() => import("@/components/HerdLook"), {
  ssr: false,
});

export default function Home() {
  return <HerdLook />;
}