import { useEffect, useRef } from "react";
import { createFileRoute } from "@tanstack/react-router";

import { Footer } from "@/components/jellico/Footer";
import { Hero } from "@/components/jellico/Hero";
import { attachJellyPills } from "@/components/jellico/jelly";
import { Boss, Day, Get, Questions, Team } from "@/components/jellico/Sections";
import { Stage } from "@/components/jellico/stage/Stage";
import { JellicoProvider, useJellico } from "@/components/jellico/state";
import { TopBar } from "@/components/jellico/TopBar";
import { Who } from "@/components/jellico/Who";

const TITLE = "Jellico: one AI agent that turns into whoever you need";
const DESCRIPTION =
  "Jellico is one AI agent made of jelly. Ask for a writer, a designer or a lawyer and he turns into one. For a big job, he splits into a whole team.";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: "What do you want your agent to be?" },
      { property: "og:description", content: DESCRIPTION },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

function Index() {
  return (
    <JellicoProvider>
      <Page />
    </JellicoProvider>
  );
}

function Page() {
  const { broken } = useJellico();
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => attachJellyPills(root.current), []);
  return (
    <div ref={root} className={broken ? "jellico broken" : "jellico"}>
      <Stage />
      <TopBar />
      <main>
        <Hero />
        <Who />
        <Day />
        <Team />
        <Boss />
        <Questions />
        <Get />
      </main>
      <Footer />
    </div>
  );
}
