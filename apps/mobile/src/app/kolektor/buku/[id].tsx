import { useLocalSearchParams } from "expo-router";
import { LayarBerkas } from "@/fitur/buku";

/** Berkas satu nasabah di Buku: karusel kartu semua pinjamannya. */
export default function BerkasNasabah() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <LayarBerkas id={id} />;
}
