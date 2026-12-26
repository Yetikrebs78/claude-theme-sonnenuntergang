import type { Metadata } from "next";
import { Konfigurator } from "@/components/Konfigurator";

export const metadata: Metadata = { title: "3D-Konfigurator", description: "Kastenwagen in 3D ausbauen: Küche, Dusche, Bett, Solar und Batterie wählen, Preis und Gewicht immer im Blick." };
export default function Seite() { return <Konfigurator />; }
