import type { Metadata } from "next";
import { Anfrage } from "@/components/Anfrage";

export const metadata: Metadata = { title: "Anfrage", description: "Unverbindliche Anfrage zu Deinem Camper-Ausbau." };
export default function Seite() { return <div className="band"><div className="innen"><Anfrage /></div></div>; }
