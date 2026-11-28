import { useLocalSearchParams } from "expo-router";
import { LayarBerkas } from "@/fitur/buku";

/** Berkas satu nasabah di Buku: karusel kartu semua pinjamannya. */
export default function BerkasNasabah() {
  const { id, dari } = useLocalSearchParams<{ id: string; dari?: string }>();
  return <LayarBerkas id={id} dariDetail={dari === "detail"} />;
}
